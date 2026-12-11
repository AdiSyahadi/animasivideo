"""Voiceover generation (edge-tts gratis + optional ElevenLabs) with word timestamps."""

from __future__ import annotations

import asyncio
import base64
import json
import os
import re
import urllib.request
from pathlib import Path
from typing import Any

from .config import (
    DEFAULT_EDGE_RATE,
    DEFAULT_EDGE_VOICE,
    DEFAULT_ELEVENLABS_VOICE,
    ROOT_DIR,
    probe_media,
    resolve_video_dir,
    run_ffmpeg,
)
from .markup import Token, parse, spoken

_WORD_RE = re.compile(r"\w+", re.UNICODE)
_VOWEL_RE = re.compile(r"[aeiouy]+", re.IGNORECASE)


def _norm_words(text: str) -> list[str]:
    return [w.lower() for w in _WORD_RE.findall(text)]


def _align_proportional(tokens: list[Token], audio_dur: float) -> list[dict[str, Any]]:
    """Distribute audio_dur across tokens proportionally to syllable count."""
    if not tokens:
        return []
    weights = [
        sum(max(1, len(_VOWEL_RE.findall(w))) for w in tok.said.split())
        for tok in tokens
    ]
    total_w = max(1, sum(weights))
    out: list[dict[str, Any]] = []
    cur = 0.0
    for tok, w in zip(tokens, weights):
        dt = audio_dur * (w / total_w)
        t0 = cur
        t1 = min(audio_dur, cur + dt)
        cur = t1
        out.append({**tok.to_dict(), "t0": round(t0, 3), "t1": round(max(t0 + 0.04, t1), 3)})
    return out


def _align_word_boundaries(
    tokens: list[Token],
    boundaries: list[dict[str, Any]],
    audio_dur: float,
) -> list[dict[str, Any]]:
    """Align WordBoundary events onto parsed markup tokens."""
    if not tokens:
        return []

    if not boundaries:
        step = audio_dur / len(tokens)
        return [
            {**tok.to_dict(), "t0": round(i * step, 3), "t1": round((i + 1) * step, 3)}
            for i, tok in enumerate(tokens)
        ]

    # Flatten token words and match sequentially against boundary words.
    b_idx = 0
    out: list[dict[str, Any]] = []
    last_t1 = 0.0

    for tok in tokens:
        words = _norm_words(tok.said)
        if not words:
            words = [tok.said.strip().lower()]
        matched: list[dict[str, Any]] = []
        for _ in words:
            if b_idx < len(boundaries):
                matched.append(boundaries[b_idx])
                b_idx += 1

        if matched:
            t0 = max(last_t1, float(matched[0]["t0"]))
            t1 = max(t0 + 0.04, float(matched[-1]["t1"]))
        else:
            t0 = last_t1
            t1 = min(audio_dur, t0 + 0.18)

        last_t1 = t1
        out.append({**tok.to_dict(), "t0": round(t0, 3), "t1": round(t1, 3)})

    return out


async def _synth_edge_once(
    text: str,
    mp3_path: Path,
    voice: str,
    rate: str,
) -> list[dict[str, Any]]:
    import edge_tts

    communicate = edge_tts.Communicate(text, voice=voice, rate=rate, boundary="WordBoundary")
    audio_chunks = bytearray()
    boundaries: list[dict[str, Any]] = []

    async for chunk in communicate.stream():
        ctype = chunk.get("type")
        if ctype == "audio":
            audio_chunks.extend(chunk["data"])
        elif ctype == "WordBoundary":
            t0 = float(chunk["offset"]) / 1e7
            dur = float(chunk["duration"]) / 1e7
            boundaries.append({"text": chunk.get("text", ""), "t0": t0, "t1": t0 + dur})

    if not audio_chunks:
        raise RuntimeError("edge-tts returned empty audio")
    mp3_path.parent.mkdir(parents=True, exist_ok=True)
    mp3_path.write_bytes(audio_chunks)
    return boundaries


async def _synth_edge_async(
    text: str,
    mp3_path: Path,
    voice: str,
    rate: str,
) -> list[dict[str, Any]]:
    voices_to_try = [voice]
    if voice != "id-ID-GadisNeural":
        voices_to_try.append("id-ID-GadisNeural")

    last_exc: Exception | None = None
    for v in voices_to_try:
        for attempt in range(3):
            try:
                return await _synth_edge_once(text, mp3_path, v, rate)
            except Exception as exc:
                last_exc = exc
                await asyncio.sleep(1.0 * (attempt + 1))
    assert last_exc is not None
    raise last_exc


def _synth_gtts(text: str, mp3_path: Path) -> None:
    from gtts import gTTS

    tmp_mp3 = mp3_path.with_suffix(".raw.mp3")
    mp3_path.parent.mkdir(parents=True, exist_ok=True)
    gTTS(text=text, lang="id").save(str(tmp_mp3))
    run_ffmpeg(["-i", str(tmp_mp3), "-af", "atempo=1.12", "-ar", "48000", str(mp3_path)])
    tmp_mp3.unlink(missing_ok=True)


def _synth_sapi(text: str, mp3_path: Path) -> None:
    import subprocess

    wav_path = mp3_path.with_suffix(".sapi.wav")
    mp3_path.parent.mkdir(parents=True, exist_ok=True)
    safe_text = text.replace("'", "''")
    ps_cmd = (
        "Add-Type -AssemblyName System.Speech; "
        "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
        "$s.Rate = 2; "
        f"$s.SetOutputToWaveFile('{str(wav_path)}'); "
        f"$s.Speak('{safe_text}'); "
        "$s.Dispose()"
    )
    subprocess.run(["powershell", "-NoProfile", "-Command", ps_cmd], check=True)
    run_ffmpeg(["-i", str(wav_path), "-ar", "48000", str(mp3_path)])
    wav_path.unlink(missing_ok=True)


def _synth_elevenlabs(
    tokens: list[Token],
    text: str,
    mp3_path: Path,
    voice_id: str,
) -> list[dict[str, Any]]:
    try:
        from dotenv import load_dotenv

        load_dotenv(ROOT_DIR / ".env")
    except ImportError:
        pass
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("ELEVENLABS_API_KEY not found in environment or .env")

    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps"
    payload = json.dumps(
        {
            "text": text,
            "model_id": "eleven_multilingual_v2",
            "voice_settings": {
                "stability": 0.45,
                "similarity_boost": 0.8,
                "style": 0.4,
                "use_speaker_boost": True,
                "speed": 1.1,
            },
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    mp3_path.parent.mkdir(parents=True, exist_ok=True)
    mp3_path.write_bytes(base64.b64decode(data["audio_base64"]))

    align = data.get("alignment") or {}
    chars = align.get("characters", [])
    starts = align.get("character_start_times_seconds", [])
    ends = align.get("character_end_times_seconds", [])

    # Map tokens onto character stream
    out: list[dict[str, Any]] = []
    pos = 0
    joined = "".join(chars)
    for tok in tokens:
        idx = joined.find(tok.said, pos)
        if idx == -1:
            idx = pos
        end_idx = min(len(chars) - 1, idx + max(1, len(tok.said)) - 1)
        t0 = float(starts[idx]) if idx < len(starts) else 0.0
        t1 = float(ends[end_idx]) if end_idx < len(ends) else t0 + 0.15
        pos = end_idx + 1
        out.append({**tok.to_dict(), "t0": round(t0, 3), "t1": round(max(t0 + 0.04, t1), 3)})
    return out


def generate_vo(
    video_dir: str | Path,
    engine: str = "edge",
    voice: str | None = None,
    rate: str = DEFAULT_EDGE_RATE,
    only: list[str] | None = None,
    fresh: bool = False,
    dry_run: bool = False,
) -> None:
    """Generate per-section MP3 + JSON word timestamps in <video>/vo/."""
    vdir = resolve_video_dir(video_dir)
    script = json.loads((vdir / "script.json").read_text(encoding="utf-8"))
    takes: dict[str, str] = script["TAKES"]

    selected = list(takes.keys()) if not only else [k for k in takes if k in only]
    if dry_run:
        total_chars = 0
        for sid in selected:
            text = spoken(takes[sid])
            total_chars += len(text)
            print(f"  {sid}: ({len(text)} chars) {text}")
        print(f"Dry run: {len(selected)} sections, {total_chars} characters total (engine={engine})")
        return

    vo_dir = vdir / "vo"
    vo_dir.mkdir(parents=True, exist_ok=True)

    for sid in selected:
        src = takes[sid]
        tokens = parse(src)
        text = " ".join(t.said for t in tokens)
        mp3_path = vo_dir / f"{sid}.mp3"
        json_path = vo_dir / f"{sid}.json"

        if mp3_path.exists() and json_path.exists() and not fresh:
            print(f"  skip {sid} (cached)")
            continue

        if engine == "edge":
            use_voice = voice or script.get("VOICE") or DEFAULT_EDGE_VOICE
            try:
                boundaries = asyncio.run(_synth_edge_async(text, mp3_path, use_voice, rate))
                dur = float(probe_media(mp3_path)["format"]["duration"])
                timed = _align_word_boundaries(tokens, boundaries, dur)
            except Exception as exc:
                print(f"  warn {sid}: edge-tts failed ({type(exc).__name__}), trying fallback...")
                try:
                    _synth_gtts(text, mp3_path)
                    dur = float(probe_media(mp3_path)["format"]["duration"])
                    timed = _align_proportional(tokens, dur)
                except Exception:
                    if os.name == "nt":
                        _synth_sapi(text, mp3_path)
                        dur = float(probe_media(mp3_path)["format"]["duration"])
                        timed = _align_proportional(tokens, dur)
                    else:
                        raise
        elif engine == "gtts":
            _synth_gtts(text, mp3_path)
            dur = float(probe_media(mp3_path)["format"]["duration"])
            timed = _align_proportional(tokens, dur)
        elif engine == "sapi":
            _synth_sapi(text, mp3_path)
            dur = float(probe_media(mp3_path)["format"]["duration"])
            timed = _align_proportional(tokens, dur)
        elif engine == "elevenlabs":
            use_voice = voice or DEFAULT_ELEVENLABS_VOICE
            timed = _synth_elevenlabs(tokens, text, mp3_path, use_voice)
            dur = float(probe_media(mp3_path)["format"]["duration"])
        else:
            raise ValueError(f"Unknown TTS engine: {engine}")

        payload = {"text": text, "dur": round(dur, 3), "tokens": timed}
        json_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"  ok {sid}: {dur:.2f}s ({len(timed)} tokens)")
