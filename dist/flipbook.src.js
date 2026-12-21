// Restore real buttons. Webflow stores each source button as a link with type="button".
document.querySelectorAll('a[type="button"]').forEach(a => {
  const b = document.createElement('button');
  [...a.attributes].forEach(({ name, value }) => {
    if (name === 'href' || name === 'type') return;
    b.setAttribute(name, value);
  });
  b.type = 'button';
  b.classList.remove('w-inline-block', 'w-button');
  while (a.firstChild) b.appendChild(a.firstChild);
  a.replaceWith(b);
});

(() => {
  const pages = [...document.querySelectorAll('.page')];
  const total = pages.length;
  const $ = id => document.getElementById(id);
  const stage = $('stage');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';   // butter: long, soft in-out
  const EXPO = 'cubic-bezier(0.16, 1, 0.30, 1)';   // text arriving
  let cur = 0, want = 0, busy = false, toastT;

  const toast = msg => {
    const t = $('toast'); t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('is-on'), 2200);
  };

  // Contents
  const tocBtns = [...document.querySelectorAll('#drawer [data-go]')];
  const tocStarts = tocBtns.map(b => +b.dataset.go);
  tocBtns.forEach(b => b.addEventListener('click', () => { closeMenu(); const n = +b.dataset.go; if (n !== cur) go(n); }));
  const tocAt = i => { let k = 0; tocStarts.forEach((s, j) => { if (i >= s) k = j; }); return k; };

  const sync = () => {
    $('count').textContent = `${cur + 1} / ${total}`;
    $('prev').disabled = cur === 0;
    $('next').disabled = cur === total - 1;
    tocBtns.forEach((b, j) => b.setAttribute('aria-current', j === tocAt(cur)));
    pages.forEach((p, i) => p.setAttribute('aria-hidden', i !== cur));
    try { history.replaceState(null, '', '#page-' + (cur + 1)); } catch (e) {}
    if (typeof loopsSync === 'function') setTimeout(loopsSync, 0);
    setTimeout(() => { [['ag1Scroll', 9, 'ag1-solid'], ['ag2Scroll', 10, 'ag2-solid'], ['a3Scroll', 11, 'a3-solid'], ['a4Scroll', 12, 'a4-solid'], ['a5Scroll', 13, 'a5-solid'], ['a6Scroll', 14, 'a6-solid'], ['a7Scroll', 15, 'a7-solid'], ['a8Scroll', 16, 'a8-solid'], ['a9Scroll', 17, 'a9-solid'], ['a10Scroll', 18, 'a10-solid']].forEach(([id, idx, cls]) => { const sc = document.getElementById(id); if (sc && cur !== idx) { sc.classList.remove('is-open'); sc.scrollTop = 0; stage.classList.remove(cls); } }); }, 1400);
  };

  // The chrome label swaps with a short fade (no change when the text is the same)
  const setLabel = (text, animate) => {
    const el = $('label');
    if (!animate || reduce || el.textContent === text) { el.textContent = text; return; }
    const out = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: EASE, fill: 'forwards' });
    out.onfinish = () => {
      out.cancel(); el.textContent = text;
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 120, easing: EASE, fill: 'backwards' });
    };
  };

  const settle = () => {
    pages.forEach((p, i) => { p.classList.toggle('fb-on', i === cur); p.style.zIndex = ''; });
    busy = false; want = cur; sync(); setLabel(pages[cur].dataset.label, false);
    setMode(agSolidNow() ? 'light' : (pages[cur].dataset.mode || 'dark'));
    if (typeof inkCut === 'function') inkCut();
    try { art.settleTo(cur); } catch (e) {}
    try { s24Run(); } catch (e) {}
  };

  // ── helpers ────────────────────────────────────────────────
  const add = (el, frames, o) => el.animate(frames, Object.assign({ easing: EASE, fill: 'backwards' }, o));
  const fadeOut = (el, o) => el.animate([{ opacity: 1 }, { opacity: 0 }], Object.assign({ easing: EASE, fill: 'forwards' }, o));
  const lines = page => [...page.querySelectorAll('path[data-k]')];
  const arrows = page => [...page.querySelectorAll('.arrow')];

  // the circle on slide 03: its centre and radius, in stage pixels
  const diskCircle = page => {
    const st = stage.getBoundingClientRect(), d = page.querySelector('.disk').getBoundingClientRect();
    const cx = d.left + d.width / 2 - st.left, cy = d.top + d.height / 2 - st.top, r0 = d.width / 2;
    const corners = [[0, 0], [st.width, 0], [0, st.height], [st.width, st.height]];
    const R = Math.max(...corners.map(([x, y]) => Math.hypot(x - cx, y - cy))) + 16;
    return { cx, cy, r0, R };
  };
  const clipAt = (c, r) => `circle(${r}px at ${c.cx}px ${c.cy}px)`;
  const zoomImgs = (page, c) => page.querySelectorAll('.bg img.full').forEach(img => img.style.transformOrigin = `${c.cx}px ${c.cy}px`);

  // ── 02 → 03 · the circle opens, the lines draw, then the text ─
  const circleIn = (from, to, anims) => {
    const c = diskCircle(to);
    [...from.querySelectorAll('.r, [data-hero]')].forEach((el, i) => anims.push(el.animate(
      [{ opacity: 1, transform: 'translateY(0px)' }, { opacity: 0, transform: 'translateY(-16px)' }],
      { duration: 520, delay: i * 25, easing: EASE, fill: 'forwards' })));
    zoomImgs(to, c);
    anims.push(add(to.querySelector('.bg'), [{ clipPath: clipAt(c, 0) }, { clipPath: clipAt(c, c.R) }],
      { duration: 1150, delay: 180, fill: 'both' }));
    to.querySelectorAll('.bg img.full').forEach(img => anims.push(add(img,
      [{ transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 1150, delay: 180, fill: 'both' })));
    lines(to).forEach((p, i) => {
      p.style.strokeDasharray = '1 1';
      anims.push(add(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1000, delay: 620 + i * 120, easing: EASE }));
      anims.push(p.animate([{ opacity: 0, offset: 0 }, { opacity: 1, offset: 0.02 }, { opacity: 1, offset: 0.6 }, { opacity: 0, offset: 1 }],
        { duration: 1900, delay: 620 + i * 120, easing: EASE, fill: 'both' }));
    });
    arrows(to).forEach(a => anims.push(a.animate(
      [{ opacity: 0, offset: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.6 }, { opacity: 0, offset: 1 }],
      { duration: 1100, delay: 1480, easing: EASE, fill: 'both' })));
    anims.push(add(to.querySelector('.disk'), [{ opacity: 0 }, { opacity: 1 }], { duration: 650, delay: 980 }));
    [...to.querySelectorAll('.r')].forEach((el, i) => anims.push(add(el,
      [{ opacity: 0, transform: 'translateY(34px)' }, { opacity: 1, transform: 'translateY(0px)' }],
      { duration: 950, delay: 1400 + i * 110, easing: EXPO })));
  };

  // ── 03 → 02 · the text leaves, the lines retract, the circle closes ─
  const circleOut = (from, to, anims) => {
    const c = diskCircle(from);
    [...from.querySelectorAll('.r')].forEach((el, i) => anims.push(fadeOut(el, { duration: 520, delay: i * 25 })));
    anims.push(fadeOut(from.querySelector('.disk'), { duration: 380 }));
    arrows(from).forEach(a => anims.push(fadeOut(a, { duration: 320 })));
    lines(from).forEach((p, i) => {
      p.style.strokeDasharray = '1 1';
      anims.push(p.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: 1 }],
        { duration: 820, delay: 240 + i * 90, easing: EASE, fill: 'both' }));
      anims.push(p.animate([{ opacity: 1, offset: 0 }, { opacity: 1, offset: 0.9 }, { opacity: 0, offset: 1 }],
        { duration: 1060, easing: EASE, fill: 'both' }));
    });
    zoomImgs(from, c);
    anims.push(from.querySelector('.bg').animate([{ clipPath: clipAt(c, c.R) }, { clipPath: clipAt(c, 0) }],
      { duration: 1150, delay: 380, easing: EASE, fill: 'both' }));
    from.querySelectorAll('.bg img.full').forEach(img => anims.push(img.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }], { duration: 1150, delay: 380, easing: EASE, fill: 'both' })));
    // slide 02 comes back in (hidden from the first frame)
    const hero = to.querySelector('[data-hero]');
    if (hero) anims.push(add(hero, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 820 }));
    [...to.querySelectorAll('.r')].forEach((el, i) => anims.push(add(el,
      [{ opacity: 0, transform: 'translateY(34px)' }, { opacity: 1, transform: 'translateY(0px)' }],
      { duration: 950, delay: 820 + i * 90, easing: EXPO })));
  };

  // ── after a transition: clean up, then play any queued request ─
  const finish = (from, to, anims, after) => {
    Promise.all(anims.map(a => a.finished.catch(() => {}))).then(() => {
      anims.forEach(a => a.cancel());
      from.classList.remove('fb-on'); from.style.zIndex = '';
      to.style.zIndex = '';
      if (after) after();
      busy = false;
      if (want !== cur) go(want);
    });
  };


  // ── Artemis: one particle field that is a globe on slide 20 and draws the cards on slide 21 ──
  const art = (() => {
    const layer = $('artLayer'), cv = $('artCanvas'), ctx = cv.getContext('2d');
    const orb = layer.querySelector('.s20-orb'), word = layer.querySelector('.s20-word');
    const N = innerWidth < 700 ? 3600 : 6800, GA = Math.PI * (3 - Math.sqrt(5)), lerp = (a, b, k) => a + (b - a) * k;
    const ease = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const P = Array.from({ length: N }, (_, i) => {
      const y = -1 + 2 * Math.pow(Math.random(), 1.35), r = Math.sqrt(1 - y * y), t = Math.random() * Math.PI * 2;   // random grain, denser towards the lit top
      return { ux: Math.cos(t) * r, uy: y, uz: Math.sin(t) * r, x: 0, y: 0, a: 0, fx: 0, fy: 0, fa: 0, cx: 0, cy: 0, sx: 0, sy: 0,
               d: Math.random(), sz: .55 + Math.random() * .8, j: Math.random(), k: Math.random() };
    });
    let W = 0, H = 0, dpr = 1, raf = 0, last = 0, rot = 0, tx = 0, ty = 0, tX = 0, tY = 0, ptr = null, hov = 0;
    let mode = 'off', m0 = 0, mDur = 1, mDelay = 0, morphing = false, gain = 1, gTo = 1, gFrom = 1, g0 = 0, gDur = 1;
    const size = () => { const r = stage.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); };
    const geo = () => { const s = stage.getBoundingClientRect(), o = orb.getBoundingClientRect(); return { cx: o.left - s.left + o.width / 2, cy: o.top - s.top + o.height / 2, R: o.width / 2 * .985, u: s.height / 955 }; };
    // where each particle sits on the globe, and how bright it is (lit from the top, a soft rim)
    const onGlobe = (p, g, out) => {
      const ca = Math.cos(rot), sa = Math.sin(rot);
      let x = p.ux * ca + p.uz * sa, z = -p.ux * sa + p.uz * ca, y = p.uy;
      const c1 = Math.cos(tX), s1 = Math.sin(tX), y2 = y * c1 - z * s1; z = y * s1 + z * c1; y = y2;
      const c2 = Math.cos(tY), s2 = Math.sin(tY), x2 = x * c2 + z * s2; z = -x * s2 + z * c2; x = x2;
      const k = 1 / (1 - z * .16);
      let X = g.cx + x * g.R * k, Y = g.cy + y * g.R * k;
      const lit = Math.max(0, -y * .9 + z * .22), rim = Math.pow(1 - Math.abs(z), 4);
      let a = z > -.05 ? .09 + 1.05 * Math.pow(lit, 1.5) + rim * (y < 0 ? .7 : .25) + Math.max(0, y - .4) * .4 : .03;
      if (ptr) {   // hover: the particles near the cursor part and glow
        const dx = X - ptr.x, dy = Y - ptr.y, d = Math.hypot(dx, dy) || 1, rad = 95 * g.u;
        if (d < rad) { const f = Math.pow(1 - d / rad, 2); X += dx / d * f * 30 * g.u; Y += dy / d * f * 30 * g.u; a = Math.min(1, a + f * .9); }
      }
      out.x = X; out.y = Y; out.a = Math.min(1, a) * (.65 + .35 * Math.sin(p.k * 40 + rot * 6) ** 2);
    };
    const tmp = { x: 0, y: 0, a: 0 };
    const target = (p, g) => {
      if (mode === 'globe') onGlobe(p, g, tmp);
      else if (mode === 'cards') {
        tmp.x = p.cx; tmp.y = p.cy;
        if (!p.use) tmp.a = 0;
        else { const k = Math.max(0, Math.min(1, (performance.now() - m0 - mDelay - cArrive(p)) / 650)); tmp.a = (.45 + .5 * p.k) * (1 - .8 * k); }
      }
      else { tmp.x = p.sx; tmp.y = p.sy; tmp.a = 0; }
      return tmp;
    };
    const frame = now => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(50, now - (last || now)); last = now;
      const g = geo();
      rot += dt * (.00009 + hov * .00012);
      // ease the tilt toward the cursor
      const wantX = ptr ? Math.max(-1, Math.min(1, (ptr.y - g.cy) / g.R)) * -.32 : 0, wantY = ptr ? Math.max(-1, Math.min(1, (ptr.x - g.cx) / g.R)) * .38 : 0;
      tX = lerp(tX, wantX, .05); tY = lerp(tY, wantY, .05); hov = lerp(hov, ptr ? 1 : 0, .05);
      if (gDur) { const k = Math.min(1, (now - g0) / gDur); gain = lerp(gFrom, gTo, ease(k)); }
      const span = mDur * .62, t = (now - m0 - mDelay);
      let done = true;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      for (const p of P) {
        const T = target(p, g);
        if (morphing) {
          const cm = mode === 'cards', k = cm ? Math.max(0, Math.min(1, (t - (p.use ? cArrive(p) - 760 : 0)) / (p.use ? 900 : 520)))
                                         : Math.max(0, Math.min(1, (t - p.d * (mDur - span)) / span)), e = cm ? 1 - Math.pow(1 - k, 3) : ease(k);
          if (k < 1) done = false;
          const bend = Math.sin(Math.PI * e) * (p.j - .5) * (cm ? 34 : 120) * g.u;   // a soft arc, not a straight line
          p.x = lerp(p.fx, T.x, e) + bend * .6; p.y = lerp(p.fy, T.y, e) - bend; p.a = lerp(p.fa, T.a, e);
        } else { p.x = lerp(p.x, T.x, .22); p.y = lerp(p.y, T.y, .22); p.a = lerp(p.a, T.a, .2); }
        const a = p.a * gain;
        if (a < .02) continue;
        ctx.globalAlpha = a;
        ctx.fillStyle = mode === 'cards' ? '#FFFFFF' : a > .7 ? '#9BF0C4' : a > .32 ? '#3FC98A' : '#1F7A5A';
        const s = p.sz * g.u * (mode === 'cards' ? 1.25 : 1);
        ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      }
      if (mode === 'cards' && cRects.length && gain > .01) {
        const f = ease(Math.max(0, Math.min(1, (t - 620) / 760)));
        if (f > 0) {
          ctx.globalAlpha = .85 * gain; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1; ctx.beginPath();
          cRects.forEach(r => {
            let left = f * 2 * (r.w + r.h); const x0 = r.x + .5, y0 = r.y + .5, w = r.w - 1, hh = r.h - 1;
            ctx.moveTo(x0, y0);
            const seg = [[x0 + w, y0, w], [x0 + w, y0 + hh, hh], [x0, y0 + hh, w], [x0, y0, hh]];
            let px = x0, py = y0;
            for (const [sx, sy, len] of seg) { if (left <= 0) break; const q = Math.min(1, left / len); ctx.lineTo(px + (sx - px) * q, py + (sy - py) * q); left -= len; px = sx; py = sy; }
          });
          ctx.stroke();
        }
      }
      if (morphing && done && t > 0) morphing = false;
      if (!morphing && gTo === 0 && gain < .01 && now - g0 > gDur) stop();
    };
    const start = () => { if (!raf) { size(); last = 0; raf = requestAnimationFrame(frame); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); };
    const fade = (to, ms) => { gFrom = gain; gTo = to; g0 = performance.now(); gDur = ms || 1; };
    const morph = (m, dur, delay) => {
      P.forEach(p => { p.fx = p.x; p.fy = p.y; p.fa = p.a; });
      mode = m; m0 = performance.now(); mDur = dur; mDelay = delay || 0; morphing = true;
    };
    // a point for each particle on the card outlines (and a few inside), read from the live layout
    let cRects = [];
    const cArrive = p => 760 + p.o * 700 + p.d * 90;   // when a particle lands: in order round its outline
    const cardPoints = () => {
      const s = stage.getBoundingClientRect();
      cRects = [...document.querySelectorAll('.s21-card, .s21-strip')].map(el => { const r = el.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; });
      const R = cRects, per = R.map(r => 2 * (r.w + r.h)), tot = per.reduce((a, b) => a + b, 0);
      const used = P.filter((p, i) => (p.use = i % 9 < 4));   // ~45% draw the lines; the rest fade where they are
      const M = used.length, u0 = s.height / 955;
      used.forEach((p, i) => {
        let u = (i / M) * tot, n = 0; while (u > per[n] && n < R.length - 1) { u -= per[n]; n++; }
        const r = R[n], jit = (p.j - .5) * 2.4 * u0;   // a hair of grain either side of the line
        p.o = u / per[n];
        if (u < r.w) { p.cx = r.x + u; p.cy = r.y + jit; } else if (u < r.w + r.h) { p.cx = r.x + r.w + jit; p.cy = r.y + u - r.w; }
        else if (u < 2 * r.w + r.h) { p.cx = r.x + r.w - (u - r.w - r.h); p.cy = r.y + r.h + jit; } else { p.cx = r.x + jit; p.cy = r.y + r.h - (u - 2 * r.w - r.h); }
      });
      P.forEach(p => { if (!p.use) { const r = R[(p.k * R.length) | 0]; p.o = 0; p.cx = r.x + p.j * r.w; p.cy = r.y + p.d * r.h; } });
    };
    const scatterPoints = () => { const g = geo(); P.forEach(p => { const a = p.j * Math.PI * 2, d = (1.15 + p.k * 1.4) * Math.max(W, H) * .5; p.sx = g.cx + Math.cos(a) * d; p.sy = g.cy + Math.sin(a) * d; }); };
    // hover: only over slide 20
    stage.addEventListener('pointermove', e => { if (pages[cur] && pages[cur].classList.contains('s20') && e.pointerType !== 'touch') { const s = stage.getBoundingClientRect(); ptr = { x: e.clientX - s.left, y: e.clientY - s.top }; } });
    stage.addEventListener('pointerleave', () => { ptr = null; });
    addEventListener('resize', () => { if (raf) size(); });
    const show = (el, on, ms, delay) => { const o = getComputedStyle(el).opacity; return el.animate([{ opacity: o }, { opacity: on ? 1 : 0 }], { duration: ms, delay: delay || 0, easing: EASE, fill: 'forwards' }); };
    const settleTo = idx => {   // after any page change: the right end state, no motion
      const on = pages[idx] && pages[idx].classList.contains('s20');
      orb.getAnimations().forEach(a => a.cancel()); word.getAnimations().forEach(a => a.cancel());
      orb.style.opacity = on ? 1 : 0; word.style.opacity = on ? 1 : 0;
      if (on) { start(); if (mode !== 'globe') { mode = 'globe'; morphing = false; } fade(1, 1); } else if (mode !== 'cards' || !raf) { mode = 'off'; fade(0, 400); }
    };
    return {
      // arrive at slide 20 from far away: the dust gathers into the globe
      gather: (anims, delay) => {
        start(); size(); scatterPoints(); P.forEach(p => { p.x = p.sx; p.y = p.sy; p.a = 0; }); fade(1, 1);
        morph('globe', 1900, delay);
        anims.push(show(orb, true, 900, delay + 500)); anims.push(show(word, true, 700, delay + 1400));
      },
      // leave slide 20 for somewhere else: the globe breaks into dust and fades
      scatter: (anims) => { scatterPoints(); morph('scatter', 1100, 0); fade(0, 1100); anims.push(show(orb, false, 500)); anims.push(show(word, false, 350)); },
      // 20 → 21: the globe bursts and its particles draw the cards
      toCards: (anims) => {
        cardPoints(); morph('cards', 1500, 120); fade(1, 1);
        { const g = geo(); P.forEach(p => { if (!p.use) { p.cx = p.fx + (p.fx - g.cx) * .18; p.cy = p.fy + (p.fy - g.cy) * .18; } }); }
        anims.push(show(word, false, 380)); anims.push(show(orb, false, 700, 100));
        setTimeout(() => fade(0, 900), 1650);
      },
      // 21 → 20: the card outlines lift off and fold back into the globe
      toGlobe: (anims) => {
        start(); size(); cardPoints(); cRects = []; P.forEach(p => { p.x = p.cx; p.y = p.cy; p.a = 0; });
        mode = 'cards'; morphing = false; gain = 1; gDur = 0;
        setTimeout(() => morph('globe', 1700, 0), 260);
        anims.push(show(orb, true, 900, 900)); anims.push(show(word, true, 700, 1600));
      },
      settleTo
    };
  })();

  // ── transitions around slides 20–21 ──
  const s20In = (from, to, anims) => {   // from an agent (or anywhere): the page fades up out of black, the globe gathers
    anims.push(from.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.96)' }], { duration: 900, easing: EASE, fill: 'forwards' }));
    anims.push(add(to.querySelector('.bg'), [{ opacity: 0 }, { opacity: 1 }], { duration: 1400, delay: 250 }));
    anims.push(add(to, [{ opacity: 0 }, { opacity: 1 }], { duration: 500 }));
    [...to.querySelectorAll('.r')].forEach((el, i) => anims.push(add(el, [{ opacity: 0, transform: 'translateY(34px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 1100, delay: 600 + i * 140, easing: EXPO })));
    art.gather(anims, 200);
  };
  const s20Out = (from, to, anims) => {   // back to the agents: the globe scatters, the agent page returns
    art.scatter(anims);
    [...from.querySelectorAll('.r')].forEach((el, i) => anims.push(fadeOut(el, { duration: 500, delay: i * 40 })));
    anims.push(from.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, delay: 300, easing: EASE, fill: 'forwards' }));
    anims.push(add(to, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 1000, delay: 350 }));
  };
  const s21In = (from, to, anims) => {   // 20 → 21
    [...from.querySelectorAll('.r')].forEach((el, i) => anims.push(el.animate([{ opacity: 1, transform: 'translateY(0px)' }, { opacity: 0, transform: 'translateY(-18px)' }], { duration: 600, delay: i * 50, easing: EASE, fill: 'forwards' })));
    anims.push(add(to.querySelector('.bg'), [{ opacity: 0 }, { opacity: 1 }], { duration: 1300, delay: 300 }));
    anims.push(add(to.querySelector('.s21-h'), [{ opacity: 0, transform: 'translateY(34px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 1100, delay: 450, easing: EXPO }));
    [...to.querySelectorAll('.s21-card, .s21-strip')].forEach((el, i) => {
      const wipe = el.classList.contains('s21-strip') ? ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] : ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'];   // the card fills in where the particles drew its outline
      anims.push(add(el, [{ clipPath: wipe[0] }, { clipPath: wipe[1] }], { duration: 900, delay: 1250 + i * 120, easing: EASE }));
      el.querySelectorAll('.t, .b, b, em').forEach((t, k) => anims.push(add(t, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 800, delay: 1450 + i * 120 + k * 60, easing: EXPO })));
    });
    art.toCards(anims);
  };
  const s21Out = (from, to, anims) => {   // 21 → 20
    [...from.querySelectorAll('.s21-card, .s21-strip')].forEach((el, i) => anims.push(el.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.985)' }], { duration: 450, delay: i * 60, easing: EASE, fill: 'forwards' })));
    anims.push(fadeOut(from.querySelector('.s21-h'), { duration: 500 }));
    anims.push(from.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, delay: 350, easing: EASE, fill: 'forwards' }));
    [...to.querySelectorAll('.r')].forEach((el, i) => anims.push(add(el, [{ opacity: 0, transform: 'translateY(34px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 1100, delay: 900 + i * 140, easing: EXPO })));
    art.toGlobe(anims);
  };
  const crossFade = (from, to, anims) => {   // any other jump into or out of slides 20–21
    anims.push(fadeOut(from, { duration: 800 }));
    anims.push(add(to, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 200 }));
    [...to.querySelectorAll('.r')].forEach((el, i) => anims.push(add(el, [{ opacity: 0, transform: 'translateY(34px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 1100, delay: 400 + i * 120, easing: EXPO })));
    if (to.classList.contains('s20')) art.gather(anims, 150); else if (from.classList.contains('s20')) art.scatter(anims);
  };


  // ── 23 · card carousel: Next/Back step through the cards first; drag, swipe or click the bars too ──
  const s23Track = $('s23Track'), s23Bars = [...document.querySelectorAll('.s23-prog button')];
  let s23i = 0, s23x = 0;
  const s23Pitch = () => { const c = s23Track.children; return c.length > 1 ? c[1].offsetLeft - c[0].offsetLeft : 0; };
  const s23Set = (i, instant) => {
    s23i = Math.max(0, Math.min(s23Bars.length - 1, i));
    s23Bars.forEach((b, k) => { b.classList.toggle('fb-on', k === s23i); b.setAttribute('aria-selected', k === s23i); });
    const st = stage.getBoundingClientRect(), s = st.height / 955, last = s23Track.lastElementChild;
    const maxShift = Math.max(0, s23Track.offsetLeft + last.offsetLeft + last.offsetWidth - (st.width - 32 * s));   // the last card stops at the frame's right edge
    s23x = -Math.min(s23i * s23Pitch(), maxShift);
    const now = getComputedStyle(s23Track).transform;
    s23Track.getAnimations().forEach(a => a.cancel());
    s23Track.animate([{ transform: now === 'none' ? 'translate3d(0,0,0)' : now }, { transform: `translate3d(${s23x}px,0,0)` }],
      { duration: instant ? 1 : 1100, easing: EASE, fill: 'forwards' });
    [...s23Track.children].forEach((c, k) => c.style.setProperty('--z', k === s23i ? 1 : 1.08));
  };
  const s23Step = d => {
    if (!pages[cur].classList.contains('s23') || want !== cur) return false;
    if (d > 0 && s23i < s23Bars.length - 1) { s23Set(s23i + 1); return true; }
    if (d < 0 && s23i > 0) { s23Set(s23i - 1); return true; }
    return false;
  };
  s23Bars.forEach((b, k) => b.addEventListener('click', () => s23Set(k)));
  {
    let x0 = null, moved = 0;
    s23Track.addEventListener('pointerdown', e => { x0 = e.clientX; moved = 0; s23Track.classList.add('drag'); s23Track.setPointerCapture(e.pointerId); });
    s23Track.addEventListener('pointermove', e => { if (x0 === null) return; moved = e.clientX - x0; s23Track.getAnimations().forEach(a => a.cancel()); s23Track.style.transform = `translate3d(${s23x + moved * .9}px,0,0)`; });
    const up = () => { if (x0 === null) return; x0 = null; s23Track.classList.remove('drag'); const t = s23Track.style.transform; s23Track.style.transform = '';
      s23Track.animate([{ transform: t || `translate3d(${s23x}px,0,0)` }, { transform: `translate3d(${s23x}px,0,0)` }], { duration: 1, fill: 'forwards' });
      const step = Math.abs(moved) > 60 ? (moved < 0 ? 1 : -1) : 0; s23Set(s23i + step); s23Track.style.transform = ''; };
    s23Track.addEventListener('pointerup', up); s23Track.addEventListener('pointercancel', up);
    let wl = 0; $('s23View').addEventListener('wheel', e => { if (Math.abs(e.deltaX) < Math.abs(e.deltaY)) return; e.preventDefault(); const now = performance.now(); if (now - wl < 700 || Math.abs(e.deltaX) < 12) return; wl = now; s23Set(s23i + (e.deltaX > 0 ? 1 : -1)); }, { passive: false });
  }

  // ── 24 · use cases rotate on their own; the green line under the active tab is the timer ──
  const S24 = [
    { img: 'https://s3.amazonaws.com/webflow-prod-assets/6ac881348bdbc489f07aafe8/6b28c0c79de7fd2b77422886_s24-c1.jpg', alt: 'A woman works on a laptop in a busy warehouse office', q: 'Orders run late. Tell the <br>customer, rebook the <br>pickup.' },
    { img: 'https://s3.amazonaws.com/webflow-prod-assets/6ac881348bdbc489f07aafe8/6b28c0c58a8dbe172346acd1_s24-c2.jpg', alt: 'A shopper checks her phone in a busy store', q: 'A shopper’s points go <br>missing. Trace them, <br>restore them.' },
    { img: 'https://s3.amazonaws.com/webflow-prod-assets/6ac881348bdbc489f07aafe8/6b28c0c6ae4c726a81d2729e_s24-c3.jpg', alt: 'A man checks a paper invoice at his laptop', q: 'Invoices miss their <br>purchase orders. Flag the <br>gap, route the fix.' },
    { img: 'https://s3.amazonaws.com/webflow-prod-assets/6ac881348bdbc489f07aafe8/6b28c0c79bfdc3831d99ef2c_s24-c4.jpg', alt: 'A smiling man takes a photo of a parcel with his phone', q: 'A claim arrives with a <br>photo. Check cover, <br>approve the swap.' }
  ];
  const s24Tabs = [...document.querySelectorAll('#s24Tabs button')], s24Card = $('s24Card');
  let s24i = 0, s24Timer = null, s24Bar = null, s24Hold = false;
  const S24_MS = 5000;
  const s24Show = (i, instant) => {
    if (i === s24i && !instant) return;
    const prev = s24i; s24i = i;
    s24Tabs.forEach((b, k) => { b.classList.toggle('fb-on', k === i); b.setAttribute('aria-selected', k === i); });
    const d = S24[i], ph = s24Card.querySelector('.s24-ph'), q = s24Card.querySelector('.s24-q');
    if (instant || reduce) { ph.querySelector('img').src = d.img; q.innerHTML = d.q; return; }
    const dir = i > prev ? 1 : -1;
    const img = document.createElement('img'); img.src = d.img; img.alt = d.alt; ph.appendChild(img);
    const old = ph.querySelectorAll('img')[0];
    img.animate([{ clipPath: dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', transform: 'scale(1.08)' }, { clipPath: 'inset(0 0 0 0)', transform: 'scale(1)' }], { duration: 900, easing: EASE })
      .finished.then(() => { if (old !== img) old.remove(); }).catch(() => {});
    q.animate([{ opacity: 1, transform: 'translateY(0px)' }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 300, easing: EASE, fill: 'forwards' })
      .finished.then(() => { q.innerHTML = d.q; q.getAnimations().forEach(a => a.cancel());
        q.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 700, easing: EXPO }); }).catch(() => {});
  };
  const s24Run = () => {   // the timer bar fills, then the next tab takes over
    clearTimeout(s24Timer); if (s24Bar) s24Bar.cancel();
    s24Tabs.forEach(b => b.querySelector('em').style.transform = 'scaleX(0)');
    if (!pages[cur].classList.contains('s24') || reduce) return;
    const em = s24Tabs[s24i].querySelector('em');
    s24Bar = em.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: S24_MS, easing: 'linear', fill: 'forwards' });
    if (s24Hold) s24Bar.pause();
    s24Bar.finished.then(() => { if (pages[cur].classList.contains('s24')) { s24Show((s24i + 1) % S24.length); s24Run(); } }).catch(() => {});
  };
  s24Tabs.forEach((b, k) => b.addEventListener('click', () => { s24Show(k); s24Run(); }));
  [s24Card, $('s24Tabs')].forEach(el => { el.addEventListener('pointerenter', () => { s24Hold = true; if (s24Bar) s24Bar.pause(); }); el.addEventListener('pointerleave', () => { s24Hold = false; if (s24Bar) s24Bar.play(); }); });

  // ── transitions for 23 → 24 → 25 ──
  // 22 → 23 (dark → light): the dark slide clears, cream rises up under it, the chrome turns light half way, then the content arrives
  const toLight = (from, to, anims) => {
    setMode('dark'); setTimeout(() => setMode('light'), 520);
    anims.push(from.querySelector('.s23-h').animate([{ opacity: 1, transform: 'translateY(0px)' }, { opacity: 0, transform: 'translateY(-24px)' }], { duration: 650, easing: EASE, fill: 'forwards' }));
    anims.push(from.querySelector('.s23-prog').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: EASE, fill: 'forwards' }));
    [...from.querySelectorAll('.s23-card')].forEach((c, i) => anims.push(c.animate([{ opacity: 1, transform: 'translate3d(0,0,0)' }, { opacity: 0, transform: 'translate3d(-90px,0,0)' }], { duration: 560, delay: i * 40, easing: EASE, fill: 'forwards' })));
    anims.push(add(to.querySelector('.bg'), [{ opacity: 0 }, { opacity: 1 }], { duration: 650, delay: 380 }));
    [...to.querySelectorAll('.r')].forEach((el, i) => anims.push(add(el, [{ opacity: 0, transform: 'translateY(34px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 1100, delay: 780 + i * 100, easing: EXPO })));
    anims.push(add(to.querySelector('.s24-card'), [{ opacity: 0, transform: 'translateY(50px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 1200, delay: 860, easing: EXPO }));
    anims.push(add(to.querySelector('.s24-ph img:last-child'), [{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 1700, delay: 860, easing: EXPO }));
    [...to.querySelectorAll('.s24-tabs button')].forEach((el, i) => anims.push(add(el, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 1000, delay: 980 + i * 80, easing: EXPO })));
  };
  // 23 → 22 (light → dark): the reverse
  const toDark = (from, to, anims) => {
    setMode('light'); setTimeout(() => setMode('dark'), 480);
    [...from.querySelectorAll('.r, .s24-card, .s24-tabs button')].forEach((el, i) => anims.push(el.animate([{ opacity: 1, transform: 'translateY(0px)' }, { opacity: 0, transform: 'translateY(24px)' }], { duration: 600, delay: i * 35, easing: EASE, fill: 'forwards' })));
    anims.push(from.querySelector('.bg').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, delay: 300, easing: EASE, fill: 'forwards' }));
    anims.push(add(to.querySelector('.s23-h'), [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 1100, delay: 700, easing: EXPO }));
    anims.push(add(to.querySelector('.s23-prog'), [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 900 }));
    [...to.querySelectorAll('.s23-card')].forEach((c, i) => anims.push(add(c, [{ opacity: 0, transform: 'translate3d(120px,0,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }], { duration: 1200, delay: 750 + i * 80, easing: EXPO })));
  };
  // 24 → 25: lands light with the headline centred, then the headline lifts, the subline and CTA rise and the screen turns dark
  const endIn = (from, to, anims) => {   // 24 → 25: the cream gives way to black as the closing slide rises in
    const s = stage.getBoundingClientRect().height / 955, io = 'cubic-bezier(.45,0,.25,1)', soft = 'cubic-bezier(.22,1,.36,1)';
    setMode(from.dataset.mode === 'light' ? 'light' : 'dark'); setTimeout(() => setMode('dark'), 380);
    [...from.querySelectorAll('.r, .s25-photo, .s24-card, .s24-tabs')].forEach((el, i) => anims.push(el.animate([{ opacity: 1, transform: 'translateY(0px)' }, { opacity: 0, transform: 'translateY(-18px)' }], { duration: 600, delay: i * 25, easing: io, fill: 'forwards' })));
    anims.push(add(to.querySelector('.s26-bg'), [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 200, easing: io }));
    [to.querySelector('.s26-h'), to.querySelector('.s26-p'), to.querySelector('.s26-cta')].forEach((el, i) => anims.push(add(el,
      [{ opacity: 0, transform: `translateY(${(i ? 40 : 56) * s}px)` }, { opacity: 1, transform: 'translateY(0px)' }],
      { duration: 1300, delay: 620 + i * 130, easing: soft })));
  };
  // 25 → 24: the dark lifts away and slide 24 settles back in
  const endOut = (from, to, anims) => {
    setMode('dark'); setTimeout(() => setMode(to.dataset.mode || 'dark'), 450);
    [...from.querySelectorAll('.s26-cta, .s26-p, .s26-h')].forEach((el, i) => anims.push(el.animate([{ opacity: 1, transform: 'translateY(0px)' }, { opacity: 0, transform: 'translateY(40px)' }], { duration: 600, delay: i * 60, easing: EASE, fill: 'forwards' })));
    anims.push(from.querySelector('.s26-bg').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, delay: 300, easing: EASE, fill: 'forwards' }));
    [...to.querySelectorAll('.r, .s25-photo, .s24-card, .s24-tabs')].forEach((el, i) => anims.push(add(el, [{ opacity: 0, transform: 'translateY(-24px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 1100, delay: 650 + i * 70, easing: EXPO })));
  };
  // 23 ↔ 24: one real photo travels between the use-case card and the big frame, cross-fading as it goes
  const fly = (fromRect, toRect, srcA, srcB, ms, delay) => {
    const st = stage.getBoundingClientRect(), f = document.createElement('div');
    f.className = 'flyer';
    const box = r => ({ left: (r.left - st.left) + 'px', top: (r.top - st.top) + 'px', width: r.width + 'px', height: r.height + 'px' });
    Object.assign(f.style, box(fromRect));
    f.innerHTML = `<img src="${srcA}" alt=""><img src="${srcB}" alt="">`;
    $('artLayer').appendChild(f);
    const a = f.animate([box(fromRect), box(toRect)], { duration: ms, delay, easing: EASE, fill: 'both' });
    f.lastChild.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: .15 }, { opacity: 1, offset: .65 }, { opacity: 1, offset: 1 }], { duration: ms, delay, easing: 'linear', fill: 'both' });
    f.lastChild.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: ms, delay, easing: EASE, fill: 'both' });
    a.finished.then(() => setTimeout(() => f.remove(), 60)).catch(() => f.remove());
    return a;
  };
  const photoGo = (from, to, anims) => {   // 23 → 24
    const card = from.querySelector('.s24-ph'), big = to.querySelector('.s25-photo');
    const src = card.querySelector('img:last-child').getAttribute('src'), dst = big.querySelector(':scope > img').getAttribute('src');
    anims.push(fly(card.getBoundingClientRect(), big.getBoundingClientRect(), src, dst, 1250, 120));
    anims.push(card.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1500, fill: 'forwards' }));
    anims.push(from.querySelector('.s24-cap').animate([{ opacity: 1, transform: 'translateY(0px)' }, { opacity: 0, transform: 'translateY(16px)' }], { duration: 450, easing: EASE, fill: 'forwards' }));
    anims.push(from.querySelector('.s24-card').animate([{ background: '#000000' }, { background: 'rgba(0,0,0,0)' }], { duration: 400, delay: 150, easing: EASE, fill: 'forwards' }));
    [...from.querySelectorAll('.r, .s24-tabs button')].forEach((el, i) => anims.push(el.animate([{ opacity: 1, transform: 'translateY(0px)' }, { opacity: 0, transform: 'translateY(-14px)' }], { duration: 500, delay: i * 30, easing: EASE, fill: 'forwards' })));
    anims.push(add(to.querySelector('.bg'), [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 1050 }));
    anims.push(add(big, [{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: 1370 }));
    anims.push(add(big.querySelector('.ps'), [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 1420 }));
    [...to.querySelectorAll('.r')].forEach((el, i) => anims.push(add(el, [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 1000, delay: 700 + i * 90, easing: EXPO })));
  };
  const photoBack = (from, to, anims) => {   // 24 → 23
    const big = from.querySelector('.s25-photo'), card = to.querySelector('.s24-ph');
    const src = big.querySelector(':scope > img').getAttribute('src'), dst = card.querySelector('img:last-child').getAttribute('src');
    anims.push(from.querySelector('.bg').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: EASE, fill: 'forwards' }));
    anims.push(big.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1500, fill: 'forwards' }));
    anims.push(fly(big.getBoundingClientRect(), card.getBoundingClientRect(), src, dst, 1200, 80));
    [...from.querySelectorAll('.r')].forEach((el, i) => anims.push(el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, delay: i * 30, easing: EASE, fill: 'forwards' })));
    anims.push(add(card, [{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: 1290 }));
    anims.push(add(to.querySelector('.s24-card'), [{ background: 'rgba(0,0,0,0)' }, { background: '#000000' }], { duration: 400, delay: 950 }));
    anims.push(add(to.querySelector('.s24-cap'), [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 800, delay: 1050, easing: EXPO }));
    [...to.querySelectorAll('.r, .s24-tabs button')].forEach((el, i) => anims.push(add(el, [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: 1000, delay: 500 + i * 70, easing: EXPO })));
  };

  // ── slide 04 · push, light mode, metrics ────────────────────
  const setMode = m => { stage.dataset.mode = m; document.body.dataset.mode = m; };
  // agent pages: chrome is white over the hero photo, black once the cream info sits under the bar
  const agMode = (sc, solid) => { if (pages[cur] && pages[cur].contains(sc)) setMode(solid ? 'light' : (pages[cur].dataset.mode || 'dark')); };
  const inkCut = () => {
    const sc = pages[cur] && pages[cur].querySelector('[id$="Scroll"]');
    if (!sc) { stage.style.setProperty('--cut', '99999px'); stage.classList.remove('ink-menu', 'ink-share'); return; }
    const s = stage.getBoundingClientRect().height / 955, cut = Math.max(0, 961 * s - sc.scrollTop);
    stage.style.setProperty('--cut', cut.toFixed(1) + 'px');
    stage.classList.toggle('ink-menu', cut < 505 * s);
    stage.classList.toggle('ink-share', cut < 890 * s);
  };
  document.querySelectorAll('[id$="Scroll"]').forEach(sc => sc.addEventListener('scroll', () => { if (pages[cur].contains(sc)) inkCut(); }, { passive: true }));
  addEventListener('resize', () => inkCut());
  const agSolidNow = () => { const sc = pages[cur] && pages[cur].querySelector('[id$="Scroll"]'); return !!sc && stage.classList.contains(sc.id.replace('Scroll', '-solid')); };
  let stops = [];
  const stopCounts = () => { stops.forEach(f => f()); stops = []; };
  const easeOut = k => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
  const tween = (dur, delay, fn) => {
    let id, t0 = null; const start = performance.now() + delay;
    const step = now => {
      if (now < start) { id = requestAnimationFrame(step); return; }
      if (t0 === null) t0 = now;
      const k = Math.min(1, (now - t0) / dur);
      fn(easeOut(k));
      if (k < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  };
  const s4Count = page => {
    stopCounts();
    const ca = page.querySelector('.s4ca'), cb = page.querySelector('.s4cb'), cc = page.querySelector('.s4cc');
    ca.textContent = '0'; cb.textContent = '0'; cc.textContent = '0.00';
    stops.push(tween(1700, 950, k => { ca.textContent = Math.round(6 * k); }));
    stops.push(tween(1700, 1000, k => { cb.textContent = Math.round(14 * k); }));
    stops.push(tween(1700, 1150, k => { cc.textContent = (1.77 * k).toFixed(2); }));
  };
  const s4Enter = (page, anims) => {
    anims.push(add(page.querySelector('.panel'), [{ clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }],
      { duration: 1200, delay: 380, easing: EXPO }));
    anims.push(add(page.querySelector('.photo4'), [{ transform: 'scale(1.14)' }, { transform: 'scale(1)' }],
      { duration: 1800, delay: 380, easing: EXPO }));
    [...page.querySelectorAll('.r')].forEach((el, i) => anims.push(add(el,
      [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'translateY(0px)' }],
      { duration: 1000, delay: 620 + i * 110, easing: EXPO })));
    anims.push(add(page.querySelector('.s4-rule'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
      { duration: 1200, delay: 760, easing: EXPO }));
    s4Count(page);
  };
  // push: the new page slides in from the right, the old one moves left and dims
  const pushForward = (from, to, anims) => {
    anims.push(to.animate([{ transform: 'translate3d(100%,0,0)' }, { transform: 'translate3d(0,0,0)' }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    anims.push(from.animate([{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(-28%,0,0)' }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    anims.push(from.querySelector('.shade').animate([{ opacity: 0 }, { opacity: 0.32 }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    s4Enter(to, anims);
  };
  // push back: the current page slides out to the right, the previous one comes back from the left
  const pushBack = (from, to, anims) => {
    stopCounts();
    anims.push(from.animate([{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(100%,0,0)' }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    anims.push(to.animate([{ transform: 'translate3d(-28%,0,0)' }, { transform: 'translate3d(0,0,0)' }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    anims.push(to.querySelector('.shade').animate([{ opacity: 0.32 }, { opacity: 0 }],
      { duration: 1100, easing: EASE, fill: 'both' }));
  };

  // ── slide 05 · curtain: the page sweeps in from the right over slide 04, its content trailing a little behind (parallax) ──
  const s5Enter = (page, anims) => {
    anims.push(add(page.querySelector('.panel5'), [{ clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }],
      { duration: 1400, delay: 260, easing: EXPO }));
    anims.push(add(page.querySelector('.photo5'), [{ transform: 'translate3d(8%,0,0) scale(1.14)' }, { transform: 'translate3d(0,0,0) scale(1)' }],
      { duration: 2000, delay: 260, easing: EXPO }));
    anims.push(add(page.querySelector('.dots5'), [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 1000 }));
    [...page.querySelectorAll('.r')].forEach((el, i) => anims.push(add(el,
      [{ opacity: 0, transform: 'translate3d(48px,0,0)', filter: 'blur(6px)' }, { opacity: 1, transform: 'translate3d(0,0,0)', filter: 'blur(0px)' }],
      { duration: 1200, delay: 520 + i * 70, easing: EXPO })));
  };
  // forward (04 → 05): the new page's edge sweeps right to left; its content travels less than the edge, so it settles in depth
  const CURTAIN = 1400;
  const pushUpForward = (from, to, anims) => {
    anims.push(to.animate([{ clipPath: 'inset(0% 0% 0% 100%)', transform: 'translate3d(14%,0,0)' }, { clipPath: 'inset(0% 0% 0% 0%)', transform: 'translate3d(0,0,0)' }],
      { duration: CURTAIN, easing: EASE, fill: 'both' }));
    anims.push(from.animate([{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(-8%,0,0)' }],
      { duration: CURTAIN, easing: EASE, fill: 'both' }));
    anims.push(from.querySelector('.shade').animate([{ opacity: 0 }, { opacity: 0.38 }],
      { duration: CURTAIN, easing: EASE, fill: 'both' }));
    s5Enter(to, anims);
  };
  // back (05 → 04): the curtain draws back to the right, slide 04 comes forward out of the shade
  const pushUpBack = (from, to, anims) => {
    [...from.querySelectorAll('.r')].reverse().forEach((el, i) => anims.push(el.animate(
      [{ opacity: 1, transform: 'translate3d(0,0,0)' }, { opacity: 0, transform: 'translate3d(32px,0,0)' }],
      { duration: 600, delay: i * 30, easing: EASE, fill: 'forwards' })));
    anims.push(from.animate([{ clipPath: 'inset(0% 0% 0% 0%)', transform: 'translate3d(0,0,0)' }, { clipPath: 'inset(0% 0% 0% 100%)', transform: 'translate3d(14%,0,0)' }],
      { duration: CURTAIN, delay: 200, easing: EASE, fill: 'both' }));
    anims.push(to.animate([{ transform: 'translate3d(-8%,0,0)' }, { transform: 'translate3d(0,0,0)' }],
      { duration: CURTAIN, delay: 200, easing: EASE, fill: 'both' }));
    anims.push(to.querySelector('.shade').animate([{ opacity: 0.38 }, { opacity: 0 }],
      { duration: CURTAIN, delay: 200, easing: EASE, fill: 'both' }));
  };

  // ── slide 06 · four steps: columns glide in, photos open from below, the conversation arrives step by step ──
  const s6Enter = (page, anims, d0 = 0) => {
    stripReset();
    [...page.querySelectorAll('.s6-tag, .s6-sq, .s6-head')].forEach((el, i) => anims.push(add(el,
      [{ opacity: 0, transform: 'translateY(22px)', filter: 'blur(10px)' }, { opacity: 1, transform: 'translateY(0px)', filter: 'blur(0px)' }],
      { duration: 1100, delay: d0 + 200 + i * 110, easing: EXPO })));
    anims.push(add(page.querySelector('.s6-rules'), [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'translateY(0px)' }],
      { duration: 1100, delay: d0 + 650, easing: EXPO }));
    [...page.querySelectorAll('.s6-col')].forEach((col, i) => {
      const t = d0 + 360 + i * 120;
      anims.push(add(col, [{ opacity: 0, transform: 'translate3d(72px,0,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }],
        { duration: 1400, delay: t, easing: EXPO }));
      anims.push(add(col.querySelector('.s6-card'), [{ clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }],
        { duration: 1300, delay: t + 260, easing: EXPO }));
      anims.push(add(col.querySelector('.s6-ph img'), [{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }],
        { duration: 2000, delay: t + 260, easing: EXPO }));
      const bt = d0 + 1250 + i * 260;
      anims.push(add(col.querySelector('.bub'),
        [{ opacity: 0, transform: 'translateY(16px) scale(.96)', filter: 'blur(6px)' }, { opacity: 1, transform: 'translateY(0px) scale(1)', filter: 'blur(0px)' }],
        { duration: 950, delay: bt, easing: EXPO }));
      col.querySelectorAll('.bub .row').forEach((r, j) => anims.push(add(r,
        [{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'translateX(0px)' }],
        { duration: 800, delay: bt + 240 + j * 140, easing: EXPO })));
    });
  };
  // forward (05 → 06): slide 05 drifts left and fades, its photo closes to the right, slide 06 builds in
  const s6Forward = (from, to, anims) => {
    [...from.querySelectorAll('.r')].forEach((el, i) => anims.push(el.animate(
      [{ opacity: 1, transform: 'translate3d(0,0,0)' }, { opacity: 0, transform: 'translate3d(-28px,0,0)' }],
      { duration: 650, delay: i * 30, easing: EASE, fill: 'forwards' })));
    anims.push(from.querySelector('.panel5').animate([{ clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 100%)' }],
      { duration: 850, easing: EASE, fill: 'forwards' }));
    anims.push(to.querySelector('.bg').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 350, easing: EASE, fill: 'both' }));
    s6Enter(to, anims, 250);
  };
  // back (06 → 05): the columns slip away to the right, slide 05 returns
  const s6Back = (from, to, anims) => {
    [...from.querySelectorAll('.s6-col')].reverse().forEach((el, i) => anims.push(el.animate(
      [{ opacity: 1, transform: 'translate3d(0,0,0)', filter: 'blur(0px)' }, { opacity: 0, transform: 'translate3d(56px,0,0)', filter: 'blur(8px)' }],
      { duration: 700, delay: i * 70, easing: EASE, fill: 'forwards' })));
    [...from.querySelectorAll('.s6-tag, .s6-sq, .s6-head, .s6-rules')].forEach((el) => anims.push(fadeOut(el, { duration: 500 })));
    anims.push(from.querySelector('.bg').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, delay: 450, easing: EASE, fill: 'forwards' }));
    s5Enter(to, anims);
  };

  // ── slide 07 · the photo comes into focus, the accordion rises row by row ──
  const s7Enter = (page, anims, d0 = 0) => {
    accReset();
    [...page.querySelectorAll('.s7-in')].forEach((el, i) => anims.push(add(el,
      [{ transform: 'translateY(150%)' }, { transform: 'translateY(0%)' }], { duration: 1200, delay: d0 + 320 + i * 120, easing: EXPO })));
    anims.push(add(page.querySelector('.panel7'),
      [{ opacity: 0, transform: 'scale(1.05)', filter: 'blur(26px)' }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' }],
      { duration: 1500, delay: d0 + 150, easing: EASE }));
    anims.push(add(page.querySelector('.photo7'), [{ transform: 'scale(1.14)' }, { transform: 'scale(1)' }],
      { duration: 2100, delay: d0 + 150, easing: EXPO }));
    anims.push(add(page.querySelector('.acc'), [{ opacity: 0, transform: 'translateY(44px)' }, { opacity: 1, transform: 'translateY(0px)' }],
      { duration: 1250, delay: d0 + 520, easing: EXPO }));
    [...page.querySelectorAll('.acc-i')].forEach((el, i) => anims.push(add(el,
      [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'translateY(0px)' }],
      { duration: 1000, delay: d0 + 720 + i * 80, easing: EXPO })));
    anims.push(add(page.querySelector('.s7-help'), [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'translateY(0px)' }],
      { duration: 1100, delay: d0 + 950, easing: EXPO }));
  };
  // forward (06 → 07): the steps lift away, the new slide builds in
  const s7Forward = (from, to, anims) => {
    [...from.querySelectorAll('.s6-col')].forEach((el, i) => anims.push(el.animate(
      [{ opacity: getComputedStyle(el).opacity, transform: 'translate3d(0,0,0)', filter: 'blur(0px)' }, { opacity: 0, transform: 'translate3d(0,-30px,0)', filter: 'blur(8px)' }],
      { duration: 700, delay: i * 60, easing: EASE, fill: 'forwards' })));
    [...from.querySelectorAll('.s6-tag, .s6-sq, .s6-head, .s6-rules')].forEach((el, i) => anims.push(el.animate(
      [{ opacity: 1, transform: 'translateY(0px)' }, { opacity: 0, transform: 'translateY(-18px)' }],
      { duration: 600, delay: i * 40, easing: EASE, fill: 'forwards' })));
    anims.push(to.querySelector('.bg').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 320, easing: EASE, fill: 'both' }));
    s7Enter(to, anims, 260);
  };
  // back (07 → 06): the rows settle away, the photo softens out, the steps return
  const s7Back = (from, to, anims) => {
    [...from.querySelectorAll('.acc-i')].reverse().forEach((el, i) => anims.push(el.animate(
      [{ opacity: 1, transform: 'translateY(0px)' }, { opacity: 0, transform: 'translateY(18px)' }],
      { duration: 500, delay: i * 50, easing: EASE, fill: 'forwards' })));
    anims.push(from.querySelector('.acc').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 250, easing: EASE, fill: 'forwards' }));
    anims.push(from.querySelector('.panel7').animate(
      [{ opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' }, { opacity: 0, transform: 'scale(1.04)', filter: 'blur(24px)' }],
      { duration: 900, delay: 150, easing: EASE, fill: 'forwards' }));
    [...from.querySelectorAll('.s7-in')].forEach((el, i) => anims.push(el.animate(
      [{ transform: 'translateY(0%)' }, { transform: 'translateY(-155%)' }], { duration: 700, delay: i * 60, easing: EASE, fill: 'forwards' })));
    anims.push(fadeOut(from.querySelector('.s7-help'), { duration: 450 }));
    anims.push(from.querySelector('.bg').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 700, easing: EASE, fill: 'forwards' }));
    s6Enter(to, anims, 600);
  };

  // ── slide 08 · the photo dissolves into the next one, the lines and cards follow ──
  const s8Enter = (page, anims, d0 = 0) => {
    [...page.querySelectorAll('.s8-in')].forEach((el, i) => anims.push(add(el,
      [{ transform: 'translateY(150%)' }, { transform: 'translateY(0%)' }], { duration: 1200, delay: d0 + 260 + i * 120, easing: EXPO })));
    anims.push(add(page.querySelector('.photo8'), [{ transform: 'scale(1.1)' }, { transform: 'scale(1)' }],
      { duration: 2100, delay: d0, easing: EXPO }));
    [...page.querySelectorAll('.card8')].forEach((el, i) => anims.push(add(el,
      [{ opacity: 0, transform: 'translateX(48px)', filter: 'blur(8px)' }, { opacity: 1, transform: 'translateX(0px)', filter: 'blur(0px)' }],
      { duration: 1150, delay: d0 + 480 + i * 120, easing: EXPO })));
  };
  // forward (07 → 08): the accordion slides off, the page dissolves into slide 08
  const s8Morph = (from, to, anims) => {
    anims.push(from.querySelector('.acc').animate([{ opacity: 1, transform: 'translate3d(0,0,0)' }, { opacity: 0, transform: 'translate3d(64px,0,0)' }],
      { duration: 650, easing: EASE, fill: 'forwards' }));
    [...from.querySelectorAll('.s7-in')].forEach((el, i) => anims.push(el.animate(
      [{ transform: 'translateY(0%)' }, { transform: 'translateY(-155%)' }], { duration: 650, delay: i * 50, easing: EASE, fill: 'forwards' })));
    anims.push(fadeOut(from.querySelector('.s7-help'), { duration: 400 }));
    anims.push(to.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 950, delay: 200, easing: EASE, fill: 'both' }));
    s8Enter(to, anims, 200);
  };
  // back (08 → 07): the cards slide off, slide 08 dissolves away, slide 07 builds back in
  const s8Return = (from, to, anims) => {
    [...from.querySelectorAll('.card8')].reverse().forEach((el, i) => anims.push(el.animate(
      [{ opacity: 1, transform: 'translateX(0px)' }, { opacity: 0, transform: 'translateX(48px)' }],
      { duration: 550, delay: i * 60, easing: EASE, fill: 'forwards' })));
    [...from.querySelectorAll('.s8-in')].forEach((el, i) => anims.push(el.animate(
      [{ transform: 'translateY(0%)' }, { transform: 'translateY(-155%)' }], { duration: 650, delay: i * 50, easing: EASE, fill: 'forwards' })));
    anims.push(from.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 950, delay: 350, easing: EASE, fill: 'forwards' }));
    s7Enter(to, anims, 300);
  };
  // back (08 → 07): the current slide moves out to the right, the previous one returns from the left
  const s8Back = (from, to, anims) => {
    anims.push(from.animate([{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(100%,0,0)' }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    anims.push(to.animate([{ transform: 'translate3d(-28%,0,0)' }, { transform: 'translate3d(0,0,0)' }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    anims.push(to.querySelector('.shade').animate([{ opacity: 0.32 }, { opacity: 0 }],
      { duration: 1100, easing: EASE, fill: 'both' }));
  };

  // ── slide 09 · the 10 agents: dark push in, rows rise one by one; each agent opens with a push up ──
  const s9Enter = (page, anims) => {
    anims.push(add(page.querySelector('.s9-head'),
      [{ opacity: 0, transform: 'translateY(28px)', filter: 'blur(8px)' }, { opacity: 1, transform: 'translateY(0px)', filter: 'blur(0px)' }],
      { duration: 1100, delay: 300, easing: EXPO }));
    [...page.querySelectorAll('.ag')].forEach((el, i) => anims.push(add(el,
      [{ opacity: 0, transform: 'translateX(40px)', filter: 'blur(6px)' }, { opacity: 1, transform: 'translateX(0px)', filter: 'blur(0px)' }],
      { duration: 1000, delay: 420 + i * 70, easing: EXPO })));
    [...page.querySelectorAll('.s9-cta, .s9-sq')].forEach((el) => anims.push(add(el,
      [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 1200, easing: EASE })));
  };
  const s9Forward = (from, to, anims) => {
    anims.push(to.animate([{ transform: 'translate3d(100%,0,0)' }, { transform: 'translate3d(0,0,0)' }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    anims.push(from.animate([{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(-28%,0,0)' }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    anims.push(from.querySelector('.shade').animate([{ opacity: 0 }, { opacity: 0.32 }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    s9Enter(to, anims);
  };
  // open an agent: the agent page rises from below, the index moves up and dims
  // agent to agent: a horizontal slide (forward: the next agent comes in from the left; back: from the right)
  const slideX = (from, to, anims, fwd) => {
    const inFrom = fwd ? '100%' : '-100%', outTo = fwd ? '-100%' : '100%';
    anims.push(to.animate([{ transform: `translate3d(${inFrom},0,0)` }, { transform: 'translate3d(0,0,0)' }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    anims.push(from.animate([{ transform: 'translate3d(0,0,0)' }, { transform: `translate3d(${outTo},0,0)` }],
      { duration: 1100, easing: EASE, fill: 'both' }));
  };
  const s9Up = (from, to, anims) => {
    anims.push(to.animate([{ transform: 'translate3d(0,100%,0)' }, { transform: 'translate3d(0,0,0)' }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    anims.push(from.animate([{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(0,-28%,0)' }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    anims.push(from.querySelector('.shade').animate([{ opacity: 0 }, { opacity: 0.32 }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    const pend = to.querySelector('.pending');
    if (pend) anims.push(pend.animate(
      [{ opacity: 0, transform: 'translateY(40px)', filter: 'blur(8px)' }, { opacity: 1, transform: 'translateY(0px)', filter: 'blur(0px)' }],
      { duration: 1000, delay: 700, easing: EXPO, fill: 'both' }));
  };
  // back to the index: the agent page drops away, the index returns from above
  const s9Down = (from, to, anims) => {
    anims.push(from.animate([{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(0,100%,0)' }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    anims.push(to.animate([{ transform: 'translate3d(0,-28%,0)' }, { transform: 'translate3d(0,0,0)' }],
      { duration: 1100, easing: EASE, fill: 'both' }));
    anims.push(to.querySelector('.shade').animate([{ opacity: 0.32 }, { opacity: 0 }],
      { duration: 1100, easing: EASE, fill: 'both' }));
  };

  // ── the transition router ──────────────────────────────────
  const go = n => {
    if (n < 0 || n >= total) return;
    want = n;                                   // quick clicks are queued, never lost
    if (busy || n === cur) return;
    const fromIdx = cur, from = pages[cur], to = pages[n];
    cur = n; sync();
    if (reduce) { settle(); return; }
    busy = true;
    from.classList.add('fb-on'); to.classList.add('fb-on');
    setLabel(to.dataset.label, true);
    const anims = [];
    const clearLines = () => [...lines(from), ...lines(to)].forEach(p => p.style.strokeDasharray = '');
    const late = (fromIdx === 8 && n >= 9) || (fromIdx >= 9 && n >= 9 && fromIdx !== n);
    const landMode = () => setMode(to.dataset.mode || 'dark');
    if (!late) landMode();
    // slides 20–21 (Artemis): the particle field links them, and links them to the agents
    {
      const A = pages.findIndex(p => p.classList.contains('s20')), B = A + 1;
      if (n >= A || fromIdx >= A) {
        landMode();
        const after = () => { from.style.opacity = ''; to.style.opacity = ''; art.settleTo(cur); s24Run(); };
        if (fromIdx === A - 1 && n === A) { from.style.zIndex = 2; to.style.zIndex = 3; s20In(from, to, anims); finish(from, to, anims, after); return; }
        if (fromIdx === A && n === A - 1) { from.style.zIndex = 3; to.style.zIndex = 2; s20Out(from, to, anims); finish(from, to, anims, after); return; }
        if (fromIdx === A && n === B) { from.style.zIndex = 2; to.style.zIndex = 3; s21In(from, to, anims); finish(from, to, anims, after); return; }
        if (fromIdx === B && n === A) { from.style.zIndex = 3; to.style.zIndex = 2; s21Out(from, to, anims); finish(from, to, anims, after); return; }
        const C = pages.findIndex(p => p.classList.contains('s23')), D = C + 1, E = C + 2;
        if (fromIdx === C && n === D) { from.style.zIndex = 2; to.style.zIndex = 3; toLight(from, to, anims); finish(from, to, anims, after); return; }
        if (fromIdx === D && n === C) { from.style.zIndex = 3; to.style.zIndex = 2; toDark(from, to, anims); finish(from, to, anims, after); return; }
        if (fromIdx === D && n === E) { from.style.zIndex = 2; to.style.zIndex = 3; photoGo(from, to, anims); finish(from, to, anims, after); return; }
        const F = pages.findIndex(p => p.classList.contains('s26'));
        if (n === F && fromIdx !== F) { from.style.zIndex = 2; to.style.zIndex = 3; endIn(from, to, anims); finish(from, to, anims, after); return; }
        if (fromIdx === F && n === E) { from.style.zIndex = 3; to.style.zIndex = 2; endOut(from, to, anims); finish(from, to, anims, after); return; }
        if (fromIdx === E && n === D) { from.style.zIndex = 3; to.style.zIndex = 2; photoBack(from, to, anims); finish(from, to, anims, after); return; }
        from.style.zIndex = 2; to.style.zIndex = 3; crossFade(from, to, anims); finish(from, to, anims, after); return;
      }
    }
    if (fromIdx === 2 && n === 3) { from.style.zIndex = 2; to.style.zIndex = 3; pushForward(from, to, anims); finish(from, to, anims, () => {}); return; }
    if (fromIdx === 3 && n === 2) { from.style.zIndex = 3; to.style.zIndex = 2; pushBack(from, to, anims); finish(from, to, anims, () => {}); return; }
    if (fromIdx === 3 && n === 4) { from.style.zIndex = 2; to.style.zIndex = 3; pushUpForward(from, to, anims); finish(from, to, anims, () => {}); return; }
    if (fromIdx === 4 && n === 3) { from.style.zIndex = 3; to.style.zIndex = 2; pushUpBack(from, to, anims); finish(from, to, anims, () => {}); return; }
    if (fromIdx === 4 && n === 5) { from.style.zIndex = 2; to.style.zIndex = 3; s6Forward(from, to, anims); finish(from, to, anims, () => {}); return; }
    if (fromIdx === 5 && n === 4) { from.style.zIndex = 3; to.style.zIndex = 2; s6Back(from, to, anims); finish(from, to, anims, () => {}); return; }
    if (fromIdx === 5 && n === 6) { from.style.zIndex = 2; to.style.zIndex = 3; s7Forward(from, to, anims); finish(from, to, anims, () => {}); return; }
    if (fromIdx === 6 && n === 5) { from.style.zIndex = 3; to.style.zIndex = 2; s7Back(from, to, anims); finish(from, to, anims, () => {}); return; }
    if (fromIdx === 6 && n === 7) { from.style.zIndex = 2; to.style.zIndex = 3; s8Morph(from, to, anims); finish(from, to, anims, () => {}); return; }
    if (fromIdx === 7 && n === 8) { from.style.zIndex = 2; to.style.zIndex = 3; s9Forward(from, to, anims); finish(from, to, anims, () => {}); return; }
    if (fromIdx === 8 && n === 7) { from.style.zIndex = 3; to.style.zIndex = 2; s8Back(from, to, anims); finish(from, to, anims, () => {}); return; }
    if (fromIdx === 8 && n >= 9) { from.style.zIndex = 2; to.style.zIndex = 3; s9Up(from, to, anims); finish(from, to, anims, landMode); return; }
    if (fromIdx >= 9 && n === 8) { from.style.zIndex = 3; to.style.zIndex = 2; s9Down(from, to, anims); finish(from, to, anims, landMode); return; }
    if (fromIdx >= 9 && n >= 9) { const fwd = n > fromIdx; from.style.zIndex = 2; to.style.zIndex = 3; slideX(from, to, anims, fwd); finish(from, to, anims, landMode); return; }
    if (fromIdx === 7 && n === 6) { from.style.zIndex = 3; to.style.zIndex = 2; s8Return(from, to, anims); finish(from, to, anims, () => {}); return; }

    // stacking: the page that is shrinking/closing its circle must stay on top
    if (fromIdx === 1 && n === 2) { from.style.zIndex = 2; to.style.zIndex = 3; circleIn(from, to, anims); finish(from, to, anims, clearLines); return; }
    if (fromIdx === 2 && n === 1) { from.style.zIndex = 3; to.style.zIndex = 2; circleOut(from, to, anims); finish(from, to, anims, clearLines); return; }
    from.style.zIndex = 2; to.style.zIndex = 3;

    // 01 ↔ 02 · the word "Retail" travels (FLIP)
    const fh = from.querySelector('[data-hero]'), th = to.querySelector('[data-hero]');
    let hidden = null;
    if (to.querySelector('.bg')) add(to.querySelector('.bg'), [{ opacity: 0 }, { opacity: 1 }], { duration: 1300 });
    [...from.querySelectorAll('.r, .disk, .lines')].forEach((el, i) => anims.push(el.animate(
      [{ opacity: 1, transform: 'translateY(0px)' }, { opacity: 0, transform: 'translateY(-18px)' }],
      { duration: 700, delay: i * 40, easing: EASE, fill: 'forwards' })));
    [...from.querySelectorAll('.fade')].forEach(el => anims.push(fadeOut(el, { duration: 800 })));
    [...to.querySelectorAll('.r')].forEach((el, i) => anims.push(add(el,
      [{ opacity: 0, transform: 'translateY(34px)' }, { opacity: 1, transform: 'translateY(0px)' }],
      { duration: 1100, delay: 380 + i * 90, easing: EXPO })));
    [...to.querySelectorAll('.fade')].forEach(el => anims.push(add(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 1100, delay: 200 })));

    if (fh && th && fh.dataset.hero === th.dataset.hero) {
      const a = fh.getBoundingClientRect(), csA = getComputedStyle(fh);
      fh.style.visibility = 'hidden'; hidden = fh;
      const b = th.getBoundingClientRect(), csB = getComputedStyle(th);
      anims.push(add(th, [
        { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)`, letterSpacing: csA.letterSpacing, color: csA.color },
        { transform: 'translate(0px, 0px)', letterSpacing: csB.letterSpacing, color: csB.color }
      ], { duration: 1300, easing: EASE }));
    } else {
      if (fh) anims.push(fadeOut(fh, { duration: 700 }));
      if (th) anims.push(add(th, [{ opacity: 0 }, { opacity: 1 }], { duration: 1100, delay: 300 }));
    }
    finish(from, to, anims, () => { if (hidden) hidden.style.visibility = ''; clearLines(); });
  };

  addEventListener('error', () => { busy = false; });
  // Agent 01 page: the top bar is solid beige once it sits over the beige section (content is masked); over the photo it stays a blur
  const ag1Sc = document.getElementById('ag1Scroll');
  const ag1Solid = () => { const s = stage.getBoundingClientRect().height / 955; agMode(ag1Sc, stage.classList.toggle('ag1-solid', ag1Sc.scrollTop >= 929 * s - 1)); };
  ag1Sc.addEventListener('scroll', ag1Solid, { passive: true });
  // Read on: a soft glide down so the first lines of the next section show, a short hold, then a soft glide back to the hero
  const easeIO = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const glide = (el, to, ms) => new Promise(res => {
    const from = el.scrollTop, t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / ms); el.scrollTop = from + (to - from) * easeIO(k); if (k < 1) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step);
  });
  let ag1Busy = false;
  const ag1Open = async () => {
    if (ag1Busy || ag1Sc.classList.contains('is-open')) return;
    ag1Busy = true;
    const s = stage.getBoundingClientRect().height / 955;
    ag1Sc.classList.add('is-open');
    await glide(ag1Sc, 929 * s, 1300);
    ag1Busy = false;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act], .ag1-mi');
    const menu = document.getElementById('ag1Menu');
    if (menu && !e.target.closest('.ag1-menu, .ag1-dd')) menu.classList.remove('is-open');
    if (!b) return;
    if (b.dataset.act === 'dd') { const o = menu.classList.toggle('is-open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); return; }
    if (b.dataset.act === 'read') { ag1Open(); return; }
    if (b.dataset.act === 'back') { go(8); return; }
    if (b.classList.contains('ag1-mi')) { menu.classList.remove('is-open'); go(+b.dataset.go); }
  });
  // Agent 02 page (dark): floating dropdown, one Read on CTA (short glide, then the page scrolls), back to agents
  const ag2Sc = document.getElementById('ag2Scroll');
  const ag2Solid = () => { const s = stage.getBoundingClientRect().height / 955; agMode(ag2Sc, stage.classList.toggle('ag2-solid', ag2Sc.scrollTop >= 929 * s - 1)); };
  ag2Sc.addEventListener('scroll', ag2Solid, { passive: true });
  let ag2Busy = false;
  const ag2Open = async () => {
    if (ag2Busy || ag2Sc.classList.contains('is-open')) return;
    ag2Busy = true;
    const s = stage.getBoundingClientRect().height / 955;
    ag2Sc.classList.add('is-open');
    await glide(ag2Sc, 929 * s, 1300);
    ag2Busy = false;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act="dd2"], [data-act="read2"], [data-act="back2"], .ag2-mi');
    const menu = document.getElementById('ag2Menu');
    if (menu && !e.target.closest('.ag2-menu, .ag2-dd')) menu.classList.remove('is-open');
    if (!b) return;
    if (b.dataset.act === 'dd2') { const o = menu.classList.toggle('is-open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); return; }
    if (b.dataset.act === 'read2') { ag2Open(); return; }
    if (b.dataset.act === 'back2') { go(8); return; }
    if (b.classList.contains('ag2-mi')) { menu.classList.remove('is-open'); go(+b.dataset.go); }
  });

  // Agent 3 page: floating dropdown, one Read on CTA (glide), back to agents; top bar solid over the info section
  const a3Sc = document.getElementById('a3Scroll');
  const a3Solid = () => { const s = stage.getBoundingClientRect().height / 955; agMode(a3Sc, stage.classList.toggle('a3-solid', a3Sc.scrollTop >= 929 * s - 1)); };
  a3Sc.addEventListener('scroll', a3Solid, { passive: true });
  let a3Busy = false;
  const a3Open = async () => {
    if (a3Busy || a3Sc.classList.contains('is-open')) return;
    a3Busy = true;
    const s = stage.getBoundingClientRect().height / 955;
    a3Sc.classList.add('is-open');
    await glide(a3Sc, 929 * s, 1300);
    a3Busy = false;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act="a3dd"], [data-act="a3read"], [data-act="a3back"], .a3-mi');
    const menu = document.getElementById('a3Menu');
    if (menu && !e.target.closest('.a3-menu, .a3-dd')) menu.classList.remove('is-open');
    if (!b) return;
    if (b.dataset.act === 'a3dd') { const o = menu.classList.toggle('is-open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); return; }
    if (b.dataset.act === 'a3read') { a3Open(); return; }
    if (b.dataset.act === 'a3back') { go(8); return; }
    if (b.classList.contains('a3-mi')) { menu.classList.remove('is-open'); go(+b.dataset.go); }
  });

  // Agent 4 page: floating dropdown, one Read on CTA (glide), back to agents; top bar solid over the info section
  const a4Sc = document.getElementById('a4Scroll');
  const a4Solid = () => { const s = stage.getBoundingClientRect().height / 955; agMode(a4Sc, stage.classList.toggle('a4-solid', a4Sc.scrollTop >= 929 * s - 1)); };
  a4Sc.addEventListener('scroll', a4Solid, { passive: true });
  let a4Busy = false;
  const a4Open = async () => {
    if (a4Busy || a4Sc.classList.contains('is-open')) return;
    a4Busy = true;
    const s = stage.getBoundingClientRect().height / 955;
    a4Sc.classList.add('is-open');
    await glide(a4Sc, 929 * s, 1300);
    a4Busy = false;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act="a4dd"], [data-act="a4read"], [data-act="a4back"], .a4-mi');
    const menu = document.getElementById('a4Menu');
    if (menu && !e.target.closest('.a4-menu, .a4-dd')) menu.classList.remove('is-open');
    if (!b) return;
    if (b.dataset.act === 'a4dd') { const o = menu.classList.toggle('is-open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); return; }
    if (b.dataset.act === 'a4read') { a4Open(); return; }
    if (b.dataset.act === 'a4back') { go(8); return; }
    if (b.classList.contains('a4-mi')) { menu.classList.remove('is-open'); go(+b.dataset.go); }
  });

  // Agent 5 page: floating dropdown, one Read on CTA (glide), back to agents; top bar solid over the info section
  const a5Sc = document.getElementById('a5Scroll');
  const a5Solid = () => { const s = stage.getBoundingClientRect().height / 955; agMode(a5Sc, stage.classList.toggle('a5-solid', a5Sc.scrollTop >= 929 * s - 1)); };
  a5Sc.addEventListener('scroll', a5Solid, { passive: true });
  let a5Busy = false;
  const a5Open = async () => {
    if (a5Busy || a5Sc.classList.contains('is-open')) return;
    a5Busy = true;
    const s = stage.getBoundingClientRect().height / 955;
    a5Sc.classList.add('is-open');
    await glide(a5Sc, 929 * s, 1300);
    a5Busy = false;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act="a5dd"], [data-act="a5read"], [data-act="a5back"], .a5-mi');
    const menu = document.getElementById('a5Menu');
    if (menu && !e.target.closest('.a5-menu, .a5-dd')) menu.classList.remove('is-open');
    if (!b) return;
    if (b.dataset.act === 'a5dd') { const o = menu.classList.toggle('is-open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); return; }
    if (b.dataset.act === 'a5read') { a5Open(); return; }
    if (b.dataset.act === 'a5back') { go(8); return; }
    if (b.classList.contains('a5-mi')) { menu.classList.remove('is-open'); go(+b.dataset.go); }
  });

  // Agent 6 page: floating dropdown, one Read on CTA (glide), back to agents; top bar solid over the info section
  const a6Sc = document.getElementById('a6Scroll');
  const a6Solid = () => { const s = stage.getBoundingClientRect().height / 955; agMode(a6Sc, stage.classList.toggle('a6-solid', a6Sc.scrollTop >= 929 * s - 1)); };
  a6Sc.addEventListener('scroll', a6Solid, { passive: true });
  let a6Busy = false;
  const a6Open = async () => {
    if (a6Busy || a6Sc.classList.contains('is-open')) return;
    a6Busy = true;
    const s = stage.getBoundingClientRect().height / 955;
    a6Sc.classList.add('is-open');
    await glide(a6Sc, 929 * s, 1300);
    a6Busy = false;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act="a6dd"], [data-act="a6read"], [data-act="a6back"], .a6-mi');
    const menu = document.getElementById('a6Menu');
    if (menu && !e.target.closest('.a6-menu, .a6-dd')) menu.classList.remove('is-open');
    if (!b) return;
    if (b.dataset.act === 'a6dd') { const o = menu.classList.toggle('is-open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); return; }
    if (b.dataset.act === 'a6read') { a6Open(); return; }
    if (b.dataset.act === 'a6back') { go(8); return; }
    if (b.classList.contains('a6-mi')) { menu.classList.remove('is-open'); go(+b.dataset.go); }
  });
  // Agent 7 page: floating dropdown, one Read on CTA (glide), back to agents; top bar solid over the info section
  const a7Sc = document.getElementById('a7Scroll');
  const a7Solid = () => { const s = stage.getBoundingClientRect().height / 955; agMode(a7Sc, stage.classList.toggle('a7-solid', a7Sc.scrollTop >= 929 * s - 1)); };
  a7Sc.addEventListener('scroll', a7Solid, { passive: true });
  let a7Busy = false;
  const a7Open = async () => {
    if (a7Busy || a7Sc.classList.contains('is-open')) return;
    a7Busy = true;
    const s = stage.getBoundingClientRect().height / 955;
    a7Sc.classList.add('is-open');
    await glide(a7Sc, 929 * s, 1300);
    a7Busy = false;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act="a7dd"], [data-act="a7read"], [data-act="a7back"], .a7-mi');
    const menu = document.getElementById('a7Menu');
    if (menu && !e.target.closest('.a7-menu, .a7-dd')) menu.classList.remove('is-open');
    if (!b) return;
    if (b.dataset.act === 'a7dd') { const o = menu.classList.toggle('is-open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); return; }
    if (b.dataset.act === 'a7read') { a7Open(); return; }
    if (b.dataset.act === 'a7back') { go(8); return; }
    if (b.classList.contains('a7-mi')) { menu.classList.remove('is-open'); go(+b.dataset.go); }
  });
  // Agent 8 page: floating dropdown, one Read on CTA (glide), back to agents; top bar solid over the info section
  const a8Sc = document.getElementById('a8Scroll');
  const a8Solid = () => { const s = stage.getBoundingClientRect().height / 955; agMode(a8Sc, stage.classList.toggle('a8-solid', a8Sc.scrollTop >= 929 * s - 1)); };
  a8Sc.addEventListener('scroll', a8Solid, { passive: true });
  let a8Busy = false;
  const a8Open = async () => {
    if (a8Busy || a8Sc.classList.contains('is-open')) return;
    a8Busy = true;
    const s = stage.getBoundingClientRect().height / 955;
    a8Sc.classList.add('is-open');
    await glide(a8Sc, 929 * s, 1300);
    a8Busy = false;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act="a8dd"], [data-act="a8read"], [data-act="a8back"], .a8-mi');
    const menu = document.getElementById('a8Menu');
    if (menu && !e.target.closest('.a8-menu, .a8-dd')) menu.classList.remove('is-open');
    if (!b) return;
    if (b.dataset.act === 'a8dd') { const o = menu.classList.toggle('is-open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); return; }
    if (b.dataset.act === 'a8read') { a8Open(); return; }
    if (b.dataset.act === 'a8back') { go(8); return; }
    if (b.classList.contains('a8-mi')) { menu.classList.remove('is-open'); go(+b.dataset.go); }
  });
  // Agent 9 page: floating dropdown, one Read on CTA (glide), back to agents; top bar solid over the info section
  const a9Sc = document.getElementById('a9Scroll');
  const a9Solid = () => { const s = stage.getBoundingClientRect().height / 955; agMode(a9Sc, stage.classList.toggle('a9-solid', a9Sc.scrollTop >= 929 * s - 1)); };
  a9Sc.addEventListener('scroll', a9Solid, { passive: true });
  let a9Busy = false;
  const a9Open = async () => {
    if (a9Busy || a9Sc.classList.contains('is-open')) return;
    a9Busy = true;
    const s = stage.getBoundingClientRect().height / 955;
    a9Sc.classList.add('is-open');
    await glide(a9Sc, 929 * s, 1300);
    a9Busy = false;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act="a9dd"], [data-act="a9read"], [data-act="a9back"], .a9-mi');
    const menu = document.getElementById('a9Menu');
    if (menu && !e.target.closest('.a9-menu, .a9-dd')) menu.classList.remove('is-open');
    if (!b) return;
    if (b.dataset.act === 'a9dd') { const o = menu.classList.toggle('is-open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); return; }
    if (b.dataset.act === 'a9read') { a9Open(); return; }
    if (b.dataset.act === 'a9back') { go(8); return; }
    if (b.classList.contains('a9-mi')) { menu.classList.remove('is-open'); go(+b.dataset.go); }
  });
  // Agent 10 page: floating dropdown, one Read on CTA (glide), back to agents; top bar solid over the info section
  const a10Sc = document.getElementById('a10Scroll');
  const a10Solid = () => { const s = stage.getBoundingClientRect().height / 955; agMode(a10Sc, stage.classList.toggle('a10-solid', a10Sc.scrollTop >= 929 * s - 1)); };
  a10Sc.addEventListener('scroll', a10Solid, { passive: true });
  let a10Busy = false;
  const a10Open = async () => {
    if (a10Busy || a10Sc.classList.contains('is-open')) return;
    a10Busy = true;
    const s = stage.getBoundingClientRect().height / 955;
    a10Sc.classList.add('is-open');
    await glide(a10Sc, 929 * s, 1300);
    a10Busy = false;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act="a10dd"], [data-act="a10read"], [data-act="a10back"], .a10-mi');
    const menu = document.getElementById('a10Menu');
    if (menu && !e.target.closest('.a10-menu, .a10-dd')) menu.classList.remove('is-open');
    if (!b) return;
    if (b.dataset.act === 'a10dd') { const o = menu.classList.toggle('is-open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); return; }
    if (b.dataset.act === 'a10read') { a10Open(); return; }
    if (b.dataset.act === 'a10back') { go(8); return; }
    if (b.classList.contains('a10-mi')) { menu.classList.remove('is-open'); go(+b.dataset.go); }
  });
  // Agent rows: click to open the agent's slide
  document.querySelectorAll('.ag').forEach((b) => b.addEventListener('click', () => go(+b.dataset.go)));

  // ── slide 06 strip: sideways scroll with wheel, trackpad, drag or touch; the photos drift a little (parallax) ──
  const strip = $('s6Strip'), track = strip.querySelector('.s6-track');
  let sPos = 0, sTarget = 0, sRaf = null, drag = null;
  // the strip moves in whole columns, so no step is ever left half-cut at the left edge
  const sPitch = () => { const c = track.children; return c.length > 1 ? c[1].offsetLeft - c[0].offsetLeft : (strip.clientWidth || 1); };
  const sLast = () => { const c = track.lastElementChild, p = sPitch(); return c ? Math.max(0, Math.ceil((c.offsetLeft + c.offsetWidth - strip.clientWidth - 1) / p)) : 0; };
  const sMax = () => sLast() * sPitch();
  const sSnap = x => Math.max(0, Math.min(sLast(), Math.round(x / sPitch()))) * sPitch();
  const sRender = () => {
    track.style.transform = `translate3d(${-sPos}px,0,0)`;
    const w = strip.clientWidth || 1;
    track.querySelectorAll('.s6-col').forEach(col => {
      const k = (col.offsetLeft + col.offsetWidth / 2 - sPos - w / 2) / w;
      col.querySelector('.s6-ph').style.transform = `translate3d(${(-k * 5).toFixed(2)}%,0,0)`;
      const edge = col.offsetLeft - sPos;
      col.style.opacity = edge >= 0 ? '' : Math.max(0, 1 + edge / (col.offsetWidth * .3)).toFixed(3);
    });
  };
  const sTick = () => {
    const d = sTarget - sPos;
    if (Math.abs(d) < 0.1) { sPos = sTarget; sRender(); sRaf = null; return; }
    sPos += d * 0.1; sRender(); sRaf = requestAnimationFrame(sTick);
  };
  const sGo = x => { sTarget = Math.max(0, Math.min(sMax(), x)); if (!sRaf) sRaf = requestAnimationFrame(sTick); };
  const stripReset = () => { sPos = sTarget = 0; sRender(); };
  strip.addEventListener('wheel', e => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, m = sMax();
    if ((d > 0 && sTarget >= m - 0.5) || (d < 0 && sTarget <= 0.5)) return;
    e.preventDefault(); sGo(sTarget + d * (e.deltaMode === 1 ? 32 : 1));
    clearTimeout(strip._snap); strip._snap = setTimeout(() => sGo(sSnap(sTarget)), 160);
  }, { passive: false });
  strip.addEventListener('pointerdown', e => { if (e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, p: sTarget, v: 0, lx: e.clientX, t: performance.now(), axis: null, id: e.pointerId }; });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.axis) {
      if (Math.hypot(dx, dy) < 6) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (drag.axis === 'x') { try { strip.setPointerCapture(drag.id); } catch (err) {} strip.classList.add('drag'); }
    }
    if (drag.axis !== 'x') return;
    const now = performance.now();
    drag.v = (e.clientX - drag.lx) / Math.max(1, now - drag.t); drag.lx = e.clientX; drag.t = now;
    const m = sMax(), raw = drag.p - dx;
    sTarget = raw < 0 ? raw / 3 : raw > m ? m + (raw - m) / 3 : raw;   // soft edge
    sPos = sTarget; sRender();
  });
  const endDrag = () => {
    if (!drag) return;
    if (drag.axis === 'x') { strip.classList.remove('drag'); sGo(sSnap(sTarget - drag.v * 280)); }
    drag = null;
  };
  addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
  addEventListener('resize', () => { sTarget = sSnap(sTarget); sPos = sTarget; sRender(); });
  // on slide 06, Next first glides the strip to the last step; Back glides it home first
  const stripStep = d => {
    if (s23Step(d)) return true;
    if (cur !== 5 || want !== 5) return false;   // also while slide 6 is still arriving, so the first Next always shows step 4
    const m = sMax(); if (m < 1) return false;
    const p = sPitch(), i = Math.round(sTarget / p);
    if (d > 0 && i < sLast()) { sGo((i + 1) * p); return true; }   // one step per Next
    if (d < 0 && i > 0) { sGo((i - 1) * p); return true; }
    return false;
  };
  const step = d => { if (stripStep(d)) return; go(want + d); };

  // ── slide 07 accordion: one moment open at a time. Edit the text here. ──
  const ACC = [
    { t: 'When rules are not enough', rpa: 'Fixed rules and scripts', bot: 'Prompts', ai: 'Agents work toward goals, not scripts' },
    { t: 'When work spans systems', rpa: 'One system', bot: 'A chat window', ai: 'Agents work across POS, WMS, OMS, and CRM' },
    { t: 'When things change', rpa: 'Fails and routes to humans', bot: 'Needs prompt tweaks', ai: 'Agents adapt and pick the best path' },
    { t: 'When work needs action', rpa: 'Scripted steps only', bot: 'Needs a human to act', ai: 'Agents complete multi-step workflows with oversight' },
    { t: 'When control matters', rpa: 'Application passwords', bot: 'Risk of hallucination and data exposure', ai: 'Guardrails, permissions, and an audit trail on every action' }
  ];
  const acc = $('acc');
  ACC.forEach((d, i) => {
    const it = document.createElement('div');
    it.className = 'acc-i';
    it.innerHTML = `<button class="acc-h" type="button" aria-expanded="false" aria-controls="acc-p${i}"><span class="acc-n"></span><span class="acc-t"></span><span class="acc-x" aria-hidden="true"></span></button>` +
      `<div class="acc-b" id="acc-p${i}" role="region"><div class="acc-c"><div class="acc-in"><div class="acc-cols">` +
      `<div class="acc-cell"><p class="l">Traditional RPA</p><p class="v" data-k="rpa"></p></div><div class="acc-cell"><p class="l">Chatbots and copilots</p><p class="v" data-k="bot"></p></div></div>` +
      `<div class="acc-g"><p class="l">With AI agents</p><p class="v" data-k="ai"></p></div></div></div></div>`;
    it.querySelector('.acc-n').textContent = String(i + 1).padStart(2, '0');
    it.querySelector('.acc-t').textContent = d.t;
    it.querySelectorAll('[data-k]').forEach(el => { el.textContent = d[el.dataset.k]; });
    it.querySelector('.acc-h').addEventListener('click', () => accOpen(it.classList.contains('open') ? -1 : i));
    acc.appendChild(it);
  });
  const accOpen = n => [...acc.children].forEach((it, i) => {
    it.classList.toggle('open', i === n); it.querySelector('.acc-h').setAttribute('aria-expanded', i === n ? 'true' : 'false');
  });
  const accReset = () => accOpen(0);
  accReset();

  // ── products: each overlay plays like a looping GIF, but only while its section is on screen ──
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const snap = (el, fn) => { el.classList.add('loop-reset'); fn(); void el.offsetWidth; el.classList.remove('loop-reset'); };
  const ease3 = (ms, fn) => new Promise(res => { const t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / ms); fn(1 - Math.pow(1 - k, 3)); k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
  const nums = el => [...el.querySelectorAll('[data-to]')];
  const setNums = (el, e) => nums(el).forEach(n => { const v = n.dataset.to.split(',').map(x => Math.round(+x * e)); n.textContent = v.length > 1 ? v.join('–') + '%' : v[0]; });
  const ON = el => el.classList.add('fb-on'), OFF = el => el.classList.remove('fb-on');
  // each kind: reset (start state), play (one pass), all (finished state, for reduced motion)
  const PLAY = {
    chat: {
      // two bubbles at a time, centred on the photo: a new bubble arrives below, the oldest one leaves
      centre: (el, from, to) => {
        const bs = el.querySelectorAll('.cb'), a = bs[from], b = bs[to];
        const mid = (a.offsetTop + b.offsetTop + b.offsetHeight) / 2;
        el.style.transform = `translateY(${el.parentElement.clientHeight / 2 - el.offsetTop - mid}px)`;
      },
      reset: el => { el.querySelectorAll('.cb').forEach(b => b.classList.remove('fb-on', 'gone')); PLAY.chat.centre(el, 0, 0); },
      play: async (el, alive) => {
        const bs = [...el.querySelectorAll('.cb')];
        for (let i = 0; i < bs.length; i++) {
          if (!alive()) return;
          if (i >= 2) bs[i - 2].classList.add('gone');
          PLAY.chat.centre(el, Math.max(0, i - 1), i);
          ON(bs[i]);
          await wait(bs[i].classList.contains('fb-a') ? 1250 : 950);
        }
      },
      all: el => { const bs = [...el.querySelectorAll('.cb')], n = bs.length; bs.forEach((b, i) => { ON(b); b.classList.toggle('gone', i < n - 2); }); PLAY.chat.centre(el, Math.max(0, n - 2), n - 1); },
      hold: 1800
    },
    lp: { reset: OFF, play: async el => { ON(el); await wait(2500); }, all: ON, hold: 2600 },
    sf: { reset: OFF, play: async el => { ON(el); await wait(2100); }, all: ON, hold: 2400 },
    ws: { reset: OFF, play: async el => { ON(el); await wait(2350); }, all: ON, hold: 2600 },
    dt: { reset: OFF, play: async el => { ON(el); await wait(1500); }, all: ON, hold: 2400 },
    pp: { reset: OFF, play: async el => { ON(el); await wait(2600); }, all: ON, hold: 2600 },
    vo: {
      reset: el => { OFF(el); el.classList.remove('talk'); },
      play: async el => { el.classList.add('talk'); await wait(60); ON(el); await wait(1150); el.classList.remove('talk'); await wait(1500); },
      all: ON, hold: 2600
    },
    ps: {
      reset: el => { el.classList.remove('typing', 'sent', 'k1', 'k2', 'k3'); el.querySelector('.ty').textContent = ''; el.querySelectorAll('.row, .f, .ok, .bb').forEach(x => x.classList.remove('fb-on')); },
      play: async (el, alive) => {
        const ty = el.querySelector('.ty'), p = ty.parentElement, msg = 'Click-and-collect orders run late. Tell the customer, rebook the pickup.';
        await wait(1600); if (!alive()) return;
        el.classList.add('typing');
        for (let i = 1; i <= msg.length; i++) { if (!alive()) return; ty.textContent = msg.slice(0, i); p.scrollLeft = p.scrollWidth; await wait(i % 9 === 0 ? 70 : 30); }
        await wait(380); if (!alive()) return;
        const send = el.querySelector('.s25-send'); send.classList.add('hit'); await wait(200); send.classList.remove('hit');
        el.classList.add('sent'); await wait(260); el.classList.add('k1');
        await wait(2200); if (!alive()) return;
        el.classList.remove('k1'); await wait(300); el.classList.add('k2');
        for (const r of el.querySelectorAll('.p-brief .row')) { await wait(380); if (!alive()) return; r.classList.add('fb-on'); }
        await wait(380); el.querySelector('.p-brief .f').classList.add('fb-on');
        await wait(900); if (!alive()) return; el.querySelector('.p-brief .ok').classList.add('fb-on');
        await wait(1400); if (!alive()) return;
        el.classList.remove('k2'); await wait(300); el.classList.add('k3');
        for (const b of el.querySelectorAll('.p-live .bb')) { await wait(b.classList.contains('u') ? 900 : 650); if (!alive()) return; b.classList.add('fb-on'); }
      },
      all: el => { el.classList.add('sent', 'k3'); el.querySelectorAll('.bb').forEach(b => b.classList.add('fb-on')); }, hold: 2600
    },
    prog: { reset: OFF, play: async el => { ON(el); await wait(1200); }, all: ON, hold: 2200 },
    gap:  { reset: OFF, play: async el => { ON(el); await wait(1700); }, all: ON, hold: 2600 },
    art: {
      reset: el => el.querySelectorAll('.st').forEach(OFF),
      play: async (el, alive) => { for (const x of el.querySelectorAll('.st')) { if (!alive()) return; ON(x); await wait(x.tagName === 'LI' ? 300 : 380); } },
      all: el => el.querySelectorAll('.st').forEach(ON), hold: 2400
    },
    bd: {
      reset: el => { OFF(el); setNums(el, 0); },
      play: async el => { ON(el); await wait(420); await ease3(900, e => setNums(el, e)); await wait(300); },
      all: el => { ON(el); setNums(el, 1); }, hold: 2400
    },
    cv: { reset: OFF, play: async el => { ON(el); await wait(1800); }, all: ON, hold: 2600 },
    sh: { reset: OFF, play: async el => { ON(el); await wait(1700); }, all: ON, hold: 2400 },
    hm: {
      reset: el => { OFF(el); setNums(el, 0); },
      play: async el => { ON(el); await wait(760); await ease3(800, e => setNums(el, e)); await wait(600); },
      all: el => { ON(el); setNums(el, 1); }, hold: 2400
    },
    as: { reset: OFF, play: async el => { ON(el); await wait(1900); }, all: ON, hold: 2600 }
  };
  const loops = [...document.querySelectorAll('[data-loop]')].map(el => ({ el, P: PLAY[el.dataset.loop], page: pages.indexOf(el.closest('.page')), run: 0, vis: false, live: false }));
  const kick = L => {
    const want = L.vis && L.page === cur;
    if (want === L.live) return;
    L.live = want;
    const id = ++L.run, alive = () => L.run === id, el = L.el, P = L.P;
    if (reduce) { P.all(el); return; }
    if (!want) { snap(el, () => { el.classList.remove('out'); P.reset(el); }); return; }   // parked at the start, ready to replay
    (async () => {
      while (alive()) {
        snap(el, () => { el.classList.remove('out'); P.reset(el); });
        await wait(80); if (!alive()) return;
        await P.play(el, alive); if (!alive()) return;
        await wait(P.hold); if (!alive()) return;
        el.classList.add('out'); await wait(420);
      }
    })();
  };
  loops.forEach(L => {
    L.P.reset(L.el);
    const root = L.el.closest('.page').querySelector('[id$="Scroll"]');
    // watch the photo the product sits on, so the product moving inside it never stops its own loop
    new IntersectionObserver(es => es.forEach(e => { L.vis = e.isIntersecting; kick(L); }), { root, threshold: .4 }).observe(L.el.parentElement);
  });
  const loopsSync = () => loops.forEach(kick);

  // Controls
  $('prev').onclick = () => step(-1);
  $('next').onclick = () => step(1);

  const openMenu = () => { $('drawer').classList.add('is-open'); stage.classList.add('toc-open'); $('menuBtn').setAttribute('aria-expanded', 'true'); };
  const closeMenu = () => { $('drawer').classList.remove('is-open'); stage.classList.remove('toc-open'); $('menuBtn').setAttribute('aria-expanded', 'false'); };
  document.addEventListener('pointerdown', e => { if ($('drawer').classList.contains('is-open') && !e.target.closest('#drawer, #menuBtn, #share')) closeMenu(); });
  $('menuBtn').onclick = () => $('drawer').classList.contains('is-open') ? closeMenu() : openMenu();

  const toggleFs = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (e) { toast('FULL SCREEN IS BLOCKED HERE'); }
  };
  $('fs').onclick = toggleFs;

  $('share').onclick = async () => {
    const url = location.href;
    try {
      if (navigator.share) { await navigator.share({ title: document.title, url }); return; }
      await navigator.clipboard.writeText(url); toast('LINK COPIED');
    } catch (e) { if (e && e.name !== 'AbortError') toast('COPY THE LINK FROM THE ADDRESS BAR'); }
  };

  $('download').onclick = () => toast('DOWNLOAD ARRIVES WITH THE FINAL PAGES');

  // Keyboard
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !e.target.closest('button'))) { e.preventDefault(); step(1); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); step(-1); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(total - 1);
    else if (k === 'Escape') closeMenu();
    else if (k === 'f' || k === 'F') toggleFs();
  });

  // Swipe
  let sx = null, sy = 0;
  const book = $('book');
  book.addEventListener('touchstart', e => { if (e.target.closest('.s6-strip, .s23-track')) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  book.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    sx = null;
  });

  // Deep links: #page-3 (arrives without animation)
  const fromHash = () => {
    const m = /^#page-(\d+)$/.exec(location.hash);
    cur = m ? Math.min(Math.max(+m[1] - 1, 0), total - 1) : 0;
    settle();
  };
  addEventListener('hashchange', fromHash);
  fromHash();

  // Agent slides 10 to 19: back to top control. Glides the slide down and locks scrolling again.
  ['ag1Scroll', 'ag2Scroll', 'a3Scroll', 'a4Scroll', 'a5Scroll', 'a6Scroll', 'a7Scroll', 'a8Scroll', 'a9Scroll', 'a10Scroll'].forEach((id) => {
    const sc = document.getElementById(id);
    const up = sc && sc.parentElement.querySelector('.fb-up');
    if (!up) return;
    const sync = () => up.classList.toggle('is-show', sc.classList.contains('is-open') && sc.scrollTop > 120);
    sc.addEventListener('scroll', sync, { passive: true });
    up.addEventListener('click', async () => {
      up.classList.remove('is-show');
      await glide(sc, 0, 1000);
      sc.classList.remove('is-open');
    });
  });
})();
