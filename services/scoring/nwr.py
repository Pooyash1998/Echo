"""Nonword repetition scoring (PRD §9.3): phones -> normalise -> align.

Recogniser variants (NWR_VARIANT, default "D" since the 2026-11-29 benchmark; A is the automatic fallback):
  A  Allosaurus, full IPA inventory, top-1
  B  Allosaurus top-k (NWR_TOPK, default 3): a position matches if the target is among its k candidates
  C  Allosaurus restricted to a reduced inventory (inventory_reduced.txt)
  D  wav2vec2 phoneme model (facebook/wav2vec2-xlsr-53-espeak-cv-ft), cached locally, CPU
"""

from __future__ import annotations

import json
import os
import re
import wave
from pathlib import Path

from phones import normalize_phone, normalize_phones, score

VARIANTS = ("A", "B", "C", "D")
REDUCED_INVENTORY = Path(__file__).with_name("inventory_reduced.txt")
W2V_MODEL = "facebook/wav2vec2-xlsr-53-espeak-cv-ft"


def nwr_variant() -> str:
    # Benchmark 2026-11-29, 2 speakers: D 97% correct->correct, 12/12 wrong caught; A 0% / 12/12.
    v = os.environ.get("NWR_VARIANT", "D").strip().upper()
    return v if v in VARIANTS else "D"


def nwr_topk() -> int:
    try:
        return max(2, min(10, int(os.environ.get("NWR_TOPK", "3"))))
    except ValueError:
        return 3


def recognize_phones(recognizer, wav_path: str) -> list[str]:
    """Variant A: top-1 phones over the full inventory (unchanged original path)."""
    out = recognizer.recognize(wav_path, "ipa")
    return [p for p in out.split() if p]


_TOPK_ITEM = re.compile(r"(\S+) \(([0-9.]+)\)")


def recognize_topk(recognizer, wav_path: str, k: int) -> list[list[str]]:
    """Variant B: per emitted position, the k most likely phones (first = top-1)."""
    out = recognizer.recognize(wav_path, "ipa", topk=k)
    return [[m.group(1) for m in _TOPK_ITEM.finditer(pos)] for pos in out.split(" | ") if pos.strip()]


def recognize_reduced(recognizer, wav_path: str) -> list[str]:
    """Variant C: Allosaurus accepts a unit-file path as lang_id, so no model files are modified."""
    out = recognizer.recognize(wav_path, str(REDUCED_INVENTORY))
    return [p for p in out.split() if p]


class Wav2VecPhones:
    """Variant D: greedy CTC decoding; the vocab is read directly so espeak/phonemizer are not needed."""

    def __init__(self) -> None:
        import torch
        from huggingface_hub import snapshot_download
        from transformers import Wav2Vec2FeatureExtractor, Wav2Vec2ForCTC

        path = snapshot_download(W2V_MODEL, local_files_only=True)
        self.torch = torch
        torch.set_num_threads(max(1, (os.cpu_count() or 4) // 2))
        self.fe = Wav2Vec2FeatureExtractor.from_pretrained(path)
        self.model = Wav2Vec2ForCTC.from_pretrained(path).eval()
        vocab = json.load(open(Path(path) / "vocab.json", encoding="utf-8"))
        self.id2tok = {i: t for t, i in vocab.items()}
        self.skip = {vocab.get(t) for t in ("<pad>", "<s>", "</s>", "<unk>", "|", " ")} - {None}

    def recognize(self, wav_path: str) -> list[str]:
        import numpy as np

        with wave.open(wav_path, "rb") as w:
            audio = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
        inputs = self.fe(audio, sampling_rate=16000, return_tensors="pt")
        with self.torch.inference_mode():
            ids = self.model(inputs.input_values).logits[0].argmax(-1).tolist()
        out, prev = [], None
        for i in ids:
            if i != prev and i not in self.skip:
                out.append(self.id2tok[i])
            prev = i
        return out


def score_nwr(target: list[str], recognized_raw: list[str], merge_voicing: bool, diphthongs: bool = False, alts_raw: list[list[str]] | None = None) -> dict:
    """Score top-1 phones against the target. `alts_raw` (variant B) holds each position's other candidates."""
    target_n = normalize_phones(target, merge_voicing, diphthongs)
    if alts_raw is None:
        recognized = normalize_phones(recognized_raw, merge_voicing, diphthongs)
        result = score(target_n, recognized)
    else:
        # Keep top-1 and its candidates aligned position by position; drop positions that normalise away.
        pairs = [(normalize_phone(top, merge_voicing, diphthongs), {normalize_phone(c, merge_voicing, diphthongs) for c in cands}) for top, cands in zip(recognized_raw, alts_raw)]
        pairs = [(t, c) for t, c in pairs if t]
        while pairs and pairs[0][0] in {"ʔ", "h"}:
            pairs.pop(0)
        while pairs and pairs[-1][0] in {"ʔ", "h"}:
            pairs.pop()
        recognized = [t for t, _ in pairs]
        result = score(target_n, recognized, [c for _, c in pairs])
    return {
        "target": target_n,
        "recognized": recognized,
        "recognizedRaw": recognized_raw,
        **result,
    }


def run_variant(variant: str, models: dict, wav_path: str, target: list[str], merge_voicing: bool, diphthongs: bool, k: int = 3) -> dict:
    """One entry point for the service and the benchmark."""
    rec = models.get("allosaurus")
    if variant == "B":
        cands = recognize_topk(rec, wav_path, k)
        return score_nwr(target, [c[0] for c in cands], merge_voicing, diphthongs, alts_raw=cands)
    if variant == "C":
        return score_nwr(target, recognize_reduced(rec, wav_path), merge_voicing, diphthongs)
    if variant == "D":
        return score_nwr(target, models["wav2vec2"].recognize(wav_path), merge_voicing, diphthongs)
    return score_nwr(target, recognize_phones(rec, wav_path), merge_voicing, diphthongs)
