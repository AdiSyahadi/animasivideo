---
name: motion-graphics
description: Brand-consistent HTML/CSS/SVG motion graphics, kinetic UI cards, and deterministic time-seek rules adapted from charlie947/motion-graphics-skills.
---

# Motion Graphics Skill (Adapted for Chibi Engine)

Use this skill when designing cards, kinetic typography, SVG props, and transitions in `scenes.js` and `web/`.

## 1. Brand Lock (Channel Identity)
- **Palette:** Deep blue-black stage (`#060913`), electric blue primary accent (`#3b82f6` / `#60a5fa`), dark navy glass cards (`#161d2b -> #0e131d`), crisp light ink (`#f0f5ff`). Reserve `#ffc93c` (gold) for hero numbers/titles, `#3ddc84` (green) for verified checks, `#ff4d4d` (red) for contrasts/warnings.
- **Character Identity:** Gen-Z chibi (`face: "genz"`, `skin: "ivory"` from `index.html`), customizable per topic via `script.json` `"CHARACTER"` (`hair`: `comma` | `wolfcut` | `pixar_swept`; `outfit`: `persib` | `ramadhan` | `hoodie` | `casual`; `emblem`: `kujang` | `star` | `none`).

## 2. Deterministic Motion & Card Craft
- **Pure Function of `t`:** Every element's opacity, transform, and blur in `scenes.js` must be computed deterministically from `t` using `show()`, `lerp()`, `eo()`, `ei()`, `back()`, `hover()`. Never use CSS `@keyframes` or `setTimeout` (they break frame-by-frame capture).
- **Staggered Choreography:** When presenting 3–4 items (ingredients, steps, facts), stagger entrances `0.08–0.15s` before each spoken keyword (`T(id, word) - 0.05`) with matching UI blips (`blip`, `blip2`, `ding1`).
- **Kinetic Accents:** Use `typed()` for search/comment boxes, animated progress bars or counters for numbers, and layered SVG icons (`ICON.*` or inline custom SVG) inside `.gc` cards.
- **Safe-Zone Discipline:** Always verify new `scenes.js` layouts with `main.py stills --dir <v> --at sections --safe` or `main.py scan --dir <v> --step 0.2`.
