"""Encode rendered frames + mix.wav into TikTok-ready H.264/AAC MP4 + cover.jpg."""

from __future__ import annotations

import json
import re
import shutil
import subprocess
from pathlib import Path

from .config import (
    FPS,
    HEIGHT,
    MAX_DURATION_SEC,
    MAX_SIZE_MB,
    WIDTH,
    find_binary,
    measure_loudness,
    probe_media,
    resolve_video_dir,
    run_ffmpeg,
)


def encode_video(video_dir: str | Path, out_name: str = "video.mp4", t_to: float | None = None) -> Path:
    """Encode <video>/frames/ and <video>/mix.wav into MP4 and verify TikTok specs."""
    vdir = resolve_video_dir(video_dir)
    mix_wav = vdir / "mix.wav"
    cues_json = vdir / "cues.json"
    if not mix_wav.exists():
        raise FileNotFoundError("Missing mix.wav. Run 'mix' first.")
    if not cues_json.exists():
        raise FileNotFoundError("Missing cues.json. Run 'render' first.")

    cues = json.loads(cues_json.read_text(encoding="utf-8"))
    dur = min(t_to, float(cues["total"])) if t_to is not None else float(cues["total"])
    n_frames = round(dur * FPS)
    frames_dir = vdir / "frames"

    missing = [i for i in range(n_frames) if not (frames_dir / f"f{i:05d}.jpg").exists()]
    if missing:
        raise FileNotFoundError(f"{len(missing)} frame(s) missing (first: f{missing[0]:05d}.jpg). Run 'render' first.")

    out_path = vdir / out_name
    run_ffmpeg(
        [
            "-framerate",
            str(FPS),
            "-i",
            str(frames_dir / "f%05d.jpg"),
            "-i",
            str(mix_wav),
            "-t",
            f"{dur:.3f}",
            "-vf",
            f"scale={WIDTH}:{HEIGHT}:flags=lanczos:in_range=pc:out_range=tv,format=yuv420p",
            "-color_range",
            "tv",
            "-c:v",
            "libx264",
            "-preset",
            "slow",
            "-profile:v",
            "high",
            "-pix_fmt",
            "yuv420p",
            "-r",
            str(FPS),
            "-crf",
            "20",
            "-maxrate",
            "10M",
            "-bufsize",
            "20M",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-ar",
            "48000",
            "-movflags",
            "+faststart",
            str(out_path),
        ]
    )

    if t_to is None:
        cover_idx = min(n_frames - 1, round(float(cues.get("coverAt", 0.0)) * FPS))
        shutil.copy2(frames_dir / f"f{cover_idx:05d}.jpg", vdir / "cover.jpg")
        print(f"cover.jpg -> frame {cover_idx} ({cover_idx / FPS:.2f}s)")

    info = probe_media(out_path)
    v_stream = next(s for s in info["streams"] if s["codec_type"] == "video")
    a_stream = next(s for s in info["streams"] if s["codec_type"] == "audio")
    size_mb = float(info["format"]["size"]) / 1048576.0
    secs = float(info["format"]["duration"])
    loud = measure_loudness(out_path)

    ff = find_binary("ffmpeg")
    sig = subprocess.run(
        [ff, "-hide_banner", "-i", str(frames_dir / "f00000.jpg"), "-vf", "signalstats,metadata=print", "-f", "null", "-"],
        check=False,
        text=True,
        capture_output=True,
        encoding="utf-8",
        errors="replace",
    )
    y_match = re.search(r"YAVG=([\d.]+)", sig.stderr or "")
    y0 = float(y_match.group(1)) if y_match else None

    print(
        f"{out_path.name} | {secs:.2f}s | {size_mb:.1f} MB | "
        f"{v_stream['codec_name']} {v_stream.get('profile')} {v_stream['width']}x{v_stream['height']} | "
        f"{a_stream['codec_name']} {a_stream['sample_rate']}Hz | {loud['I']:.1f} LUFS / {loud['TP']:.1f} dBTP"
    )

    problems: list[str] = []
    if size_mb > MAX_SIZE_MB:
        problems.append(f"size {size_mb:.1f} MB > {MAX_SIZE_MB} MB")
    if secs > MAX_DURATION_SEC + 0.5:
        problems.append(f"duration {secs:.2f}s > {MAX_DURATION_SEC}s")
    if v_stream["width"] != WIDTH or v_stream["height"] != HEIGHT or v_stream["pix_fmt"] != "yuv420p":
        problems.append("invalid video dimensions or pixel format")
    if t_to is None and (abs(loud["I"] + 14.0) > 0.7 or loud["TP"] > -1.0):
        problems.append("loudness off -14 LUFS / -1 dBTP")
    if y0 is not None and y0 < 20.0:
        problems.append("frame 0 is nearly black")

    print("ENCODE OK" if not problems else "PROBLEMS: " + " | ".join(problems))
    return out_path
