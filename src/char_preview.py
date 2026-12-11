"""Render a side-by-side comparison sheet (char-preview.jpg) of all character options."""

from __future__ import annotations

import asyncio
import json
import math
import os
import shutil
import time
from pathlib import Path
from typing import Any

from .config import ROOT_DIR, WEB_DIR
from .renderer import _CDPClient, _LocalServer, _launch_chrome

PRESETS: list[dict[str, Any]] = [
    {
        "label": "1. Comma Hair + Jersey Biru",
        "shades": "off",
        "pose": "thumb",
        "cfg": {"skin": "ivory", "face": "genz", "hair": "comma", "outfit": "persib", "emblem": "kujang"},
    },
    {
        "label": "2. Messy Wolf-Cut + Jersey",
        "shades": "off",
        "pose": "present",
        "cfg": {"skin": "ivory", "face": "genz", "hair": "wolfcut", "outfit": "persib", "emblem": "kujang"},
    },
    {
        "label": "3. Pixar Swept + Jersey Biru",
        "shades": "off",
        "pose": "wave",
        "cfg": {"skin": "ivory", "face": "genz", "hair": "pixar_swept", "outfit": "persib", "emblem": "kujang"},
    },
    {
        "label": "Outfit: Ramadhan (Koko)",
        "shades": "off",
        "pose": "chest",
        "cfg": {"skin": "ivory", "face": "genz", "hair": "comma", "outfit": "ramadhan", "emblem": "none"},
    },
    {
        "label": "Outfit: Hoodie Wibu",
        "shades": "off",
        "pose": "hips",
        "cfg": {"skin": "ivory", "face": "genz", "hair": "wolfcut", "outfit": "hoodie", "emblem": "none"},
    },
    {
        "label": "3. Pixar Swept + Kacamata",
        "shades": "on",
        "pose": "open",
        "cfg": {"skin": "ivory", "face": "genz", "hair": "pixar_swept", "outfit": "persib", "emblem": "kujang"},
    },
]


def _make_preview_files(vdir: Path, preset: dict[str, Any]) -> None:
    tl = {
        "total": 2.0,
        "character": preset["cfg"],
        "sections": [
            {
                "id": "s0",
                "start": 0.1,
                "end": 1.5,
                "until": 2.0,
                "tokens": [{"d": preset["label"], "said": preset["label"], "key": True, "icon": None, "br": True, "t0": 0.1, "t1": 1.5}],
            }
        ],
    }
    (vdir / "timeline.js").write_text(f"window.TL = {json.dumps(tl)};", encoding="utf-8")
    shades_mode = preset["shades"]
    pose_name = preset["pose"]
    scenes_js = f"""
window.VIDEO = E => {{
  const {{ chibi, chapter, ghost }} = E;
  E.title = 'Character Preview';
  chapter(1, 'PREVIEW KARAKTER', -1);
  ghost('AKANG', 0, 2.5);
  E.hideCaptions(-1, 99);
  chibi.shades(-9, '{shades_mode}').eyes(-9, 'open').pose(-9, '{pose_name}').at(-9, 540, 1520, 1.45, 0, {{ walk: false }});
}};
"""
    (vdir / "scenes.js").write_text(scenes_js, encoding="utf-8")


async def _render_preview_async(out_path: Path) -> None:
    tmp_root = ROOT_DIR / ".char_preview_tmp"
    tmp_root.mkdir(parents=True, exist_ok=True)
    bust = str(int(time.time()))

    with _LocalServer(ROOT_DIR) as srv:
        proc, udd, ws_url = _launch_chrome(port=9652)
        cdp = _CDPClient(ws_url)
        try:
            await cdp.connect()
            shots: list[tuple[str, str]] = []
            for idx, preset in enumerate(PRESETS):
                vdir = tmp_root / f"p{idx}"
                vdir.mkdir(parents=True, exist_ok=True)
                _make_preview_files(vdir, preset)
                rel_dir = os.path.relpath(vdir, WEB_DIR).replace("\\", "/")
                url = f"http://127.0.0.1:{srv.port}/web/edit.html?dir={rel_dir}&v={bust}_{idx}"
                await cdp.goto(url)
                await cdp.wait_for("Boolean(window.ready && window.setT)", timeout=15.0)
                await cdp.eval("window.ready")
                await cdp.eval("window.setT(0.5)")
                img_name = f"p{idx}.jpg"
                await cdp.shot(tmp_root / img_name, quality=92)
                shots.append((img_name, preset["label"]))

            cols = 3
            rows = math.ceil(len(shots) / cols)
            cw, ch = 420, 746
            cards = "".join(
                f'<div style="position:relative;width:{cw}px;height:{ch}px;overflow:hidden;border-radius:12px">'
                f'<img src="{img}" style="width:100%;height:100%;object-fit:cover">'
                f'<div style="position:absolute;left:12px;top:12px;background:rgba(11,7,5,0.88);color:#fff;'
                f'border:1.5px solid #3b82f6;border-radius:8px;font:700 18px Consolas,monospace;padding:6px 12px">{lbl}</div>'
                f"</div>"
                for img, lbl in shots
            )
            html = (
                f'<html><body style="margin:0;background:#0b0705;display:grid;'
                f'grid-template-columns:repeat({cols},{cw}px);gap:12px;padding:12px">{cards}</body></html>'
            )
            sheet_html = tmp_root / "_sheet.html"
            sheet_html.write_text(html, encoding="utf-8")
            sw = cols * (cw + 12) + 12
            sh = rows * (ch + 12) + 12
            await cdp.set_viewport(sw, sh)
            rel_sheet = os.path.relpath(sheet_html, ROOT_DIR).replace("\\", "/")
            await cdp.goto(f"http://127.0.0.1:{srv.port}/{rel_sheet}")
            await asyncio.sleep(0.5)
            await cdp.shot(out_path, quality=90)
            print(f"Character preview saved -> {out_path}")
        finally:
            await cdp.close()
            proc.kill()
            shutil.rmtree(udd, ignore_errors=True)
            shutil.rmtree(tmp_root, ignore_errors=True)


def render_char_preview(out_path: Path | None = None) -> Path:
    """Generate char-preview.jpg comparing all hair & outfit presets."""
    target = out_path or (ROOT_DIR / "char-preview.jpg")
    asyncio.run(_render_preview_async(target))
    return target
