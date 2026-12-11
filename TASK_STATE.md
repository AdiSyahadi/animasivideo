# TASK_STATE

## Brand & Stack
- **Pipeline:** Modular Python (`main.py`, `src/`) + Headless Chrome CDP (`web/`) + FFmpeg 9.1 (`-/filter_complex`).
- **Look:** Blue theme (`#3b82f6`, `#060913`), Gen-Z head (`index.html`), `skin: ivory`, `hair: comma|wolfcut|pixar_swept`, `outfit: persib|ramadhan|hoodie|casual`.
- **Active Skills:** `.agent/skills/chibi/SKILL.md`, `.agent/skills/lemo-opuscar/SKILL.md`, `.agent/skills/motion-graphics/SKILL.md`.

## Done
- [x] Modular Python pipeline (`setup`, `vo` edge/gtts/sapi/elevenlabs, `timeline`, `stills`, `scan`, `render`, `mix`, `encode`, `preview-chars`, `all`).
- [x] Verified Kicak Kauman facts (`videos/kicak_kauman/REFERENSI_FAKTA.md`) & 57.93s script (`script.json`).
- [x] Integrated `index.html` Gen-Z head + 3 hair styles + 4 outfits + blue theme in `web/engine.js` & `web/edit.css`.
- [x] Fixed FFmpeg 9.1 `-/filter_complex` in `src/mixer.py` & CDP `Boolean(...)` in `src/char_preview.py`.
- [x] Added local skills (`.agent/skills/chibi`, `.agent/skills/lemo-opuscar`, `.agent/skills/motion-graphics`), `AGENTS.md`, `TASK_STATE.md`.
- [x] Created `videos/analisis_sentimen/` (verified facts, blue theme, `genz` `ivory` `comma` + `persib` jersey).

## Next / Pending
- [ ] Render `videos/analisis_sentimen`: `.venv\Scripts\python.exe main.py all --dir videos/analisis_sentimen`
- [ ] Optional: re-render `videos/kicak_kauman` with blue theme + `genz` `ivory` character.

## Quick Commands
- Preview chars: `.venv\Scripts\python.exe main.py preview-chars`
- Re-render video: `Remove-Item -Recurse -Force videos\kicak_kauman\frames; .venv\Scripts\python.exe main.py all --dir videos/kicak_kauman`
