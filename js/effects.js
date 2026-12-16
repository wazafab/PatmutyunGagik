/**
 * Subtle Armenian-manuscript visual effects:
 * - Floating golden dust motes in the hero canvas
 * - Celebratory confetti burst on end-of-year button
 * - Floating paw & heart burst when petting the cat
 * - Progressive scroll reveal
 * All non-essential motion honors prefers-reduced-motion.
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
    'rgba(198, 146, 58, 0.45)',
    'rgba(158, 42, 59, 0.28)',
    'rgba(27, 58, 107, 0.24)',
    'rgba(217, 164, 65, 0.50)',
  ];

  const count = window.innerWidth < 640 ? 22 : 38;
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
        r: 1.5 + Math.random() * 3.1,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -0.15 - Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        color: palette[i % palette.length],
      });
    }
  }

  function frame() {
    if (!running) return;
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      p.phase += 0.015;
      p.x += p.vx + Math.sin(p.phase) * 0.18;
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
    } else {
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
  let originY = h * 0.6;
  if (originEl) {
    const rect = originEl.getBoundingClientRect();
    originX = rect.left + rect.width / 2;
    originY = rect.top + rect.height / 2;
  }

  const colors = ['#9E2A3B', '#C6923A', '#1B3A6B', '#F2B880', '#E85D75', '#FFFFFF'];
  const pieces = [];
  for (let i = 0; i < 84; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
    const speed = 4.5 + Math.random() * 8.5;
    pieces.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.2,
      size: 5 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      color: colors[i % colors.length],
      life: 1,
    });
  }

  const start = performance.now();
  function tick(now) {
    const elapsed = now - start;
    ctx.clearRect(0, 0, w, h);

    let alive = 0;
    for (const p of pieces) {
      p.vy += 0.22;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      if (elapsed > 1400) {
        p.life = Math.max(0, 1 - (elapsed - 1400) / 900);
      }
      if (p.life > 0 && p.y < h + 40) {
        alive++;
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.62);
        ctx.restore();
      }
    }

    if (alive > 0 && elapsed < 2500) {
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
    window.setTimeout(() => span.remove(), 1150);
  }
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
    burstConfetti,
    burstPawHearts,
    initScrollReveal,
  };
}
