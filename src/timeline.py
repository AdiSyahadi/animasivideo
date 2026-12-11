"""Build timeline.json, timeline.js, and vo.wav from script.json and vo/ takes."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from .config import MAX_DURATION_SEC, resolve_video_dir, run_ffmpeg
from .markup import parse

_VOWEL_GROUP_RE = re.compile(r"[aeiouy]+", re.IGNORECASE)
_PUNCT_END_RE = re.compile(r"[.,!?…]$")


def _guess_tokens(src: str) -> list[dict[str, Any]]:
    """Estimate word timings (~170 wpm Indonesian) before real TTS is generated."""
    t = 0.0
    out: list[dict[str, Any]] = []
    for tok in parse(src):
        words = tok.said.split()
        syl = sum(max(1, len(_VOWEL_GROUP_RE.findall(w))) for w in words)
        t0 = t
        t1 = t0 + 0.07 * len(words) + 0.11 * syl
        t = t1 + (0.18 if _PUNCT_END_RE.search(tok.said) else 0.04)
        out.append({**tok.to_dict(), "t0": round(t0, 3), "t1": round(t1, 3)})
    return out


def build_timeline(video_dir: str | Path, fake: bool = False) -> dict[str, Any]:
    """Assemble section timings into timeline.json, timeline.js, and vo.wav."""
    vdir = resolve_video_dir(video_dir)
    script = json.loads((vdir / "script.json").read_text(encoding="utf-8"))
    takes: dict[str, str] = script["TAKES"]
    gap: dict[str, float] = script.get("GAP", {})
    lead = float(script.get("LEAD", 0.12))
    hold = float(script.get("HOLD", 2.0))

    ids = list(takes.keys())
    if not ids or ids[-1] != "cta":
        raise ValueError("script.json: the last key in TAKES must be 'cta'")

    t = lead
    sections: list[dict[str, Any]] = []
    inputs: list[str] = []
    fc: list[str] = []

    for i, sid in enumerate(ids):
        if i > 0:
            t += float(gap.get(sid, 0.28))

        if fake:
            tok_list = _guess_tokens(takes[sid])
        else:
            vo_json = vdir / "vo" / f"{sid}.json"
            vo_mp3 = vdir / "vo" / f"{sid}.mp3"
            if not vo_json.exists() or not vo_mp3.exists():
                raise FileNotFoundError(
                    f"Missing {vo_json.name}/{vo_mp3.name}. Run 'python main.py vo --dir {video_dir}' first (or use --fake)."
                )
            tok_list = json.loads(vo_json.read_text(encoding="utf-8"))["tokens"]
            inputs.extend(["-i", str(vo_mp3)])

        start = round(t, 3)
        speech_end = float(tok_list[-1]["t1"]) if tok_list else 0.3
        timed_tokens = [
            {**k, "t0": round(start + float(k["t0"]), 3), "t1": round(start + float(k["t1"]), 3)}
            for k in tok_list
        ]
        sections.append(
            {
                "id": sid,
                "start": start,
                "end": round(start + speech_end, 3),
                "tokens": timed_tokens,
            }
        )
        ms = round(start * 1000)
        fc.append(
            f"[{i}:a]atrim=0:{speech_end + 0.12:.3f},"
            f"afade=t=out:st={max(0.0, speech_end + 0.02):.3f}:d=0.1,"
            f"adelay={ms}|{ms}[a{i}]"
        )
        t = start + speech_end

    total = round(t + hold, 3)
    for i, sec in enumerate(sections):
        sec["until"] = sections[i + 1]["start"] if i + 1 < len(sections) else total

    tl: dict[str, Any] = {"total": total, "sections": sections}
    if "CHARACTER" in script:
        tl["character"] = script["CHARACTER"]
    (vdir / "timeline.json").write_text(json.dumps(tl, indent=1, ensure_ascii=False), encoding="utf-8")
    (vdir / "timeline.js").write_text(
        f"window.TL = {json.dumps(tl, separators=(',', ':'), ensure_ascii=False)};",
        encoding="utf-8",
    )

    vo_wav = vdir / "vo.wav"
    if fake:
        run_ffmpeg(["-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", str(total), str(vo_wav)])
    else:
        mix_inputs = "".join(f"[a{i}]" for i in range(len(ids)))
        fc.append(f"{mix_inputs}amix=inputs={len(ids)}:normalize=0,apad=whole_dur={total},atrim=0:{total}[vo]")
        run_ffmpeg([*inputs, "-filter_complex", ";".join(fc), "-map", "[vo]", "-ar", "48000", "-ac", "1", str(vo_wav)])

    word_count = sum(len(tok["said"].split()) for sec in sections for tok in sec["tokens"])
    wpm = (word_count / max(0.1, t - lead)) * 60.0
    mode = "FAKE" if fake else "REAL"
    print(f"[{mode}] timeline: total {total:.2f}s | {word_count} words | {wpm:.0f} wpm")
    if total > MAX_DURATION_SEC:
        print(f"WARNING: duration {total:.2f}s exceeds {MAX_DURATION_SEC}s TikTok limit!")
    return tl
