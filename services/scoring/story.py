"""Experimental story-retell analysis (M15, P2).

Rule-based on spaCy's German model (TIGER labels). Everything here is a teaching aid for a
speech therapist, labelled "experimental" in the UI, never a diagnosis.
"""

from __future__ import annotations

from dataclasses import dataclass, field, asdict
from typing import Any

FINITE_TAGS = {"VVFIN", "VAFIN", "VMFIN"}
VERB_TAGS = FINITE_TAGS | {"VVINF", "VAINF", "VMINF", "VVPP", "VAPP", "VMPP", "VVIZU", "PTKVZ"}
# Spoken German allows verb-second after "weil"/"denn" ("weil sie kommt nicht hoch"), so these
# are not checked for verb-final order.
V2_ALLOWED = {"weil", "denn"}


@dataclass
class Issue:
    type: str  # "verb_final" | "agreement"
    start: int  # char offsets in the transcript
    end: int
    detail: str


@dataclass
class Utterance:
    text: str
    start: int
    end: int
    words: int
    clauses: list[str] = field(default_factory=list)
    issues: list[Issue] = field(default_factory=list)


def _is_finite(t) -> bool:
    # The small model tags plural present forms ("spielen") as infinitives; a ROOT verb with its
    # own subject is finite in practice.
    if t.tag_ in FINITE_TAGS:
        return True
    return t.tag_ in {"VVINF", "VAINF", "VMINF"} and t.dep_ == "ROOT" and any(c.dep_ == "sb" for c in t.children)


def _words(tokens) -> list:
    return [t for t in tokens if not t.is_punct and not t.is_space]


def segment(doc) -> list[list]:
    """Utterances: spaCy sentences, additionally split before "und dann" / "und da" chains,
    which children use to string whole episodes together (C-unit style)."""
    units: list[list] = []
    for sent in doc.sents:
        current: list = []
        toks = list(sent)
        for i, t in enumerate(toks):
            nxt = toks[i + 1] if i + 1 < len(toks) else None
            if t.lower_ == "und" and nxt is not None and nxt.lower_ in {"dann", "da"} and _words(current):
                units.append(current)
                current = []
            current.append(t)
        if _words(current):
            units.append(current)
    return units


def _clause_tokens(head) -> list:
    return sorted(head.subtree, key=lambda t: t.i)


def _finite_in_clause(head):
    if _is_finite(head):
        return head
    for child in head.children:
        if child.tag_ in FINITE_TAGS:
            return child
    return None


def clause_types(tokens) -> list[str]:
    """One label per finite verb: main, sub:<conjunction> or relative; "fragment" if none."""
    labels: dict[int, str] = {}
    for t in tokens:
        if t.dep_ == "cp" and t.tag_ in {"KOUS", "KOUI"}:
            fin = _finite_in_clause(t.head)
            if fin is not None:
                labels[fin.i] = f"sub:{t.lower_}"
        elif t.dep_ == "rc":
            fin = _finite_in_clause(t)
            if fin is not None:
                labels[fin.i] = "relative"
    finite = [t for t in tokens if _is_finite(t)]
    if not finite:
        return ["fragment"]
    return [labels.get(f.i, "main") for f in finite]


def verb_final_issues(tokens) -> list[Issue]:
    issues: list[Issue] = []
    for t in tokens:
        if t.dep_ != "cp" or t.tag_ != "KOUS" or t.lower_ in V2_ALLOWED:
            continue
        clause = [x for x in _clause_tokens(t.head) if x.i >= t.i and not x.is_punct]
        fin = _finite_in_clause(t.head)
        if fin is None or not clause:
            continue
        # In a verb-final clause nothing but other verb forms may follow the finite verb.
        trailing = [x for x in clause if x.i > fin.i and x.tag_ not in VERB_TAGS]
        if trailing:
            span_start = t.idx
            span_end = clause[-1].idx + len(clause[-1].text)
            issues.append(Issue("verb_final", span_start, span_end, f"{t.text} … {fin.text} … {trailing[-1].text}"))
    return issues


def _subject_number(subj) -> str | None:
    if any(c.dep_ == "cd" for c in subj.children):
        return "Plur"  # "die Katze und der Vogel"
    n = subj.morph.get("Number")
    return n[0] if n else None


SURFACE_PRONOUNS = {"ich", "du", "wir"}


def _surface_mismatch(subj, verb) -> bool:
    """The tagger copies person from context ("Ich klettert" → verb tagged 1st person), so check
    present-tense endings of regular verbs against the pronoun as well."""
    if verb.morph.get("Tense") not in (["Pres"], []) or verb.tag_ == "VMFIN":
        return False
    v = verb.lower_
    pron = subj.lower_
    if pron == "ich":
        return v.endswith("t")
    if pron == "du":
        return not v.endswith("st") and v not in {"bist"}
    if pron == "wir":
        return not v.endswith("n")
    return False


def agreement_issues(tokens) -> list[Issue]:
    issues: list[Issue] = []
    for t in tokens:
        if t.dep_ != "sb" or t.lower_ in {"es", "das", "was"}:
            continue
        verb = _finite_in_clause(t.head)
        if verb is None or verb.i == t.i:
            continue
        v_num = verb.morph.get("Number")
        s_num = _subject_number(t)
        v_per = verb.morph.get("Person")
        s_per = t.morph.get("Person") or (["3"] if t.pos_ in {"NOUN", "PROPN"} else [])
        # The small model's verb person is unreliable (it copies context and mislabels "-st"), so
        # pronouns are checked by surface ending only and noun subjects by number only.
        if t.lower_ in SURFACE_PRONOUNS:
            mismatch = _surface_mismatch(t, verb)
        else:
            mismatch = bool(v_num and s_num and v_num[0] != s_num)
        if mismatch:
            a, b = sorted([t, verb], key=lambda x: x.i)
            fmt = lambda per, num: f"{per[0] + '. ' if per else ''}{num or '?'}"
            issues.append(Issue("agreement", a.idx, b.idx + len(b.text), f"{t.text} ({fmt(s_per, s_num)}) – {verb.text} ({fmt(v_per, v_num[0] if v_num else None)})"))
    return issues


def story_grammar(doc, panels: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """A panel counts as told when every keyword group has at least one lemma in the retell."""
    lemmas = {t.lemma_.lower() for t in doc} | {t.lower_ for t in doc}
    out = []
    for p in panels:
        groups: list[list[str]] = p["keywordGroups"]
        hits = [sorted(set(g) & lemmas) for g in groups]
        out.append({"panel": p["id"], "element": p["element"], "mentioned": all(hits), "evidence": sorted({w for h in hits for w in h})})
    return out


def analyze(nlp, transcript: str, panels: list[dict[str, Any]]) -> dict[str, Any]:
    text = " ".join(transcript.split())
    doc = nlp(text)
    utterances: list[Utterance] = []
    for unit in segment(doc):
        words = _words(unit)
        start = unit[0].idx
        end = unit[-1].idx + len(unit[-1].text)
        utterances.append(
            Utterance(
                text=text[start:end],
                start=start,
                end=end,
                words=len(words),
                clauses=clause_types(unit),
                issues=verb_final_issues(unit) + agreement_issues(unit),
            )
        )
    n_words = sum(u.words for u in utterances)
    subordinate = sum(1 for u in utterances for c in u.clauses if c.startswith("sub:") or c == "relative")
    return {
        "transcript": text,
        "utterances": [asdict(u) for u in utterances],
        "metrics": {
            "utterances": len(utterances),
            "words": n_words,
            "mlu": round(n_words / len(utterances), 2) if utterances else 0.0,
            "subordinateClauses": subordinate,
            "verbFinalIssues": sum(1 for u in utterances for i in u.issues if i.type == "verb_final"),
            "agreementIssues": sum(1 for u in utterances for i in u.issues if i.type == "agreement"),
        },
        "storyGrammar": story_grammar(doc, panels),
        "model": f"{nlp.meta.get('lang')}_{nlp.meta.get('name')} {nlp.meta.get('version')}",
        "experimental": True,
    }
