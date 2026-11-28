"""Benchmark the NWR recogniser variants on test recordings (offline; nothing leaves the laptop).

Each file in the input folder is one speaker: the 9 nonwords nwr0..nwr8 in order, twice, ~1.5 s
pauses, then 6 deliberately wrong ones (tika nibo bulita makuri kubatitu nimasuka).

    .venv/bin/python bench_nwr.py [../../tmp/nwr-tests] [--variants A,B3,B4,B5,C,D] [--export-best]

--export-best writes the best take per item from speaker 1 (first file by name) to
public/audio/stimuli/nwr/{id}.mp3, trimmed and loudness-normalised.
Segments are kept in <input>/segments/ for listening.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
from collections import defaultdict
from pathlib import Path

os.environ.setdefault("HF_HUB_OFFLINE", "1")

from nwr import Wav2VecPhones, run_variant  # noqa: E402
from phones import merge_voicing_default  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
ITEMS = {x["id"]: x for x in json.load(open(ROOT / "content" / "items.json"))["nwr"]}
NWR_IDS = [f"nwr{i}" for i in range(9)]
# Wrong production -> the item it is a wrong version of (scored against that item's target).
WRONG = [("tika", "nwr1"), ("nibo", "nwr2"), ("bulita", "nwr3"), ("makuri", "nwr5"), ("kubatitu", "nwr8"), ("nimasuka", "nwr7")]
LABELS = [(i, "correct", ITEMS[i]["text"], 1) for i in NWR_IDS] + [(i, "correct", ITEMS[i]["text"], 2) for i in NWR_IDS] + [(i, "wrong", w, 1) for w, i in WRONG]
AUDIO_EXT = {".wav", ".mp3", ".m4a", ".aiff", ".aif", ".webm", ".mp4", ".ogg", ".flac", ".caf"}


def to_wav(src: Path, dst: Path) -> None:
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-ac", "1", "-ar", "16000", "-sample_fmt", "s16", str(dst)], check=True)


def duration(path: Path) -> float:
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)]).strip())


def speech_spans(wav: Path, noise_db: int, min_sil: float) -> list[tuple[float, float]]:
    out = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(wav), "-af", f"silencedetect=n={noise_db}dB:d={min_sil}", "-f", "null", "-"], capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", out)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", out)]
    total = duration(wav)
    spans, cur = [], 0.0
    for s, e in zip(starts, ends + [total] * (len(starts) - len(ends))):
        if s - cur > 0.15:
            spans.append((cur, s))
        cur = e
    if total - cur > 0.15:
        spans.append((cur, total))
    return [(a, b) for a, b in spans if b - a >= 0.2]  # clicks and breaths are shorter


def split(wav: Path, expected: int) -> tuple[list[tuple[float, float]], str]:
    """Try a few silence settings and take the first that yields the expected count."""
    tried = []
    for noise in (-35, -30, -40, -45, -25):
        for min_sil in (0.6, 0.8, 0.5, 1.0, 0.4):
            spans = speech_spans(wav, noise, min_sil)
            tried.append((abs(len(spans) - expected), spans, f"{noise} dB / {min_sil}s"))
            if len(spans) == expected:
                return spans, f"{noise} dB / {min_sil}s"
    best = min(tried, key=lambda t: t[0])
    return best[1], best[2]


def cut(wav: Path, a: float, b: float, dst: Path) -> None:
    a = max(0.0, a - 0.12)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-to", f"{b + 0.12:.3f}", "-i", str(wav), "-ac", "1", "-ar", "16000", "-sample_fmt", "s16", str(dst)], check=True)


def export_mp3(seg: Path, dst: Path) -> None:
    """Same processing as scripts/record-nwr.sh: trim, loudness-normalise, 150 ms lead-in."""
    af = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.1,areverse,asetpts=N/SR/TB,loudnorm=I=-18:TP=-2,aresample=44100,adelay=150"
    subprocess.run(["ffmpeg", "-v", "fatal", "-y", "-i", str(seg), "-af", af, "-ac", "1", "-ar", "44100", "-b:a", "128k", str(dst)], check=True)


def parse_variants(spec: str) -> list[tuple[str, str, int, bool]]:
    """'B4+' -> (name, base, k, diphthongs). Every variant is run plain and with the uə map."""
    out = []
    for v in spec.split(","):
        v = v.strip().upper()
        base, k = v[0], int(v[1:] or 3) if v[0] == "B" else 3
        for dip in (False, True):
            out.append((f"{v}{'+uə' if dip else ''}", base, k, dip))
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("folder", nargs="?", default=str(ROOT / "tmp" / "nwr-tests"))
    ap.add_argument("--variants", default="A,B3,B4,B5,C,D")
    ap.add_argument("--export-best", action="store_true")
    ap.add_argument("--quiet", action="store_true", help="summary only")
    args = ap.parse_args()

    folder = Path(args.folder)
    files = sorted(p for p in folder.iterdir() if p.suffix.lower() in AUDIO_EXT) if folder.exists() else []
    if not files:
        print(f"no recordings in {folder}")
        return 1
    variants = parse_variants(args.variants)
    merge = merge_voicing_default()

    from allosaurus.app import read_recognizer

    models: dict = {"allosaurus": read_recognizer()}
    if any(b == "D" for _, b, _, _ in variants):
        t0 = time.perf_counter()
        try:
            models["wav2vec2"] = Wav2VecPhones()
            print(f"wav2vec2 loaded in {time.perf_counter() - t0:.1f}s")
        except Exception as e:  # D is optional
            print(f"wav2vec2 unavailable ({e}); skipping variant D")
            variants = [v for v in variants if v[1] != "D"]

    segdir = folder / "segments"
    segdir.mkdir(exist_ok=True)
    # stats[variant] = counters; per_item[variant][item] = [hits, n] for correct productions
    stats = {v[0]: {"cc": 0, "cn": 0, "wi": 0, "wn": 0, "ms": 0.0, "runs": 0} for v in variants}
    per_item = {v[0]: defaultdict(lambda: [0, 0, 0.0]) for v in variants}
    best_take: dict[str, tuple[float, Path]] = {}

    for si, f in enumerate(files, 1):
        speaker = f"S{si} ({f.stem})"
        wav = segdir / f"{f.stem}.full.wav"
        to_wav(f, wav)
        spans, how = split(wav, len(LABELS))
        if len(spans) != len(LABELS):
            print(f"\n⚠ {speaker}: found {len(spans)} segments, expected {len(LABELS)} (best silence setting {how}). Labels are assigned in order; check {segdir}.")
        else:
            print(f"\n{speaker}: {len(spans)} segments ({how})")
        for n, ((a, b), (item, kind, said, take)) in enumerate(zip(spans, LABELS)):
            seg = segdir / f"{f.stem}.{n:02d}.{item}.{said}.{kind}{take}.wav"
            cut(wav, a, b, seg)
            target = ITEMS[item]["phones"]
            cells = []
            for name, base, k, dip in variants:
                t0 = time.perf_counter()
                r = run_variant(base, models, str(seg), target, merge, dip, k)
                dt = (time.perf_counter() - t0) * 1000
                s = stats[name]
                s["ms"] += dt
                s["runs"] += 1
                ok = r["suggestedCorrect"] if kind == "correct" else not r["suggestedCorrect"]
                if kind == "correct":
                    s["cn"] += 1
                    s["cc"] += r["suggestedCorrect"]
                    per_item[name][item][0] += r["suggestedCorrect"]
                    per_item[name][item][1] += 1
                    per_item[name][item][2] += r["ppc"]
                else:
                    s["wn"] += 1
                    s["wi"] += not r["suggestedCorrect"]
                cells.append((name, r, ok, dt))
            # "Best take" for export: highest D (else A) ppc among speaker 1's correct takes.
            if si == 1 and kind == "correct":
                ref = next((c[1] for c in cells if c[0] == "D"), cells[0][1])
                if item not in best_take or ref["ppc"] > best_take[item][0]:
                    best_take[item] = (ref["ppc"], seg)
            if not args.quiet:
                print(f"  {item} {kind:7s} said '{said}' ({b - a:.2f}s)")
                for name, r, ok, dt in cells:
                    print(f"     {name:8s} [{' '.join(r['recognized'])}] ppc {r['ppc']:.2f} → {'correct' if r['suggestedCorrect'] else 'incorrect'} {'✓' if ok else '✗ WRONG'}  {dt:.0f} ms")

    print("\n=== Summary (expected: correct productions → 'correct', wrong productions → 'incorrect') ===")
    print(f"  {'variant':9s} {'correct→correct':>16s} {'wrong→incorrect':>16s} {'ms/clip':>8s}")
    ranked = []
    for name, *_ in variants:
        s = stats[name]
        cc = 100 * s["cc"] / s["cn"] if s["cn"] else 0
        wi = 100 * s["wi"] / s["wn"] if s["wn"] else 0
        ms = s["ms"] / s["runs"] if s["runs"] else 0
        ranked.append((name, cc, wi, ms))
        print(f"  {name:9s} {cc:6.1f}% ({s['cc']}/{s['cn']}) {wi:6.1f}% ({s['wi']}/{s['wn']}) {ms:7.0f}")
    ok = [r for r in ranked if r[1] >= 90]
    if ok:
        # Ties go to the smaller change (no uə map), then speed.
        pick = max(ok, key=lambda r: (r[2], r[1], not r[0].endswith("+uə"), -r[3]))
        print(f"\nRecommendation: {pick[0]} ({pick[1]:.0f}% correct→correct, {pick[2]:.0f}% wrong→incorrect, {pick[3]:.0f} ms/clip)")
        items = sorted(per_item[pick[0]].items(), key=lambda kv: (-kv[1][0] / max(1, kv[1][1]), -kv[1][2] / max(1, kv[1][1]), kv[0]))
        print("Per-item reliability under it (correct productions suggested correct):")
        for item, (h, n, ppc_sum) in items:
            print(f"  {item} {ITEMS[item]['text']:9s} {h}/{n}  mean ppc {ppc_sum / max(1, n):.2f}")
        live = [i for i, _ in items if i != "nwr0"][:3]
        names = ", ".join(f"{i} {ITEMS[i]['text']}" for i in live)
        print(f"Most reliable for the live try-out (practice item nwr0 excluded): {names}")
    else:
        print("\nNo variant reaches 90% correct→correct.")

    if args.export_best and best_take:
        out = ROOT / "public" / "audio" / "stimuli" / "nwr"
        out.mkdir(parents=True, exist_ok=True)
        for item in NWR_IDS:
            if item in best_take:
                export_mp3(best_take[item][1], out / f"{item}.mp3")
        print(f"\nExported speaker 1's best take per item to {out} ({len(best_take)}/9). Run pnpm build afterwards.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
