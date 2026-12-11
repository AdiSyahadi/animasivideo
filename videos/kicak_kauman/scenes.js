// Kicak Kauman Yogyakarta — 9-chapter vertical TikTok explainer (~55-58 s)
window.VIDEO = E => {
  const { S, T, TE, A, card, tag, scene, show, st, cue, chapter, ghost, act, punch, chibi, ICON, clamp, lerp, eo, ei, back, hover, OR, COL, topL } = E;
  E.title = 'Kicak Kauman Yogyakarta';
  const TILT = (y = -8, x = 5) => `perspective(1100px) rotateY(${y}deg) rotateX(${x}deg)`;
  const mono = (txt, size = 20, col = COL.MUTED, extra = '') => `<span class="mono" style="font-size:${size}px;color:${col};${extra}">${txt}</span>`;
  const END = E.TL.total;

  // ---------- chapters, ghosts, acts, music ----------
  const C = [
    [1, 'TAKJIL RAMADHAN', -1],
    [2, 'KICAK KAUMAN', S.s1.start - 0.05],
    [3, 'PASAR SORE', S.s2.start - 0.05],
    [4, 'MBAH WONO', S.s3.start - 0.05],
    [5, 'TUNGKU ARANG', S.s4.start - 0.05],
    [6, 'BAHAN UTAMA', S.s5.start - 0.05],
    [7, 'CITA RASA', S.s6.start - 0.05],
    [8, 'FAKTA NAMA', S.s7.start - 0.05],
    [9, 'KOMENTAR', S.cta.start - 0.05],
  ];
  C.forEach(([n, l, t]) => chapter(n, l, t));
  const at = n => C[n - 1][2];
  const end = n => (n < C.length ? C[n][2] : END + 1);

  [
    ['TAKJIL', 1], ['KICAK', 2], ['KAUMAN', 3], ['SEJARAH', 4],
    ['ARANG', 5], ['BAHAN', 6], ['MANIS', 7], ['TRADISI', 8], ['KOMENTAR', 9],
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
  E.coverAt = Math.min(2.0, S.s1.start + 0.5);

  // ---------- chibi choreography ----------
  const ch = chibi;
  ch.shades(-9, 'on').eyes(-9, 'open').pose(-9, 'idle').at(-9, E.SAFE.cx, 1440, 0.82);
  ch.at(-0.3, E.SAFE.cx, 1470, 1.0, 2.0, { walk: false });
  ch.pose(T('s0', 'takjil') - 0.08, 'open').look(T('s0', 'takjil'), -0.4, -3)
    .pose(T('s0', 'Ramadhan') - 0.06, 'point').look(T('s0', 'Ramadhan'), 0.6, -2)
    .pose(T('s0', 'satu') - 0.06, 'up').hop(T('s0', 'satu') - 0.04, 0.7)
    .pose(T('s0', 'setahun') - 0.06, 'hips').tilt(T('s0', 'setahun'), 4);

  // s1: spotlight reveal "Kicak"
  ch.at(S.s1.start - 0.1, E.SAFE.cx, 1455, 0.86, 0.45, { walk: false })
    .pose(S.s1.start - 0.06, 'present').eyes(S.s1.start, 'happy')
    .pose(T('s1', 'Kicak') - 0.06, 'cheer').hop(T('s1', 'Kicak') - 0.04, 1.1).blush(T('s1', 'Kicak'), 0.85)
    .pose(T('s1', 'Kampung') - 0.05, 'point').look(T('s1', 'Kampung'), 0.5, 3);

  // s2: close-up "Ini faktanya" + shades throw
  ch.at(S.s2.start - 0.12, E.SAFE.cx, 2140, 2.2, 0.4, { walk: false })
    .pose(S.s2.start - 0.08, 'idle').blush(S.s2.start, 0.6)
    .shades(T('s2', 'faktanya') - 0.02, 'throw').eyes(T('s2', 'faktanya'), 'wide')
    .at(T('s2', 'Ramadhan') - 0.25, E.SAFE.cx, 1470, 1.0, 0.45, { walk: false })
    .pose(T('s2', 'Ramadhan') - 0.06, 'presentL').eyes(T('s2', 'Ramadhan'), 'open').look(T('s2', 'Ramadhan'), -0.5, -3)
    .pose(T('s2', 'Pasar') - 0.06, 'thumb').eyes(T('s2', 'Pasar'), 'happy').hop(T('s2', 'Pasar') - 0.04, 0.6);

  // s3: Mbah Wono & turun-temurun
  ch.pose(S.s3.start - 0.05, 'chest').eyes(S.s3.start, 'calm').look(S.s3.start, 0, -2)
    .pose(T('s3', 'Mbah') - 0.06, 'present').eyes(T('s3', 'Mbah'), 'happy').look(T('s3', 'Mbah'), 0.6, 3)
    .pose(T('s3', 'warga') - 0.05, 'open').look(T('s3', 'warga'), -0.4, 0)
    .pose(T('s3', 'turun-temurun') - 0.06, 'cheer').hop(T('s3', 'turun-temurun') - 0.04, 0.7);

  // s4: Tungku arang
  ch.pose(S.s4.start - 0.05, 'think').eyes(S.s4.start, 'open').tilt(S.s4.start, -4)
    .pose(T('s4', 'tungku') - 0.06, 'pointL').look(T('s4', 'tungku'), -0.6, -2)
    .pose(T('s4', 'pulen') - 0.05, 'thumb').eyes(T('s4', 'pulen'), 'happy').tilt(T('s4', 'pulen'), 0)
    .pose(T('s4', 'aromanya') - 0.05, 'cheeks').hop(T('s4', 'aromanya') - 0.04, 0.5);

  // s5: Bahan utama (walk left so cards sit nicely)
  ch.at(S.s5.start - 0.12, 268, 1470, 0.95, 0.7).pose(S.s5.start - 0.06, 'idle').eyes(S.s5.start, 'open').look(S.s5.start, 0.6, 2)
    .pose(T('s5', 'jadah') - 0.05, 'point').pose(T('s5', 'kelapa') - 0.05, 'present')
    .pose(T('s5', 'nangka') - 0.05, 'reach').pose(T('s5', 'pandan') - 0.05, 'thumb').eyes(T('s5', 'pandan'), 'happy');

  // s6: Cita rasa (walk back center)
  ch.at(S.s6.start - 0.12, E.SAFE.cx, 1470, 1.0, 0.55).pose(S.s6.start - 0.06, 'give').eyes(S.s6.start, 'open')
    .pose(T('s6', 'manis') - 0.05, 'cheeks').eyes(T('s6', 'manis'), 'happy')
    .pose(T('s6', 'gurih') - 0.05, 'thumb').hop(T('s6', 'gurih') - 0.04, 0.6)
    .pose(T('s6', 'nangka') - 0.05, 'cheer');

  // s7: Fakta nama (red act, honest & grounded)
  ch.pose(S.s7.start - 0.05, 'shrug').eyes(S.s7.start, 'calm').tilt(S.s7.start, -4)
    .pose(T('s7', 'pasti') - 0.05, 'wag').eyes(T('s7', 'pasti'), 'flat')
    .pose(T('s7', 'tradisi') - 0.05, 'chest').eyes(T('s7', 'tradisi'), 'happy').tilt(T('s7', 'tradisi'), 0);

  // cta: shades drop back, wave
  ch.at(S.cta.start - 0.12, E.SAFE.cx, 1470, 1.0, 0.4, { walk: false })
    .pose(S.cta.start - 0.05, 'chest').shades(T('cta', 'komentar') - 0.2, 'drop')
    .pose(T('cta', 'komentar') - 0.06, 'wave').hop(TE('cta', 'simpan') + 0.2, 0.6)
    .pose(END - 1.3, 'wave2');

  // ---------- camera punches ----------
  [
    T('s0', 'satu'), T('s1', 'Kicak'), T('s2', 'Pasar'), T('s3', 'Mbah'),
    T('s4', 'tungku'), T('s5', 'nangka'), T('s6', 'manis'), T('s7', 'tradisi'), T('cta', 'komentar'),
  ].forEach(t => punch(t, 0.045));

  // ---------- 01 · TAKJIL RAMADHAN ----------
  scene(-1, at(2) + 0.3, (fr, bk) => {
    const c = card(fr, 160, 360, 700, 310, `
      <div style="padding:30px 34px">
        ${mono('● kuliner ramadhan · indonesia', 19, OR)}
        <div style="font-size:50px;font-weight:900;margin-top:16px;line-height:1.1">Muncul Setahun Sekali</div>
        ${mono('hanya dijajakan selama bulan suci ramadhan', 18, COL.MUTED, 'display:block;margin-top:14px')}
      </div>
    `, { hot: OR });
    const t1 = tag(bk, 130, 730, 'takjil-khas', { hot: true });
    const t2 = tag(bk, 620, 730, 'yogyakarta', { hot: false });
    cue('swup', -0.05, 0.05);
    cue('blip', T('s0', 'takjil'), 0.05);
    cue('ding1', T('s0', 'satu'), 0.06);
    return t => {
      show(c, t, -0.3, at(2) - 0.05, { kin: 'rise', base: TILT(-7, 4) + ' ' + hover(t, 1, 5) });
      show(t1, t, T('s0', 'takjil'), at(2) - 0.1, { kin: 'pop', base: 'rotate(-5deg)' });
      show(t2, t, T('s0', 'Ramadhan'), at(2) - 0.1, { kin: 'pop', base: 'rotate(5deg)' });
    };
  });

  // ---------- 02 · KICAK KAUMAN ----------
  scene(at(2) - 0.05, at(3) + 0.3, (fr) => {
    const c = card(fr, 140, 360, 740, 330, `
      <div style="padding:32px 36px;text-align:center">
        ${mono('● identitas kuliner', 19, OR)}
        <div class="gold" style="font-size:112px;line-height:1.05;margin-top:10px">KICAK</div>
        <div style="font-size:32px;font-weight:700;color:${COL.INK};margin-top:8px">Kampung Kauman, Yogyakarta</div>
      </div>
    `, { hot: COL.GOLD });
    cue('riser2', at(2), 0.05);
    cue('shimmer', T('s1', 'Kicak'), 0.06);
    return t => {
      show(c, t, at(2), at(3) - 0.05, { kin: 'pop', base: hover(t, 2, 4) });
    };
  });

  // ---------- 03 · PASAR SORE ----------
  scene(at(3) - 0.05, at(4) + 0.3, (fr) => {
    const c = card(fr, 160, 360, 700, 320, `
      <div style="padding:30px 34px">
        ${mono('● lokasi & waktu', 19, OR)}
        <div style="font-size:44px;font-weight:800;margin-top:16px">Pasar Sore Ramadhan</div>
        <div style="font-size:28px;color:#d6cabf;margin-top:12px">Kampung Kauman, Yogyakarta</div>
        <div style="margin-top:24px;display:inline-flex;align-items:center;gap:10px;background:rgba(61,220,132,0.14);border:1.5px solid ${COL.GREEN};border-radius:10px;padding:8px 16px;font:700 20px Consolas,monospace;color:${COL.GREEN}">
          ${ICON.check(22)} EKSKLUSIF BULAN RAMADHAN
        </div>
      </div>
    `);
    cue('blip2', T('s2', 'Ramadhan'), 0.05);
    cue('ding2', T('s2', 'Pasar'), 0.06);
    return t => {
      show(c, t, T('s2', 'Ramadhan') - 0.1, at(4) - 0.05, { kin: 'flip', base: TILT(7, 4) + ' ' + hover(t, 3, 4) });
    };
  });

  // ---------- 04 · MBAH WONO ----------
  scene(at(4) - 0.05, at(5) + 0.3, (fr) => {
    const c = card(fr, 160, 360, 700, 320, `
      <div style="padding:30px 34px">
        ${mono('● pelopor kuliner kauman', 19, OR)}
        <div style="font-size:52px;font-weight:900;margin-top:14px">Mbah Wono</div>
        <div style="font-size:26px;color:#d6cabf;margin-top:12px;line-height:1.4">
          Warga asli Kampung Kauman yang mempopulerkan Kicak, kini diteruskan turun-temurun oleh keluarganya.
        </div>
      </div>
    `, { hot: OR });
    cue('blip', T('s3', 'Mbah'), 0.05);
    cue('sparkle', T('s3', 'turun-temurun'), 0.05);
    return t => {
      show(c, t, at(4), at(5) - 0.05, { kin: 'rise', base: TILT(-6, 4) + ' ' + hover(t, 4, 4) });
    };
  });

  // ---------- 05 · TUNGKU ARANG ----------
  scene(at(5) - 0.05, at(6) + 0.3, (fr) => {
    const c = card(fr, 160, 360, 700, 320, `
      <div style="padding:30px 34px">
        ${mono('● metode tradisional', 19, OR)}
        <div style="font-size:48px;font-weight:900;margin-top:14px">Dimasak Tungku Arang</div>
        <div style="display:flex;gap:14px;margin-top:26px">
          <div style="flex:1;background:rgba(59,130,246,0.14);border:1.5px solid ${OR};border-radius:12px;padding:14px;font-size:24px;font-weight:700;text-align:center">Tekstur Pulen</div>
          <div style="flex:1;background:rgba(59,130,246,0.14);border:1.5px solid ${OR};border-radius:12px;padding:14px;font-size:24px;font-weight:700;text-align:center">Aroma Terjaga</div>
        </div>
      </div>
    `);
    cue('thud', T('s4', 'tungku'), 0.06);
    cue('ding1', T('s4', 'pulen'), 0.05);
    return t => {
      show(c, t, at(5), at(6) - 0.05, { kin: 'pop', base: TILT(6, 4) + ' ' + hover(t, 5, 4) });
    };
  });

  // ---------- 06 · BAHAN UTAMA (blue act, staggered items) ----------
  scene(at(6) - 0.05, at(7) + 0.3, (fr) => {
    const items = [
      ['Jadah Ketan Halus', T('s5', 'jadah') - 0.05],
      ['Parutan Kelapa Muda', T('s5', 'kelapa') - 0.05],
      ['Irisan Buah Nangka', T('s5', 'nangka') - 0.05],
      ['Santan, Gula & Pandan', T('s5', 'pandan') - 0.05],
    ];
    const rows = items.map(([label], idx) =>
      card(fr, 340, 340 + idx * 108, 560, 88, `
        <div style="padding:20px 26px;display:flex;align-items:center;justify-content:space-between">
          <span style="font-size:28px;font-weight:800">${label}</span>
          ${ICON.check(28)}
        </div>
      `, { hot: COL.BLUE })
    );
    items.forEach(([, tOn], idx) => cue(idx % 2 === 0 ? 'blip' : 'blip2', tOn, 0.05));
    return t => {
      rows.forEach((el, idx) => show(el, t, items[idx][1], at(7) - 0.05, { kin: 'fly', dx: 80, dy: 0, base: hover(t, idx + 6, 3) }));
    };
  });

  // ---------- 07 · CITA RASA ----------
  scene(at(7) - 0.05, at(8) + 0.3, (fr) => {
    const c = card(fr, 160, 360, 700, 320, `
      <div style="padding:30px 34px">
        ${mono('● penyajian & cita rasa', 19, OR)}
        <div style="font-size:44px;font-weight:800;margin-top:14px">Bungkus Daun Pisang</div>
        <div style="display:flex;gap:12px;margin-top:26px">
          <div style="flex:1;background:rgba(255,255,255,0.06);border-radius:12px;padding:16px;font-size:26px;font-weight:800;text-align:center;color:${COL.GOLD}">Manis</div>
          <div style="flex:1;background:rgba(255,255,255,0.06);border-radius:12px;padding:16px;font-size:26px;font-weight:800;text-align:center;color:${OR}">Gurih</div>
          <div style="flex:1;background:rgba(255,255,255,0.06);border-radius:12px;padding:16px;font-size:26px;font-weight:800;text-align:center;color:${COL.GREEN}">Harum</div>
        </div>
      </div>
    `, { hot: OR });
    cue('bubble', T('s6', 'manis'), 0.05);
    cue('sparkle', T('s6', 'nangka'), 0.05);
    return t => {
      show(c, t, at(7), at(8) - 0.05, { kin: 'rise', base: TILT(-6, 4) + ' ' + hover(t, 7, 4) });
    };
  });

  // ---------- 08 · FAKTA NAMA (red act, clear & verified) ----------
  scene(at(8) - 0.05, at(9) + 0.3, (fr) => {
    const c = card(fr, 160, 360, 700, 320, `
      <div style="padding:30px 34px">
        ${mono('● verifikasi sejarah kata', 19, COL.RED)}
        <div style="font-size:42px;font-weight:900;margin-top:16px">Asal Kata "Kicak"</div>
        <div style="font-size:26px;color:#e5d8ce;margin-top:14px;line-height:1.45">
          Belum ada catatan pasti soal asal penamaannya, namun tradisi kulinernya terus dijaga warga Kauman.
        </div>
      </div>
    `, { hot: COL.RED });
    cue('blipdown', T('s7', 'pasti'), 0.05);
    cue('ding1', T('s7', 'tradisi'), 0.05);
    return t => {
      show(c, t, at(8), at(9) - 0.05, { kin: 'pop', base: TILT(5, 4) + ' ' + hover(t, 8, 4) });
    };
  });

  // ---------- 09 · CTA (topL end card) ----------
  scene(at(9) - 0.05, END + 1, () => {
    const ctaCard = card(topL, 140, 360, 740, 320, `
      <div style="padding:34px;text-align:center">
        ${mono('● kuliner ramadhan yogyakarta', 19, OR)}
        <div style="font-size:56px;font-weight:900;margin-top:14px">Pernah Coba Kicak?</div>
        <div class="serif" style="font-size:66px;color:${OR};margin-top:6px">Tulis di Komentar</div>
      </div>
    `, { hot: OR });
    st(ctaCard, 0);
    const arrow = A(topL, 470, 700, 84, 84, '', ICON.arrow(84, OR));
    st(arrow, 0);
    cue('send', T('cta', 'komentar'), 0.06);
    cue('ding2', T('cta', 'simpan'), 0.06);
    return t => {
      show(ctaCard, t, S.cta.start, END + 1, { kin: 'pop', base: hover(t, 9, 4) });
      show(arrow, t, T('cta', 'komentar'), END + 1, { kin: 'rise', dy: 24, base: `translateY(${Math.sin(t * 6) * 8}px)` });
    };
  });
};
