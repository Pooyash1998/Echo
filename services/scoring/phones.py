"""Phone normalisation and Levenshtein alignment (PRD §9.3, NWR steps 3-5).

Pure functions only, so they can be unit-tested without loading any model.
"""

from __future__ import annotations

import os
import unicodedata
from dataclasses import dataclass, asdict
from typing import Literal, Optional

Op = Literal["match", "sub", "del", "ins"]

# Recognisers emit many vowel qualities that, for children repeating /a i u/
# nonwords, are the same target. o/e/ə stay distinct so real errors still count.
VOWEL_MAP = {
    "a": "a", "ɑ": "a", "ä": "a", "æ": "a", "ɐ": "a", "ʌ": "a",
    "i": "i", "ɪ": "i", "ɨ": "i",
    "u": "u", "ʊ": "u", "ʉ": "u", "ɯ": "u",
}
CONSONANT_MAP = {"ɫ": "l", "ʎ": "l"}
# D8: recognisers often hear /t/ before a high vowel as an affricate (e.g. "tɕ i" for "ti").
AFFRICATE_MAP = {"tɕ": "t", "ʨ": "t", "ts": "t", "ʦ": "t", "tʃ": "t", "ʧ": "t", "tʂ": "t"}
# Voiced affricates collapse the same way, but only when voicing is merged.
VOICED_AFFRICATE_MAP = {"dʑ": "t", "ʥ": "t", "dz": "t", "ʣ": "t", "dʒ": "t", "ʤ": "t", "dʐ": "t"}
# Voicing is unreliable across languages in phone recognisers (PRD §9.3).
VOICING_MAP = {"p": "b", "d": "t", "g": "k", "ɡ": "k", "z": "s"}
EDGE_DROP = {"ʔ", "h"}
LENGTH_MARKS = {"ː", "ˑ", "̆"}
# Opt-in (NWR_MAP_DIPHTHONGS): Allosaurus writes a clean /u/ as "uə", which otherwise never matches /u/.
DIPHTHONG_MAP = {"uə": "u", "iə": "i", "aə": "a"}
# Tone digits and syllable dots from multilingual phoneme vocabularies (e.g. wav2vec2 "i5", "u2").
TONE_CHARS = set("0123456789.")
SUGGEST_PPC = 0.85
SUGGEST_MAX_INSERTIONS = 1


def merge_voicing_default() -> bool:
    return os.environ.get("MERGE_VOICING", "true").strip().lower() not in {"0", "false", "no"}


def map_diphthongs_default() -> bool:
    return os.environ.get("NWR_MAP_DIPHTHONGS", "false").strip().lower() in {"1", "true", "yes"}


def normalize_phone(phone: str, merge_voicing: bool = True, diphthongs: bool = False) -> str:
    """Strip length marks, aspiration and other diacritics first, then map to the target inventory."""
    p = "".join(ch for ch in phone if ch not in LENGTH_MARKS and ch not in TONE_CHARS)
    if diphthongs and p in DIPHTHONG_MAP:
        return DIPHTHONG_MAP[p]
    # ä is an /a/; map it before NFD would split it into a + diaeresis.
    if p in VOWEL_MAP:
        return VOWEL_MAP[p]
    # NFD splits base letters from combining diacritics (e.g. ã -> a + ◌̃).
    p = "".join(ch for ch in unicodedata.normalize("NFD", p) if not unicodedata.combining(ch))
    # Modifier letters such as ʰ ʲ ʷ are diacritics in IPA but not "combining".
    p = "".join(ch for ch in p if unicodedata.category(ch) != "Lm")
    if not p:
        return ""
    if p in VOWEL_MAP:
        return VOWEL_MAP[p]
    if p in AFFRICATE_MAP:
        return AFFRICATE_MAP[p]
    if merge_voicing and p in VOICED_AFFRICATE_MAP:
        return VOICED_AFFRICATE_MAP[p]
    if p in CONSONANT_MAP:
        return CONSONANT_MAP[p]
    if merge_voicing and p in VOICING_MAP:
        return VOICING_MAP[p]
    return p


def normalize_phones(raw: list[str], merge_voicing: bool = True, diphthongs: bool = False) -> list[str]:
    phones = [normalize_phone(p, merge_voicing, diphthongs) for p in raw]
    phones = [p for p in phones if p]
    while phones and phones[0] in EDGE_DROP:
        phones.pop(0)
    while phones and phones[-1] in EDGE_DROP:
        phones.pop()
    return phones


@dataclass
class Step:
    op: Op
    target: Optional[str] = None
    recognized: Optional[str] = None

    def to_dict(self) -> dict:
        return {k: v for k, v in asdict(self).items() if v is not None}


def align(target: list[str], recognized: list[str], alts: Optional[list[set[str]]] = None) -> list[Step]:
    """Levenshtein alignment with backtrace; sub/del/ins all cost 1.

    Ties prefer match/sub, then deletion, then insertion, so the path is stable.
    `alts` (variant B): per recognised position, further candidates that also count as a match.
    """
    n, m = len(target), len(recognized)

    def same(i: int, j: int) -> bool:
        return target[i] == recognized[j] or (alts is not None and target[i] in alts[j])

    d = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        d[i][0] = i
    for j in range(1, m + 1):
        d[0][j] = j
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            cost = 0 if same(i - 1, j - 1) else 1
            d[i][j] = min(d[i - 1][j - 1] + cost, d[i - 1][j] + 1, d[i][j - 1] + 1)

    steps: list[Step] = []
    i, j = n, m
    while i > 0 or j > 0:
        if i > 0 and j > 0:
            cost = 0 if same(i - 1, j - 1) else 1
            if d[i][j] == d[i - 1][j - 1] + cost:
                # A top-k match reports the target phone, so the chip shows what was accepted.
                steps.append(Step("match", target[i - 1], target[i - 1]) if cost == 0 else Step("sub", target[i - 1], recognized[j - 1]))
                i, j = i - 1, j - 1
                continue
        if i > 0 and d[i][j] == d[i - 1][j] + 1:
            steps.append(Step("del", target=target[i - 1]))
            i -= 1
            continue
        steps.append(Step("ins", recognized=recognized[j - 1]))
        j -= 1
    steps.reverse()
    return steps


def score(target: list[str], recognized: list[str], alts: Optional[list[set[str]]] = None) -> dict:
    steps = align(target, recognized, alts)
    matches = sum(1 for s in steps if s.op == "match")
    insertions = sum(1 for s in steps if s.op == "ins")
    ppc = matches / len(target) if target else 0.0
    return {
        "alignment": [s.to_dict() for s in steps],
        "ppc": round(ppc, 4),
        "suggestedCorrect": ppc >= SUGGEST_PPC and insertions <= SUGGEST_MAX_INSERTIONS,
    }
