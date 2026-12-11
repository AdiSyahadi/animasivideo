// Pengenalan Analisis Sentimen — 9-chapter vertical TikTok explainer (Blue theme + Gen-Z ivory)
window.VIDEO = E => {
  const { S, T, TE, A, card, tag, scene, show, st, typed, cue, chapter, ghost, act, punch, shake, chibi, ICON, clamp, lerp, eo, back, hover, OR, COL, topL } = E;
  E.title = 'Pengenalan Analisis Sentimen';
  const TILT = (y = -8, x = 5) => `perspective(1100px) rotateY(${y}deg) rotateX(${x}deg)`;
  const mono = (txt, size = 20, col = COL.MUTED, extra = '') => `<span class="mono" style="font-size:${size}px;color:${col};${extra}">${txt}</span>`;
  const END = E.TL.total;

  // ---------- chapters, ghosts, acts, music ----------
  const C = [
    [1, 'MASALAH DATA', -1],
    [2, 'DEFINISI', S.s1.start - 0.05],
    [3, 'KONSEP NLP', S.s2.start - 0.05],
    [4, '3 KATEGORI', S.s3.start - 0.05],
    [5, 'CONTOH TEKS', S.s4.start - 0.05],
    [6, 'CARA KERJA', S.s5.start - 0.05],
    [7, 'KEGUNAAN', S.s6.start - 0.05],
    [8, 'TANTANGAN AI', S.s7.start - 0.05],
    [9, 'KOMENTAR', S.cta.start - 0.05],
  ];
  C.forEach(([n, l, t]) => chapter(n, l, t));
  const at = n => C[n - 1][2];
  const end = n => (n < C.length ? C[n][2] : END + 1);

  [
    ['KOMENTAR', 1], ['SENTIMEN', 2], ['OPINI', 3], ['3 LABEL', 4],
    ['CONTOH', 5], ['NLP', 6], ['BISNIS', 7], ['SARKASME', 8], ['KOMENTAR', 9],
  ].forEach(([g, n]) => ghost(g, Math.max(0, at(n)), end(n) - 0.1));

  act('spot', at(2) + 0.04, S.s1.end + 0.15, 0.3);
  act('blue', at(6), end(6) - 0.15, 0.3);
  act('red', at(8), end(8) - 0.15, 0.3);

  E.music({
    track: 'bed',
    under: 13,
    fadeOut: 1.5,
    beds: [{ at: 0, from: 0 }],
    muffle: [[at(2) + 0.04, S.s1.end]],
  });
  E.coverAt = Math.min(2.2, S.s1.start + 0.45);

  // ---------- chibi choreography ----------
  const ch = chibi;
  ch.shades(-9, 'on').eyes(-9, 'open').pose(-9, 'idle').at(-9, E.SAFE.cx, 1440, 0.82);
  ch.at(-0.3, E.SAFE.cx, 1470, 1.0, 2.0, { walk: false });
  ch.pose(T('s0', 'jutaan') - 0.08, 'open').look(T('s0', 'jutaan'), -0.4, -3)
    .pose(T('s0', 'puji') - 0.06, 'thumb').look(T('s0', 'puji'), 0.6, -2)
    .pose(T('s0', 'komplain') - 0.06, 'shrug').hop(T('s0', 'komplain') - 0.04, 0.6);

  // s1: spotlight reveal
  ch.at(S.s1.start - 0.1, E.SAFE.cx, 1455, 0.86, 0.45, { walk: false })
    .pose(S.s1.start - 0.06, 'present').eyes(S.s1.start, 'happy')
    .pose(T('s1', 'Analisis') - 0.06, 'cheer').hop(T('s1', 'Analisis') - 0.04, 1.1).blush(T('s1', 'Analisis'), 0.85);

  // s2: close-up + throw shades
  ch.at(S.s2.start - 0.12, E.SAFE.cx, 2140, 2.2, 0.4, { walk: false })
    .pose(S.s2.start - 0.08, 'idle').blush(S.s2.start, 0.6)
    .shades(T('s2', 'konsepnya') - 0.02, 'throw').eyes(T('s2', 'konsepnya'), 'wide')
    .at(T('s2', 'kecerdasan') - 0.25, E.SAFE.cx, 1470, 1.0, 0.45, { walk: false })
    .pose(T('s2', 'opini') - 0.06, 'presentL').eyes(T('s2', 'opini'), 'open').look(T('s2', 'opini'), -0.5, -3)
    .pose(T('s2', 'teks') - 0.06, 'point').eyes(T('s2', 'teks'), 'happy');

  // s3: 3 kategori
  ch.at(S.s3.start - 0.12, 268, 1470, 0.95, 0.65).pose(S.s3.start - 0.05, 'present').eyes(S.s3.start, 'open').look(S.s3.start, 0.6, 2)
    .pose(T('s3', 'positif') - 0.05, 'thumb').eyes(T('s3', 'positif'), 'happy')
    .pose(T('s3', 'negatif') - 0.05, 'wag').eyes(T('s3', 'negatif'), 'flat')
    .pose(T('s3', 'netral') - 0.05, 'give').eyes(T('s3', 'netral'), 'calm');

  // s4: contoh teks
  ch.at(S.s4.start - 0.12, E.SAFE.cx, 1470, 1.0, 0.55).pose(S.s4.start - 0.05, 'present').eyes(S.s4.start, 'open')
    .pose(T('s4', 'bagus') - 0.05, 'thumb').eyes(T('s4', 'bagus'), 'happy').hop(T('s4', 'bagus') - 0.04, 0.5)
    .pose(T('s4', 'kecewa') - 0.05, 'shrug').eyes(T('s4', 'kecewa'), 'sad');

  // s5: cara kerja NLP (side-stage left)
  ch.at(S.s5.start - 0.12, 268, 1470, 0.95, 0.65).pose(S.s5.start - 0.05, 'think').eyes(S.s5.start, 'open').look(S.s5.start, 0.6, 2)
    .pose(T('s5', 'pemrosesan') - 0.05, 'point')
    .pose(T('s5', 'memecah') - 0.05, 'present')
    .pose(T('s5', 'label') - 0.05, 'thumb').eyes(T('s5', 'label'), 'happy').hop(T('s5', 'label') - 0.04, 0.6);

  // s6: kegunaan bisnis
  ch.at(S.s6.start - 0.12, E.SAFE.cx, 1470, 1.0, 0.55).pose(S.s6.start - 0.05, 'chest').eyes(S.s6.start, 'open')
    .pose(T('s6', 'ulasan') - 0.05, 'presentL').pose(T('s6', 'tren') - 0.05, 'up')
    .pose(T('s6', 'kepuasan') - 0.05, 'cheer').eyes(T('s6', 'kepuasan'), 'happy').hop(T('s6', 'kepuasan') - 0.04, 0.6);

  // s7: tantangan sarkasme (red act)
  ch.pose(S.s7.start - 0.05, 'idle').eyes(S.s7.start, 'flat').tilt(S.s7.start, -4)
    .pose(T('s7', 'sarkasme') - 0.05, 'wag').eyes(T('s7', 'sarkasme'), 'wide')
    .pose(T('s7', 'keliru') - 0.05, 'cheeks').eyes(T('s7', 'keliru'), 'sad').tilt(T('s7', 'keliru'), 0);

  // cta: shades drop back, wave
  ch.at(S.cta.start - 0.12, E.SAFE.cx, 1470, 1.0, 0.4, { walk: false })
    .pose(S.cta.start - 0.05, 'chest').shades(T('cta', 'komentar') - 0.2, 'drop')
    .pose(T('cta', 'komentar') - 0.06, 'wave').hop(TE('cta', 'simpan') + 0.2, 0.6)
    .pose(END - 1.3, 'wave2');

  // ---------- camera punches ----------
  [
    T('s0', 'jutaan'), T('s1', 'Analisis'), T('s2', 'opini'), T('s3', 'tiga'),
    T('s4', 'negatif'), T('s5', 'label'), T('s6', 'kepuasan'), T('s7', 'sarkasme'), T('cta', 'komentar'),
  ].forEach(t => punch(t, 0.045));

  // ---------- 01 · MASALAH DATA ----------
  scene(-1, at(2) + 0.3, (fr, bk) => {
    const c = card(fr, 160, 350, 700, 320, `
      <div style="padding:30px 34px">
        ${mono('● big data & opini publik', 19, OR)}
        <div class="gold" style="font-size:96px;line-height:1.05;margin-top:8px">JUTAAN</div>
        <div style="font-size:34px;font-weight:800;margin-top:6px">Komentar Masuk Tiap Hari</div>
        ${mono('pujian · kritik · pertanyaan · ulasan', 18, COL.MUTED, 'display:block;margin-top:12px')}
      </div>
    `, { hot: OR });
    const t1 = tag(bk, 130, 710, '+ puji', { hot: true });
    const t2 = tag(bk, 620, 710, '- komplain', { hot: false });
    cue('swup', -0.05, 0.05);
    cue('tickroll', 0.05, 0.05);
    cue('blip', T('s0', 'puji'), 0.05);
    cue('blipdown', T('s0', 'komplain'), 0.05);
    return t => {
      show(c, t, -0.3, at(2) - 0.05, { kin: 'rise', base: TILT(-7, 4) + ' ' + hover(t, 1, 5) });
      show(t1, t, T('s0', 'puji') - 0.05, at(2) - 0.1, { kin: 'pop', base: 'rotate(-5deg)' });
      show(t2, t, T('s0', 'komplain') - 0.05, at(2) - 0.1, { kin: 'pop', base: 'rotate(5deg)' });
    };
  });

  // ---------- 02 · DEFINISI (Spotlight) ----------
  scene(at(2) - 0.05, at(3) + 0.3, (fr) => {
    const c = card(fr, 130, 355, 760, 330, `
      <div style="padding:32px 36px;text-align:center">
        ${mono('● natural language processing', 19, OR)}
        <div style="font-size:66px;font-weight:900;line-height:1.08;margin-top:12px;color:${COL.INK}">Analisis</div>
        <div class="serif" style="font-size:84px;line-height:1.0;color:${OR}">Sentimen</div>
        ${mono('opinion mining · klasifikasi teks otomatis', 18, COL.MUTED, 'display:block;margin-top:14px')}
      </div>
    `, { hot: OR });
    cue('riser2', at(2), 0.05);
    cue('shimmer', T('s1', 'Analisis'), 0.06);
    return t => {
      show(c, t, at(2), at(3) - 0.05, { kin: 'pop', base: hover(t, 2, 4) });
    };
  });

  // ---------- 03 · KONSEP NLP ----------
  scene(at(3) - 0.05, at(4) + 0.3, (fr) => {
    const c = card(fr, 160, 355, 700, 320, `
      <div style="padding:30px 34px">
        ${mono('● kecerdasan buatan (ai)', 19, OR)}
        <div style="font-size:44px;font-weight:900;margin-top:14px;line-height:1.15">Membaca Opini &amp; Emosi Teks</div>
        <div style="margin-top:24px;display:flex;align-items:center;gap:16px">
          <div style="flex:1;background:rgba(59,130,246,0.14);border:1.5px solid ${OR};border-radius:12px;padding:14px;text-align:center;font-size:22px;font-weight:700">Input Teks</div>
          <div style="font-size:28px;color:${OR};font-weight:900">→</div>
          <div style="flex:1;background:rgba(61,220,132,0.14);border:1.5px solid ${COL.GREEN};border-radius:12px;padding:14px;text-align:center;font-size:22px;font-weight:700;color:${COL.GREEN}">Skor Emosi</div>
        </div>
      </div>
    `);
    cue('blip2', T('s2', 'kecerdasan'), 0.05);
    cue('ding1', T('s2', 'opini'), 0.06);
    return t => {
      show(c, t, T('s2', 'kecerdasan') - 0.1, at(4) - 0.05, { kin: 'flip', base: TILT(7, 4) + ' ' + hover(t, 3, 4) });
    };
  });

  // ---------- 04 · 3 KATEGORI (Staggered Badges) ----------
  scene(at(4) - 0.05, at(5) + 0.3, (fr) => {
    const cats = [
      ['Positif (+)', COL.GREEN, T('s3', 'positif') - 0.05, ICON.check(28, COL.GREEN)],
      ['Negatif (-)', COL.RED, T('s3', 'negatif') - 0.05, ICON.cross(28, COL.RED)],
      ['Netral (0)', COL.OR2, T('s3', 'netral') - 0.05, ICON.spark(26, COL.OR2)],
    ];
    const rows = cats.map(([lbl, col, , ic], idx) =>
      card(fr, 340, 360 + idx * 124, 560, 100, `
        <div style="padding:24px 28px;display:flex;align-items:center;justify-content:space-between">
          <span style="font-size:32px;font-weight:900;color:${col}">${lbl}</span>
          ${ic}
        </div>
      `, { hot: col })
    );
    cats.forEach(([, , tOn], idx) => cue(idx === 0 ? 'ding1' : idx === 1 ? 'blipdown' : 'blip', tOn, 0.05));
    return t => {
      rows.forEach((el, idx) => show(el, t, cats[idx][2], at(5) - 0.05, { kin: 'fly', dx: 80, dy: 0, base: hover(t, idx + 4, 3) }));
    };
  });

  // ---------- 05 · CONTOH TEKS ----------
  scene(at(5) - 0.05, at(6) + 0.3, (fr) => {
    const c1 = card(fr, 160, 345, 700, 160, `
      <div style="padding:24px 30px;display:flex;align-items:center;justify-content:space-between">
        <div>
          ${mono('● contoh ulasan 01', 18, COL.GREEN)}
          <div style="font-size:30px;font-weight:800;margin-top:8px">“Barangnya bagus, pengiriman cepat!”</div>
        </div>
        <div style="background:rgba(61,220,132,0.16);border:1.5px solid ${COL.GREEN};color:${COL.GREEN};padding:8px 16px;border-radius:10px;font:700 20px Consolas,monospace">POSITIF</div>
      </div>
    `, { hot: COL.GREEN });
    const c2 = card(fr, 160, 530, 700, 160, `
      <div style="padding:24px 30px;display:flex;align-items:center;justify-content:space-between">
        <div>
          ${mono('● contoh ulasan 02', 18, COL.RED)}
          <div style="font-size:30px;font-weight:800;margin-top:8px">“Kecewa, barang datang rusak.”</div>
        </div>
        <div style="background:rgba(255,77,77,0.16);border:1.5px solid ${COL.RED};color:${COL.RED};padding:8px 16px;border-radius:10px;font:700 20px Consolas,monospace">NEGATIF</div>
      </div>
    `, { hot: COL.RED });
    cue('ding2', T('s4', 'bagus'), 0.05);
    cue('thud', T('s4', 'kecewa'), 0.06);
    return t => {
      show(c1, t, at(5), at(6) - 0.05, { kin: 'rise', base: TILT(-5, 3) + ' ' + hover(t, 5, 3) });
      show(c2, t, T('s4', 'kecewa') - 0.08, at(6) - 0.05, { kin: 'rise', base: TILT(5, 3) + ' ' + hover(t, 6, 3) });
    };
  });

  // ---------- 06 · CARA KERJA (Blue act, NLP pipeline) ----------
  scene(at(6) - 0.05, at(7) + 0.3, (fr) => {
    const steps = [
      ['1. Pecah Kata (Tokenisasi)', T('s5', 'memecah') - 0.05],
      ['2. Nilai Konteks Kalimat', T('s5', 'konteks') - 0.05],
      ['3. Beri Label Otomatis', T('s5', 'label') - 0.05],
    ];
    const rows = steps.map(([label], idx) =>
      card(fr, 340, 355 + idx * 124, 560, 100, `
        <div style="padding:24px 28px;display:flex;align-items:center;justify-content:space-between">
          <span style="font-size:28px;font-weight:800">${label}</span>
          ${ICON.check(28, OR)}
        </div>
      `, { hot: OR })
    );
    steps.forEach(([, tOn], idx) => cue(idx % 2 === 0 ? 'blip' : 'blip2', tOn, 0.05));
    return t => {
      rows.forEach((el, idx) => show(el, t, steps[idx][1], at(7) - 0.05, { kin: 'fly', dx: 80, dy: 0, base: hover(t, idx + 7, 3) }));
    };
  });

  // ---------- 07 · KEGUNAAN ----------
  scene(at(7) - 0.05, at(8) + 0.3, (fr) => {
    const c = card(fr, 160, 355, 700, 320, `
      <div style="padding:30px 34px">
        ${mono('● penerapan di industri', 19, OR)}
        <div style="font-size:42px;font-weight:900;margin-top:12px">Dipakai untuk Mengukur Opini</div>
        <div style="display:flex;gap:12px;margin-top:26px">
          <div style="flex:1;background:rgba(59,130,246,0.14);border:1.5px solid ${OR};border-radius:12px;padding:16px;font-size:22px;font-weight:800;text-align:center">Ulasan Produk</div>
          <div style="flex:1;background:rgba(59,130,246,0.14);border:1.5px solid ${OR};border-radius:12px;padding:16px;font-size:22px;font-weight:800;text-align:center">Media Sosial</div>
          <div style="flex:1;background:rgba(59,130,246,0.14);border:1.5px solid ${OR};border-radius:12px;padding:16px;font-size:22px;font-weight:800;text-align:center">Kepuasan</div>
        </div>
      </div>
    `, { hot: OR });
    cue('bubble', T('s6', 'ulasan'), 0.05);
    cue('sparkle', T('s6', 'kepuasan'), 0.05);
    return t => {
      show(c, t, at(7), at(8) - 0.05, { kin: 'rise', base: TILT(-6, 4) + ' ' + hover(t, 8, 4) });
    };
  });

  // ---------- 08 · TANTANGAN AI (Red act) ----------
  scene(at(8) - 0.05, at(9) + 0.3, (fr) => {
    const c = card(fr, 160, 355, 700, 320, `
      <div style="padding:30px 34px">
        ${mono('● batasan model ai', 19, COL.RED)}
        <div style="font-size:44px;font-weight:900;margin-top:14px">Sarkasme &amp; Bahasa Gaul</div>
        <div style="font-size:26px;color:#e5d8ce;margin-top:14px;line-height:1.45">
          “Bagus banget sih, nunggu 2 minggu baru nyampe” — kalimat sindiran sering mengecoh model AI.
        </div>
      </div>
    `, { hot: COL.RED });
    cue('stamp', T('s7', 'sarkasme'), 0.08);
    shake(T('s7', 'sarkasme'), 10, 0.3);
    return t => {
      show(c, t, at(8), at(9) - 0.05, { kin: 'pop', base: TILT(5, 4) + ' ' + hover(t, 9, 4) });
    };
  });

  // ---------- 09 · CTA (topL end card) ----------
  scene(at(9) - 0.05, END + 1, () => {
    const ctaCard = card(topL, 140, 355, 740, 320, `
      <div style="padding:34px;text-align:center">
        ${mono('● ai & natural language processing', 19, OR)}
        <div style="font-size:52px;font-weight:900;margin-top:14px">Mau Tutorial Bikinnya?</div>
        <div class="serif" style="font-size:66px;color:${OR};margin-top:6px">Komen “AI”</div>
      </div>
    `, { hot: OR });
    st(ctaCard, 0);
    const arrow = A(topL, 470, 695, 84, 84, '', ICON.arrow(84, OR));
    st(arrow, 0);
    cue('send', T('cta', 'komentar'), 0.06);
    cue('ding2', T('cta', 'simpan'), 0.06);
    return t => {
      show(ctaCard, t, S.cta.start, END + 1, { kin: 'pop', base: hover(t, 10, 4) });
      show(arrow, t, T('cta', 'komentar'), END + 1, { kin: 'rise', dy: 24, base: `translateY(${Math.sin(t * 6) * 8}px)` });
    };
  });
};
