from sentence import normalize_text, score_sentence


def test_normalize():
    assert normalize_text("Der Junge  spielt, im Garten!") == ["der", "junge", "spielt", "im", "garten"]
    assert normalize_text("Ich weiß, dass …") == ["ich", "weiß", "dass"]


def test_exact_is_2():
    r = score_sentence("Der Junge spielt im Garten.", "der junge spielt im garten")
    assert r["errors"] == 0 and r["suggestedScore"] == 2


def test_small_errors_is_1():
    r = score_sentence("Wo hat der Hund den Ball versteckt?", "wo hat der hund ball versteckt")
    assert r["errors"] == 1 and r["suggestedScore"] == 1
    assert [w for w in r["words"] if w["op"] == "del"] == [{"op": "del", "target": "den"}]


def test_three_errors_is_1():
    r = score_sentence("Der Ball wird von dem Mädchen geworfen.", "der ball wird von mädchen werfen")
    assert r["errors"] == 2 and r["suggestedScore"] == 1


def test_four_errors_is_0():
    r = score_sentence("Der Ball wird von dem Mädchen geworfen.", "ball mädchen")
    assert r["errors"] >= 4 and r["suggestedScore"] == 0


def test_empty_transcript_is_0():
    r = score_sentence("Das ist ein Hund.", "")
    assert r["suggestedScore"] == 0 and r["errors"] == 4


def test_heard_field_naming():
    r = score_sentence("Das ist ein Hund.", "das ist eine hund")
    sub = [w for w in r["words"] if w["op"] == "sub"][0]
    assert sub == {"op": "sub", "target": "ein", "heard": "eine"}
