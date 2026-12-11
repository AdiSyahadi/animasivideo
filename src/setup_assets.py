"""Setup checks, font downloads, and synthesized audio assets."""

from __future__ import annotations

import shutil
import urllib.request
from pathlib import Path

from .bed import generate_bed
from .config import FONTS_DIR, MUSIC_DIR, SFX_DIR, find_browser
from .sfx import generate_all

FONTS: dict[str, str] = {
    "InterTight.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/intertight/InterTight%5Bwght%5D.ttf",
    "InstrumentSerif-Italic.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/instrumentserif/InstrumentSerif-Italic.ttf",
    "IBMPlexMono-Bold.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexmono/IBMPlexMono-Bold.ttf",
}


def run_setup(force_audio: bool = False) -> None:
    """Verify environment binaries, download fonts, and build SFX & music bed."""
    for tool in ("ffmpeg", "ffprobe"):
        ok = shutil.which(tool) is not None
        print("OK" if ok else "MISSING", f"{tool} on PATH")

    browser = find_browser()
    print("OK" if browser else "MISSING", f"Chrome/Edge: {browser or 'not found (set CHROME env var)'}")

    FONTS_DIR.mkdir(parents=True, exist_ok=True)
    for name, url in FONTS.items():
        target = FONTS_DIR / name
        if target.exists():
            print("OK", f"web/fonts/{name}")
            continue
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=30) as resp:
                target.write_bytes(resp.read())
            print("OK", f"web/fonts/{name} downloaded")
        except Exception as exc:
            print("FAIL", f"web/fonts/{name}: {exc}")

    made, total = generate_all(SFX_DIR, force=force_audio)
    print(f"OK web/sfx: {made} generated, {total - made} existing ({total} total)")

    bed_path = generate_bed(MUSIC_DIR / "bed.wav", force=force_audio)
    print(f"OK {bed_path.relative_to(bed_path.parent.parent.parent)}")
