# Workspace Agent Rules (`AGENTS.md`)

## 1. Memory & Token Hygiene
- **Read `TASK_STATE.md` first** at the start of every session.
- **Update `TASK_STATE.md`** whenever a task/milestone completes. Keep it ultra-concise (`<= 50` lines, bullet points only) to save tokens.

## 2. Active Skills (Always Follow for Video Tasks)
When creating, editing, or upgrading videos in this workspace, read and apply:
1. [.agent/skills/chibi/SKILL.md](.agent/skills/chibi/SKILL.md) — Core Chibi reel format, `script.json` markup, audio mixing (`-14 LUFS`), and `1080x1920` safe-zone (`x: 60-960`, `y: 250-1480`).
2. [.agent/skills/lemo-opuscar/SKILL.md](.agent/skills/lemo-opuscar/SKILL.md) — Cinematic camera grammar, J-cut audio/visual timing, and visual storytelling.
3. [.agent/skills/motion-graphics/SKILL.md](.agent/skills/motion-graphics/SKILL.md) — Brand lock (blue theme + Gen-Z ivory character), deterministic `setT(t)` motion, and staggered SVG card craft.

## 3. Channel Defaults & Factual Integrity
- **Python Pipeline Only:** Run all tasks via `.venv\Scripts\python.exe main.py <cmd>` (do not revert to Node `.mjs` scripts).
- **Visual Brand:** Blue theme (`#3b82f6` / `#060913`), `face: "genz"`, `skin: "ivory"` (from `index.html`). Configure `hair` and `outfit` per video in `<video>/script.json` `"CHARACTER"`.
- **Zero Speculation:** All educational/culinary facts must be verified via web search and documented in `<video>/REFERENSI_FAKTA.md`. Never include unverified years, unverified WBTb claims, or ambiguous narration.
- **TikTok Constraints:** Vertical `1080x1920`, `30 fps`, duration `<= 60s`, size `<= 60 MB`.
