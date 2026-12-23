/* ============================================================================
   SIRC V3 — motore di volo controllato dallo scroll
   Derivato da scroll-world / scrub-engine.js (oso95/scroll-world, licenza MIT).

   Cosa conserva dell'originale: catena di scene lungo una "track", clip caricate
   come Blob e lette con currentTime, seek mai accodati, poster fino al primo
   fotogramma dipinto, priming su iOS, resize della barra URL ignorati,
   prefers-reduced-motion servito con i soli poster.

   Cosa aggiunge: testi letti dall'HTML (data-in / data-out in coordinate di
   viaggio), un solo tempo smorzato per video, WebGL e testi, inquadratura con
   punto focale animato per gli schermi verticali, scene fotografiche 3D
   (world-gl.js), apertura anche con doppio clic (file://).

   Coordinata di viaggio G: 0 = inizio scena 1, 1.5 = meta' scena 2, ecc.
   ========================================================================== */
(function () {
  'use strict';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const keyed = (keys, t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const a = keys[i - 1], b = keys[i];
        return a[1] + (b[1] - a[1]) * smooth(a[0], b[0], t);
      }
    }
    return keys[keys.length - 1][1];
  };
  const ASPECT = 16 / 9;

  function mountScrollWorld(root, config) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = matchMedia('(hover: none) and (pointer: coarse)').matches;
    const small = matchMedia('(max-width: 860px)');
    const isMobile = () => coarse || small.matches;
    const local = location.protocol === 'file:';
    const S = config.sections, N = S.length;
    const stage = root.querySelector('.stage');
    const track = root.querySelector('.track');
    const beats = [...root.querySelectorAll('.beat')].map(el => ({
      el, a: +el.dataset.in, b: +el.dataset.out, on: null
    }));
    const anchors = [...root.querySelectorAll('.anchor')];

    let sh = innerHeight, vh = innerHeight, vw = innerWidth, laidW = -1;
    let y = scrollY, sy = y, last = 0, G = 0, userReady = false, total = 0;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    // ---- scene ----
    S.forEach((s, i) => {
      s.i = i; s.g = -1;
      s.el = document.createElement('div'); s.el.className = 'scene';
      s.posters = s.stills.map(p => {
        const img = new Image(); img.alt = ''; img.decoding = 'async';
        img.src = isMobile() && p.srcM ? p.srcM : p.src;
        s.el.appendChild(img);
        return { img, at: p.at || 0 };
      });
      stage.insertBefore(s.el, stage.firstChild);
    });

    // ---- geometria ----
    function layout() {
      vh = innerHeight; vw = innerWidth; laidW = vw; sh = stage.clientHeight || vh;
      let off = 0;
      S.forEach(s => { s.start = off * vh; off += s.scroll; s.end = off * vh; });
      total = off * vh;
      track.style.height = (total + vh * 0.55) + 'px';
      anchors.forEach(a => { a.style.top = yOf(+a.dataset.at) + 'px'; });
      if (config.gl) config.gl.resize(vw, sh, isMobile());
    }
    function gOf(py) {
      for (const s of S) if (py < s.end) return s.i + clamp((py - s.start) / (s.end - s.start));
      return N;
    }
    function yOf(g) {
      const i = Math.min(N - 1, Math.floor(g));
      return S[i].start + (S[i].end - S[i].start) * (g - i);
    }
    // Inquadratura "cover" col punto focale animato: stessi numeri per video, foto e WebGL.
    function frame(s, t) {
      const sa = vw / sh;
      const sx = Math.min(1, sa / ASPECT), syy = Math.min(1, ASPECT / sa);
      const cx = clamp(keyed(s.focus, t), sx / 2, 1 - sx / 2);
      return { sx, sy: syy, cx, cy: 0.5 };
    }
    function applyFrame(node, f, s, t) {
      const px = f.sx < 1 ? (f.cx - f.sx / 2) / (1 - f.sx) * 100 : 50;
      node.style.objectPosition = px.toFixed(2) + '% 50%';
      if (s.fit) {                      // schermi verticali: il logo entra tutto, poi si vola dentro
        const k = keyed(s.fit, t), c = Math.min(1, f.sx * 1.0);
        if (c < 1 && k < 1) {
          const sc = c + (1 - c) * k;
          node.style.width = (100 / c) + '%';
          node.style.left = (50 - 50 / c) + '%';
          const shift = (0.5 - f.cx) * (100) * k;
          node.style.objectPosition = '50% 50%';
          node.style.transform = `scale(${sc.toFixed(4)}) translateX(${shift.toFixed(3)}%)`;
          return;
        }
        node.style.width = '100%'; node.style.left = '0'; node.style.transform = 'none';
      }
    }

    // ---- clip ----
    function loadClip(s) {
      if (reduce || !s.clip || s.loading) return;
      s.loading = true;
      const url = isMobile() && s.clipMobile ? s.clipMobile : s.clip;
      const attach = src => {
        const v = document.createElement('video');
        v.muted = true; v.playsInline = true; v.preload = 'auto';
        v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
        v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
        v.addEventListener('loadedmetadata', () => { s.ready = true; v.currentTime = 0.001; });
        v.addEventListener('seeked', () => s.el.classList.add('has-clip'), { once: true });
        v.addEventListener('loadeddata', () => { if (userReady) prime(v); });
        v.addEventListener('error', () => { s.el.classList.remove('has-clip'); s.ready = false; }, { once: true });
        v.src = src; s.el.appendChild(v); s.video = v;
      };
      if (local) { attach(url); return; }
      fetch(url).then(r => r.ok ? r.blob() : Promise.reject(new Error(r.status)))
        .then(b => attach(URL.createObjectURL(b)))
        .catch(() => { s.failed = true; if (!s.retried) { s.retried = true; setTimeout(() => { s.loading = false; }, 2500); } });
    }
    function prime(v) {
      if (!isMobile() || !v) return;
      const p = v.play();
      if (p && p.then) p.then(() => v.pause()).catch(() => {});
    }
    function firstGesture() { if (userReady) return; userReady = true; S.forEach(s => prime(s.video)); }
    addEventListener('pointerdown', firstGesture, { once: true, passive: true });
    addEventListener('touchstart', firstGesture, { once: true, passive: true });

    // ---- fotogramma ----
    function paint(now, dt) {
      G = gOf(sy);
      const inJourney = sy < total + vh * 0.6;
      stage.style.visibility = inJourney ? 'visible' : 'hidden';

      const glOn = !!(config.gl && config.gl.ready && !reduce);
      S.forEach(s => {
        const p = clamp((sy - s.start) / (s.end - s.start));
        if (Math.abs(G - s.i - 0.5) < 1.9) loadClip(s);
        // Ogni scena resta sotto la successiva, che le si dissolve sopra: nessun calo di luce.
        const w = s.i === 0 ? 1 : smooth(s.start - s.fade * vh, s.start, sy);
        const covered = s.i < N - 1 && sy >= S[s.i + 1].start;
        const vis = inJourney && w > 0 && !covered && !(glOn && s.gl);
        if (vis !== s.vis) { s.vis = vis; s.el.style.visibility = vis ? 'visible' : 'hidden'; }
        if (!vis) return;
        s.el.style.opacity = w.toFixed(3);
        s.el.style.zIndex = s.i + 1;
        const t = s.time ? keyedLinear(s.time, p) : p;
        const f = frame(s, t);
        s.posters.forEach((o, k) => {
          applyFrame(o.img, f, s, reduce ? o.at : t);
          if (k) o.img.style.opacity = smooth(o.at - 0.14, o.at, p).toFixed(3);
        });
        if (s.fit) s.el.classList.toggle('is-fit', f.sx < 1 && keyed(s.fit, t) < 1);
        if (s.video && s.ready) {
          applyFrame(s.video, f, s, t);
          if (!s.video.seeking) {
            const want = clamp(t, 0, 0.996) * s.video.duration;
            if (Math.abs(s.video.currentTime - want) > (isMobile() ? 0.02 : 0.008)) s.video.currentTime = want;
          }
        }
      });

      if (glOn) {
        mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 3));
        mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 3));
        config.gl.draw({ G, sy, vh, now, mouse, inJourney, sections: S, frame });
      }

      beats.forEach(b => {
        const on = G >= b.a && G < b.b;
        if (on !== b.on) { b.on = on; b.el.classList.toggle('on', on); }
        if (!reduce && G > b.a - 0.15 && G < b.b + 0.15) {
          const m = (G - (b.a + b.b) / 2) / (b.b - b.a);
          b.el.style.setProperty('--drift', (-m * 5).toFixed(3) + 'vh');
        }
      });
      if (config.onFrame) config.onFrame({ G, N, inJourney, y: sy });
    }
    function keyedLinear(k, t) {
      for (let i = 1; i < k.length; i++) if (t <= k[i][0]) {
        const a = k[i - 1], b = k[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]);
      }
      return 1;
    }

    let idle = false;
    function tick(now) {
      const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now;
      const d = y - sy;
      sy = reduce || Math.abs(d) < 0.3 || Math.abs(d) > vh * 6 ? y : sy + d * (1 - Math.exp(-dt * 8));
      const out = sy > total + vh && y === sy;
      if (!(out && idle)) paint(now, dt);
      idle = out;
      requestAnimationFrame(tick);
    }

    addEventListener('scroll', () => { y = scrollY; }, { passive: true });
    addEventListener('resize', () => { if (coarse && innerWidth === laidW) return; keep(); });
    addEventListener('orientationchange', () => setTimeout(keep, 120));
    if (!coarse) addEventListener('pointermove', e => {
      mouse.tx = e.clientX / vw * 2 - 1; mouse.ty = e.clientY / vh * 2 - 1;
    }, { passive: true });
    // Il ridimensionamento non fa perdere il punto del viaggio.
    function keep() {
      const g = gOf(y), beyond = y - total;
      layout();
      if (beyond < 0) scrollTo({ top: yOf(g), behavior: 'instant' });
      y = scrollY; sy = y; idle = false;
    }
    // Chi naviga da tastiera viene portato al testo che riceve il focus.
    beats.forEach(b => b.el.addEventListener('focusin', () => { if (!b.on) goTo((b.a + b.b) / 2); }));

    function goTo(g) { scrollTo({ top: yOf(g), behavior: reduce ? 'auto' : 'smooth' }); }

    layout();
    y = scrollY; sy = y;
    requestAnimationFrame(tick);
    return { goTo, yOf, sections: S, get G() { return G; }, get settled() { return Math.abs(y - sy) < 0.5 && S.every(s => !s.vis || !s.video || !s.video.seeking); } };
  }
  window.mountScrollWorld = mountScrollWorld;
})();
