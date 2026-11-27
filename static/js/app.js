/* Birthday site (Persian / RTL) - vanilla JS, no dependencies. */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const wait = (ms) => (reduceMotion ? 0 : ms);

  const data = JSON.parse($('#app-data').textContent);
  const ui = data.ui;                                   // every visible string comes from app/content.py
  const faNum = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const COLORS = ['#f6b3c8', '#e8467c', '#f5dca0', '#ff9fbd', '#ffd6e2'];

  /* ------------------------------------------------------------------ *
   * Sky: floating hearts + sparkles, and bursts you can trigger
   * ------------------------------------------------------------------ */
  class Sky {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.items = [];
      this.last = 0;
      this.running = false;
      this.resize();
      window.addEventListener('resize', () => this.resize());
      document.addEventListener('visibilitychange', () => (document.hidden ? this.stop() : this.start()));
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    get ambientTarget() {
      if (reduceMotion) return 0;
      return this.w < 600 ? 14 : 26;
    }

    spawnAmbient(anywhere) {
      const heart = Math.random() < 0.62;
      this.items.push({
        ambient: true,
        kind: heart ? 'heart' : 'spark',
        x: rand(0, this.w),
        y: anywhere ? rand(0, this.h) : this.h + 30,
        size: heart ? rand(7, 19) : rand(3, 7),
        vy: -rand(12, 34),
        sway: rand(8, 26),
        speed: rand(0.4, 1.1),
        phase: rand(0, Math.PI * 2),
        alpha: rand(0.14, 0.5),
        color: pick(COLORS),
      });
    }

    burst(x, y, { count = 18, emoji = null } = {}) {
      if (reduceMotion) count = Math.min(count, 6);
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + rand(-0.65, 0.65) * Math.PI;
        const speed = rand(150, 400);
        const r = Math.random();
        const useEmoji = r < (emoji ? 0.55 : 0.3);
        this.items.push({
          kind: useEmoji ? 'emoji' : r < 0.75 ? 'heart' : 'spark',
          glyph: emoji && Math.random() < 0.8 ? emoji : pick(data.emojis),
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: useEmoji ? rand(20, 32) : rand(8, 18),
          life: 0,
          max: rand(1.1, 2.1),
          rot: rand(-0.5, 0.5),
          color: pick(COLORS),
        });
      }
      // keep memory and frame time in check on cheap phones
      const bursts = this.items.filter((p) => !p.ambient);
      if (bursts.length > 260) this.items = this.items.filter((p) => p.ambient || bursts.indexOf(p) >= bursts.length - 260);
      this.start();
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.last = performance.now();
      while (this.items.filter((p) => p.ambient).length < this.ambientTarget) this.spawnAmbient(true);
      requestAnimationFrame((t) => this.frame(t));
    }

    stop() { this.running = false; }

    frame(t) {
      if (!this.running) return;
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      const { ctx } = this;
      ctx.clearRect(0, 0, this.w, this.h);

      const ambientCount = this.items.reduce((n, p) => n + (p.ambient ? 1 : 0), 0);
      if (ambientCount < this.ambientTarget && Math.random() < 0.08) this.spawnAmbient(false);

      this.items = this.items.filter((p) => {
        if (p.ambient) {
          p.y += p.vy * dt * p.speed * 2;
          p.phase += dt * p.speed;
          p.cx = p.x + Math.sin(p.phase) * p.sway;
          if (p.y < -40) return false;
          const twinkle = p.kind === 'spark' ? 0.55 + 0.45 * Math.sin(p.phase * 4) : 1;
          this.draw(p, p.cx, p.y, p.alpha * twinkle);
          return true;
        }
        p.life += dt;
        if (p.life >= p.max) return false;
        p.vy += 460 * dt;           // gravity
        p.vx *= 1 - 1.4 * dt;       // air drag
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const k = p.life / p.max;
        this.draw(p, p.x, p.y, 1 - k * k);
        return true;
      });

      if (this.items.length === 0) { this.running = false; return; }
      requestAnimationFrame((n) => this.frame(n));
    }

    draw(p, x, y, alpha) {
      const { ctx } = this;
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      if (p.kind === 'emoji') {
        ctx.font = `${p.size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.glyph, x, y);
      } else if (p.kind === 'heart') {
        const t = p.size / 2;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(x, y + t * 0.9);
        ctx.bezierCurveTo(x - t * 2.1, y - t * 0.3, x - t * 0.9, y - t * 1.8, x, y - t * 0.7);
        ctx.bezierCurveTo(x + t * 0.9, y - t * 1.8, x + t * 2.1, y - t * 0.3, x, y + t * 0.9);
        ctx.fill();
      } else {
        const s = p.size;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(x, y - s);
        ctx.quadraticCurveTo(x, y, x + s, y);
        ctx.quadraticCurveTo(x, y, x, y + s);
        ctx.quadraticCurveTo(x, y, x - s, y);
        ctx.quadraticCurveTo(x, y, x, y - s);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  const sky = new Sky($('#sky'));
  sky.start();

  const celebrate = () => {
    for (let i = 0; i < 6; i++) {
      setTimeout(() => sky.burst(rand(sky.w * 0.15, sky.w * 0.85), sky.h * rand(0.3, 0.55), { count: 14 }), i * 170);
    }
  };

  /* ------------------------------------------------------------------ *
   * Music
   * ------------------------------------------------------------------ */
  const audio = $('#music');
  const musicBtn = $('#musicBtn');
  audio.volume = 0.6;

  const syncMusic = () => {
    const playing = !audio.paused;
    musicBtn.classList.toggle('playing', playing);
    musicBtn.setAttribute('aria-pressed', String(playing));
    const label = playing ? ui.music_pause : ui.music_play;
    musicBtn.setAttribute('aria-label', label);
    musicBtn.title = label;
  };
  const startMusic = async () => {
    try { await audio.play(); } catch (_) { /* blocked: the button still works */ }
    syncMusic();
  };
  musicBtn.addEventListener('click', async () => {
    if (audio.paused) await startMusic(); else audio.pause();
    syncMusic();
  });
  audio.addEventListener('play', syncMusic);
  audio.addEventListener('pause', syncMusic);
  audio.addEventListener('error', () => console.warn('Music file could not be loaded - check MUSIC_SRC in app/content.py'));

  /* ------------------------------------------------------------------ *
   * Welcome -> experience
   * ------------------------------------------------------------------ */
  const welcome = $('#welcome');
  const experience = $('#experience');
  const enterBtn = $('#enterBtn');

  welcome.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    sky.burst(e.clientX, e.clientY, { count: 8 });
  });

  enterBtn.addEventListener('click', () => {
    startMusic();
    const r = enterBtn.getBoundingClientRect();
    sky.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 40 });
    welcome.classList.add('leaving');
    setTimeout(() => {
      welcome.hidden = true;
      experience.hidden = false;
      window.scrollTo(0, 0);
      requestAnimationFrame(() => requestAnimationFrame(() => experience.classList.add('in')));
      requestAnimationFrame(() => updateActive());
    }, wait(850));
  });

  $('#replay').addEventListener('click', () => {
    experience.classList.remove('in');
    experience.hidden = true;
    welcome.hidden = false;
    welcome.classList.remove('leaving', 'play');
    void welcome.offsetWidth;            // restart the opening animation
    welcome.classList.add('play');
    window.scrollTo(0, 0);
  });

  /* ------------------------------------------------------------------ *
   * Cat gallery
   * ------------------------------------------------------------------ */
  const track = $('#track');
  const cards = $$('.polaroid', track);
  const dots = $$('.dot');
  const scrollBehavior = reduceMotion ? 'auto' : 'smooth';

  const setActive = (card) => {
    const i = cards.indexOf(card);
    cards.forEach((c) => c.classList.toggle('is-active', c === card));
    dots.forEach((d, j) => d.setAttribute('aria-current', String(j === i)));
  };
  // Active card = the one closest to the middle of the track (works for one
  // card on a phone and for several visible cards on a desktop).
  let ticking = false;
  const updateActive = () => {
    ticking = false;
    const box = track.getBoundingClientRect();
    if (!box.width) return;                       // track is hidden
    const mid = box.left + box.width / 2;
    let best = null;
    let bestDist = Infinity;
    cards.forEach((c) => {
      const r = c.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - mid);
      if (d < bestDist) { bestDist = d; best = c; }
    });
    if (best && !best.classList.contains('is-active')) setActive(best);
  };
  track.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(updateActive); }
  }, { passive: true });
  window.addEventListener('resize', updateActive);
  dots.forEach((d, i) => d.addEventListener('click', () => {
    cards[i].scrollIntoView({ behavior: scrollBehavior, inline: 'center', block: 'nearest' });
  }));

  // "approval from the cats" counter
  const countEl = $('#count');
  const msgEl = $('#meterMsg');
  const MESSAGES = ui.approval_messages;
  let count = 0;
  const bump = () => {
    count += 1;
    countEl.textContent = faNum(count);
    const hit = MESSAGES.filter(([n]) => count >= n).pop();
    if (hit) msgEl.textContent = hit[1];
  };

  $$('.react').forEach((btn) => btn.addEventListener('click', () => {
    const r = btn.getBoundingClientRect();
    sky.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 16, emoji: btn.dataset.emoji });
    if (!reduceMotion) btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
    bump();
  }));
  $$('.meme').forEach((m) => m.addEventListener('click', (e) => {
    const card = m.closest('.polaroid');
    if (!card.classList.contains('is-active')) {
      card.scrollIntoView({ behavior: scrollBehavior, inline: 'center', block: 'nearest' });
      return;
    }
    sky.burst(e.clientX, e.clientY, { count: 10, emoji: m.dataset.emoji });
    bump();
  }));

  /* ------------------------------------------------------------------ *
   * Love letter
   * ------------------------------------------------------------------ */
  const envelope = $('#envelope');
  const envelopeWrap = $('#envelopeWrap');
  const sheet = $('#sheet');
  const lines = $$('#sheet .line');
  const signoff = $('#signoff');
  const more = $('#more');
  const hint = $('#letterHint');
  const seal = $('#seal');

  // Split each paragraph into words so they can fade in one by one.
  lines.forEach((p) => {
    const words = p.textContent.trim().split(/\s+/);
    p.textContent = '';
    words.forEach((word, i) => {
      const span = document.createElement('span');
      span.className = 'w';
      span.style.setProperty('--wi', i);
      span.textContent = word + (i < words.length - 1 ? ' ' : '');
      p.appendChild(span);
    });
  });

  let next = 0;
  let opened = false;

  const reveal = (el) => {
    el.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('shown')));
  };

  const showNext = () => {
    if (next < lines.length) {
      reveal(lines[next++]);
      if (next === lines.length) more.textContent = ui.more_last;
    } else if (signoff.hidden) {
      reveal(signoff);
      more.textContent = ui.more_again;
      celebrate();
    } else {
      // read again
      lines.forEach((p) => { p.hidden = true; p.classList.remove('shown'); });
      signoff.hidden = true; signoff.classList.remove('shown');
      next = 0;
      more.textContent = ui.more_first;
      showNext();
      sheet.scrollIntoView({ behavior: scrollBehavior, block: 'center' });
      return;
    }
    setTimeout(() => more.scrollIntoView({ behavior: scrollBehavior, block: 'end' }), wait(120));
  };

  const openLetter = () => {
    if (opened) return;
    opened = true;
    envelope.classList.add('open');
    envelopeWrap.classList.add('opening');
    hint.textContent = '';
    const r = seal.getBoundingClientRect();
    sky.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 26 });

    setTimeout(() => envelopeWrap.classList.add('gone'), wait(1500));
    setTimeout(() => {
      envelopeWrap.hidden = true;
      sheet.hidden = false;
      more.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('in')));
      showNext();
      sheet.scrollIntoView({ behavior: scrollBehavior, block: 'center' });
    }, wait(2050));
  };

  envelope.addEventListener('click', openLetter);
  more.addEventListener('click', showNext);

  // One last shower of hearts the first time the footer scrolls into view.
  if ('IntersectionObserver' in window) {
    const outro = new IntersectionObserver((entries, obs) => {
      if (entries.some((e) => e.isIntersecting)) { celebrate(); obs.disconnect(); }
    }, { threshold: 0.6 });
    outro.observe($('#outro'));
  }
})();
