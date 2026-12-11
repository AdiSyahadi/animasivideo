"""Audio mixer: voice + ducked music bed + SFX cues -> mix.wav (-14 LUFS, <= -1 dBTP)."""

from __future__ import annotations

import json
import math
import shutil
from pathlib import Path
from typing import Any

from .bed import generate_bed
from .config import MUSIC_DIR, SFX_DIR, measure_loudness, resolve_video_dir, run_ffmpeg


def _find_music(track: str) -> Path | None:
    for ext in (".mp3", ".wav", ".m4a"):
        candidate = MUSIC_DIR / f"{track}{ext}"
        if candidate.exists():
            return candidate
    return None


def mix_audio(video_dir: str | Path) -> Path:
    """Mix vo.wav, music bed, and SFX cues into <video>/mix.wav."""
    vdir = resolve_video_dir(video_dir)
    vo_wav = vdir / "vo.wav"
    cues_json = vdir / "cues.json"
    if not vo_wav.exists():
        raise FileNotFoundError("Missing vo.wav. Run 'timeline' first.")
    if not cues_json.exists():
        raise FileNotFoundError("Missing cues.json. Run 'cues' or 'render' first.")

    cues: dict[str, Any] = json.loads(cues_json.read_text(encoding="utf-8"))
    dur = float(cues["total"])
    plan = {"track": "bed", "under": 13.0, "fadeOut": 1.6, "beds": [{"at": 0.0, "from": 0.0}], "muffle": [], **(cues.get("music") or {})}

    music_file = _find_music(plan["track"])
    if music_file is None:
        music_file = generate_bed(MUSIC_DIR / "bed.wav")
        print(f"music/{plan['track']} not found; using synthesized music/bed.wav")
        plan["beds"] = [{**b, "from": 0.0} for b in plan["beds"]]

    bed_wav = vdir / "bed.wav"
    pre_wav = vdir / "pre.wav"
    norm_wav = vdir / "norm.wav"
    mix_wav = vdir / "mix.wav"
    sfx_graph = vdir / "sfx-graph.txt"

    # 1. Build music bed track
    bed_args: list[str] = []
    bed_fc: list[str] = []
    for i, b in enumerate(plan["beds"]):
        until = float(b.get("until") or dur)
        length = max(0.05, until - float(b["at"]))
        is_last = b.get("until") is None
        fo = float(plan["fadeOut"] if is_last else b.get("fadeOut", 0.05))
        fi = float(b.get("fadeIn", 0.02))
        b_from = float(b.get("from", 0.0))
        b_at_ms = round(float(b["at"]) * 1000)
        bed_args.extend(["-i", str(music_file)])
        bed_fc.append(
            f"[{i}:a]aformat=channel_layouts=stereo,aresample=48000,"
            f"atrim=start={b_from}:end={b_from + length:.3f},asetpts=PTS-STARTPTS,"
            f"afade=t=in:d={fi},afade=t=out:st={max(0.0, length - fo):.3f}:d={fo},"
            f"adelay=delays={b_at_ms}:all=1,apad=whole_dur={dur}[b{i}]"
        )
    bed_inputs = "".join(f"[b{i}]" for i in range(len(plan["beds"])))
    bed_fc.append(f"{bed_inputs}amix=inputs={len(plan['beds'])}:normalize=0,atrim=0:{dur}[bed0]")

    muffle = plan.get("muffle") or []
    if muffle:
        expr = "+".join(f"clip((t-{float(a):.3f})/0.3,0,1)*clip(({float(b):.3f}-t)/0.05,0,1)" for a, b in muffle)
        bed_fc.extend(
            [
                "[bed0]asplit=2[md][mw]",
                f"[mw]lowpass=f=420,lowpass=f=420,volume=1.9,volume='{expr}':eval=frame[mw2]",
                f"[md]volume='1-({expr})':eval=frame[md2]",
                "[md2][mw2]amix=inputs=2:normalize=0[bed]",
            ]
        )
    else:
        bed_fc.append("[bed0]anull[bed]")

    run_ffmpeg([*bed_args, "-filter_complex", ";".join(bed_fc), "-map", "[bed]", "-ar", "48000", "-ac", "2", str(bed_wav)])

    # 2. Measure voice & bed loudness
    lv = measure_loudness(vo_wav)["I"]
    lb = measure_loudness(bed_wav)["I"]
    if plan.get("gain") is not None:
        gdb = 20.0 * math.log10(float(plan["gain"]))
    else:
        gdb = (lv - float(plan["under"])) - lb
    g = 10.0 ** (gdb / 20.0)

    # 3. Mix voice + ducked bed + SFX
    sfx_list: list[list[Any]] = cues.get("sfx") or []
    mix_args = ["-i", str(vo_wav), "-i", str(bed_wav)]
    mix_fc = [
        "[0:a]aformat=channel_layouts=stereo,aresample=48000,asplit=2[vo][sc]",
        f"[1:a]volume={g:.5f}[m0]",
        "[m0][sc]sidechaincompress=threshold=0.05:ratio=3:attack=20:release=320[m]",
    ]
    unique_files: list[str] = []
    uses: dict[str, list[int]] = {}
    for idx, cue in enumerate(sfx_list):
        name = str(cue[0])
        if name not in uses:
            uses[name] = []
            unique_files.append(name)
        uses[name].append(idx)

    for j, name in enumerate(unique_files):
        wav_path = SFX_DIR / f"{name}.wav"
        if not wav_path.exists():
            raise FileNotFoundError(f"Missing SFX '{name}.wav' in {SFX_DIR}. Run 'setup' first.")
        mix_args.extend(["-i", str(wav_path)])
        cnt = len(uses[name])
        split_str = f",asplit={cnt}" if cnt > 1 else ""
        outs = "".join(f"[r{i}]" for i in uses[name])
        mix_fc.append(f"[{j + 2}:a]aformat=channel_layouts=stereo,aresample=48000{split_str}{outs}")

    for idx, cue in enumerate(sfx_list):
        t = float(cue[1])
        gg = float(cue[2])
        length = cue[3] if len(cue) > 3 else None
        off = float(cue[4]) if len(cue) > 4 else 0.0
        ms = max(0, round(t * 1000))
        trim = ""
        if length:
            ln = float(length)
            trim = f"atrim=start={off}:end={off + ln:.3f},asetpts=PTS-STARTPTS,afade=t=out:st={max(0.0, ln - 0.12):.3f}:d=0.12,"
        mix_fc.append(f"[r{idx}]{trim}volume={gg},adelay=delays={ms}:all=1,apad=whole_dur={dur}[s{idx}]")

    sfx_ins = "".join(f"[s{i}]" for i in range(len(sfx_list)))
    mix_fc.append(f"[vo][m]{sfx_ins}amix=inputs={len(sfx_list) + 2}:normalize=0:duration=first,atrim=0:{dur}[pre]")
    sfx_graph.write_text(";\n".join(mix_fc), encoding="utf-8")
    run_ffmpeg([*mix_args, "-/filter_complex", str(sfx_graph), "-map", "[pre]", "-ar", "48000", "-ac", "2", str(pre_wav)])

    # 4. Two-pass loudnorm to -14 LUFS / -1.5 dBTP
    l_pre = measure_loudness(pre_wav)
    run_ffmpeg(
        [
            "-i",
            str(pre_wav),
            "-af",
            (
                f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={l_pre['I']}:measured_TP={l_pre['TP']}:"
                f"measured_LRA={l_pre['LRA']}:measured_thresh={l_pre['thresh']}:offset={l_pre['offset']}:linear=true,aresample=48000"
            ),
            "-ar",
            "48000",
            str(norm_wav),
        ]
    )

    # 5. Peak-limited makeup gain if needed
    l0 = measure_loudness(norm_wav)
    if abs(l0["I"] + 14.0) <= 0.1 and l0["TP"] <= -1.0:
        shutil.copy2(norm_wav, mix_wav)
    else:
        gain = -14.0 - l0["I"]
        lim = 0.83
        for _ in range(5):
            run_ffmpeg(
                [
                    "-i",
                    str(norm_wav),
                    "-af",
                    f"volume={gain:.2f}dB,alimiter=limit={lim:.3f}:attack=1.5:release=60:level=false:latency=true",
                    "-ar",
                    "48000",
                    str(mix_wav),
                ]
            )
            l1 = measure_loudness(mix_wav)
            if l1["TP"] > -1.05:
                lim *= 0.95
                continue
            if abs(l1["I"] + 14.0) <= 0.1:
                break
            gain += -14.0 - l1["I"]

    final_l = measure_loudness(mix_wav)
    print(f"mix.wav -> {final_l['I']:.1f} LUFS | true peak {final_l['TP']:.1f} dBTP | {len(sfx_list)} SFX cues")

    for tmp in (bed_wav, pre_wav, norm_wav, sfx_graph):
        tmp.unlink(missing_ok=True)
    return mix_wav
