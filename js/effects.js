/**
 * Playful Armenian-manuscript visual effects:
 * - Floating golden dust motes in the hero canvas
 * - Directional golden sparkle burst on non-solemn slide flips
 * - Interactive left/right edge-peeking SVG cats (auto-hiding near #solemn-band)
 * - Subtle tap sparkle micro-effect outside solemn regions
 * - Celebratory fireworks confetti burst & floating paw-hearts
 * All motion honors prefers-reduced-motion.
 */

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function initHeroParticles(canvasEl) {
  if (!canvasEl || prefersReducedMotion()) return () => {};
  const ctx = canvasEl.getContext('2d');
  if (!ctx) return () => {};

  let width = 0;
  let height = 0;
  let rafId = 0;
  let running = true;

  const palette = [
    'rgba(198, 146, 58, 0.50)',
    'rgba(158, 42, 59, 0.28)',
    'rgba(27, 58, 107, 0.24)',
    'rgba(244, 206, 128, 0.58)',
  ];

  const count = window.innerWidth < 640 ? 24 : 42;
  const particles = [];

  function resize() {
    const rect = canvasEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvasEl.width = Math.round(width * dpr);
    canvasEl.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seed() {
    particles.length = 0;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.5 + Math.random() * 3.4,
        vx: (Math.random() - 0.5) * 0.26,
        vy: -0.18 - Math.random() * 0.38,
        phase: Math.random() * Math.PI * 2,
        color: palette[i % palette.length],
      });
    }
  }

  function frame() {
    if (!running) return;
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      p.phase += 0.018;
      p.x += p.vx + Math.sin(p.phase) * 0.22;
      p.y += p.vy;

      if (p.y < -12) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }
      if (p.x < -12) p.x = width + 10;
      if (p.x > width + 12) p.x = -10;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
    rafId = requestAnimationFrame(frame);
  }

  function handleVisibility() {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(rafId);
    } else if (!running) {
      running = true;
      rafId = requestAnimationFrame(frame);
    }
  }

  resize();
  seed();
  rafId = requestAnimationFrame(frame);

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', handleVisibility);

  return () => {
    running = false;
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', handleVisibility);
  };
}

export function burstSlideSparkle(stageEl, direction = 1) {
  if (!stageEl || prefersReducedMotion()) return;
  const symbols = ['✦', '✧', '·'];
  for (let i = 0; i < 8; i++) {
    const mote = document.createElement('span');
    mote.className = 'slide-sparkle';
    mote.setAttribute('aria-hidden', 'true');
    mote.textContent = symbols[i % symbols.length];
    const startX = direction > 0 ? 74 + Math.random() * 18 : 8 + Math.random() * 18;
    const startY = 20 + Math.random() * 60;
    const driftX = (direction > 0 ? -1 : 1) * (28 + Math.random() * 54);
    const driftY = (Math.random() - 0.5) * 44;
    mote.style.left = `${startX}%`;
    mote.style.top = `${startY}%`;
    mote.style.setProperty('--sx', `${driftX}px`);
    mote.style.setProperty('--sy', `${driftY}px`);
    mote.style.animationDelay = `${i * 28}ms`;
    stageEl.appendChild(mote);
    window.setTimeout(() => mote.remove(), 750);
  }
}

export function burstConfetti(originEl) {
  if (prefersReducedMotion()) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let originX = w / 2;
  let originY = h * 0.58;
  if (originEl) {
    const rect = originEl.getBoundingClientRect();
    originX = rect.left + rect.width / 2;
    originY = rect.top + rect.height / 2;
  }

  const colors = ['#9E2A3B', '#D9A441', '#1B3A6B', '#F4CE80', '#E85D75', '#FFFFFF'];
  const pieces = [];
  for (let i = 0; i < 110; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
    const speed = 5 + Math.random() * 9.5;
    pieces.push({
      x: originX + (Math.random() - 0.5) * 32,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.6,
      size: 5 + Math.random() * 6.5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.28,
      color: colors[i % colors.length],
      round: i % 4 === 0,
      life: 1,
    });
  }

  const start = performance.now();
  function tick(now) {
    const elapsed = now - start;
    ctx.clearRect(0, 0, w, h);

    let alive = 0;
    for (const p of pieces) {
      p.vy += 0.21;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      if (elapsed > 1500) {
        p.life = Math.max(0, 1 - (elapsed - 1500) / 950);
      }
      if (p.life > 0 && p.y < h + 40) {
        alive++;
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.62);
        }
        ctx.restore();
      }
    }

    if (alive > 0 && elapsed < 2600) {
      requestAnimationFrame(tick);
    } else {
      canvas.remove();
    }
  }

  requestAnimationFrame(tick);
}

export function burstPawHearts(originEl) {
  if (!originEl || prefersReducedMotion()) return;
  const rect = originEl.getBoundingClientRect();
  const symbols = ['🐾', '💛', '✨', '🐱'];
  for (let i = 0; i < 6; i++) {
    const span = document.createElement('span');
    span.className = 'floating-paw';
    span.setAttribute('aria-hidden', 'true');
    span.textContent = symbols[i % symbols.length];
    const jitterX = (Math.random() - 0.5) * 76;
    span.style.left = `${rect.left + rect.width / 2 + jitterX}px`;
    span.style.top = `${rect.top + window.scrollY - 6}px`;
    span.style.setProperty('--drift-x', `${(Math.random() - 0.5) * 44}px`);
    span.style.animationDelay = `${i * 55}ms`;
    document.body.appendChild(span);
    window.setTimeout(() => span.remove(), 1350);
  }
}

export function initPeekerCats(layerEl, solemnEl, quips) {
  if (!layerEl) return { cheerPeekers: () => {} };

  const leftWrap = layerEl.querySelector('[data-peeker="left"]');
  const rightWrap = layerEl.querySelector('[data-peeker="right"]');
  const state = { left: 0, right: 0 };
  const timers = { left: 0, right: 0 };

  function bindPeeker(wrap, side) {
    if (!wrap) return;
    const btn = wrap.querySelector('.peeker-btn');
    const bubble = wrap.querySelector('.peeker-bubble');
    const list = (quips && quips[side]) || ['Մյաու՝ 54-2-ը այստեղ է։ 🐾'];

    function showQuip(customText = null) {
      const text = customText || list[state[side] % list.length];
      if (!customText) state[side] += 1;
      if (bubble) {
        bubble.textContent = text;
        bubble.hidden = false;
      }
      wrap.classList.add('is-popped');
      clearTimeout(timers[side]);
      timers[side] = window.setTimeout(() => {
        wrap.classList.remove('is-popped');
        if (bubble) bubble.hidden = true;
      }, 3200);
    }

    if (btn) {
      btn.addEventListener('click', () => {
        showQuip();
        burstPawHearts(btn);
      });
    }
    return showQuip;
  }

  const popLeft = bindPeeker(leftWrap, 'left');
  const popRight = bindPeeker(rightWrap, 'right');

  // Hide side-peeking cats whenever the solemn Armenian Genocide memorial band is visible
  if (solemnEl && typeof IntersectionObserver !== 'undefined') {
    const solemnObs = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((e) => e.isIntersecting && !solemnEl.hidden);
        layerEl.classList.toggle('is-solemn-hidden', isVisible);
      },
      { threshold: 0.08 }
    );
    solemnObs.observe(solemnEl);
  }

  return {
    cheerPeekers() {
      layerEl.classList.remove('is-solemn-hidden');
      if (popLeft) popLeft('10 / 10 · Ուռա՜, 54-2։ 🎉');
      if (popRight) popRight('Շնորհակալ ենք, ընկեր Մանուկյան։ 💐');
    },
  };
}

export function initTapSparkles() {
  if (prefersReducedMotion()) return;
  document.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    const target = e.target;
    if (!target || typeof target.closest !== 'function') return;
    // Never show playful tap sparkles inside solemn memorial band or viewer modal
    if (target.closest('#solemn-band, #slide-viewer-modal')) return;

    const ring = document.createElement('span');
    ring.className = 'tap-sparkle-ring';
    ring.setAttribute('aria-hidden', 'true');
    ring.style.left = `${e.clientX}px`;
    ring.style.top = `${e.clientY}px`;
    document.body.appendChild(ring);
    window.setTimeout(() => ring.remove(), 520);
  });
}

export function initScrollReveal() {
  const nodes = document.querySelectorAll('[data-reveal]');
  if (!nodes.length) return;

  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
    nodes.forEach((el) => el.classList.add('is-revealed'));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.04, rootMargin: '0px 0px 120px 0px' }
  );

  nodes.forEach((el) => io.observe(el));
}

if (typeof window !== 'undefined') {
  window.SiteEffects = {
    initHeroParticles,
    burstSlideSparkle,
    burstConfetti,
    burstPawHearts,
    initPeekerCats,
    initTapSparkles,
    initScrollReveal,
  };
}
