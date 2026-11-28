from fastapi.testclient import TestClient

import main


def client():
    return TestClient(main.app)


def test_health_without_models():
    r = client().get("/health")
    assert r.status_code == 200
    assert r.json()["ok"] is True


class FakeRecognizer:
    def __init__(self, out):
        self.out = out

    def recognize(self, path, lang):
        return self.out


def _wav_bytes():
    import io, wave
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000)
        import math, struct
        w.writeframes(b"".join(struct.pack("<h", int(8000 * math.sin(i / 10))) for i in range(16000)))
    return buf.getvalue()


def test_nwr_with_fake_recognizer(monkeypatch):
    monkeypatch.setitem(main.MODELS, "allosaurus", FakeRecognizer("tʰ ɪ k ɑ"))
    r = client().post("/nwr", files={"audio": ("clip.wav", _wav_bytes(), "audio/wav")}, data={"target": "t i k u"})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["recognized"] == ["t", "i", "k", "a"]
    assert body["recognizedRaw"] == ["tʰ", "ɪ", "k", "ɑ"]
    assert body["ppc"] == 0.75 and body["suggestedCorrect"] is False
    assert "audio" not in body


def test_nwr_unreadable_audio_is_422(monkeypatch):
    monkeypatch.setitem(main.MODELS, "allosaurus", FakeRecognizer("t i"))
    r = client().post("/nwr", files={"audio": ("clip.webm", b"not audio", "audio/webm")}, data={"target": "t i"})
    assert r.status_code == 422


def test_temp_files_deleted(monkeypatch, tmp_path):
    import tempfile
    monkeypatch.setattr(tempfile, "tempdir", str(tmp_path))
    monkeypatch.setitem(main.MODELS, "allosaurus", FakeRecognizer("t i k u"))
    client().post("/nwr", files={"audio": ("clip.wav", _wav_bytes(), "audio/wav")}, data={"target": "t i k u"})
    client().post("/nwr", files={"audio": ("clip.webm", b"junk", "audio/webm")}, data={"target": "t i k u"})
    assert list(tmp_path.iterdir()) == []
