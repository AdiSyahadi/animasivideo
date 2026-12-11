"""Synthesize the 32 Chibi UI and motion sound effects into web/sfx/*.wav."""

from __future__ import annotations

import math
import struct
import wave
from pathlib import Path
from typing import Callable

from .config import SAMPLE_RATE, SFX_DIR

SR = SAMPLE_RATE


class _Rng:
    def __init__(self, seed: int) -> None:
        self.seed = seed & 0xFFFFFFFF

    def rnd(self) -> float:
        self.seed = (self.seed * 1664525 + 1013904223) & 0xFFFFFFFF
        return self.seed / 4294967296.0

    def gauss(self) -> float:
        s = self.rnd() + self.rnd() + self.rnd() + self.rnd()
        return (s - 2.0) * 1.7


def _n(dur: float) -> int:
    return round(SR * dur)


def _buf(dur: float) -> list[float]:
    return [0.0] * _n(dur)


def _noise(dur: float, rng: _Rng) -> list[float]:
    return [rng.gauss() for _ in range(_n(dur))]


def _env(n: int, a: float = 0.002, d: float = 0.1, shape: float = 4.0) -> list[float]:
    aa = max(a, 1e-4)
    dd = max(d, 1e-4)
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        out[i] = min(1.0, t / aa) * math.exp(-max(0.0, t - a) * shape / dd)
    return out


def _sweep(f0: float, f1: float, dur: float, curve: float = 1.0) -> list[float]:
    n = _n(dur)
    out = [0.0] * n
    ph = 0.0
    ratio = f1 / f0
    for i in range(n):
        k = (i / SR / dur) ** curve
        ph += 2.0 * math.pi * f0 * (ratio**k) / SR
        out[i] = math.sin(ph)
    return out


def _lp(x: list[float], fc: float | Callable[[int], float]) -> list[float]:
    y = [0.0] * len(x)
    s = 0.0
    is_fn = callable(fc)
    for i, xi in enumerate(x):
        f = fc(i) if is_fn else fc
        alpha = 1.0 - math.exp(-2.0 * math.pi * f / SR)
        s += alpha * (xi - s)
        y[i] = s
    return y


def _hp(x: list[float], fc: float) -> list[float]:
    low = _lp(x, fc)
    return [xi - li for xi, li in zip(x, low)]


def _bp(x: list[float], lo: float, hi: float) -> list[float]:
    return _hp(_lp(x, hi), lo)


def _mul(a: list[float], b: list[float] | Callable[[int], float]) -> list[float]:
    if callable(b):
        return [v * b(i) for i, v in enumerate(a)]
    return [v * (b[i] if i < len(b) else 0.0) for i, v in enumerate(a)]


def _add(a: list[float], b: list[float], g: float = 1.0, at: float = 0.0) -> list[float]:
    o = round(at * SR)
    limit = min(len(b), len(a) - o)
    for i in range(max(0, limit)):
        a[i + o] += g * b[i]
    return a


def _sine(freq: float, dur: float) -> list[float]:
    return [math.sin(2.0 * math.pi * freq * i / SR) for i in range(_n(dur))]


def _pad(x: list[float], dur: float) -> list[float]:
    a = _buf(dur)
    m = min(len(x), len(a))
    a[:m] = x[:m]
    return a


def _save_wav(path: Path, samples: list[float], peak: float = 0.89) -> None:
    fade = min(len(samples), _n(0.004))
    for i in range(fade):
        samples[len(samples) - 1 - i] *= i / fade
    m = max((abs(v) for v in samples), default=0.0)
    g = (peak / m) if m > 0 else 1.0
    scale = g * math.sqrt(0.5) * 32767.0
    raw = bytearray(len(samples) * 4)
    for i, v in enumerate(samples):
        iv = max(-32767, min(32767, round(v * scale)))
        struct.pack_into("<hh", raw, i * 4, iv, iv)
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(raw)


def _build_generators(rng: _Rng) -> dict[str, Callable[[], list[float]]]:
    s: dict[str, Callable[[], list[float]]] = {}

    for idx, freq in enumerate((2400, 2900, 3400), start=1):
        def _tick(f: int = freq) -> list[float]:
            d = 0.06
            n = _n(d)
            return _add(
                _mul(_sine(f, d), _env(n, 0.0008, 0.018)),
                _mul(_bp(_noise(d, rng), 2000, 7000), _env(n, 0.0003, 0.004)),
                0.35,
            )
        s[f"tick{idx}"] = _tick

    for name, f0, f1 in (("blip", 520, 1180), ("blip2", 680, 1500), ("blipdown", 1100, 480)):
        def _blip(fa: float = f0, fb: float = f1) -> list[float]:
            d = 0.12
            n = _n(d)
            return _add(
                _mul(_sweep(fa, fb, d, 0.6), _env(n, 0.003, 0.05)),
                _mul(_sweep(fa * 2, fb * 2, d, 0.6), _env(n, 0.002, 0.03)),
                0.25,
            )
        s[name] = _blip

    s["bubble"] = lambda: _mul(_sweep(260, 980, 0.09, 0.4), _env(_n(0.09), 0.001, 0.035))
    s["click"] = lambda: _mul(_bp(_noise(0.03, rng), 2500, 9000), _env(_n(0.03), 0.0003, 0.005))

    def _boing() -> list[float]:
        d = 0.42
        a = _buf(d)
        e1 = _env(len(a), 0.004, 0.16)
        e2 = _env(len(a), 0.004, 0.08)
        ph = 0.0
        for i in range(len(a)):
            t = i / SR
            f = 180.0 + 260.0 * (1.0 - math.exp(-t * 18.0)) + 40.0 * math.sin(2.0 * math.pi * 14.0 * t) * math.exp(-t * 6.0)
            ph += 2.0 * math.pi * f / SR
            a[i] = math.sin(ph) * e1[i] + 0.3 * math.sin(2.0 * ph) * e2[i]
        return a
    s["boing"] = _boing

    for name, dur, f0, f1 in (("whoosh2", 0.55, 300, 4200), ("swup", 0.35, 500, 6000), ("swdown", 0.4, 5000, 400)):
        def _whoosh(d: float = dur, fa: float = f0, fb: float = f1) -> list[float]:
            n = _n(d)
            return _mul(
                _lp(_bp(_noise(d, rng), 150, 9000), lambda i: fa * (fb / fa) ** (i / n)),
                lambda i: math.sin(math.pi * i / n) ** 1.6,
            )
        s[name] = _whoosh

    def _throw() -> list[float]:
        d = 0.6
        n = _n(d)
        return _mul(
            _lp(_bp(_noise(d, rng), 300, 8000), lambda i: 1500.0 + 3000.0 * abs(math.sin(2.0 * math.pi * 9.0 * i / SR))),
            lambda i: math.sin(math.pi * i / n) ** 1.3,
        )
    s["throw"] = _throw

    def _thud() -> list[float]:
        d = 0.35
        n = _n(d)
        return _add(_mul(_sweep(140, 48, d, 0.5), _env(n, 0.002, 0.12)), _mul(_lp(_noise(d, rng), 900), _env(n, 0.001, 0.02)), 0.5)
    s["thud"] = _thud

    def _stamp() -> list[float]:
        d = 0.4
        n = _n(d)
        a = _mul(_sweep(110, 50, d, 0.4), _env(n, 0.001, 0.1))
        _add(a, _mul(_bp(_noise(d, rng), 300, 5000), _env(n, 0.0005, 0.03)), 0.9)
        return _add(a, _mul(_bp(_noise(d, rng), 2000, 8000), _env(n, 0.002, 0.06)), 0.3)
    s["stamp"] = _stamp

    def _boom() -> list[float]:
        d = 1.2
        n = _n(d)
        a = _mul(_sweep(90, 32, d, 0.35), _env(n, 0.003, 0.45))
        _add(a, _mul(_lp(_noise(d, rng), 400), _env(n, 0.002, 0.18)), 0.6)
        return _add(a, _mul(_bp(_noise(d, rng), 1500, 9000), _env(n, 0.001, 0.08)), 0.25)
    s["boom"] = _boom

    def _kaching() -> list[float]:
        d = 0.9
        a = _pad(_mul(_bp(_noise(0.05, rng), 1500, 6000), _env(_n(0.05), 0.0005, 0.012)), d)
        bell = _buf(d)
        for f, g in ((2093, 1.0), (2637, 0.7), (3136, 0.5), (4186, 0.35), (5274, 0.2)):
            _add(bell, _sine(f, d), g)
        _add(a, _mul(bell, _env(len(bell), 0.002, 0.35)), 0.6, 0.09)
        return _add(a, _mul(_bp(_noise(0.08, rng), 3000, 9000), _env(_n(0.08), 0.001, 0.03)), 0.3)
    s["kaching"] = _kaching

    def _snap() -> list[float]:
        d = 0.45
        n = _n(d)
        return _add(_mul(_bp(_noise(d, rng), 1500, 9000), _env(n, 0.0003, 0.012)), _mul(_sweep(900, 140, d, 0.3), _env(n, 0.001, 0.12)), 0.7)
    s["snap"] = _snap

    for i in range(3):
        def _key(idx: int = i) -> list[float]:
            d = 0.05
            n = _n(d)
            return _add(
                _mul(_bp(_noise(d, rng), 1800 + idx * 500, 7000), _env(n, 0.0003, 0.006)),
                _mul(_sine(180 + idx * 30, d), _env(n, 0.001, 0.012)),
                0.4,
            )
        s[f"key{i + 1}"] = _key

    for idx, (f1, f2) in enumerate(((1568, 2349), (1760, 2637)), start=1):
        def _ding(fa: int = f1, fb: int = f2) -> list[float]:
            d = 0.5
            a = _sine(fa, d)
            _add(a, _sine(fb, d), 0.6)
            _add(a, _sine(fa * 3, d), 0.2)
            return _mul(a, _env(len(a), 0.002, 0.16))
        s[f"ding{idx}"] = _ding

    def _shimmer() -> list[float]:
        a = _buf(1.1)
        for j in range(26):
            f = 2400.0 + rng.rnd() * 3600.0
            part = _mul(_sine(f, 0.25), _env(_n(0.25), 0.001, 0.07))
            _add(a, part, 1.0 - j / 30.0, j * 0.03 + rng.rnd() * 0.02)
        return a
    s["shimmer"] = _shimmer

    def _sparkle() -> list[float]:
        a = _buf(0.35)
        for j, f in enumerate((2637, 3136, 3951)):
            _add(a, _mul(_sine(f, 0.2), _env(_n(0.2), 0.001, 0.06)), 1.0, j * 0.06)
        return a
    s["sparkle"] = _sparkle

    for i in range(2):
        def _step(idx: int = i) -> list[float]:
            d = 0.12
            n = _n(d)
            return _add(_mul(_sweep(120 + idx * 25, 60, d), _env(n, 0.002, 0.03)), _mul(_lp(_noise(d, rng), 1200 + idx * 300), _env(n, 0.001, 0.015)), 0.4)
        s[f"step{i + 1}"] = _step

    def _swell() -> list[float]:
        d = 1.0
        n = _n(d)
        return _mul(_bp(_noise(d, rng), 2000, 12000), lambda i: (i / n) ** 3)
    s["swell"] = _swell

    def _riser2() -> list[float]:
        d = 1.4
        n = _n(d)
        return _add(
            _mul(_sweep(220, 880, d, 1.4), lambda i: 0.6 * (i / n) ** 2),
            _mul(_bp(_noise(d, rng), 1500, 9000), lambda i: (i / n) ** 2.5),
            0.5,
        )
    s["riser2"] = _riser2

    def _tickroll() -> list[float]:
        a = _buf(0.95)
        tt = 0.0
        k = 0
        while tt < 0.88:
            tt += 0.075 * (1.0 - tt) + 0.018
            _add(a, _mul(_sine(2200 + k * 40, 0.02), _env(_n(0.02), 0.0005, 0.006)), 1.0, tt)
            k += 1
        return a
    s["tickroll"] = _tickroll

    def _drag() -> list[float]:
        d = 0.5
        n = _n(d)
        return _mul(_bp(_noise(d, rng), 600, 3000), lambda i: 0.6 * math.sin(math.pi * i / n) ** 2)
    s["drag"] = _drag

    def _send() -> list[float]:
        d = 0.4
        n = _n(d)
        a = _mul(_lp(_bp(_noise(d, rng), 500, 9000), lambda i: 800.0 + 9000.0 * i / n), lambda i: math.sin(math.pi * i / n))
        return _add(a, _mul(_sweep(900, 1800, 0.08), _env(_n(0.08), 0.001, 0.03)), 0.5)
    s["send"] = _send

    return s


def generate_all(out_dir: Path = SFX_DIR, force: bool = False) -> tuple[int, int]:
    """Generate all 32 synthesized SFX WAV files. Returns (made_count, total_count)."""
    rng = _Rng(7)
    generators = _build_generators(rng)
    made = 0
    for name, fn in generators.items():
        target = out_dir / f"{name}.wav"
        if target.exists() and not force:
            continue
        rng.seed = (7 + len(name) * 131 + ord(name[0])) & 0xFFFFFFFF
        _save_wav(target, fn())
        made += 1
    return made, len(generators)
