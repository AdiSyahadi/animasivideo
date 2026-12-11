// engine.js — the Chibi engine (frozen: a video never edits this file; it writes its own scenes.js).
// After @jako.frames' "find-skills" reel: a shaded, glowing chibi narrator on a warm dark stage with a perspective floor
// grid, a mono chapter bar ("● 03 / 11 — PRICE" + a progress line), tilted dark-glass UI cards above the character,
// mid-screen word-by-word captions (the spoken word in an orange pill that hops word to word, key words in orange serif
// italic, unspoken words dim) over a giant outlined ghost word, a camera that drifts and pushes in, light sweeps between
// chapters, white-outs, and a synthesized sound kit (sfx/). Acts recolour the stage: warm (base) · blue · red · spot.
// The chibi walks (legs swing, footsteps), hops (squash and stretch, spring), looks left/right, blinks, lip-syncs on the
// spoken words, changes pose and face on cue, and flings his shades off or catches them back on.
// edit.html?dir=<video folder>[&safe=1] loads <dir>/timeline.js and <dir>/scenes.js, then LUI.boot() builds the film.
(() => {
  'use strict';
  const W = 1080, H = 1920, PI = Math.PI;
  // RULES.md safe zone. Text: x 60–960 × y 250–1480. Chibi keeps its captions mid-screen (its look, like Motion's top
  // caption): centred on x 510, ≤ 820 wide, bottom at capBottom. The character stands under them, feet at y 1470.
  const SAFE = { x0: 60, x1: 960, y0: 250, y1: 1480, cx: 510, capW: 820, capBottom: 952, chapY: 262, cardY0: 330, cardY1: 800 };
  const COL = { OR: '#3b82f6', OR2: '#60a5fa', GOLD: '#ffc93c', INK: '#f0f5ff', DIM: 'rgba(240,245,255,0.26)', GREEN: '#3ddc84', RED: '#ff4d4d', BLUE: '#60a5fa', NAVY: '#1e3a8a', GLASS: '#121824', MUTED: '#8c9bb3' };
  const { OR } = COL;

  // ---------- maths + DOM helpers ----------
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const eo = x => 1 - Math.pow(1 - clamp(x), 3);
  const ei = x => Math.pow(clamp(x), 3);
  const eio = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const back = (x, c = 1.7) => { x = clamp(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const elastic = x => { x = clamp(x); return x === 0 || x === 1 ? x : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (2 * PI / 3)) + 1; };
  const rng = seed => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
  const px = v => v + 'px';
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mixA = (A_, B, k) => A_.map((v, i) => lerp(v, B[i], clamp(k)));
  const rgb = (A_, a = 1) => `rgba(${A_.map(v => Math.round(v)).join(',')},${a})`;
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  const h = (tag, cls, style, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (style) Object.assign(e.style, style); if (html != null) e.innerHTML = html; return e; };
  const A = (p, x, y, w, hh, cls = '', html, style = {}) => { const e = h('div', 'A ' + cls, { left: px(x), top: px(y), ...(w != null ? { width: px(w) } : {}), ...(hh != null ? { height: px(hh) } : {}), ...style }, html); p.appendChild(e); return e; };
  const st = (el, op, tf = '', blur = 0) => {
    const o = clamp(op);
    el.style.visibility = o <= 0.002 ? 'hidden' : 'visible';
    el.style.opacity = o.toFixed(3); el.style.transform = tf; el.style.filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : 'none';
  };

  // ---------- icons (SVG strings) ----------
  const ICON = {
    check: (s, c = COL.GREEN) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="${c}"/><path d="M6.8 12.4l3.4 3.3 7-7.2" fill="none" stroke="#0b1a10" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    cross: (s, c = COL.RED) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="${c}"/><path d="M8 8l8 8M16 8l-8 8" stroke="#2a0606" stroke-width="2.6" stroke-linecap="round"/></svg>`,
    file: (s, c = OR) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2.5h8l4.5 4.5v14.5H6z"/><path d="M14 2.5V7h4.5M9 12h6M9 15.5h6M9 19h4"/></svg>`,
    zip: s => `<svg width="${s}" height="${s * 1.25}" viewBox="0 0 40 50"><path d="M3 3h24l10 10v34H3z" fill="${OR}"/><path d="M27 3v10h10" fill="#c45a24"/><g fill="#2a1408"><rect x="14" y="6" width="6" height="4"/><rect x="18" y="11" width="6" height="4"/><rect x="14" y="16" width="6" height="4"/><rect x="18" y="21" width="6" height="4"/><rect x="14" y="26" width="10" height="11" rx="2"/></g><rect x="17" y="31" width="4" height="3" fill="${OR}"/></svg>`,
    send: (s, c = '#fff') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c}"><path d="M3.5 19.5l17-7.5-17-7.5 2.2 7.5z"/></svg>`,
    globe: (s, c = 'rgba(255,170,120,0.75)') => { let g = ''; for (let i = 1; i < 6; i++) g += `<ellipse cx="50" cy="50" rx="${(i * 8).toFixed(0)}" ry="44" fill="none"/>`; for (let i = -2; i <= 2; i++) g += `<line x1="${50 - Math.sqrt(44 * 44 - (i * 16) ** 2).toFixed(1)}" y1="${50 + i * 16}" x2="${50 + Math.sqrt(44 * 44 - (i * 16) ** 2).toFixed(1)}" y2="${50 + i * 16}"/>`; return `<svg width="${s}" height="${s}" viewBox="0 0 100 100" stroke="${c}" stroke-width="1.6"><circle cx="50" cy="50" r="44" fill="none"/>${g}</svg>`; },
    giftBox: s => `<svg width="${s}" height="${s}" viewBox="0 0 48 48"><rect x="6" y="20" width="36" height="25" rx="4" fill="${OR}"/><rect x="21" y="20" width="6" height="25" fill="#ffe2cc"/><rect x="6" y="20" width="36" height="5" fill="rgba(0,0,0,0.18)"/></svg>`,
    giftLid: s => `<svg width="${s}" height="${s * 0.5}" viewBox="0 0 48 24"><rect x="3" y="12" width="42" height="10" rx="3" fill="#ff9a5c"/><rect x="21" y="12" width="6" height="10" fill="#ffe2cc"/><path d="M24 12c-4-8-14-9-12-2 1 3 7 3 12 2zm0 0c4-8 14-9 12-2-1 3-7 3-12 2z" fill="none" stroke="#ffe2cc" stroke-width="3"/></svg>`,
    tag: (s, c = COL.RED) => `<svg width="${s}" height="${s}" viewBox="0 0 48 48"><path d="M4 22V6a2 2 0 0 1 2-2h16l22 22-18 18z" fill="${c}"/><circle cx="14" cy="14" r="4" fill="#1a0606"/></svg>`,
    lock: (s, c = COL.MUTED) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`,
    card: (s, c = COL.MUTED) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 9.5h19M6 15h4"/></svg>`,
    string: (s, c = COL.MUTED) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"><path d="M12 2v6M7 2v4M17 2v5"/><path d="M12 8c-3 2-3 5 0 7s3 5 0 7M7 6c-2 3-1 6 1 8M17 7c2 3 1 6-1 8"/></svg>`,
    spark: (s, c = OR) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c}"><path d="M12 1.5l2.4 7.1 7.1 2.4-7.1 2.4L12 20.5l-2.4-7.1L2.5 11l7.1-2.4z"/></svg>`,
    cursor: s => `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M4 2.5l15 9.2-6.6 1.3 3.9 7.2-2.8 1.5-3.9-7.2-5.2 4.3z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
    user: (s, c = '#8f8379') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11.5" fill="#2a211d"/><circle cx="12" cy="9.5" r="4" fill="${c}"/><path d="M4.5 19.5c1.6-3.6 4.3-5 7.5-5s5.9 1.4 7.5 5" fill="${c}"/></svg>`,
    arrow: (s, c = OR) => `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 8 L38 38 M38 16 V38 H16"/></svg>`,
  };
  const MARK = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 84 84"><defs><radialGradient id="g" cx="40%" cy="35%"><stop offset="0" stop-color="#ffb37a"/><stop offset="1" stop-color="#ef7a3c"/></radialGradient></defs><circle cx="42" cy="42" r="42" fill="url(#g)"/><path d="M42 16l6.5 19.5L68 42l-19.5 6.5L42 68l-6.5-19.5L16 42l19.5-6.5z" fill="#fff"/></svg>'); // the CTA avatar (swap in your own logo as a data URI)

  // ---------- entrance / exit, one call per frame ----------
  // kin: pop · rise · drop · slam · fade · flip · fly   kout: up · down · shrink · fade · fly   (base = resting transform)
  const show = (el, t, t0, t1, o = {}) => {
    const { kin = 'pop', kout = 'up', din = 0.34, dout = 0.24, base = '', dy = 60, dx = 0, from = 0.6, blur = 10 } = o;
    if (t < t0 || (t1 != null && t >= t1 + dout)) { st(el, 0); return 0; }
    let op = 1, tf = base, bl = 0; const ki = (t - t0) / din;
    if (kin === 'pop') { const k = back(ki); tf += ` scale(${(from + (1 - from) * k).toFixed(4)})`; op = clamp(ki * 3.5); bl = (1 - eo(ki)) * blur; }
    else if (kin === 'rise') { const k = back(ki, 1.0); tf += ` translate(${((1 - k) * dx).toFixed(1)}px, ${((1 - k) * dy).toFixed(1)}px)`; op = clamp(ki * 2.2); bl = (1 - eo(ki)) * blur; }
    else if (kin === 'drop') { const k = back(ki, 1.25); tf += ` translateY(${((1 - k) * -dy).toFixed(1)}px)`; op = clamp(ki * 4); }
    else if (kin === 'slam') { const k = eo(ki); tf += ` scale(${lerp(from, 1, k).toFixed(4)})`; op = clamp(ki * 5); bl = (1 - k) * blur; }
    else if (kin === 'flip') { const k = back(ki, 1.2); tf = `perspective(900px) rotateX(${((1 - k) * -70).toFixed(1)}deg) translateY(${((1 - k) * 30).toFixed(1)}px) ` + tf; op = clamp(ki * 3); bl = (1 - eo(ki)) * 6; }
    else if (kin === 'fly') { const k = back(ki, 1.1); tf = `translate(${((1 - k) * dx).toFixed(1)}px, ${((1 - k) * dy).toFixed(1)}px) rotate(${((1 - k) * 14).toFixed(2)}deg) ` + tf; op = clamp(ki * 3); bl = (1 - eo(ki)) * blur; }
    else if (kin === 'fade') { op = ease(ki); }
    if (t1 != null && t >= t1) {
      const ko = ei((t - t1) / dout), ke = eo((t - t1) / dout);
      if (kout === 'up') tf += ` translateY(${(-ke * 70).toFixed(1)}px) scale(${(1 - 0.06 * ke).toFixed(3)})`;
      else if (kout === 'down') tf += ` translateY(${(ke * 60).toFixed(1)}px)`;
      else if (kout === 'shrink') tf += ` scale(${(1 - 0.3 * ke).toFixed(4)})`;
      else if (kout === 'fly') tf += ` translate(${(ko * 260).toFixed(1)}px, ${(-ko * 300).toFixed(1)}px) rotate(${(ko * 18).toFixed(1)}deg)`;
      op *= 1 - ke; bl += kout === 'fade' ? 0 : ke * 12;
    }
    st(el, op, tf, bl); return op;
  };
  const typed = (el, text, t, t0, t1) => { const n = Math.round(clamp((t - t0) / Math.max(0.05, t1 - t0)) * [...text].length); el.textContent = [...text].slice(0, n).join(''); return n; };
  const caretOn = t => Math.floor(t * 2.4) % 2 === 0;
  // a gentle hover for anything floating
  const hover = (t, s = 1, a = 6) => `translate(${(Math.sin(t * 0.9 + s) * a).toFixed(1)}px, ${(Math.cos(t * 1.1 + s * 2) * a * 0.8).toFixed(1)}px)`;

  // ---------- the chibi (SVG, posed per frame) ----------
  // Pose = per arm [shoulder angle out from hanging down, elbow bend] in degrees; positive bend keeps turning out/up.
  const POSES = {
    idle: { L: [14, 6], R: [14, 6] }, wave: { L: [12, 4], R: [148, 26], wig: 'R' }, up: { L: [12, 4], R: [168, -4], fin: 'R' },
    wag: { L: [12, 4], R: [158, -8], fin: 'R', wag: 'R' }, present: { L: [12, 4], R: [80, 26] }, presentL: { L: [80, 26], R: [12, 4] },
    reach: { L: [12, 4], R: [128, 12], fin: 'R' }, reachL: { L: [128, 12], R: [12, 4], fin: 'L' }, point: { L: [12, 4], R: [96, 4], fin: 'R' }, pointL: { L: [96, 4], R: [12, 4], fin: 'L' },
    open: { L: [58, 16], R: [58, 16] }, cheer: { L: [152, 12], R: [152, 12], wig: 'LR' }, shrug: { L: [40, 80], R: [40, 80] }, chest: { L: [12, 4], R: [28, -150] },
    thumb: { L: [12, 4], R: [62, 96], fin: 'R' }, hips: { L: [34, -95], R: [34, -95] }, cheeks: { L: [26, -166], R: [26, -166] }, think: { L: [20, -120], R: [26, -160] },
    give: { L: [52, 40], R: [52, 40] }, wave2: { L: [148, 26], R: [12, 4], wig: 'L' },
  };
  const EYES = ['open', 'happy', 'calm', 'wide', 'flat', 'wink', 'sad', 'shades'];
  const chibiSVG = (rawCfg = {}) => {
    const cfg = Object.assign({ skin: 'ivory', hair: 'comma', outfit: 'persib', emblem: 'kujang', face: 'genz' }, rawCfg || {});
    const isSawo = cfg.skin === 'sawo';
    const isGenz = cfg.face === 'genz' || cfg.hair === 'comma' || cfg.hair === 'wolfcut' || cfg.hair === 'pixar_swept';
    const isPixar = false;
    const skinStops = isSawo
      ? ['#e4ac84', '#cb895d', '#a96842', '#d29368', '#b8764c', '#e8b38b']
      : ['#ffebd9', '#f7d5b9', '#e8bc99', '#f7d5b9', '#c48d66', '#ffebd9'];
    const O = isGenz
      ? 'stroke="#181412" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"'
      : 'stroke="#2a1810" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"';
    const SK = 'url(#gSkin)', HR = 'url(#gHair)', TEE = 'url(#gTee)', PANT = 'url(#gPant)';

    // Outfit palettes & details
    const outfits = {
      classic: { tee: ['#d9d0c4', '#f6f0e6', '#f4ede2', '#cfc5b8'], pant: ['#1b1c21', '#2d2e35', '#18191d'], collar: OR, trim: OR, cuff: OR, belt: '#202127', sole: OR },
      persib: { tee: ['#084298', '#0d6efd', '#0b5ed7', '#06357a'], pant: ['#dce3ec', '#ffffff', '#e6ecf5'], collar: '#ffffff', trim: '#ffffff', cuff: '#ffffff', belt: '#0b5ed7', sole: '#0b5ed7' },
      ramadhan: { tee: ['#e8eef5', '#ffffff', '#f8fafc', '#d8e2ee'], pant: ['#1e293b', '#334155', '#0f172a'], collar: '#0b5ed7', trim: '#38bdf8', cuff: '#0b5ed7', belt: '#1e293b', sole: '#0b5ed7' },
      hoodie: { tee: ['#1e293b', '#334155', '#273549', '#0f172a'], pant: ['#18181b', '#27272a', '#121215'], collar: '#3b82f6', trim: '#3b82f6', cuff: '#3b82f6', belt: '#18181b', sole: '#3b82f6' },
      casual: {
        tee: [cfg.shirtColor || '#2563eb', cfg.shirtColor || '#3b82f6', cfg.shirtColor || '#2563eb', cfg.shirtColor || '#1d4ed8'],
        pant: [cfg.pantColor || '#e2e8f0', cfg.pantColor || '#f8fafc', cfg.pantColor || '#cbd5e1'],
        collar: '#ffffff', trim: '#ffffff', cuff: '#ffffff', belt: '#1e293b', sole: '#2563eb',
      },
    };
    const OF = outfits[cfg.outfit] || outfits.classic;

    const arm = s => `<g id="arm${s}"><path d="M-17 -8 C-19 10 -18 22 -15 32 L15 32 C18 22 19 10 17 -8 Z" fill="${TEE}" ${O}/><path d="M-14 26 L14 26" stroke="${OF.cuff}" stroke-width="4"/>` +
      `<rect x="-9" y="30" width="18" height="16" rx="6" fill="${skinStops[3]}" ${O}/><g id="fore${s}" transform="translate(0,42)"><rect x="-9" y="-4" width="18" height="30" rx="8" fill="${skinStops[3]}" ${O}/>` +
      `<rect id="fin${s}" x="-3.6" y="38" width="7.2" height="20" rx="3.6" fill="${skinStops[5]}" ${O}/><circle cx="0" cy="34" r="12.5" fill="${skinStops[5]}" ${O}/><path d="M-6 30 Q0 27 6 30" stroke="${skinStops[4]}" stroke-width="2" fill="none"/></g></g>`;
    const leg = s => { const x = s === 'L' ? -1 : 1; const seam = cfg.outfit === 'persib' ? '#0b5ed7' : '#3b3d46';
      return `<g id="leg${s}"><path d="M${x * 3} 300 L${x * 50} 300 L${x * 49} 368 L${x * 6} 370 Z" fill="${PANT}" ${O}/><path d="M${x * 28} 312 L${x * 27} 362" stroke="${seam}" stroke-width="2.4"/><path d="M${x * 44} 330 Q${x * 36} 340 ${x * 42} 352" stroke="${seam}" stroke-width="2.2" fill="none"/>` +
      `<g><ellipse cx="${x * 27}" cy="380" rx="29" ry="13" fill="url(#gShoe)" ${O}/><path d="M${x * 54} 386 Q${x * 27} 395 0 386" stroke="${OF.sole}" stroke-width="4" fill="none"/><path d="M${x * 38} 375 L${x * 22} 372" stroke="#2a1810" stroke-width="2.2"/><path d="M${x * 30} 370 L${x * 34} 378 M${x * 24} 370 L${x * 28} 378" stroke="#c9c2ba" stroke-width="2"/></g></g>`; };

    const emblemSvg = cfg.emblem === 'kujang'
      ? `<rect x="14" y="238" width="21" height="23" rx="6" fill="${OF.collar}" stroke="#2a1810" stroke-width="2.2"/><path d="M26 242 C29 245 28 250 24 253 C21 255 21 258 24 259 C20 258 19 254 22 250 C25 247 26 244 26 242 Z" fill="${cfg.outfit === 'persib' ? '#084298' : '#0b5ed7'}"/>`
      : cfg.emblem === 'star'
      ? `<rect x="16" y="240" width="17" height="19" rx="4" fill="${OF.collar}" stroke="#2a1810" stroke-width="2.2"/><path d="M24.5 244.5 l1.4 4 4 1.4 -4 1.4 -1.4 4 -1.4 -4 -4 -1.4 4 -1.4z" fill="${cfg.outfit === 'persib' ? '#084298' : '#fff'}"/>`
      : '';

    let torsoExtra = '';
    if (cfg.outfit === 'ramadhan') {
      torsoExtra = `<path d="M-24 205 L24 205 L20 220 L-20 220 Z" fill="${OF.collar}" ${O}/><path d="M0 220 L0 264" stroke="${OF.collar}" stroke-width="4"/><circle cx="0" cy="232" r="2.6" fill="#0b5ed7"/><circle cx="0" cy="245" r="2.6" fill="#0b5ed7"/><circle cx="0" cy="258" r="2.6" fill="#0b5ed7"/>`;
    } else if (cfg.outfit === 'hoodie') {
      torsoExtra = `<path d="M-36 205 Q0 232 36 205 L30 224 Q0 245 -30 224 Z" fill="#0f172a" ${O}/><path d="M-12 226 L-14 254 M12 226 L14 254" stroke="#e2e8f0" stroke-width="3.2" stroke-linecap="round"/><path d="M-26 266 L26 266 L32 296 L-32 296 Z" fill="rgba(15,23,42,0.45)" stroke="#2a1810" stroke-width="2.2"/>`;
    } else {
      torsoExtra = `<path d="M-25 207 L0 240 L25 207 L16 205 L0 227 L-16 205 Z" fill="${OF.collar}" stroke="#2a1810" stroke-width="2.4" stroke-linejoin="round"/>` +
        `<path d="M-47 230 L-51 296 M47 230 L51 296" stroke="${OF.trim}" stroke-width="5"/><path d="M-42 232 L-45 297 M42 232 L45 297" stroke="${COL.NAVY}" stroke-width="3.4"/>`;
    }

    // Hair styles: classic | spiky | blue_highlight | curtain | pixar_swept
    const hairBack = cfg.hair === 'pixar_swept'
      ? `<path d="M-98 148 C-108 42 -62 4 0 4 C64 4 108 44 98 148 C95 174 86 186 76 190 L-76 190 C-86 186 -95 174 -98 148 Z" fill="${HR}" ${O}/>`
      : cfg.hair === 'spiky' || cfg.hair === 'blue_highlight'
      ? `<path d="M-104 148 C-112 52 -64 12 0 10 C64 12 112 52 104 148 L112 128 L96 156 L84 188 L-84 188 L-96 156 L-112 128 Z" fill="${HR}" ${O}/>`
      : `<path d="M-97 150 C-106 58 -60 16 0 14 C60 16 106 58 97 150 C94 174 86 186 76 190 L-76 190 C-86 186 -94 174 -97 150 Z" fill="${HR}" ${O}/>`;

    let hairFront = '';
    let ahogeSvg = `<path d="M2 26 C6 4 24 -2 32 -12 C26 6 18 16 14 28 Z" fill="${HR}" ${O}/>`;
    if (cfg.hair === 'pixar_swept') {
      hairFront =
        // Main swept volume from right-top toward left-front
        `<path d="M-92 128 C-98 52 -56 12 -4 10 C32 8 68 18 88 46 C98 62 98 96 92 128 C82 104 72 86 58 76 C38 64 10 74 -16 96 C-34 84 -54 88 -74 114 Z" fill="${HR}" ${O}/>` +
        // Layered swept locks across forehead (matching reference image)
        `<path d="M46 28 C16 26 -14 44 -34 74 C-10 66 16 58 46 66 C64 56 76 42 46 28 Z" fill="${HR}" ${O}/>` +
        `<path d="M18 46 C-12 54 -38 74 -52 104 C-30 92 -6 84 22 86 C36 74 42 58 18 46 Z" fill="${HR}" ${O}/>` +
        // Sideburns
        `<path d="M-92 114 C-98 144 -90 168 -78 180 L-72 146 Z M92 114 C98 144 90 168 78 180 L72 146 Z" fill="${HR}" ${O}/>` +
        // Soft 3D strand highlights & shadows
        `<path d="M-46 42 Q-10 24 30 30 M-18 64 Q14 52 44 58 M52 42 Q76 58 84 92" stroke="rgba(255,235,220,0.22)" stroke-width="5.5" fill="none" stroke-linecap="round"/>` +
        `<path d="M-64 78 Q-44 64 -26 66 M34 26 Q56 30 72 48" stroke="rgba(0,0,0,0.28)" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
      ahogeSvg = `<path d="M-6 14 C8 -2 32 0 46 12 C28 10 14 14 2 22 Z" fill="${HR}" ${O}/>`;
    } else if (cfg.hair === 'spiky' || cfg.hair === 'blue_highlight') {
      const tipCol = cfg.hair === 'blue_highlight' ? '#2563eb' : HR;
      hairFront =
        `<path d="M-94 126 C-98 54 -52 18 0 18 C52 18 98 54 94 126 L84 96 L74 132 L56 92 L38 136 L16 86 L-4 134 L-22 88 L-44 134 L-62 94 L-78 128 Z" fill="${HR}" ${O}/>` +
        `<path d="M-92 112 C-98 150 -90 180 -76 198 L-68 156 Z M92 112 C98 150 90 180 76 198 L68 156 Z" fill="${HR}" ${O}/>` +
        (cfg.hair === 'blue_highlight'
          ? `<path d="M38 136 L26 112 L48 112 Z M-44 134 L-52 110 L-32 112 Z M-4 134 L-12 108 L8 108 Z" fill="${tipCol}" opacity="0.92"/>`
          : '') +
        `<path d="M-58 54 Q-32 36 0 38 M22 42 Q52 48 68 68" stroke="rgba(255,255,255,0.22)" stroke-width="5.5" fill="none" stroke-linecap="round"/>`;
      ahogeSvg = `<path d="M-4 22 C0 -6 22 -14 36 -18 C24 -4 14 10 10 24 Z" fill="${cfg.hair === 'blue_highlight' ? '#2563eb' : HR}" ${O}/><path d="M-14 24 C-22 6 -16 -6 -6 -10 C-10 4 -6 14 -2 24 Z" fill="${HR}" ${O}/>`;
    } else if (cfg.hair === 'curtain') {
      hairFront =
        `<path d="M-92 126 C-96 52 -52 18 0 20 C52 18 96 52 92 126 C84 92 64 78 44 108 C24 134 10 110 2 76 C-8 112 -24 134 -44 108 C-64 78 -84 92 -92 126 Z" fill="${HR}" ${O}/>` +
        `<path d="M-90 116 C-96 154 -88 182 -74 196 L-68 154 Z M90 116 C96 154 88 182 74 196 L68 154 Z" fill="${HR}" ${O}/>` +
        `<path d="M-64 56 Q-34 36 -6 44 M10 44 Q42 36 66 60" stroke="rgba(255,255,255,0.25)" stroke-width="5.5" fill="none" stroke-linecap="round"/>`;
      ahogeSvg = `<path d="M0 24 C4 8 18 2 24 -6 C20 6 12 16 8 24 Z" fill="${HR}" ${O}/>`;
    } else {
      hairFront =
        `<path d="M-88 124 C-94 60 -50 24 0 24 C50 24 94 60 88 124 L80 104 L72 124 L60 96 L46 118 L32 92 L17 114 L3 90 L-12 114 L-27 92 L-41 116 L-55 96 L-67 122 L-77 104 Z" fill="${HR}" ${O}/>` +
        `<path d="M-88 118 C-95 152 -88 178 -76 194 L-71 160 Z M88 118 C95 152 88 178 76 194 L71 160 Z" fill="${HR}" ${O}/>` +
        `<path d="M-62 60 Q-36 40 -4 40 M20 44 Q50 50 66 70" stroke="rgba(255,235,220,0.22)" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    }
    const eyes = isPixar
      ? `<g id="e-open"><g id="eo">` +
          `<ellipse cx="-32" cy="142" rx="17" ry="18.5" fill="#ffffff" stroke="#2a1810" stroke-width="2.2"/>` +
          `<ellipse cx="32" cy="142" rx="17" ry="18.5" fill="#ffffff" stroke="#2a1810" stroke-width="2.2"/>` +
          `<ellipse cx="-31" cy="143" rx="11.2" ry="12.2" fill="url(#gIris)"/><ellipse cx="31" cy="143" rx="11.2" ry="12.2" fill="url(#gIris)"/>` +
          `<circle cx="-31" cy="143" r="5.5" fill="#0d0704"/><circle cx="31" cy="143" r="5.5" fill="#0d0704"/>` +
          `<circle cx="-26.5" cy="137.5" r="4.2" fill="#fff"/><circle cx="35.5" cy="137.5" r="4.2" fill="#fff"/>` +
          `<circle cx="-35" cy="148.5" r="1.8" fill="#fff" opacity=".8"/><circle cx="27" cy="148.5" r="1.8" fill="#fff" opacity=".8"/>` +
        `</g><path d="M-49 118 Q-32 110 -15 117 M15 117 Q32 110 49 118" stroke="#1d120c" stroke-width="6.2" fill="none" stroke-linecap="round"/></g>` +
        `<g id="e-wide">` +
          `<ellipse cx="-32" cy="141" rx="19" ry="20.5" fill="#ffffff" stroke="#2a1810" stroke-width="2.4"/>` +
          `<ellipse cx="32" cy="141" rx="19" ry="20.5" fill="#ffffff" stroke="#2a1810" stroke-width="2.4"/>` +
          `<ellipse cx="-31" cy="141" rx="12" ry="13" fill="url(#gIris)"/><ellipse cx="31" cy="141" rx="12" ry="13" fill="url(#gIris)"/>` +
          `<circle cx="-31" cy="141" r="6" fill="#0d0704"/><circle cx="31" cy="141" r="6" fill="#0d0704"/>` +
          `<circle cx="-26" cy="135" r="4.8" fill="#fff"/><circle cx="36" cy="135" r="4.8" fill="#fff"/>` +
          `<path d="M-50 113 Q-32 104 -14 113 M14 113 Q32 104 50 113" stroke="#1d120c" stroke-width="6.2" fill="none" stroke-linecap="round"/></g>` +
        `<g id="e-happy" fill="none" stroke="#1d120c" stroke-width="5.6" stroke-linecap="round"><path d="M-46 146 Q-32 128 -18 146"/><path d="M18 146 Q32 128 46 146"/><path d="M-48 119 Q-32 112 -16 118 M16 118 Q32 112 48 119" stroke-width="5.4"/></g>` +
        `<g id="e-calm" fill="none" stroke="#1d120c" stroke-width="5" stroke-linecap="round"><path d="M-46 142 Q-32 152 -18 142"/><path d="M18 142 Q32 152 46 142"/><path d="M-48 120 Q-32 114 -16 120 M16 120 Q32 114 48 120" stroke-width="5.2"/></g>` +
        `<g id="e-flat"><path d="M-47 137 L-17 140" stroke="#1d120c" stroke-width="5.4" stroke-linecap="round"/><path d="M17 140 L47 137" stroke="#1d120c" stroke-width="5.4" stroke-linecap="round"/><path d="M-43 140 Q-32 156 -21 140 Z" fill="#1d120c"/><path d="M21 140 Q32 156 43 140 Z" fill="#1d120c"/><path d="M-48 119 L-16 122 M16 122 L48 119" stroke="#1d120c" stroke-width="5.2" stroke-linecap="round"/></g>` +
        `<g id="e-wink"><ellipse cx="-32" cy="142" rx="17" ry="18.5" fill="#ffffff" stroke="#2a1810" stroke-width="2.2"/><ellipse cx="-31" cy="143" rx="11.2" ry="12.2" fill="url(#gIris)"/><circle cx="-31" cy="143" r="5.5" fill="#0d0704"/><circle cx="-26.5" cy="137.5" r="4.2" fill="#fff"/><path d="M18 146 Q32 130 46 146" fill="none" stroke="#1d120c" stroke-width="5.6" stroke-linecap="round"/><path d="M-49 118 Q-32 110 -15 117 M15 117 Q32 110 49 118" stroke="#1d120c" stroke-width="5.6" fill="none" stroke-linecap="round"/></g>` +
        `<g id="e-sad"><ellipse cx="-32" cy="144" rx="16.5" ry="17.5" fill="#ffffff" stroke="#2a1810" stroke-width="2.2"/><ellipse cx="32" cy="144" rx="16.5" ry="17.5" fill="#ffffff" stroke="#2a1810" stroke-width="2.2"/><ellipse cx="-31" cy="145" rx="10.5" ry="11.5" fill="url(#gIris)"/><ellipse cx="31" cy="145" rx="10.5" ry="11.5" fill="url(#gIris)"/><circle cx="-27" cy="140" r="3.8" fill="#fff"/><circle cx="35" cy="140" r="3.8" fill="#fff"/><path d="M-49 124 Q-32 116 -15 121 M15 121 Q32 116 49 124" stroke="#1d120c" stroke-width="5.6" fill="none" stroke-linecap="round"/><path d="M-20 158 q-3 7 0 11 q3 -4 0 -11" fill="#9fd4ff" opacity="0.9"/></g>`
      : `<g id="e-open"><g id="eo"><ellipse cx="-30" cy="144" rx="10" ry="13" fill="url(#gIris)" stroke="#120a06" stroke-width="1.5"/><ellipse cx="30" cy="144" rx="10" ry="13" fill="url(#gIris)" stroke="#120a06" stroke-width="1.5"/><circle cx="-26.5" cy="139" r="4" fill="#fff"/><circle cx="33.5" cy="139" r="4" fill="#fff"/><circle cx="-32" cy="150" r="1.8" fill="#fff" opacity=".75"/><circle cx="28" cy="150" r="1.8" fill="#fff" opacity=".75"/></g><path d="M-42 133 Q-30 127 -18 132 M18 132 Q30 127 42 133" stroke="#1d120c" stroke-width="3.4" fill="none" stroke-linecap="round"/></g>` +
        `<g id="e-wide"><ellipse cx="-31" cy="143" rx="12.5" ry="15.5" fill="url(#gIris)" stroke="#120a06" stroke-width="1.5"/><ellipse cx="31" cy="143" rx="12.5" ry="15.5" fill="url(#gIris)" stroke="#120a06" stroke-width="1.5"/><circle cx="-27" cy="137" r="5" fill="#fff"/><circle cx="35" cy="137" r="5" fill="#fff"/><circle cx="-34" cy="150" r="2.2" fill="#fff"/><circle cx="28" cy="150" r="2.2" fill="#fff"/></g>` +
        `<g id="e-happy" fill="none" stroke="#1d120c" stroke-width="5" stroke-linecap="round"><path d="M-42 148 Q-30 132 -18 148"/><path d="M18 148 Q30 132 42 148"/></g>` +
        `<g id="e-calm" fill="none" stroke="#1d120c" stroke-width="4.6" stroke-linecap="round"><path d="M-42 143 Q-30 152 -18 143"/><path d="M18 143 Q30 152 42 143"/><path d="M-44 139 l-5 -3M44 139 l5 -3" stroke-width="3"/></g>` +
        `<g id="e-flat"><path d="M-42 139 L-18 141" stroke="#1d120c" stroke-width="4.6" stroke-linecap="round"/><path d="M18 141 L42 139" stroke="#1d120c" stroke-width="4.6" stroke-linecap="round"/><path d="M-39 141 Q-30 156 -21 141 Z" fill="#1d120c"/><path d="M21 141 Q30 156 39 141 Z" fill="#1d120c"/></g>` +
        `<g id="e-wink"><ellipse cx="-30" cy="144" rx="10" ry="13" fill="url(#gIris)" stroke="#120a06" stroke-width="1.5"/><circle cx="-26.5" cy="139" r="4" fill="#fff"/><path d="M18 148 Q30 134 42 148" fill="none" stroke="#1d120c" stroke-width="5" stroke-linecap="round"/></g>` +
        `<g id="e-sad"><ellipse cx="-30" cy="146" rx="9.5" ry="11.5" fill="url(#gIris)"/><ellipse cx="30" cy="146" rx="9.5" ry="11.5" fill="url(#gIris)"/><circle cx="-27" cy="142" r="3.6" fill="#fff"/><circle cx="33" cy="142" r="3.6" fill="#fff"/><path d="M-44 128 L-20 134 M20 134 L44 128" stroke="#1d120c" stroke-width="4" stroke-linecap="round"/><path d="M-20 156 q-3 7 0 11 q3 -4 0 -11" fill="#9fd4ff" opacity="0.9"/></g>`;
    const shades = `<g id="shades"><path d="M-80 134 L-62 132 M80 134 L62 132" stroke="#0b0b0d" stroke-width="5"/><rect x="-64" y="124" width="56" height="34" rx="13" fill="url(#gLens)" stroke="#000" stroke-width="3"/><rect x="8" y="124" width="56" height="34" rx="13" fill="url(#gLens)" stroke="#000" stroke-width="3"/><path d="M-8 133 Q0 127 8 133" stroke="#0c0c0f" stroke-width="5" fill="none"/><path d="M-54 150 L-38 128 M-46 152 L-34 135 M18 150 L34 128 M26 152 L38 135" stroke="rgba(255,255,255,0.28)" stroke-width="3"/></g>`;
    const mouths = `<path id="m-smile" d="M-11 175 Q0 185 11 175" fill="none" stroke="#2a1810" stroke-width="3.6" stroke-linecap="round"/>` +
      `<g id="m-open"><path d="M-14 172 Q0 170 14 172 Q12 192 0 193 Q-12 192 -14 172 Z" fill="#7a2620" stroke="#2a1810" stroke-width="3"/><ellipse cx="0" cy="187" rx="7" ry="4" fill="#ec7d72"/></g>` +
      `<g id="m-grin"><path d="M-20 170 Q0 168 20 170 Q16 192 0 193 Q-16 192 -20 170 Z" fill="#7a2620" stroke="#2a1810" stroke-width="3"/><path d="M-17 171 Q0 169 17 171 L15 176 Q0 175 -15 176 Z" fill="#fff"/><ellipse cx="0" cy="187" rx="9" ry="4" fill="#ec7d72"/></g>` +
      `<ellipse id="m-o" cx="0" cy="180" rx="6.5" ry="8" fill="#7a2620" stroke="#2a1810" stroke-width="3"/>` +
      `<path id="m-flat" d="M-9 179 L9 179" stroke="#2a1810" stroke-width="3.6" stroke-linecap="round"/>` +
      `<path id="m-wavy" d="M-12 179 q4 -4 8 0 q4 4 8 0 q4 -4 8 0" fill="none" stroke="#2a1810" stroke-width="3.4" stroke-linecap="round"/>`;
    const genzHead = () => {
      const GO = 'stroke="#181412" stroke-linejoin="round" stroke-linecap="round"';
      let backPath = '';
      let frontPath = '';
      let shineEl = `<ellipse cx="120" cy="62" rx="42" ry="7" fill="url(#gHairShine)"/>`;

      if (cfg.hair === 'wolfcut') {
        backPath = `<path d="M 58 106 L 44 112 L 56 122 L 49 135 L 65 139 L 61 151 L 78 145 L 162 145 L 179 151 L 175 139 L 191 135 L 184 122 L 196 112 L 182 106 C 188 66, 162 36, 120 36 C 78 36, 52 66, 58 106 Z" fill="url(#gHair)" stroke="#181412" stroke-width="3.8" stroke-linejoin="round"/>`;
        frontPath =
          `<g stroke="#181412" stroke-linejoin="round" stroke-linecap="round">` +
            `<path d="M 103 40 L 111 23 L 122 35 L 136 26 L 133 41 C 167 46, 187 74, 184 114 C 178 103, 173 95, 167 90 C 169 101, 166 110, 160 116 C 159 101, 154 90, 147 83 C 148 96, 144 106, 137 112 C 136 96, 131 84, 123 78 C 122 93, 117 104, 110 111 C 109 96, 104 85, 97 79 C 96 94, 91 105, 84 112 C 84 99, 80 90, 74 86 C 71 97, 65 106, 56 114 C 53 74, 73 46, 103 40 Z" fill="url(#gHair)" stroke-width="3.6"/>` +
            `<path d="M 92 52 C 81 62, 76 74, 74 85" fill="none" stroke-width="2.2"/>` +
            `<path d="M 121 44 C 120 56, 121 68, 123 78" fill="none" stroke-width="2.2"/>` +
            `<path d="M 148 52 C 159 62, 164 75, 167 89" fill="none" stroke-width="2.2"/>` +
          `</g>`;
        shineEl = `<ellipse cx="120" cy="60" rx="44" ry="7" fill="url(#gHairShine)"/>`;
      } else if (cfg.hair === 'pixar_swept') {
        backPath = `<path d="M 62 112 C 58 68, 82 38, 120 38 C 158 38, 182 68, 178 112 L 168 132 L 72 132 Z" fill="url(#gHair)" stroke="#181412" stroke-width="3.8" stroke-linejoin="round"/>`;
        frontPath =
          `<g stroke="#181412" stroke-linejoin="round" stroke-linecap="round">` +
            `<path d="M 64 102 C 59 64, 86 36, 128 38 C 158 39, 181 58, 181 96 C 177 88, 173 83, 168 80 C 169 89, 166 96, 161 101 C 159 86, 148 76, 132 74 C 114 72, 96 76, 82 86 C 81 94, 77 101, 71 105 C 70 97, 67 93, 64 102 Z" fill="url(#gHair)" stroke-width="3.6"/>` +
            `<path d="M 86 58 C 106 49, 134 49, 156 60" fill="none" stroke-width="2.4"/>` +
            `<path d="M 94 68 C 114 61, 136 62, 152 70" fill="none" stroke-width="2.2"/>` +
          `</g>`;
        shineEl = `<ellipse cx="122" cy="54" rx="40" ry="6" fill="url(#gHairShine)"/>`;
      } else {
        backPath = `<path d="M 59 114 C 54 68, 80 38, 120 38 C 160 38, 186 68, 181 114 L 170 134 L 70 134 Z" fill="url(#gHair)" stroke="#181412" stroke-width="3.8" stroke-linejoin="round"/>`;
        frontPath =
          `<g stroke="#181412" stroke-linejoin="round" stroke-linecap="round">` +
            `<path d="M 65 92 C 58 104, 60 116, 66 122 C 68 112, 71 103, 74 96 Z" fill="url(#gHair)" stroke-width="3.2"/>` +
            `<path d="M 175 92 C 182 104, 180 116, 174 122 C 172 112, 169 103, 166 96 Z" fill="url(#gHair)" stroke-width="3.2"/>` +
            `<path d="M 119 41 C 82 39, 57 66, 61 106 C 66 98, 72 91, 79 87 C 77 97, 81 105, 89 109 C 87 98, 92 89, 100 84 C 100 94, 106 101, 114 103 C 107 88, 110 66, 120 53 Z" fill="url(#gHair)" stroke-width="3.6"/>` +
            `<path d="M 118 41 C 156 38, 183 65, 179 106 C 174 98, 168 91, 161 87 C 163 97, 159 105, 151 109 C 153 98, 148 89, 140 84 C 140 94, 134 101, 126 103 C 133 88, 130 66, 118 53 Z" fill="url(#gHair)" stroke-width="3.6"/>` +
            `<path d="M 96 50 C 83 60, 77 73, 76 86" fill="none" stroke-width="2.2"/>` +
            `<path d="M 142 50 C 155 60, 162 73, 163 86" fill="none" stroke-width="2.2"/>` +
          `</g>`;
      }

      const gEyes =
        `<g id="e-open"><g id="eo">` +
          `<ellipse cx="93" cy="126" rx="11" ry="12.5" fill="#ffffff" stroke="#181412" stroke-width="3.5"/>` +
          `<circle cx="94" cy="126.5" r="7.2" fill="#181412"/><circle cx="91" cy="123" r="2.8" fill="#ffffff"/><circle cx="96.5" cy="129.5" r="1.2" fill="#ffffff" opacity="0.8"/>` +
          `<ellipse cx="147" cy="126" rx="11" ry="12.5" fill="#ffffff" stroke="#181412" stroke-width="3.5"/>` +
          `<circle cx="146" cy="126.5" r="7.2" fill="#181412"/><circle cx="143" cy="123" r="2.8" fill="#ffffff"/><circle cx="148.5" cy="129.5" r="1.2" fill="#ffffff" opacity="0.8"/>` +
        `</g><path d="M 79 107 Q 92 100 105 106" fill="none" stroke="#181412" stroke-width="4.4" stroke-linecap="round"/><path d="M 135 106 Q 148 100 161 107" fill="none" stroke="#181412" stroke-width="4.4" stroke-linecap="round"/></g>` +
        `<g id="e-wide"><ellipse cx="93" cy="125" rx="12.5" ry="14" fill="#ffffff" stroke="#181412" stroke-width="3.5"/><circle cx="94" cy="125.5" r="7.6" fill="#181412"/><circle cx="91" cy="122" r="3" fill="#ffffff"/><ellipse cx="147" cy="125" rx="12.5" ry="14" fill="#ffffff" stroke="#181412" stroke-width="3.5"/><circle cx="146" cy="125.5" r="7.6" fill="#181412"/><circle cx="143" cy="122" r="3" fill="#ffffff"/><path d="M 79 103 Q 92 96 105 103" fill="none" stroke="#181412" stroke-width="4.4" stroke-linecap="round"/><path d="M 135 103 Q 148 96 161 103" fill="none" stroke="#181412" stroke-width="4.4" stroke-linecap="round"/></g>` +
        `<g id="e-happy" fill="none" stroke="#181412" stroke-width="4.4" stroke-linecap="round"><path d="M 82 129 Q 93 116 104 129"/><path d="M 136 129 Q 147 116 158 129"/><path d="M 79 107 Q 92 100 105 106"/><path d="M 135 106 Q 148 100 161 107"/></g>` +
        `<g id="e-calm" fill="none" stroke="#181412" stroke-width="4" stroke-linecap="round"><path d="M 82 126 Q 93 134 104 126"/><path d="M 136 126 Q 147 134 158 126"/><path d="M 79 107 Q 92 100 105 106"/><path d="M 135 106 Q 148 100 161 107"/></g>` +
        `<g id="e-flat"><path d="M 81 124 L 105 125" stroke="#181412" stroke-width="4.2" stroke-linecap="round"/><path d="M 135 125 L 159 124" stroke="#181412" stroke-width="4.2" stroke-linecap="round"/><path d="M 84 125 Q 93 137 102 125 Z" fill="#181412"/><path d="M 138 125 Q 147 137 156 125 Z" fill="#181412"/><path d="M 79 108 L 105 110" stroke="#181412" stroke-width="4.2" stroke-linecap="round"/><path d="M 135 110 L 161 108" stroke="#181412" stroke-width="4.2" stroke-linecap="round"/></g>` +
        `<g id="e-wink"><ellipse cx="93" cy="126" rx="11" ry="12.5" fill="#ffffff" stroke="#181412" stroke-width="3.5"/><circle cx="94" cy="126.5" r="7.2" fill="#181412"/><circle cx="91" cy="123" r="2.8" fill="#ffffff"/><path d="M 136 129 Q 147 116 158 129" fill="none" stroke="#181412" stroke-width="4.4" stroke-linecap="round"/><path d="M 79 107 Q 92 100 105 106" fill="none" stroke="#181412" stroke-width="4.4" stroke-linecap="round"/><path d="M 135 106 Q 148 100 161 107" fill="none" stroke="#181412" stroke-width="4.4" stroke-linecap="round"/></g>` +
        `<g id="e-sad"><ellipse cx="93" cy="127" rx="10.5" ry="12" fill="#ffffff" stroke="#181412" stroke-width="3.5"/><circle cx="94" cy="127.5" r="6.8" fill="#181412"/><circle cx="91" cy="124" r="2.6" fill="#ffffff"/><ellipse cx="147" cy="127" rx="10.5" ry="12" fill="#ffffff" stroke="#181412" stroke-width="3.5"/><circle cx="146" cy="127.5" r="6.8" fill="#181412"/><circle cx="143" cy="124" r="2.6" fill="#ffffff"/><path d="M 79 111 L 105 106" fill="none" stroke="#181412" stroke-width="4.4" stroke-linecap="round"/><path d="M 135 106 L 161 111" fill="none" stroke="#181412" stroke-width="4.4" stroke-linecap="round"/></g>`;

      const gMouths =
        `<path id="m-smile" d="M 109 152 Q 120 160 131 152" fill="none" stroke="#181412" stroke-width="3.2" stroke-linecap="round"/>` +
        `<g id="m-open"><path d="M 107 149 Q 120 151 133 149 C 133 165, 107 165, 107 149 Z" fill="#881b1b" stroke="#181412" stroke-width="3.2" stroke-linejoin="round"/><path d="M 112 158 Q 120 154 128 158 C 125 162, 115 162, 112 158 Z" fill="#e05252"/></g>` +
        `<g id="m-grin"><path d="M 105 148 Q 120 150 135 148 C 134 165, 106 165, 105 148 Z" fill="#881b1b" stroke="#181412" stroke-width="3.2" stroke-linejoin="round"/><path d="M 108 149 Q 120 151 132 149 L 130 154 Q 120 155 110 154 Z" fill="#fff"/></g>` +
        `<ellipse id="m-o" cx="120" cy="155" rx="5.5" ry="7" fill="#881b1b" stroke="#181412" stroke-width="3.2"/>` +
        `<path id="m-flat" d="M 111 154 L 129 154" fill="none" stroke="#181412" stroke-width="3.2" stroke-linecap="round"/>` +
        `<path id="m-wavy" d="M 109 154 q 4 -3 7 0 q 4 3 7 0 q 4 -3 7 0" fill="none" stroke="#181412" stroke-width="3.2" stroke-linecap="round"/>`;

      const gShades =
        `<g id="shades">` +
          `<path d="M 67 120 L 76 120 M 113 121 L 127 121 M 164 120 L 173 120" stroke="#181412" stroke-width="4" stroke-linecap="round"/>` +
          `<rect x="75" y="114" width="38" height="24" rx="7" fill="#18181b" stroke="#111113" stroke-width="3.2"/>` +
          `<path d="M 83 118 L 91 134 M 93 118 L 98 128" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.35"/>` +
          `<rect x="127" y="114" width="38" height="24" rx="7" fill="#18181b" stroke="#111113" stroke-width="3.2"/>` +
          `<path d="M 135 118 L 143 134 M 145 118 L 150 128" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.35"/>` +
        `</g>`;

      return `<g id="head">` +
        `<g transform="translate(-168, -48) scale(1.4)">` +
          backPath +
          `<path d="M 66 116 C 50 112, 48 142, 67 144 Z" fill="url(#gSkin)" stroke="#181412" stroke-width="3.6" stroke-linejoin="round"/>` +
          `<path d="M 62 123 C 56 125, 56 134, 62 136" fill="none" stroke="${skinStops[4]}" stroke-width="2.4" stroke-linecap="round"/>` +
          `<path d="M 174 116 C 190 112, 192 142, 173 144 Z" fill="url(#gSkin)" stroke="#181412" stroke-width="3.6" stroke-linejoin="round"/>` +
          `<path d="M 178 123 C 184 125, 184 134, 178 136" fill="none" stroke="${skinStops[4]}" stroke-width="2.4" stroke-linecap="round"/>` +
          `<path d="M 65 104 C 65 60, 175 60, 175 104 C 175 152, 154 176, 120 176 C 86 176, 65 152, 65 104 Z" fill="url(#gSkin)" stroke="#181412" stroke-width="3.8" stroke-linejoin="round"/>` +
          `<path d="M 70 96 C 95 110, 145 110, 170 96 C 170 114, 145 122, 120 122 C 95 122, 70 114, 70 96 Z" fill="url(#gSkinShadow)"/>` +
          `<g id="face">` +
            `<ellipse id="blushL" cx="83" cy="138" rx="6" ry="3.2" fill="#f29b88" opacity="0.38"/>` +
            `<ellipse id="blushR" cx="157" cy="138" rx="6" ry="3.2" fill="#f29b88" opacity="0.38"/>` +
            `<g id="eyes">${gEyes}</g>` +
            `<path d="M 118 138 Q 120 141 123 138.5" fill="none" stroke="${skinStops[4]}" stroke-width="2.6" stroke-linecap="round"/>` +
            `<g id="mouth">${gMouths}</g>` +
          `</g>` +
          `<g id="shadesG">${gShades}</g>` +
          `<g id="hairF">${frontPath}${shineEl}</g>` +
          `<g id="ahoge"></g>` +
        `</g>` +
      `</g>`;
    };

    const headBlock = isGenz ? genzHead() : ` <g id="head">
  ${hairBack}
  ${isPixar
    ? `<ellipse cx="-82" cy="154" rx="14" ry="18" fill="${skinStops[1]}" ${O}/><ellipse cx="82" cy="154" rx="14" ry="18" fill="${skinStops[1]}" ${O}/><path d="M-84 148 Q-78 154 -82 162 M84 148 Q78 154 82 162" stroke="${skinStops[4]}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="-80" cy="146" rx="10" ry="14" fill="${skinStops[1]}" ${O}/><ellipse cx="80" cy="146" rx="10" ry="14" fill="${skinStops[1]}" ${O}/>`}
  ${isPixar
    ? `<path d="M-76 122 C-76 74 -44 56 0 56 C44 56 76 74 76 122 C80 162 66 198 0 202 C-66 198 -80 162 -76 122 Z" fill="${SK}" ${O}/>`
    : `<ellipse cx="0" cy="134" rx="78" ry="71" fill="${SK}" ${O}/>`}
  <path d="M-74 112 Q0 140 74 112 L74 100 Q0 128 -74 100 Z" fill="rgba(120,65,40,0.22)"/>
  <g id="face"><ellipse id="blushL" cx="-47" cy="166" rx="15" ry="8.5" fill="${isSawo ? '#e07a68' : '#f59a9a'}" opacity="0.58"/><ellipse id="blushR" cx="47" cy="166" rx="15" ry="8.5" fill="${isSawo ? '#e07a68' : '#f59a9a'}" opacity="0.58"/>
   <g id="eyes">${eyes}</g>${isPixar ? `<ellipse cx="0" cy="162" rx="8.5" ry="5.5" fill="${skinStops[4]}" opacity="0.55"/><ellipse cx="-1.5" cy="160.5" rx="3.2" ry="1.8" fill="rgba(255,255,255,0.45)"/>` : ''}<g id="mouth">${mouths}</g></g>
  <g id="hairF">${hairFront}</g>
  <g id="ahoge">${ahogeSvg}</g>
  <g id="shadesG">${shades}</g>
 </g>`;

    return `<svg width="100%" height="100%" viewBox="-160 -20 320 430" overflow="visible">
<defs>
<filter id="stk" x="-30%" y="-30%" width="160%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius="4.5" result="d"/><feFlood flood-color="#e8f1ff"/><feComposite in2="d" operator="in" result="rim"/>
<feMorphology in="SourceAlpha" operator="dilate" radius="7" result="d2"/><feGaussianBlur in="d2" stdDeviation="9" result="g"/><feFlood id="glowCol" flood-color="#3b82f6" flood-opacity="0.85"/><feComposite in2="g" operator="in" result="glow"/>
<feMerge><feMergeNode in="glow"/><feMergeNode in="rim"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<radialGradient id="gSkin" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="${skinStops[0]}"/><stop offset="0.7" stop-color="${skinStops[1]}"/><stop offset="1" stop-color="${skinStops[2]}"/></radialGradient>
<linearGradient id="gSkinShadow" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#cf9b74" stop-opacity="0.42"/><stop offset="100%" stop-color="#cf9b74" stop-opacity="0"/></linearGradient>
<linearGradient id="gHair" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#35302e"/><stop offset="50%" stop-color="#24201f"/><stop offset="100%" stop-color="#171413"/></linearGradient>
<linearGradient id="gHairShine" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#4e4744" stop-opacity="0"/><stop offset="50%" stop-color="#574f4c" stop-opacity="0.65"/><stop offset="100%" stop-color="#4e4744" stop-opacity="0"/></linearGradient>
<linearGradient id="gTee" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${OF.tee[0]}"/><stop offset="0.25" stop-color="${OF.tee[1]}"/><stop offset="0.7" stop-color="${OF.tee[2]}"/><stop offset="1" stop-color="${OF.tee[3]}"/></linearGradient>
<linearGradient id="gPant" x1="0" y1="0" x2="1" y2="0.3"><stop offset="0" stop-color="${OF.pant[0]}"/><stop offset="0.5" stop-color="${OF.pant[1]}"/><stop offset="1" stop-color="${OF.pant[2]}"/></linearGradient>
<linearGradient id="gShoe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d8d2ca"/></linearGradient>
<radialGradient id="gIris" cx="50%" cy="70%" r="70%"><stop offset="0" stop-color="#6b3d24"/><stop offset="0.55" stop-color="#2a170d"/><stop offset="1" stop-color="#120a06"/></radialGradient>
<linearGradient id="gLens" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a2a33"/><stop offset="0.5" stop-color="#0b0b0e"/><stop offset="1" stop-color="#18181f"/></linearGradient>
</defs>
<ellipse id="shadow" cx="0" cy="398" rx="78" ry="11" fill="rgba(0,0,0,0.55)"/>
<g id="body" filter="url(#stk)">
 <g id="legs">${leg('L')}${leg('R')}<path d="M-50 294 L50 294 L50 306 L-50 306 Z" fill="${OF.belt}" ${O}/></g>
 <g id="torso"><rect x="-13" y="192" width="26" height="22" fill="${skinStops[2]}" ${O}/><path d="M-46 212 C-30 203 30 203 46 212 L54 300 C30 307 -30 307 -54 300 Z" fill="${TEE}" ${O}/>
  <path d="M-30 280 Q0 290 30 280" stroke="rgba(0,0,0,0.16)" stroke-width="3" fill="none"/><path d="M-20 250 Q-14 262 -22 272" stroke="rgba(0,0,0,0.12)" stroke-width="2.5" fill="none"/>
  ${torsoExtra}${emblemSvg}</g>
 <g id="armFrontL" transform="translate(-45,218)">${arm('L')}</g><g id="armFrontR" transform="translate(45,218)">${arm('R')}</g>
 ${headBlock}
</g></svg>`;
  };

  function boot() {
    const TL = window.TL, DIR = window.DIR || './';
    if (!TL) throw new Error('no timeline.js in ' + DIR + ' — run build-timeline.mjs first');
    if (typeof window.VIDEO !== 'function') throw new Error('no scenes.js in ' + DIR + ' (it must set window.VIDEO = E => { … })');
    const film = document.getElementById('film');

    // ---------- timeline lookups ----------
    const S = Object.fromEntries(TL.sections.map(s => [s.id, s]));
    const norm = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, '');
    const K = (id, w, n = 0) => { if (!S[id]) throw new Error(`no section "${id}"`); let c = 0; const q = norm(w); for (const t of S[id].tokens) { const d = norm(t.d); if (d === q || d.startsWith(q + ' ') || d.startsWith(q)) { if (c === n) return t; c++; } } throw new Error(`no token "${w}" in ${id}`); };
    const T = (id, w, n) => K(id, w, n).t0;
    const TE = (id, w, n) => K(id, w, n).t1;
    const mid = (a, b) => +((S[a].end + S[b].start) / 2).toFixed(3);
    const CUES = []; const cue = (f, t, g = 0.08, len, off = 0) => CUES.push([f, +Math.max(0, t).toFixed(3), g, len ?? null, off]);
    const ALLTOK = TL.sections.flatMap(s => s.tokens);

    // ---------- assets ----------
    const IM = {}; const loads = [];
    const load = (src, opt) => { if (IM[src] !== undefined) return; IM[src] = null; loads.push(new Promise(res => { const i = new Image(); i.onload = () => i.decode().then(() => { IM[src] = i; res(); }, () => { IM[src] = i; res(); }); i.onerror = () => { if (!opt) console.error('missing ' + src); res(); }; i.src = src; })); };
    load(MARK, true);

    // ---------- layers: world (static stage) → cam (moves with the camera) → film overlays ----------
    const world = h('div', 'L'); film.appendChild(world);
    const L = (p = world) => { const e = h('div', 'L'); p.appendChild(e); return e; };
    const bg = L(), glow = L(), spotL = L();
    const cam = L(); cam.style.transformOrigin = '540px 1100px';
    const gridEl = h('canvas', 'L'); gridEl.width = W; gridEl.height = H; cam.appendChild(gridEl); const grid = gridEl.getContext('2d');
    const starEl = h('canvas', 'L'); starEl.width = W; starEl.height = H; cam.appendChild(starEl); const star = starEl.getContext('2d');
    const ghostL = L(cam); ghostL.dataset.free = '1';
    const backL = L(cam); // scene pieces behind the character
    const charL = L(cam);
    const sceneL = L(cam); // scene pieces in front of the character (cards)
    const vign = A(world, 0, 0, W, H, '', '', { background: 'radial-gradient(ellipse 85% 75% at 50% 52%, transparent 50%, rgba(0,0,0,0.72) 100%)' });
    const sweepEl = A(world, 0, 0, W, H, '', '', { mixBlendMode: 'screen', pointerEvents: 'none' });
    const chapL = L(film);
    const capL = h('div', 'L'); capL.id = 'cap'; film.appendChild(capL);
    const topL = L(film); // overlays over everything except the flash (end cards)
    const flashEl = A(film, 0, 0, W, H, '', '', { background: 'radial-gradient(ellipse at 50% 45%, #fff6ee, #ffd9bf)', opacity: 0, pointerEvents: 'none' });
    const STARS = []; { const r = rng(5); for (let i = 0; i < 110; i++) STARS.push({ x: r() * W, y: r() * H, s: 0.8 + r() * 2.2, v: 3 + r() * 9, a: 0.15 + r() * 0.55, ph: r() * 6.3, z: 0.4 + r() * 0.8 }); }
    const DUST = []; { const r = rng(9); for (let i = 0; i < 40; i++) DUST.push({ x: 380 + r() * 260, y: 700 + r() * 760, s: 1 + r() * 2.5, v: 6 + r() * 16, ph: r() * 6.3 }); }

    // the floor: a perspective grid that fades up into the dark (redrawn when its colour changes)
    let gridKey = '';
    const drawGrid = c => {
      const key = c.map(Math.round).join(','); if (key === gridKey) return; gridKey = key;
      grid.clearRect(0, 0, W, H); const hz = 1060, vx = 540;
      grid.lineWidth = 1.4;
      for (let i = -18; i <= 18; i++) { const g = grid.createLinearGradient(0, hz, 0, H); g.addColorStop(0, rgb(c, 0)); g.addColorStop(1, rgb(c, 0.2)); grid.strokeStyle = g; grid.beginPath(); grid.moveTo(vx + i * 14, hz); grid.lineTo(vx + i * 150, H); grid.stroke(); }
      for (let j = 1; j < 16; j++) { const y = hz + Math.pow(j / 15, 2.1) * (H - hz); grid.strokeStyle = rgb(c, 0.02 + 0.17 * j / 15); grid.beginPath(); grid.moveTo(0, y); grid.lineTo(W, y); grid.stroke(); }
    };

    // ---------- registries a video fills ----------
    const SCENES = [], CHAPS = [], ACTS = [], GHOSTS = [], FLASH = [], SHAKE = [], SWEEPS = [], CAMK = [{ t: -9, z: 1, x: 0, y: 0, r: 0, d: 0 }], PUNCH = [];
    let MUSIC = null, CAPTICK = 0.035; const CAPHIDE = [];
    const act = (kind, t0, t1, fade = 0.3) => { if (!['blue', 'red', 'spot', 'dark'].includes(kind)) throw new Error('act kind ' + kind); ACTS.push({ kind, t0, t1, fade }); };
    const theme = t => { const o = { blue: 0, red: 0, spot: 0, dark: 0 }; for (const a of ACTS) if (t >= a.t0 - a.fade && t < a.t1 + a.fade) { const k = Math.min(ease((t - a.t0 + a.fade) / Math.max(0.01, a.fade)), ease((a.t1 + a.fade - t) / Math.max(0.01, a.fade))); o[a.kind] = Math.max(o[a.kind], k); } return o; };
    // scene(t0, t1, build): build(front, back) gets two roots: front (over the character) and back (behind it)
    const scene = (t0, t1, build) => { const root = h('div', 'sc'); sceneL.appendChild(root); const rb = h('div', 'sc'); backL.appendChild(rb); const upd = build(root, rb); SCENES.push({ t0, t1, root, rb, upd }); };
    const center = (p, y, html, cls = '', style = {}) => { const row = A(p, SAFE.x0, y, SAFE.x1 - SAFE.x0, null, '', '', { display: 'flex', justifyContent: 'center' }); const e = h('div', cls, style, html); row.appendChild(e); return { row, e }; };
    // a dark-glass card; card.hot(k, colour) per frame lights its border
    const card = (p, x, y, w, hh, html = '', o = {}) => { const e = A(p, x, y, w, hh, 'gc', html, o.style || {}); e.hot = (k, c = OR) => { e.style.borderColor = k > 0.01 ? c : ''; e.style.boxShadow = k > 0.01 ? `0 24px 60px rgba(0,0,0,0.55), 0 0 ${(34 * k).toFixed(0)}px ${c}${Math.round(k * 130).toString(16).padStart(2, '0')}, inset 0 0 0 1px ${c}${Math.round(k * 200).toString(16).padStart(2, '0')}` : ''; }; if (o.hot) e.hot(1, o.hot === true ? OR : o.hot); return e; };
    const tag = (p, x, y, text, o = {}) => A(p, x, y, null, null, 'tg' + (o.hot ? ' hot' : ''), `<i></i>${text}`, o.style || {});
    // chapter(n, label, t0): the bar flips to it; o.sweep (default on, not for 1) runs a light sweep + whoosh on the change
    const chapter = (n, label, t0, o = {}) => { CHAPS.push({ n, label, t0 }); if (n > 1 && o.sweep !== false) sweep(t0 - 0.12, o.dir ?? (n % 2 ? 1 : -1)); };
    const ghost = (text, t0, t1, o = {}) => { const e = A(ghostL, 0, (o.y ?? SAFE.capBottom - 170), W, null, 'ghost', text, { textAlign: 'center', whiteSpace: 'nowrap' }); GHOSTS.push({ e, t0, t1, drift: o.drift ?? 34 }); };
    const flash = (t, k = 0.6, d = 0.22, hold = 0) => FLASH.push([t, k, d, hold]);
    const shake = (t, k = 14, d = 0.3) => SHAKE.push([t, k, d]);
    // sweep(t, dir): a diagonal light band crosses the frame, centred at t (0.6 s), with a whoosh
    const sweep = (t, dir = 1, k = 1) => { SWEEPS.push([t, dir, k]); cue('whoosh2', t - 0.25, 0.05 * k); };
    // camera: cam(t, { z, x, y, r }, d) eases to that framing over d seconds; punch(t, k) is a quick zoom kick
    const camTo = (t, o = {}, d = 0.6) => (CAMK.push({ t, z: o.z ?? 1, x: o.x ?? 0, y: o.y ?? 0, r: o.r ?? 0, d }), E);
    const punch = (t, k = 0.06, d = 0.28) => PUNCH.push([t, k, d]);

    // ---------- the character ----------
    const isGenzChar = (() => {
      const c = TL.character || {};
      return c.face === 'genz' || c.hair === 'comma' || c.hair === 'wolfcut' || c.hair === 'pixar_swept';
    })();
    const chEl = A(charL, 0, 0, 320 * 1.32, 430 * 1.32, '', chibiSVG(TL.character), { transformOrigin: '50% 95.3%' });
    const q = id => chEl.querySelector('#' + id);
    const CH = { body: q('body'), head: q('head'), face: q('face'), hairF: q('hairF'), ahoge: q('ahoge'), shadow: q('shadow'), shades: q('shadesG'), legs: { L: q('legL'), R: q('legR') }, blush: [q('blushL'), q('blushR')], eyes: Object.fromEntries(EYES.filter(e => e !== 'shades').map(e => [e, q('e-' + e)])), mouth: { smile: q('m-smile'), open: q('m-open'), grin: q('m-grin'), o: q('m-o'), flat: q('m-flat'), wavy: q('m-wavy') }, arm: { L: q('armFrontL'), R: q('armFrontR') }, fore: { L: q('foreL'), R: q('foreR') }, fin: { L: q('finL'), R: q('finR') }, glowCol: q('glowCol') };
    const CK = { at: [{ t: -9, x: SAFE.cx, y: 1470, s: 1, d: 0 }], pose: [{ t: -9, p: 'idle' }], eyes: [{ t: -9, e: 'open' }], shades: [{ t: -9, m: 'off', d: 0 }], mouth: [], hop: [], look: [{ t: -9, r: 0, x: 0 }], blush: [{ t: -9, k: 0.62 }] };
    const chibi = {
      // at(t, x, y, scale, d): walk/slide there over d s (legs swing + footsteps when the move is sideways)
      at: (t, x, y = 1470, s = 1, d = 0.5, o = {}) => (CK.at.push({ t, x, y, s, d, walk: o.walk ?? null }), chibi),
      pose: (t, p) => { if (!POSES[p]) throw new Error('pose ' + p); CK.pose.push({ t, p }); return chibi; },
      eyes: (t, e) => { if (!EYES.includes(e) || e === 'shades') throw new Error('eyes ' + e); CK.eyes.push({ t, e }); return chibi; },
      // shades(t, 'drop' | 'throw' | 'on' | 'off'): drop = fall onto the face with a bounce; throw = flung off spinning
      shades: (t, m) => { if (m === true) m = 'on'; if (m === false) m = 'off'; CK.shades.push({ t, m }); if (m === 'throw') cue('throw', t - 0.05, 0.06); if (m === 'drop') { cue('swdown', t - 0.1, 0.04); cue('click', t + 0.3, 0.05); } return chibi; },
      mouth: (t0, t1, m) => (CK.mouth.push({ t: t0, t0, t1, m }), chibi),
      hop: (t, k = 1, snd = true) => { CK.hop.push({ t, k }); if (snd) cue('boing', t - 0.02, 0.035 * Math.min(1.4, k)); return chibi; },
      tilt: (t, r) => (CK.look.push({ t, r, x: lastBefore(CK.look, t)[0].x }), chibi),
      look: (t, x, r) => (CK.look.push({ t, x, r: r ?? lastBefore(CK.look, t)[0].r }), chibi),
      blush: (t, k) => (CK.blush.push({ t, k }), chibi),
    };
    function lastBefore(arr, t) { let a = arr[0], i0 = 0; arr.forEach((k, i) => { if (k.t <= t) { a = k; i0 = i; } }); return [a, arr[i0 - 1] || a, i0]; }
    const sortCK = () => Object.values(CK).forEach(a => a.sort((x, y) => x.t - y.t));
    const charPos = t => { const [a, pa] = lastBefore(CK.at, t), k = a.d ? eio((t - a.t) / a.d) : 1; return { x: lerp(pa.x, a.x, k), y: lerp(pa.y, a.y, k), s: lerp(pa.s, a.s, k), moving: a.d && t > a.t && t < a.t + a.d ? a : null, k, pa, a }; };
    const updChibi = t => {
      const P0 = charPos(t), sc = P0.s * 1.32;
      // walking: a step every 0.2 s while a sideways move runs (legs swing, body bobs)
      let walk = 0, stepBob = 0;
      if (P0.moving && Math.abs(P0.a.x - P0.pa.x) > 30 && P0.a.walk !== false) { const u = t - P0.a.t, fade = Math.sin(PI * clamp(u / P0.a.d)); walk = Math.sin(u * PI / 0.2) * 16 * Math.min(1, fade * 2.5); stepBob = -Math.abs(Math.sin(u * PI / 0.2)) * 14 * Math.min(1, fade * 2.5); }
      let hopY = 0, squash = 0;
      for (const hp of CK.hop) { const u = (t - hp.t) / 0.4; if (u >= -0.15 && u < 0) squash = Math.max(squash, 0.08 * hp.k * (1 + u / 0.15) * 0); if (u >= -0.12 && u < 0) squash = Math.max(squash, 0.07 * hp.k * (u + 0.12) / 0.12); if (u >= 0 && u < 1) { hopY -= Math.sin(u * PI) * 46 * hp.k; squash = Math.min(squash, -0.06 * hp.k * Math.sin(u * PI)); } if (u >= 1 && u < 1.45) squash = Math.max(squash, 0.09 * hp.k * Math.sin((u - 1) / 0.45 * PI)); }
      const bob = Math.sin(t * 2 * PI / 1.6) * 3.2, breathe = 1 + Math.sin(t * 2 * PI / 1.6 + 0.6) * 0.01;
      const sy = breathe * (1 - squash), sx = (1 / breathe) * (1 + squash * 0.8);
      const wpx = 320 * sc, hpx = 430 * sc;
      chEl.style.width = px(wpx); chEl.style.height = px(hpx);
      chEl.style.left = px(P0.x - wpx / 2); chEl.style.top = px(P0.y - hpx * (410 / 430));
      const lean = P0.moving ? Math.sign(P0.a.x - P0.pa.x) * 4 * Math.sin(PI * clamp((t - P0.a.t) / P0.a.d)) : 0;
      chEl.style.transform = `translateY(${(hopY + bob + stepBob).toFixed(1)}px) rotate(${lean.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
      CH.shadow.setAttribute('transform', `translate(0 ${((-hopY - bob - stepBob) / sc).toFixed(1)}) translate(0 398) scale(${(1 + hopY / 260).toFixed(3)} 1) translate(0 -398)`);
      CH.legs.L.setAttribute('transform', `rotate(${walk.toFixed(2)} -26 300)`); CH.legs.R.setAttribute('transform', `rotate(${(-walk).toFixed(2)} 26 300)`);
      // pose: blend from the previous pose with a little overshoot
      const [p, pp] = lastBefore(CK.pose, t), kp = back(clamp((t - p.t) / 0.28), 1.25);
      const P = POSES[p.p];
      for (const s of ['L', 'R']) {
        const A0 = POSES[pp.p][s], A1 = P[s];
        let a1 = lerp(A0[0], A1[0], kp), a2 = lerp(A0[1], A1[1], kp);
        if (P.wig && P.wig.includes(s)) a2 += Math.sin(t * 2 * PI * 2.6 + (s === 'L' ? 1.4 : 0)) * 22 * clamp((t - p.t) / 0.2);
        if (P.wag === s) a1 += Math.sin(t * 2 * PI * 3.2) * 10 * clamp((t - p.t) / 0.2);
        a1 += Math.sin(t * 2 * PI / 1.6 + (s === 'L' ? 0 : 1)) * 2.2;
        if (P0.moving && p.p === 'idle') a1 += (s === 'L' ? 1 : -1) * walk * 0.9;
        const sg = s === 'R' ? -1 : 1;
        CH.arm[s].setAttribute('transform', `translate(${s === 'R' ? 45 : -45},218) rotate(${(sg * a1).toFixed(2)})`);
        CH.fore[s].setAttribute('transform', `translate(0,42) rotate(${(sg * a2).toFixed(2)})`);
        CH.fin[s].style.display = P.fin === s && kp > 0.5 ? 'block' : 'none';
      }
      // head: tilt + look + nod on the spoken words; the face slides toward where he looks; the ahoge lags behind
      const [lk, plk] = lastBefore(CK.look, t), kl = eio((t - lk.t) / 0.3);
      const tilt = lerp(plk.r, lk.r, kl), lx = lerp(plk.x, lk.x, kl);
      const talking = ALLTOK.find(k => t >= k.t0 && t < k.t1);
      const nod = talking ? Math.sin((t - talking.t0) * PI * 3.4) * 1.8 : 0;
      const headR = tilt + Math.sin(t * 2 * PI / 3.1) * 1.6 + nod + lean * 0.5;
      CH.head.setAttribute('transform', `rotate(${headR.toFixed(2)} 0 200) translate(0 ${(-hopY * 0.04).toFixed(1)})`);
      CH.face.setAttribute('transform', `translate(${(lx * 9).toFixed(1)} ${(Math.abs(lx) * 1.5).toFixed(1)})`);
      CH.hairF.setAttribute('transform', `translate(${(lx * 3).toFixed(1)} 0)`);
      const sway = Math.sin(t * 2 * PI * 0.9) * 7 - headR * 1.6 + (hopY < -2 ? 14 : 0) + walk * 0.6;
      CH.ahoge.setAttribute('transform', `rotate(${sway.toFixed(2)} 8 28)`);
      const [bl, pbl] = lastBefore(CK.blush, t); const bk = lerp(pbl.k, bl.k, clamp((t - bl.t) / 0.3)); CH.blush.forEach(b => b.setAttribute('opacity', bk.toFixed(2)));
      // eyes + blink (+ a double blink now and then)
      const [ey] = lastBefore(CK.eyes, t); const bp = (t + 0.7) % 3.3, blink = (ey.e === 'open' || ey.e === 'wide' || ey.e === 'sad') && (bp < 0.12 || (Math.floor((t + 0.7) / 3.3) % 3 === 1 && bp > 0.22 && bp < 0.32)) && t - ey.t > 0.3;
      const eyeIn = back(clamp((t - ey.t) / 0.16), 2);
      const ex = isGenzChar ? 120 : 0, eyY = isGenzChar ? 126 : 144;
      for (const [k, el] of Object.entries(CH.eyes)) {
        el.style.display = k === ey.e ? 'inline' : 'none';
        if (k === ey.e) {
          el.setAttribute('transform', blink
            ? `translate(${ex} ${eyY}) scale(1 0.12) translate(${-ex} ${-eyY})`
            : `translate(${ex} ${eyY}) scale(1 ${eyeIn.toFixed(3)}) translate(${-ex} ${-eyY})`);
        }
      }
      // shades: drop (fall + bounce onto the face) · throw (flung up and away, spinning) · on/off (instant)
      const [sh] = lastBefore(CK.shades, t), u = t - sh.t;
      const sx0 = isGenzChar ? 120 : 0, sy0 = isGenzChar ? 126 : 140;
      let sTf = 'translate(0 -900)', covered = false;
      if (sh.m === 'on') { sTf = ''; covered = true; }
      else if (sh.m === 'drop') { const k = clamp(u / 0.42); const yy = k < 1 ? lerp(-330, 0, eo(k)) + (k > 0.6 ? -Math.sin((k - 0.6) / 0.4 * PI) * 14 : 0) : 0; sTf = `translate(0 ${yy.toFixed(1)}) rotate(${((1 - eo(k)) * -18).toFixed(1)} ${sx0} ${sy0})`; covered = k > 0.75; }
      else if (sh.m === 'throw') { const k = clamp(u / 0.75); sTf = k >= 1 ? 'translate(0 -900)' : `translate(${(eo(k) * 210).toFixed(1)} ${(-k * 900 + Math.sin(k * PI) * -60).toFixed(1)}) rotate(${(k * 560).toFixed(1)} ${sx0} ${sy0})`; covered = k < 0.04; }
      CH.shades.setAttribute('transform', sTf); CH.shades.style.display = sTf === 'translate(0 -900)' ? 'none' : 'inline';
      if (covered) for (const el of Object.values(CH.eyes)) el.style.display = 'none';
      // mouth: an override, else smooth lip flaps on the spoken words, else a smile
      const mo = CK.mouth.find(m => t >= m.t0 && t < m.t1);
      let m = ey.e === 'happy' ? 'grin' : 'smile', open = 0;
      if (mo) m = mo.m;
      else if (talking) {
        const dur = Math.max(0.08, talking.t1 - talking.t0);
        const uu = (t - talking.t0) / dur;
        const flap = Math.sin(uu * PI * Math.max(1, Math.round(dur / 0.16)));
        open = 0.5 - 0.5 * Math.cos(Math.abs(flap) * PI);
        m = open > 0.18 ? (ey.e === 'happy' ? 'grin' : 'open') : 'o';
      } else if (ey.e === 'happy') m = 'smile';
      const mx = isGenzChar ? 120 : 0, my = isGenzChar ? 150 : 171;
      for (const [k, el] of Object.entries(CH.mouth)) el.style.display = k === m ? 'inline' : 'none';
      if (m === 'open' || m === 'grin') {
        const el = CH.mouth[m];
        const sxM = (0.94 + 0.10 * open).toFixed(3);
        const syM = (mo ? 1 : 0.55 + 0.45 * open).toFixed(3);
        el.setAttribute('transform', `translate(${mx} ${my}) scale(${sxM} ${syM}) translate(${-mx} ${-my})`);
      }
    };

    // ---------- the video ----------
    const E = {
      W, H, PI, SAFE, COL, ...COL, TL, S, K, T, TE, mid, fmt, DIR, ICON, MARK, POSES,
      clamp, lerp, ease, eo, ei, eio, back, elastic, rng, px, hex, mixA, rgb, h, A, st, show, typed, caretOn, hover,
      IM, load, cue, scene, center, card, tag, chapter, ghost, act, flash, shake, sweep, cam: camTo, punch, chibi, charPos, topL,
      capTicks: g => { CAPTICK = g; }, hideCaptions: (a, b) => CAPHIDE.push([a, b]),
      music: plan => { MUSIC = plan; },
      stats: { edits: 0 }, title: document.title, coverAt: null,
    };
    window.VIDEO(E);
    sortCK(); CHAPS.sort((a, b) => a.t0 - b.t0); CAMK.sort((a, b) => a.t - b.t);
    const NCH = Math.max(...CHAPS.map(c => c.n), 1);
    // automatic sounds: a soft tick each time the caption pill lands on a word; footsteps on every walk
    if (CAPTICK > 0) ALLTOK.forEach((k, i) => { if (!k.key) cue('tick' + (1 + (i % 3)), k.t0 - 0.01, CAPTICK); });
    for (const a of CK.at) { const i = CK.at.indexOf(a), pa = CK.at[i - 1]; if (!pa || !a.d || a.walk === false || Math.abs(a.x - pa.x) <= 30) continue; for (let u = 0.1, n = 0; u < a.d - 0.05; u += 0.2, n++) cue('step' + (1 + n % 2), a.t + u, 0.05); }

    // ---------- chapter bar ("● 03 / 11 — PRICE" + progress line) ----------
    const chapRow = A(chapL, SAFE.x0 + 6, SAFE.chapY, 880, null, 'mono', '', { fontSize: '22px', color: COL.MUTED, letterSpacing: '0.12em', display: 'flex', alignItems: 'center', gap: '12px' });
    const chDot = h('i', '', { display: 'block', width: '10px', height: '10px', borderRadius: '50%', background: OR, boxShadow: `0 0 12px ${OR}` });
    const chNum = h('b', '', { color: COL.INK, display: 'inline-block' }); const chLab = h('span');
    chapRow.append(chDot, chNum, chLab);
    const chLine = A(chapL, SAFE.x0 + 6, SAFE.chapY + 42, 880, 2, '', '', { background: 'rgba(255,255,255,0.1)' });
    const chFill = A(chLine, 0, 0, 0, 2, '', '', { background: `linear-gradient(90deg, ${OR}, #93c5fd)`, boxShadow: `0 0 10px ${OR}` });
    const chHead = A(chLine, 0, -3, 8, 8, '', '', { borderRadius: '50%', background: '#dbeafe', boxShadow: `0 0 14px ${OR}` });
    const GL = '█▓▒░#%&*/\\<>';
    const updChapter = t => {
      let c = null, pc = null; for (const x of CHAPS) if (t >= x.t0 - 0.05) { pc = c; c = x; }
      if (!c) { chapRow.style.opacity = 0; chLine.style.opacity = 0; return; }
      chapRow.style.opacity = chLine.style.opacity = 1;
      const pad = String(c.n).padStart(2, '0'), ofs = String(NCH).padStart(2, '0'), u = t - c.t0;
      chNum.textContent = pad; chNum.style.transform = `translateY(${(u < 0.2 ? (1 - eo(u / 0.2)) * -14 : 0).toFixed(1)}px)`;
      const lab = ` / ${ofs} — ${c.label}`, k = clamp(u / 0.35), n = Math.round(lab.length * k);
      chLab.textContent = lab.slice(0, n) + (k < 1 ? [...Array(Math.min(3, lab.length - n))].map((_, i) => GL[(Math.floor(t * 40) + i) % GL.length]).join('') : '');
      const w0 = pc ? pc.n / NCH : 0, w1 = c.n / NCH, fw = 880 * lerp(w0, w1, eo(u / 0.6));
      chFill.style.width = px(fw); chHead.style.left = px(fw - 4); chHead.style.opacity = (0.6 + 0.4 * Math.sin(t * 6)).toFixed(2);
      chDot.style.opacity = (0.6 + 0.4 * Math.sin(t * 5)).toFixed(2);
    };

    // ---------- captions: mid-screen chunks; the pill hops word to word, key words orange serif italic ----------
    const CHK = [];
    TL.sections.forEach(s => { let cur = null; s.tokens.forEach(k => { if (k.br || !cur) { cur = { toks: [], sec: s.id }; CHK.push(cur); } cur.toks.push(k); }); });
    CHK.forEach(c => { c.t0 = c.toks[0].t0 - 0.05; }); CHK.forEach((c, i) => { c.t1 = i + 1 < CHK.length ? Math.min(CHK[i + 1].t0, c.toks.at(-1).t1 + 0.9) : c.toks.at(-1).t1 + 1.0; });
    const capRow = A(capL, SAFE.x0, 0, SAFE.x1 - SAFE.x0, null, '', '', { textAlign: 'center' });
    const capLine = h('div', '', { position: 'relative', display: 'inline-block', fontSize: '70px', fontWeight: 800, letterSpacing: '-0.015em', lineHeight: '1.3', whiteSpace: 'nowrap', transformOrigin: '50% 100%' });
    capRow.appendChild(capLine);
    const capBox = h('div', 'box'); capLine.appendChild(capBox);
    const capOn = h('div', '', { position: 'absolute', left: 0, top: 0, whiteSpace: 'nowrap', zIndex: 3, color: '#fff' }); capLine.appendChild(capOn);
    let capIdx = -1, capWords = [], capOnW = [], capNatW = 0;
    const drawCaptions = (t, th) => {
      let ci = -1; for (let i = 0; i < CHK.length; i++) if (t >= CHK[i].t0 && t < CHK[i].t1) { ci = i; break; }
      if (ci < 0 || CAPHIDE.some(([a, b]) => t >= a && t < b)) { capRow.style.display = 'none'; return; }
      capRow.style.display = 'block';
      const c = CHK[ci];
      const mk = k => { const e = h('span', 'cw' + (k.key ? ' serif' : ''), {}, k.d); if (k.key) { e.style.fontSize = '1.2em'; e.style.lineHeight = '1.0'; } return e; };
      if (ci !== capIdx) { capIdx = ci; capWords.forEach(e => e.remove()); capOnW.forEach(e => e.remove()); capWords = c.toks.map(k => { const e = mk(k); capLine.insertBefore(e, capOn); return e; }); capOnW = c.toks.map(k => { const e = mk(k); capOn.appendChild(e); return e; }); capNatW = capLine.offsetWidth; }
      const sc = Math.min(1, SAFE.capW / Math.max(1, capNatW));
      capRow.style.top = px(SAFE.capBottom - capLine.offsetHeight);
      const ent = eo((t - c.t0) / 0.16), out = c.t1 - t < 0.12 ? clamp((c.t1 - t) / 0.12) : 1;
      capLine.style.transform = `translateY(${((1 - ent) * 22).toFixed(1)}px) scale(${(sc * lerp(0.94, 1, ent)).toFixed(3)})`;
      let a_ = -1; c.toks.forEach((k, i) => { if (t >= k.t0 - 0.02) a_ = i; });
      const accent = th.blue > 0.5 ? '#60a5fa' : OR;
      capWords.forEach((e, i) => { const k = c.toks[i]; const pop = i <= a_ ? eo((t - k.t0 + 0.02) / 0.18) : 0; e.style.color = i <= a_ ? (k.key ? accent : COL.INK) : COL.DIM; e.style.textShadow = i <= a_ && k.key ? `0 0 28px ${accent}99` : '0 4px 18px rgba(0,0,0,0.5)'; e.style.transform = i === a_ || (i < a_ && pop < 1) ? `translateY(${((1 - pop) * 14).toFixed(1)}px) scale(${lerp(k.key ? 1.25 : 1.12, 1, back(pop, 2)).toFixed(3)})` : ''; e.style.filter = i > a_ ? 'blur(0.7px)' : 'none'; });
      capOnW.forEach((e, i) => { e.style.transform = capWords[i].style.transform; });
      capLine.style.opacity = (ent * out).toFixed(3); capLine.style.filter = ent < 0.95 ? `blur(${((1 - ent) * 6).toFixed(1)}px)` : 'none';
      // the pill: on a spoken non-key word; it slides from the previous word
      const k = a_ >= 0 ? c.toks[a_] : null, inWord = k && t < k.t1 + 0.14;
      if (!k || k.key || !inWord) { capBox.style.opacity = 0; capOn.style.display = 'none'; return; }
      capOn.style.display = 'block';
      const r = i => ({ l: capWords[i].offsetLeft, w: capWords[i].offsetWidth });
      const cur = r(a_), prv = a_ > 0 && !c.toks[a_ - 1].key ? r(a_ - 1) : cur, u = eo((t - k.t0 + 0.02) / 0.11);
      const L1 = lerp(prv.l, cur.l, eo(u * 0.9)) + 4, R1 = lerp(prv.l + prv.w, cur.l + cur.w, eo(u * 1.3)) - 4, cy = prv === cur ? lerp(0.6, 1, back(u, 2)) : 1;
      capBox.style.opacity = Math.min(1, u * 3).toFixed(3); capBox.style.background = accent; capBox.style.boxShadow = `0 0 24px ${accent}aa`;
      capBox.style.left = px(L1); capBox.style.width = px(Math.max(10, R1 - L1)); capBox.style.top = '10px'; capBox.style.height = 'calc(100% - 16px)';
      capBox.style.transform = capWords[a_].style.transform + ` scaleY(${cy.toFixed(3)})`;
      capOn.style.clipPath = `inset(10px ${(capLine.offsetWidth - R1).toFixed(1)}px 6px ${L1.toFixed(1)}px round 10px)`; capOn.style.height = px(capLine.offsetHeight);
    };

    // ---------- one frame ----------
    E.stats.edits = SCENES.length + CHAPS.length + CUES.length + CK.pose.length + CK.eyes.length;
    const C = { warm: hex('#060913'), blue: hex('#050a18'), red: hex('#100405'), spot: hex('#03050b'), dark: hex('#020306') };
    const G = { warm: [46, 98, 224], blue: [59, 130, 246], red: [200, 36, 36], spot: [110, 165, 255] };
    const setT = t => {
      const th = theme(t);
      let c = C.warm; c = mixA(c, C.blue, th.blue); c = mixA(c, C.red, th.red); c = mixA(c, C.spot, th.spot); c = mixA(c, C.dark, th.dark);
      bg.style.background = rgb(c);
      let g = G.warm; g = mixA(g, G.blue, th.blue); g = mixA(g, G.red, th.red);
      const ga = (0.6 + 0.07 * Math.sin(t * 1.3)) * (1 - th.spot * 0.85) * (1 - th.dark * 0.6);
      const P0 = charPos(t);
      glow.style.background = `radial-gradient(${(560 * P0.s).toFixed(0)}px ${(700 * P0.s).toFixed(0)}px at ${P0.x.toFixed(0)}px ${(P0.y - 300 * P0.s).toFixed(0)}px, ${rgb(g, ga)}, transparent 72%), radial-gradient(900px 600px at 50% 36%, ${rgb(g, ga * 0.3)}, transparent 75%), radial-gradient(700px 300px at ${P0.x.toFixed(0)}px 1500px, ${rgb(g, ga * 0.35)}, transparent 70%)`;
      CH.glowCol.setAttribute('flood-color', th.blue > 0.5 ? '#60a5fa' : th.red > 0.5 ? '#ff6a4a' : '#3b82f6');
      // spotlight (act 'spot'): a cone from above with dust in it
      spotL.style.opacity = th.spot.toFixed(3);
      if (!spotL.dataset.on) { spotL.dataset.on = 1; const pool = A(spotL, 0, 0, W, H, '', '', { background: 'radial-gradient(300px 80px at 510px 1468px, rgba(110,165,255,0.6), transparent 70%)' }); const cone = A(spotL, 300, 560, 420, 940, '', '', { background: 'linear-gradient(180deg, rgba(190,220,255,0.5), rgba(100,160,255,0.14) 70%, transparent)', clipPath: 'polygon(40% 0, 60% 0, 100% 100%, 0 100%)', filter: 'blur(12px)' }); spotL.dust = Array.from({ length: DUST.length }, () => A(spotL, 0, 0, 4, 4, '', '', { borderRadius: '50%', background: '#dbeafe' })); }
      if (th.spot > 0.01) DUST.forEach((d, i) => { const y = ((d.y - t * d.v) % 780 + 780) % 780 + 700, half = 0.1 + (y - 560) / 940 * 0.4, x = 510 + (d.x - 510) * half * 2.3; st(spotL.dust[i], (0.25 + 0.5 * Math.sin(t * 2 + d.ph) ** 2), `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px) scale(${d.s.toFixed(2)})`); });
      drawGrid(mixA(mixA([90, 145, 255], [120, 165, 255], th.blue), [255, 80, 70], th.red));
      gridEl.style.opacity = (1 - th.spot * 0.7).toFixed(3);
      star.clearRect(0, 0, W, H);
      for (const s of STARS) { const y = ((s.y - t * s.v) % H + H) % H, a = s.a * (0.5 + 0.5 * Math.sin(t * 1.7 + s.ph)); star.fillStyle = `rgba(255,236,220,${a.toFixed(3)})`; star.beginPath(); star.arc(s.x, y, s.s, 0, PI * 2); star.fill(); }
      // camera: keyframed framing + a slow push that restarts each chapter + a handheld drift + punches + shake
      const [ck, pck] = lastBefore(CAMK, t), kc = ck.d ? eio((t - ck.t) / ck.d) : 1;
      let z = lerp(pck.z, ck.z, kc), cx = lerp(pck.x, ck.x, kc), cy = lerp(pck.y, ck.y, kc), cr = lerp(pck.r, ck.r, kc);
      let chp = null, nxt = null; for (const x of CHAPS) { if (t >= x.t0) chp = x; else if (!nxt) nxt = x; }
      if (chp) { const len = (nxt ? nxt.t0 : TL.total) - chp.t0; z *= 1 + 0.045 * ease((t - chp.t0) / Math.max(0.5, len)); }
      for (const [a, k, d] of PUNCH) { const u = (t - a) / d; if (u >= 0 && u < 1) z *= 1 + k * Math.sin(PI * Math.pow(u, 0.6)) * (1 - u); }
      cx += Math.sin(t * 0.37) * 6; cy += Math.cos(t * 0.29) * 5; cr += Math.sin(t * 0.23) * 0.25;
      let sk = 0; for (const [a, k, d] of SHAKE) { const u = (t - a) / d; if (u >= 0 && u < 1) sk = Math.max(sk, k * (1 - u)); }
      if (sk > 0.3) { cx += Math.sin(t * 97) * sk; cy += Math.cos(t * 83) * sk * 0.6; }
      cam.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px) rotate(${cr.toFixed(3)}deg) scale(${z.toFixed(4)})`;
      for (const gh of GHOSTS) { const on = t >= gh.t0 - 0.2 && t < gh.t1 + 0.3; gh.e.style.display = on ? 'block' : 'none'; if (on) { const k = Math.min(eo((t - gh.t0 + 0.2) / 0.4), clamp((gh.t1 + 0.3 - t) / 0.3)); gh.e.style.opacity = (k * 0.95).toFixed(3); gh.e.style.transform = `translateX(${((t - gh.t0) * -gh.drift + 50).toFixed(1)}px) scale(${lerp(1.08, 1, eo((t - gh.t0 + 0.2) / 0.6)).toFixed(3)})`; } }
      for (const s of SCENES) { const on = t >= s.t0 && t < s.t1; s.root.style.display = s.rb.style.display = on ? 'block' : 'none'; if (on) s.upd && s.upd(t); }
      updChibi(t);
      updChapter(t);
      drawCaptions(t, th);
      // light sweep
      let sw = null; for (const x of SWEEPS) if (t >= x[0] - 0.35 && t < x[0] + 0.35) sw = x;
      if (sw) { const u = (t - sw[0] + 0.35) / 0.7, p = lerp(-40, 140, eio(u)), d = sw[1]; sweepEl.style.opacity = (Math.sin(PI * u) * sw[2]).toFixed(3); sweepEl.style.background = `linear-gradient(${d > 0 ? 115 : 65}deg, transparent ${(p - 22).toFixed(1)}%, rgba(120,180,255,0.08) ${(p - 12).toFixed(1)}%, rgba(210,232,255,0.42) ${p.toFixed(1)}%, rgba(120,180,255,0.08) ${(p + 12).toFixed(1)}%, transparent ${(p + 22).toFixed(1)}%)`; } else sweepEl.style.opacity = 0;
      let fl = 0; for (const [a, k, d, hold] of FLASH) { const u = (t - a); if (u >= -0.06 && u < 0) fl = Math.max(fl, k * (1 + u / 0.06)); else if (u >= 0 && u < hold) fl = Math.max(fl, k); else if (u >= hold && u < hold + d) fl = Math.max(fl, k * (1 - eo((u - hold) / d))); }
      flashEl.style.opacity = fl.toFixed(3);
      if (safeL) safeMark();
    };

    // ---------- safe-zone overlay (?safe=1) + text check ----------
    let safeL = null, safeBad = null;
    if (/[?&]safe=1/.test(location.search)) {
      safeL = h('div', 'L', { pointerEvents: 'none', zIndex: 50 }); film.appendChild(safeL);
      const band = (x, y, w_, hh, bgc) => A(safeL, x, y, w_, hh, '', '', { background: bgc });
      band(0, 0, W, SAFE.y0, 'rgba(229,72,77,0.28)'); band(0, SAFE.y1, W, H - SAFE.y1, 'rgba(229,72,77,0.28)'); band(SAFE.x1, SAFE.y0, W - SAFE.x1, SAFE.y1 - SAFE.y0, 'rgba(229,72,77,0.28)'); band(0, SAFE.y0, SAFE.x0, SAFE.y1 - SAFE.y0, 'rgba(229,72,77,0.12)');
      A(safeL, SAFE.x0, SAFE.y0, SAFE.x1 - SAFE.x0, SAFE.y1 - SAFE.y0, '', '', { outline: '3px dashed rgba(31,163,91,0.95)' });
      A(safeL, SAFE.cx - 1, SAFE.y0, 2, SAFE.y1 - SAFE.y0, '', '', { background: 'rgba(22,98,214,0.45)' });
      safeBad = A(safeL, 0, 0, W, H);
    }
    const safeReport = () => {
      const bad = [], tw = document.createTreeWalker(film, NodeFilter.SHOW_TEXT), tol = 2;
      const visible = el => { let op = 1; for (let e = el; e && e !== film; e = e.parentElement) { if (e.dataset && e.dataset.free) return false; if (safeL && e === safeL) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; op *= +cs.opacity; } return op > 0.15; };
      for (let n; (n = tw.nextNode());) {
        if (!n.textContent.trim() || !visible(n.parentElement)) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        for (const b of rg.getClientRects()) {
          if (b.width < 2 || b.height < 2) continue;
          if (b.left < SAFE.x0 - tol || b.right > SAFE.x1 + tol || b.top < SAFE.y0 - tol || b.bottom > SAFE.y1 + tol) bad.push({ text: n.textContent.trim().slice(0, 40), x0: Math.round(b.left), y0: Math.round(b.top), x1: Math.round(b.right), y1: Math.round(b.bottom) });
        }
      }
      return bad;
    };
    const safeMark = () => { safeBad.innerHTML = ''; for (const b of safeReport()) A(safeBad, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, '', '', { outline: '4px solid #ff0040', background: 'rgba(255,0,64,0.15)' }); };

    window.setT = setT; window.safeReport = safeReport;
    window.CUES = CUES; window.TOTAL = TL.total; window.PREPASS = { next: null, droste: null, sb: [] };
    window.META = { title: E.title, total: TL.total, coverAt: E.coverAt ?? Math.min(2.5, TL.total / 2), music: MUSIC, wipes: [], zooms: [], sections: TL.sections.map(s => [s.id, s.start, s.end]) };
    const fonts = ['800 60px "Inter Tight"', '900 60px "Inter Tight"', 'italic 100px "Bodoni MT Condensed"', 'italic 100px "Bodoni MT"', '700 24px Consolas'];
    window.ready = Promise.all([...fonts.map(f => document.fonts.load(f)), ...loads]).then(() => document.fonts.ready).then(() => { setT(0); return true; });
  }

  window.LUI = { boot };
})();
