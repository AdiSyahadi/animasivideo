"""CLI entrypoint for the modular Python Chibi reel pipeline."""

from __future__ import annotations

import argparse

from src.config import DEFAULT_EDGE_RATE


def _parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="main.py",
        description="Modular Python pipeline for Chibi vertical TikTok reels (1080x1920)",
    )
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_setup = sub.add_parser("setup", help="Check binaries, download fonts, synthesize SFX & music bed")
    p_setup.add_argument("--force", action="store_true", help="Re-generate SFX and music bed")

    p_tl = sub.add_parser("timeline", help="Build timeline.json, timeline.js, and vo.wav")
    p_tl.add_argument("--dir", required=True, help="Video folder, e.g. videos/kicak_kauman")
    p_tl.add_argument("--fake", action="store_true", help="Use estimated timings + silent vo.wav")

    p_vo = sub.add_parser("vo", help="Generate voiceover audio & word timestamps")
    p_vo.add_argument("--dir", required=True, help="Video folder")
    p_vo.add_argument("--engine", choices=("edge", "gtts", "sapi", "elevenlabs"), default="edge", help="TTS engine (default: edge)")
    p_vo.add_argument("--voice", default=None, help="Override TTS voice ID/name")
    p_vo.add_argument("--rate", default=DEFAULT_EDGE_RATE, help="Speech rate for edge-tts (default: +10%%)")
    p_vo.add_argument("--only", default=None, help="Comma-separated section IDs to synthesize")
    p_vo.add_argument("--fresh", action="store_true", help="Regenerate cached sections")
    p_vo.add_argument("--dry-run", action="store_true", help="Print text and char counts without generating audio")

    p_stills = sub.add_parser("stills", help="Render still frames and contact sheet")
    p_stills.add_argument("--dir", required=True, help="Video folder")
    p_stills.add_argument("--at", default="auto", help="'auto', 'sections', or comma-separated seconds")
    p_stills.add_argument("--n", type=int, default=8, help="Number of auto stills")
    p_stills.add_argument("--safe", action="store_true", help="Draw safe-zone overlay and check text bounds")
    p_stills.add_argument("--sheet", default=None, help="Custom output path for contact sheet")

    p_scan = sub.add_parser("scan", help="Scan entire video for safe-zone text violations")
    p_scan.add_argument("--dir", required=True, help="Video folder")
    p_scan.add_argument("--step", type=float, default=0.1, help="Sampling step in seconds")

    p_cues = sub.add_parser("cues", help="Export cues.json without rendering frames")
    p_cues.add_argument("--dir", required=True, help="Video folder")

    p_render = sub.add_parser("render", help="Render video frames via headless Chrome/Edge")
    p_render.add_argument("--dir", required=True, help="Video folder")
    p_render.add_argument("--from", dest="t_from", type=float, default=0.0, help="Start time in seconds")
    p_render.add_argument("--to", dest="t_to", type=float, default=None, help="End time in seconds")

    p_mix = sub.add_parser("mix", help="Mix vo.wav + ducked music bed + SFX -> mix.wav")
    p_mix.add_argument("--dir", required=True, help="Video folder")

    p_enc = sub.add_parser("encode", help="Encode frames + mix.wav -> video.mp4 & cover.jpg")
    p_enc.add_argument("--dir", required=True, help="Video folder")
    p_enc.add_argument("--out", default="video.mp4", help="Output filename inside video folder")
    p_enc.add_argument("--to", dest="t_to", type=float, default=None, help="Optional partial duration")

    p_all = sub.add_parser("all", help="Run full pipeline: setup -> vo -> timeline -> render -> mix -> encode")
    p_all.add_argument("--dir", required=True, help="Video folder")
    p_all.add_argument("--engine", choices=("edge", "gtts", "sapi", "elevenlabs"), default="edge")
    p_all.add_argument("--fresh-vo", action="store_true", help="Regenerate voiceover takes")

    p_prev = sub.add_parser("preview-chars", help="Render char-preview.jpg comparing all character & outfit presets")
    p_prev.add_argument("--out", default="char-preview.jpg", help="Output preview image path")

    return parser.parse_args()


def main() -> None:
    args = _parse_args()

    if args.cmd == "setup":
        from src.setup_assets import run_setup

        run_setup(force_audio=args.force)
    elif args.cmd == "timeline":
        from src.timeline import build_timeline

        build_timeline(args.dir, fake=args.fake)
    elif args.cmd == "vo":
        from src.tts import generate_vo

        only = [s.strip() for s in args.only.split(",") if s.strip()] if args.only else None
        generate_vo(
            args.dir,
            engine=args.engine,
            voice=args.voice,
            rate=args.rate,
            only=only,
            fresh=args.fresh,
            dry_run=args.dry_run,
        )
    elif args.cmd == "stills":
        from src.renderer import render_video

        render_video(args.dir, mode="stills", safe=args.safe, at=args.at, n_auto=args.n, sheet_path=args.sheet)
    elif args.cmd == "scan":
        from src.renderer import render_video

        render_video(args.dir, mode="scan", step=args.step)
    elif args.cmd == "cues":
        from src.renderer import render_video

        render_video(args.dir, mode="cues")
    elif args.cmd == "render":
        from src.renderer import render_video

        render_video(args.dir, mode="full", t_from=args.t_from, t_to=args.t_to)
    elif args.cmd == "mix":
        from src.mixer import mix_audio

        mix_audio(args.dir)
    elif args.cmd == "encode":
        from src.encoder import encode_video

        encode_video(args.dir, out_name=args.out, t_to=args.t_to)
    elif args.cmd == "preview-chars":
        from pathlib import Path
        from src.char_preview import render_char_preview

        render_char_preview(Path(args.out))
    elif args.cmd == "all":
        from src.encoder import encode_video
        from src.mixer import mix_audio
        from src.renderer import render_video
        from src.setup_assets import run_setup
        from src.timeline import build_timeline
        from src.tts import generate_vo

        print("== 1/6 Setup assets ==")
        run_setup()
        print("== 2/6 Generate voiceover ==")
        generate_vo(args.dir, engine=args.engine, fresh=args.fresh_vo)
        print("== 3/6 Build timeline ==")
        build_timeline(args.dir, fake=False)
        print("== 4/6 Render frames ==")
        render_video(args.dir, mode="full")
        print("== 5/6 Mix audio ==")
        mix_audio(args.dir)
        print("== 6/6 Encode MP4 ==")
        encode_video(args.dir)


if __name__ == "__main__":
    main()
