"""Synthesize the 75-second 96 BPM lo-fi stereo music bed into web/music/bed.wav."""

from __future__ import annotations

import math
import struct
import wave
from pathlib import Path
from typing import Callable

from .config import MUSIC_DIR, SAMPLE_RATE

SR = SAMPLE_RATE
BPM = 96
BEAT = 60.0 / BPM
BAR = 4.0 * BEAT
DUR = 75.0


def _hz(midi: int) -> float:
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


def generate_bed(out_path: Path = MUSIC_DIR / "bed.wav", force: bool = False) -> Path:
    """Generate synthesized lo-fi music bed if missing or forced."""
    if out_path.exists() and not force:
        return out_path

    seed = 11

    def rnd() -> float:
        nonlocal seed
        seed = (seed * 1664525 + 1013904223) & 0xFFFFFFFF
        return seed / 4294967296.0

    n = round(DUR * SR)
    left = [0.0] * n
    right = [0.0] * n
    chords = ((53, 57, 60, 64), (52, 55, 59, 62), (50, 53, 57, 60), (48, 52, 55, 59))
    arp = (0, 1, 2, 3, 2, 1, 3, 2)

    def put(t0: float, length: float, fn: Callable[[float], float], pan: float = 0.0, g: float = 1.0) -> None:
        i0 = round(t0 * SR)
        m = round(length * SR)
        gl = g * math.sqrt((1.0 - pan) / 2.0)
        gr = g * math.sqrt((1.0 + pan) / 2.0)
        limit = min(m, n - i0)
        for i in range(max(0, limit)):
            v = fn(i / SR)
            left[i0 + i] += v * gl
            right[i0 + i] += v * gr

    def make_pluck(f: float) -> Callable[[float], float]:
        two_pi_f = 2.0 * math.pi * f

        def _fn(t: float) -> float:
            return (
                (math.sin(two_pi_f * t) + 0.35 * math.sin(2.0 * two_pi_f * t) + 0.12 * math.sin(3.0 * two_pi_f * t))
                * math.exp(-t * 6.0)
                * min(1.0, t * 400.0)
            )
        return _fn

    def make_pad(f: float) -> Callable[[float], float]:
        w1 = 2.0 * math.pi * f
        w2 = 2.0 * math.pi * f * 1.003
        w3 = 4.0 * math.pi * f * 0.998

        def _fn(t: float) -> float:
            amp = min(1.0, t / 0.6) * min(1.0, (BAR - t) / 0.4)
            return amp * (math.sin(w1 * t) + math.sin(w2 * t) + 0.3 * math.sin(w3 * t)) / 2.3
        return _fn

    def kick(t: float) -> float:
        return math.sin(2.0 * math.pi * (45.0 * t + 75.0 * (1.0 - math.exp(-t * 25.0)) / 25.0)) * math.exp(-t * 9.0)

    lp_state = 0.0

    def snare(t: float) -> float:
        nonlocal lp_state
        lp_state += 0.35 * ((rnd() * 2.0 - 1.0) - lp_state)
        return (lp_state * 0.8 + 0.2 * math.sin(2.0 * math.pi * 190.0 * t)) * math.exp(-t * 22.0)

    prev = 0.0

    def hat(t: float) -> float:
        nonlocal prev
        x = rnd() * 2.0 - 1.0
        hp_val = x - prev
        prev = x
        return hp_val * math.exp(-t * 70.0)

    bar = 0
    while bar * BAR < DUR:
        c = chords[bar % 4]
        t0 = bar * BAR
        for k, midi in enumerate(c):
            put(t0, BAR, make_pad(_hz(midi)), 0.3 if k % 2 else -0.3, 0.045)
        f_bass = _hz(c[0] - 12)
        put(t0, BEAT * 1.6, lambda t, fb=f_bass: math.sin(2.0 * math.pi * fb * t) * min(1.0, t * 200.0) * math.exp(-t * 1.6), 0.0, 0.22)
        put(t0 + BEAT * 2.5, BEAT * 1.4, lambda t, fb=f_bass: math.sin(2.0 * math.pi * fb * t) * min(1.0, t * 200.0) * math.exp(-t * 2.0), 0.0, 0.16)
        for e, k in enumerate(arp):
            put(t0 + e * BEAT / 2.0 + (0.012 if e % 2 else 0.0), BEAT, make_pluck(_hz(c[k] + 12)), 0.35 if e % 2 else -0.35, 0.09)
        for b in range(4):
            if b % 2 == 0:
                put(t0 + b * BEAT, 0.5, kick, 0.0, 0.42)
            else:
                put(t0 + b * BEAT, 0.25, snare, 0.05, 0.13)
            put(t0 + b * BEAT, 0.06, hat, 0.25, 0.05)
            put(t0 + b * BEAT + BEAT / 2.0 + 0.01, 0.05, hat, 0.25, 0.035)
        bar += 1

    fade = round(1.5 * SR)
    for i in range(fade):
        k = i / fade
        left[n - 1 - i] *= k
        right[n - 1 - i] *= k

    peak = max(max(abs(v) for v in left), max(abs(v) for v in right), 1e-9)
    scale = 0.8 * 32767.0 / peak
    raw = bytearray(n * 4)
    for i in range(n):
        il = max(-32767, min(32767, round(left[i] * scale)))
        ir = max(-32767, min(32767, round(right[i] * scale)))
        struct.pack_into("<hh", raw, i * 4, il, ir)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(raw)
    return out_path
