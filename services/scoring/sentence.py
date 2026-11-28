"""Sentence repetition scoring (PRD §9.3): faster-whisper transcript + word-level alignment."""

from __future__ import annotations

import re

from phones import align

_PUNCT = re.compile(r"[^\w\s]", re.UNICODE)


def normalize_text(text: str) -> list[str]:
    text = _PUNCT.sub(" ", text.lower())
    return text.split()


def score_sentence(target: str, transcript: str) -> dict:
    target_words = normalize_text(target)
    heard = normalize_text(transcript)
    steps = align(target_words, heard)
    words = []
    for s in steps:
        w: dict = {"op": s.op}
        if s.target is not None:
            w["target"] = s.target
        if s.recognized is not None:
            w["heard"] = s.recognized
        words.append(w)
    errors = sum(1 for s in steps if s.op != "match")
    if not heard:
        suggested = 0
    elif errors == 0:
        suggested = 2
    elif errors <= 3:
        suggested = 1
    else:
        suggested = 0
    return {"targetWords": target_words, "words": words, "errors": errors, "suggestedScore": suggested}


def transcribe(model, wav_path: str) -> str:
    # Never pass the target sentence as initial_prompt: it would bias the transcript.
    segments, _info = model.transcribe(
        wav_path, language="de", beam_size=1, vad_filter=True, condition_on_previous_text=False
    )
    return " ".join(seg.text.strip() for seg in segments).strip()
