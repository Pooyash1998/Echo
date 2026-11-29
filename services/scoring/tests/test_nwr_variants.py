"""Variant helpers behind NWR_VARIANT / NWR_MAP_DIPHTHONGS; defaults must keep the original behaviour."""

from nwr import nwr_variant, score_nwr
from phones import map_diphthongs_default, normalize_phone, score


def test_defaults(monkeypatch):
    monkeypatch.delenv("NWR_VARIANT", raising=False)
    monkeypatch.delenv("NWR_MAP_DIPHTHONGS", raising=False)
    assert nwr_variant() == "D"
    assert map_diphthongs_default() is False
    assert normalize_phone("uə") == "uə"


def test_unknown_variant_uses_the_default(monkeypatch):
    monkeypatch.setenv("NWR_VARIANT", "zz")
    assert nwr_variant() == "D"
    monkeypatch.setenv("NWR_VARIANT", "a")
    assert nwr_variant() == "A"


def test_diphthong_map_is_opt_in():
    assert normalize_phone("uə", diphthongs=True) == "u"
    assert score_nwr(list("tiku"), ["t", "i", "k", "uə"], True)["ppc"] == 0.75
    assert score_nwr(list("tiku"), ["t", "i", "k", "uə"], True, diphthongs=True)["ppc"] == 1.0


def test_tone_digits_are_stripped():
    assert normalize_phone("u5") == "u"
    assert normalize_phone("i.5") == "i"


def test_topk_alternatives_count_as_match():
    target = ["t", "i", "k", "u"]
    top1 = ["t", "i", "k", "o"]
    assert score(target, top1)["ppc"] == 0.75
    r = score(target, top1, [{"t"}, {"i"}, {"k"}, {"o", "u"}])
    assert r["ppc"] == 1.0 and r["suggestedCorrect"]
    assert r["alignment"][-1] == {"op": "match", "target": "u", "recognized": "u"}


def test_topk_still_rejects_a_wrong_phone():
    r = score_nwr(list("tiku"), ["t", "i", "k", "a"], True, alts_raw=[["t"], ["i"], ["k", "g"], ["a", "ə", "ɐ"]])
    assert r["ppc"] == 0.75 and not r["suggestedCorrect"]
