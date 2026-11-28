"""Metrics of the experimental story-retell analysis on three hand-written transcripts."""

import pytest

spacy = pytest.importorskip("spacy")

from story import analyze  # noqa: E402

PANELS = [
    {"id": "p1", "element": "setting", "keywordGroups": [["spielen"], ["ball", "katze"]]},
    {"id": "p2", "element": "initiating_event", "keywordGroups": [["ball"], ["fliegen", "rollen", "hängen", "stecken", "landen"]]},
    {"id": "p3", "element": "attempt", "keywordGroups": [["klettern", "hochklettern", "springen", "versuchen"]]},
    {"id": "p4", "element": "outcome", "keywordGroups": [["vogel"], ["schubsen", "stoßen", "fallen", "runterfallen", "fangen", "runter"]]},
]

# A: complete, well-formed retell with subordinate clauses.
A = (
    "Die Katze spielt unter dem Baum mit dem Ball. "
    "Dann fliegt der Ball hoch und bleibt im Baum hängen. "
    "Die Katze versucht, auf den Baum zu klettern. "
    "Ein Vogel sieht, dass die Katze traurig ist. "
    "Der Vogel schubst den Ball runter und die Katze fängt ihn."
)
# B: shorter utterances, "und dann" chain, one verb-second order in a dass-clause.
B = "Katze spielt Ball. Und dann Ball weg. Und dann klettert die Katze. Der Vogel will, dass der Ball kommt runter."
# C: agreement errors, missing outcome.
C = "Die Katzen spielt mit dem Ball. Der Ball fliegt in den Baum. Ich klettert hoch."


@pytest.fixture(scope="module")
def nlp():
    try:
        return spacy.load("de_core_news_sm")
    except OSError:
        pytest.skip("de_core_news_sm not installed")


def issues(r, kind):
    return [i for u in r["utterances"] for i in u["issues"] if i["type"] == kind]


def test_a_complete_retell(nlp):
    r = analyze(nlp, A, PANELS)
    m = r["metrics"]
    assert m["utterances"] == 5
    assert m["words"] == sum(u["words"] for u in r["utterances"])
    assert m["mlu"] == round(m["words"] / 5, 2)
    assert m["mlu"] > 6
    assert m["subordinateClauses"] >= 1
    assert any(c == "sub:dass" for u in r["utterances"] for c in u["clauses"])
    assert issues(r, "verb_final") == [] and issues(r, "agreement") == []
    assert [p["mentioned"] for p in r["storyGrammar"]] == [True, True, True, True]


def test_b_short_utterances_and_verb_second_in_dass_clause(nlp):
    r = analyze(nlp, B, PANELS)
    texts = [u["text"] for u in r["utterances"]]
    assert texts[:3] == ["Katze spielt Ball.", "Und dann Ball weg.", "Und dann klettert die Katze."]
    assert r["metrics"]["utterances"] == 4
    assert [u["words"] for u in r["utterances"]] == [3, 4, 5, 8]
    assert r["metrics"]["mlu"] == 5.0
    vf = issues(r, "verb_final")
    assert len(vf) == 1 and "kommt" in vf[0]["detail"]
    # The issue span points into the transcript at the subordinate clause.
    assert r["transcript"][vf[0]["start"]:vf[0]["end"]].startswith("dass")
    assert "fragment" in r["utterances"][1]["clauses"]


def test_c_agreement_and_missing_outcome(nlp):
    r = analyze(nlp, C, PANELS)
    ag = issues(r, "agreement")
    assert len(ag) == 2
    assert {i["detail"].split(" ")[0] for i in ag} == {"Katzen", "Ich"}
    grammar = {p["panel"]: p["mentioned"] for p in r["storyGrammar"]}
    assert grammar == {"p1": True, "p2": True, "p3": True, "p4": False}


def test_weil_with_verb_second_is_not_flagged(nlp):
    r = analyze(nlp, "Die Katze ist traurig, weil sie kommt nicht hoch.", PANELS)
    assert issues(r, "verb_final") == []


def test_endpoint_without_models(monkeypatch, nlp):
    from fastapi.testclient import TestClient

    import main

    monkeypatch.setitem(main.MODELS, "spacy", nlp)
    client = TestClient(main.app)
    res = client.post("/story/analyze", json={"transcript": B, "panels": PANELS})
    assert res.status_code == 200
    assert res.json()["experimental"] is True
    assert client.post("/story/analyze", json={"transcript": "  ", "panels": []}).status_code == 400


def test_pronoun_surface_agreement(nlp):
    flagged = lambda t: len(issues(analyze(nlp, t, PANELS), "agreement"))
    assert flagged("Ich klettert hoch.") == 1
    assert flagged("Ich klettere hoch.") == 0
    assert flagged("Du kletterst hoch.") == 0
    assert flagged("Wir spielt mit dem Ball.") == 1
    assert flagged("Ich bin froh.") == 0
    assert flagged("Ich kann klettern.") == 0
