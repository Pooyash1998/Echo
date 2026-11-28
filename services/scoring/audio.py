"""Decode uploads to 16 kHz mono WAV in a temp file. Audio is never persisted."""

from __future__ import annotations

import os
import subprocess
import tempfile
from contextlib import contextmanager
from typing import Iterator

from pydub import AudioSegment
from pydub.silence import detect_leading_silence

SILENCE_DBFS = -40.0


class UnreadableAudio(Exception):
    pass


def _trim(seg: AudioSegment) -> AudioSegment:
    start = detect_leading_silence(seg, silence_threshold=SILENCE_DBFS)
    end = detect_leading_silence(seg.reverse(), silence_threshold=SILENCE_DBFS)
    trimmed = seg[start : len(seg) - end]
    # Keep a little context; an over-trimmed clip makes the recogniser drop edge phones.
    return trimmed if len(trimmed) > 200 else seg


@contextmanager
def decoded_wav(data: bytes, suffix: str, trim: bool = True) -> Iterator[str]:
    """Yield a path to a temporary 16 kHz mono WAV; every temp file is removed in finally."""
    src = tempfile.NamedTemporaryFile(suffix=suffix or ".bin", delete=False)
    wav_path = src.name + ".wav"
    try:
        src.write(data)
        src.close()
        proc = subprocess.run(
            ["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-i", src.name, "-ac", "1", "-ar", "16000", wav_path],
            capture_output=True,
        )
        if proc.returncode != 0 or not os.path.exists(wav_path):
            raise UnreadableAudio("ffmpeg could not decode upload")
        if trim:
            seg = AudioSegment.from_wav(wav_path)
            if len(seg) == 0:
                raise UnreadableAudio("empty audio")
            _trim(seg).export(wav_path, format="wav")
        yield wav_path
    finally:
        for p in (src.name, wav_path):
            try:
                os.remove(p)
            except FileNotFoundError:
                pass
