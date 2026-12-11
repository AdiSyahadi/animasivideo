"""Project-wide configuration, paths, and helper utilities."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT_DIR / "web"
FONTS_DIR = WEB_DIR / "fonts"
SFX_DIR = WEB_DIR / "sfx"
MUSIC_DIR = WEB_DIR / "music"
VIDEOS_DIR = ROOT_DIR / "videos"

WIDTH = 1080
HEIGHT = 1920
FPS = 30
SAMPLE_RATE = 48000
MAX_DURATION_SEC = 60.0
MAX_SIZE_MB = 60.0

DEFAULT_EDGE_VOICE = "id-ID-ArdiNeural"
DEFAULT_EDGE_RATE = "+10%"
DEFAULT_ELEVENLABS_VOICE = "TtRFBnwQdH1k01vR0hMz"

CHROME_CANDIDATES = [
    os.environ.get("CHROME", ""),
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/microsoft-edge",
]


def find_browser() -> str | None:
    """Return path to Chrome/Edge executable if available."""
    for candidate in CHROME_CANDIDATES:
        if candidate and Path(candidate).exists():
            return candidate
    return None


def find_binary(name: str) -> str:
    """Locate required CLI binary on PATH."""
    found = shutil.which(name)
    if not found:
        raise FileNotFoundError(f"Required binary '{name}' not found on PATH.")
    return found


def resolve_video_dir(video_dir: str | Path) -> Path:
    """Resolve a video directory relative to CWD or project root."""
    p = Path(video_dir)
    if p.exists():
        return p.resolve()
    alt = ROOT_DIR / video_dir
    if alt.exists():
        return alt.resolve()
    raise FileNotFoundError(f"Video directory not found: {video_dir}")


def run_ffmpeg(args: list[str], capture: bool = False) -> subprocess.CompletedProcess[str]:
    """Run ffmpeg with standard flags."""
    ff = find_binary("ffmpeg")
    cmd = [ff, "-y", "-hide_banner", "-loglevel", "error", *args]
    return subprocess.run(
        cmd,
        check=True,
        text=True,
        capture_output=capture,
        encoding="utf-8",
        errors="replace",
    )


def probe_media(path: Path) -> dict[str, Any]:
    """Run ffprobe and return parsed JSON metadata."""
    fp = find_binary("ffprobe")
    res = subprocess.run(
        [fp, "-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", str(path)],
        check=True,
        text=True,
        capture_output=True,
        encoding="utf-8",
        errors="replace",
    )
    return json.loads(res.stdout)


def measure_loudness(path: Path) -> dict[str, float]:
    """Measure integrated loudness (LUFS), true peak (dBTP), and LRA via ffmpeg loudnorm."""
    ff = find_binary("ffmpeg")
    res = subprocess.run(
        [ff, "-hide_banner", "-i", str(path), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
        check=False,
        text=True,
        capture_output=True,
        encoding="utf-8",
        errors="replace",
    )
    stderr = res.stderr or ""
    start = stderr.rfind("{")
    end = stderr.rfind("}") + 1
    if start == -1 or end <= start:
        raise RuntimeError(f"Could not parse loudnorm output for {path}:\n{stderr[-500:]}")
    data = json.loads(stderr[start:end])
    return {
        "I": float(data["input_i"]),
        "TP": float(data["input_tp"]),
        "LRA": float(data["input_lra"]),
        "thresh": float(data["input_thresh"]),
        "offset": float(data["target_offset"]),
    }
