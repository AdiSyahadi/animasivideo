"""Headless Chrome/Edge CDP renderer for Chibi stills, safe-zone scan, and full frames."""

from __future__ import annotations

import asyncio
import base64
import functools
import http.server
import json
import math
import os
import shutil
import socketserver
import subprocess
import tempfile
import threading
import time
import urllib.request
from pathlib import Path
from typing import Any

import websockets

from .config import FPS, HEIGHT, ROOT_DIR, WEB_DIR, WIDTH, find_browser, resolve_video_dir


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: Any) -> None:
        return


class _LocalServer:
    """Serve ROOT_DIR over localhost so Chrome loads modules and fonts cleanly."""

    def __init__(self, root: Path) -> None:
        handler = functools.partial(_QuietHandler, directory=str(root))
        self.httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
        self.port = self.httpd.server_address[1]
        self._thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)

    def __enter__(self) -> "_LocalServer":
        self._thread.start()
        return self

    def __exit__(self, *args: Any) -> None:
        self.httpd.shutdown()
        self.httpd.server_close()


class _CDPClient:
    """Minimal async Chrome DevTools Protocol client."""

    def __init__(self, ws_url: str) -> None:
        self.ws_url = ws_url
        self.ws: Any = None
        self._id = 0

    async def connect(self) -> None:
        self.ws = await websockets.connect(self.ws_url, max_size=64 * 1024 * 1024)
        await self.send("Runtime.enable")
        await self.send("Page.enable")
        await self.set_viewport(WIDTH, HEIGHT)

    async def close(self) -> None:
        if self.ws is not None:
            await self.ws.close()

    async def send(self, method: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
        self._id += 1
        req_id = self._id
        await self.ws.send(json.dumps({"id": req_id, "method": method, "params": params or {}}))
        while True:
            raw = await self.ws.recv()
            msg = json.loads(raw)
            if msg.get("id") == req_id:
                if "error" in msg:
                    raise RuntimeError(f"CDP {method}: {msg['error'].get('message', msg['error'])}")
                return msg.get("result", {})

    async def set_viewport(self, width: int, height: int) -> None:
        await self.send(
            "Emulation.setDeviceMetricsOverride",
            {"width": width, "height": height, "deviceScaleFactor": 1, "mobile": False},
        )

    async def eval(self, expression: str) -> Any:
        res = await self.send(
            "Runtime.evaluate",
            {"expression": expression, "returnByValue": True, "awaitPromise": True},
        )
        if "exceptionDetails" in res:
            exc = res["exceptionDetails"]
            desc = (exc.get("exception") or {}).get("description") or exc.get("text")
            raise RuntimeError(f"JS eval error: {desc}")
        return (res.get("result") or {}).get("value")

    async def goto(self, url: str) -> None:
        await self.send("Page.navigate", {"url": url})
        deadline = time.monotonic() + 15.0
        while time.monotonic() < deadline:
            try:
                if await self.eval('document.readyState === "complete"'):
                    return
            except Exception:
                pass
            await asyncio.sleep(0.1)
        raise TimeoutError(f"Timed out loading {url}")

    async def wait_for(self, expr: str, timeout: float = 15.0) -> None:
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            try:
                if await self.eval(expr):
                    return
            except Exception:
                pass
            await asyncio.sleep(0.1)
        raise TimeoutError(f"Timed out waiting for: {expr}")

    async def shot(self, out_file: Path, quality: int = 90) -> None:
        res = await self.send("Page.captureScreenshot", {"format": "jpeg", "quality": quality})
        out_file.parent.mkdir(parents=True, exist_ok=True)
        out_file.write_bytes(base64.b64decode(res["data"]))


def _launch_chrome(port: int = 9650) -> tuple[subprocess.Popen[bytes], Path, str]:
    chrome = find_browser()
    if not chrome:
        raise FileNotFoundError("Chrome or Edge not found. Set CHROME=<path> or install Chrome/Edge.")
    udd = Path(tempfile.mkdtemp(prefix="chibi-chrome-"))
    angle = "d3d11" if os.name == "nt" else "gl"
    proc = subprocess.Popen(
        [
            chrome,
            f"--remote-debugging-port={port}",
            f"--user-data-dir={udd}",
            "--headless=new",
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-extensions",
            "--disable-background-timer-throttling",
            "--disable-renderer-backgrounding",
            "--mute-audio",
            f"--window-size={WIDTH},{HEIGHT}",
            "--use-gl=angle",
            f"--use-angle={angle}",
            "--ignore-gpu-blocklist",
            "--enable-gpu",
            "about:blank",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    deadline = time.monotonic() + 15.0
    while time.monotonic() < deadline:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/json/list", timeout=1) as resp:
                pages = json.loads(resp.read().decode("utf-8"))
                for p in pages:
                    if p.get("type") == "page" and "webSocketDebuggerUrl" in p:
                        return proc, udd, p["webSocketDebuggerUrl"]
        except Exception:
            time.sleep(0.15)
    proc.kill()
    shutil.rmtree(udd, ignore_errors=True)
    raise RuntimeError(f"Chrome DevTools not reachable on port {port}")


async def _run_render_async(
    vdir: Path,
    mode: str,
    safe: bool,
    at: str,
    n_auto: int,
    step: float,
    t_from: float,
    t_to: float | None,
    sheet_path: str | None,
) -> None:
    rel_dir = os.path.relpath(vdir, WEB_DIR).replace("\\", "/")
    safe_q = "&safe=1" if safe else ""
    bust = str(int(time.time()))

    with _LocalServer(ROOT_DIR) as srv:
        proc, udd, ws_url = _launch_chrome()
        cdp = _CDPClient(ws_url)
        try:
            await cdp.connect()
            url = f"http://127.0.0.1:{srv.port}/web/edit.html?dir={rel_dir}{safe_q}&v={bust}"
            await cdp.goto(url)
            await cdp.wait_for("Boolean(window.ready && window.setT && window.META)", timeout=20.0)
            await cdp.eval("window.ready")

            meta = await cdp.eval("window.META")
            total = float(meta["total"])

            async def write_cues() -> None:
                cues = await cdp.eval("window.CUES")
                payload = {**meta, "sfx": cues}
                (vdir / "cues.json").write_text(json.dumps(payload, indent=1), encoding="utf-8")

            if mode == "cues":
                await write_cues()
                print(f"wrote {vdir / 'cues.json'}")
                return

            if mode == "stills":
                if at == "auto":
                    ats = [round(min(total - 0.05, total * (i + 0.5) / n_auto), 2) for i in range(n_auto)]
                elif at == "sections":
                    ats = [round((float(a) + float(b)) / 2.0, 2) for _, a, b in meta["sections"]]
                else:
                    ats = [float(x.strip()) for x in at.split(",") if x.strip()]

                stills_dir = vdir / "stills"
                stills_dir.mkdir(parents=True, exist_ok=True)
                report: list[tuple[float, list[dict[str, Any]]]] = []
                for t in ats:
                    await cdp.eval(f"window.setT({t})")
                    await cdp.shot(stills_dir / f"{t}.jpg", quality=90)
                    if safe:
                        bad = await cdp.eval("window.safeReport()")
                        report.append((t, bad))

                cols = min(4, max(1, len(ats)))
                rows = math.ceil(len(ats) / cols)
                cw, ch = 360, 640
                cards_html = "".join(
                    f'<div style="position:relative;width:{cw}px;height:{ch}px">'
                    f'<img src="{t}.jpg" style="width:100%;height:100%">'
                    f'<b style="position:absolute;left:6px;top:6px;background:#ff0;color:#000;font:700 20px Consolas;padding:2px 8px">{t}s</b>'
                    f"</div>"
                    for t in ats
                )
                sheet_html = (
                    f'<html><body style="margin:0;background:#111;display:grid;'
                    f'grid-template-columns:repeat({cols},{cw}px);gap:6px;padding:6px">{cards_html}</body></html>'
                )
                tmp_html = stills_dir / "_sheet.html"
                tmp_html.write_text(sheet_html, encoding="utf-8")
                sw = cols * (cw + 6) + 6
                sh = rows * (ch + 6) + 6
                await cdp.set_viewport(sw, sh)
                rel_sheet = os.path.relpath(tmp_html, ROOT_DIR).replace("\\", "/")
                await cdp.goto(f"http://127.0.0.1:{srv.port}/{rel_sheet}")
                await asyncio.sleep(0.6)
                out_sheet = Path(sheet_path) if sheet_path else (stills_dir / ("sheet-safe.jpg" if safe else "sheet.jpg"))
                await cdp.shot(out_sheet, quality=86)
                tmp_html.unlink(missing_ok=True)
                print(f"stills ({len(ats)}) -> {out_sheet}")
                if safe:
                    issues = sum(len(b) for _, b in report)
                    for t, bad in report:
                        if bad:
                            preview = " | ".join(f'"{b["text"]}" [{b["x0"]},{b["y0"]}-{b["x1"]},{b["y1"]}]' for b in bad[:4])
                            print(f"  {t}s: {len(bad)} outside safe zone: {preview}")
                    print("SAFE ZONE: all text inside" if issues == 0 else f"SAFE ZONE: {issues} issue(s) found")
                return

            if mode == "scan":
                hits = []
                t = 0.0
                sampled = 0
                while t < total:
                    bad = await cdp.eval(f"(window.setT({t:.3f}), window.safeReport())")
                    if bad:
                        hits.append((round(t, 2), bad))
                    t += step
                    sampled += 1
                for t_hit, bad in hits:
                    preview = " | ".join(f'"{b["text"]}" [{b["x0"]},{b["y0"]}-{b["x1"]},{b["y1"]}]' for b in bad[:3])
                    print(f"  {t_hit}s: {preview}")
                print(
                    f"SCAN: all text inside safe zone ({sampled} samples)"
                    if not hits
                    else f"SCAN: {len(hits)}/{sampled} samples outside safe zone"
                )
                return

            if mode == "full":
                await write_cues()
                total_frames = round(total * FPS)
                f0 = max(0, round(t_from * FPS))
                f1 = min(total_frames, round((t_to if t_to is not None else total) * FPS))
                frames_dir = vdir / "frames"
                frames_dir.mkdir(parents=True, exist_ok=True)
                t_start = time.monotonic()
                done = 0
                for i in range(f0, f1):
                    frame_file = frames_dir / f"f{i:05d}.jpg"
                    if frame_file.exists():
                        continue
                    await cdp.eval(f"window.setT({i / FPS:.5f})")
                    await cdp.shot(frame_file, quality=92)
                    done += 1
                    if done % 150 == 0:
                        ms_per = (time.monotonic() - t_start) * 1000.0 / done
                        print(f"  {i}/{total_frames} frames ({ms_per:.0f} ms/frame)")
                elapsed = time.monotonic() - t_start
                print(f"frames {f0}-{f1 - 1} of {total_frames} done ({done} new) in {elapsed:.1f}s -> {frames_dir}")
        finally:
            await cdp.close()
            proc.kill()
            shutil.rmtree(udd, ignore_errors=True)


def render_video(
    video_dir: str | Path,
    mode: str = "full",
    safe: bool = False,
    at: str = "auto",
    n_auto: int = 8,
    step: float = 0.1,
    t_from: float = 0.0,
    t_to: float | None = None,
    sheet_path: str | None = None,
) -> None:
    """Run headless Chrome render in the requested mode."""
    vdir = resolve_video_dir(video_dir)
    for req in ("timeline.js", "scenes.js"):
        if not (vdir / req).exists():
            raise FileNotFoundError(f"Missing {req} in {vdir}")
    asyncio.run(_run_render_async(vdir, mode, safe, at, n_auto, step, t_from, t_to, sheet_path))
