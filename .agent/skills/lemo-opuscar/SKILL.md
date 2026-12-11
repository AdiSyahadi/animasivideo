---
name: lemo-opuscar
description: Cinematic film direction, camera grammar, pacing, and signature visual moves adapted from lemomo-ai/lemo-opuscar for deterministic HTML/SVG frame-by-frame reels (window.setT(t)).
---

# Lemo-Opuscar Direction Skill (Adapted for Chibi Engine)

Use this skill alongside `SKILL (4).md` whenever directing `scenes.js` to elevate pacing, camera work, and visual storytelling beyond basic static cards.

## 1. Camera Grammar (Never Static)
- **Continuous Micro-Motion:** Every chapter has slow push-in (`+4.5%`) and subtle handheld drift (already in `engine.js`), plus intentional **camera punches** (`punch(t, 0.045)`) on key nouns/reveals.
- **Framing Contrast:** Alternate between standard mid-shot (`scale ~1.0`), dramatic close-up (`scale ~2.2`, `shades('throw')`) on "Ini faktanya / Real talk" pivots, and side-staging (`x = 268`) when multi-row lists appear on the right.
- **Transitions & J-Cuts:** Overlap exits of the previous chapter with entrances of the next by `0.25–0.35s`. Trigger audio cues (`swup`, `whoosh2`, `riser2`) `0.05–0.15s` *before* the visual lands (J-cut).

## 2. Visual Storytelling Rules
- **Show, Don't Just Label:** Pair key facts with custom SVG props/illustrations inside cards (e.g. food bowls, steaming charcoal stove, map pins, ingredients) rather than text-only boxes.
- **Signature Moves:**
  - *Spotlight Reveal:* Dim stage (`act('spot')`) + muffle music (`muffle`) + riser -> white-out/shimmer -> bold title reveal.
  - *Myth/Fact Contrast:* Use `act('red')` + `blipdown` for honest disclaimers or contrasts; `act('blue')` + crisp `check` icons for step-by-step breakdowns.
- **Anti-Bloat:** Keep each card readable in `< 1.5s` (max 1 headline + 2-3 short chips/props). Never crowd the `1080x1920` safe zone (`x: 60-960`, `y: 250-1480`).
