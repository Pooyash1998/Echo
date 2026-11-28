"""Nonword repetition scoring (PRD §9.3): Allosaurus phones -> normalise -> align."""

from __future__ import annotations

from phones import normalize_phones, score


def recognize_phones(recognizer, wav_path: str) -> list[str]:
    out = recognizer.recognize(wav_path, "ipa")
    return [p for p in out.split() if p]


def score_nwr(target: list[str], recognized_raw: list[str], merge_voicing: bool) -> dict:
    target_n = normalize_phones(target, merge_voicing)
    recognized = normalize_phones(recognized_raw, merge_voicing)
    result = score(target_n, recognized)
    return {
        "target": target_n,
        "recognized": recognized,
        "recognizedRaw": recognized_raw,
        **result,
    }
