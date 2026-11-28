"""Echo scoring service (PRD §9.3).

Models load once at startup with a warm-up inference so the first live request is fast.
Logs carry no audio, transcripts or names.
"""

from __future__ import annotations

import logging
import os
import time
import wave
import tempfile
from contextlib import asynccontextmanager
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile

from audio import UnreadableAudio, decoded_wav
from nwr import Wav2VecPhones, nwr_topk, nwr_variant, run_variant
from phones import map_diphthongs_default, merge_voicing_default
from sentence import score_sentence, transcribe
from story import analyze as analyze_story

load_dotenv()
log = logging.getLogger("echo.scoring")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")

WHISPER_MODEL = os.environ.get("WHISPER_MODEL", "small")
SKIP_MODELS = os.environ.get("SCORING_SKIP_MODELS", "").lower() in {"1", "true", "yes"}
MODELS: dict[str, Any] = {"allosaurus": None, "whisper": None, "spacy": None, "wav2vec2": None}
# Default "A" is the original behaviour; B/C/D are benchmark candidates (bench_nwr.py), switched on only after review.
NWR_VARIANT = nwr_variant()

EXT_BY_TYPE = {"audio/webm": ".webm", "audio/mp4": ".mp4", "audio/x-m4a": ".m4a", "audio/wav": ".wav", "audio/x-wav": ".wav", "audio/mpeg": ".mp3", "audio/ogg": ".ogg"}


def _silent_wav() -> str:
    f = tempfile.NamedTemporaryFile(suffix=".wav", delete=False)
    with wave.open(f, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(16000)
        w.writeframes(b"\x00\x00" * 16000)
    f.close()
    return f.name


def load_models() -> None:
    # Each model loads independently: a Whisper failure (SR is P1) must never take down NWR.
    warm = _silent_wav()
    try:
        try:
            t0 = time.perf_counter()
            from allosaurus.app import read_recognizer

            rec = read_recognizer()
            rec.recognize(warm, "ipa")
            MODELS["allosaurus"] = rec
            log.info("allosaurus ready in %.1fs", time.perf_counter() - t0)
        except Exception:
            log.exception("allosaurus failed to load")
        if NWR_VARIANT == "D":
            try:
                t0 = time.perf_counter()
                w2v = Wav2VecPhones()
                w2v.recognize(warm)
                MODELS["wav2vec2"] = w2v
                log.info("wav2vec2 phonemes ready in %.1fs", time.perf_counter() - t0)
            except Exception:
                log.exception("wav2vec2 failed to load; /nwr falls back to variant A")
        try:
            t0 = time.perf_counter()
            from faster_whisper import WhisperModel

            model = WhisperModel(WHISPER_MODEL, device="cpu", compute_type="int8")
            transcribe(model, warm)
            MODELS["whisper"] = model
            log.info("whisper %s ready in %.1fs", WHISPER_MODEL, time.perf_counter() - t0)
        except Exception:
            log.exception("whisper failed to load")
        try:
            import spacy

            MODELS["spacy"] = spacy.load("de_core_news_sm")
            log.info("spaCy de_core_news_sm ready (story retell, experimental)")
        except Exception:
            log.exception("spaCy failed to load; /story endpoints disabled")
    finally:
        os.remove(warm)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if not SKIP_MODELS:
        load_models()
    yield


app = FastAPI(title="Echo scoring", lifespan=lifespan)


def _suffix(upload: UploadFile) -> str:
    name = upload.filename or ""
    if "." in name:
        return "." + name.rsplit(".", 1)[1].lower()
    ctype = (upload.content_type or "").split(";")[0]
    return EXT_BY_TYPE.get(ctype, ".bin")


@app.get("/health")
def health() -> dict:
    return {"ok": True, "allosaurus": MODELS["allosaurus"] is not None, "whisperModel": WHISPER_MODEL if MODELS["whisper"] is not None else None, "nwrVariant": _active_variant()}


def _active_variant() -> str:
    return "A" if NWR_VARIANT == "D" and MODELS["wav2vec2"] is None else NWR_VARIANT


@app.post("/nwr")
async def nwr(audio: UploadFile = File(...), target: str = Form(...)) -> dict:
    t0 = time.perf_counter()
    target_phones = target.split()
    if not target_phones:
        raise HTTPException(400, "empty target")
    recognizer = MODELS["allosaurus"]
    if recognizer is None:
        raise HTTPException(503, "phone recogniser not loaded")
    data = await audio.read()
    try:
        with decoded_wav(data, _suffix(audio)) as wav:
            try:
                result = run_variant(_active_variant(), MODELS, wav, target_phones, merge_voicing_default(), map_diphthongs_default(), nwr_topk())
            except Exception:
                # A candidate variant must never cost the teacher a suggestion: fall back to the original path.
                log.exception("nwr variant %s failed; using A", _active_variant())
                result = run_variant("A", MODELS, wav, target_phones, merge_voicing_default(), False)
    except UnreadableAudio:
        raise HTTPException(422, "unreadable audio")
    finally:
        del data
    result["latencyMs"] = int((time.perf_counter() - t0) * 1000)
    log.info("nwr scored ppc=%.2f latency=%dms", result["ppc"], result["latencyMs"])
    return result


@app.post("/sentence")
async def sentence(audio: UploadFile = File(...), target: str = Form(...)) -> dict:
    t0 = time.perf_counter()
    model = MODELS["whisper"]
    if model is None:
        raise HTTPException(503, "speech recogniser not loaded")
    data = await audio.read()
    try:
        with decoded_wav(data, _suffix(audio)) as wav:
            text = transcribe(model, wav)
    except UnreadableAudio:
        raise HTTPException(422, "unreadable audio")
    finally:
        del data
    result = score_sentence(target, text)
    result["transcript"] = text
    result["latencyMs"] = int((time.perf_counter() - t0) * 1000)
    log.info("sentence scored errors=%d latency=%dms", result["errors"], result["latencyMs"])
    return result


# ---------- M15 story retell (experimental, P2) ----------
from pydantic import BaseModel


class StoryPanel(BaseModel):
    id: str
    element: str
    keywordGroups: list[list[str]]


class StoryRequest(BaseModel):
    transcript: str
    panels: list[StoryPanel] = []


def _spacy():
    nlp = MODELS["spacy"]
    if nlp is None:
        try:
            import spacy

            nlp = MODELS["spacy"] = spacy.load("de_core_news_sm")
        except Exception:
            raise HTTPException(503, "spaCy model not loaded")
    return nlp


@app.post("/story/analyze")
def story_analyze(req: StoryRequest) -> dict:
    if not req.transcript.strip():
        raise HTTPException(400, "empty transcript")
    t0 = time.perf_counter()
    result = analyze_story(_spacy(), req.transcript, [p.model_dump() for p in req.panels])
    result["latencyMs"] = int((time.perf_counter() - t0) * 1000)
    log.info("story analyzed utterances=%d latency=%dms", result["metrics"]["utterances"], result["latencyMs"])
    return result


@app.post("/story/transcribe")
async def story_transcribe(audio: UploadFile = File(...)) -> dict:
    model = MODELS["whisper"]
    if model is None:
        raise HTTPException(503, "speech recogniser not loaded")
    data = await audio.read()
    try:
        with decoded_wav(data, _suffix(audio), trim=False) as wav:
            text = transcribe(model, wav)
    except UnreadableAudio:
        raise HTTPException(422, "unreadable audio")
    finally:
        del data
    return {"transcript": text}
