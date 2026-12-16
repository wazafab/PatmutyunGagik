/**
 * Mobile-first full-screen presentation viewer with touch swipe,
 * portrait A4 zoom, keyboard controls, and slide preloading.
 */

export function clampSlideIndex(index, total) {
  if (!Number.isFinite(total) || total <= 0) return 0;
  if (!Number.isFinite(index) || index < 0) return 0;
  if (index >= total) return total - 1;
  return Math.floor(index);
}

export function decideSwipeDirection(dx, dy, isZoomed, threshold = 48) {
  if (isZoomed) return 0;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (absX < threshold) return 0;
  if (absY * 1.2 >= absX) return 0;
  return dx < 0 ? 1 : -1;
}

export function filterPresentations(list, era = 'all') {
  const regular = [];
  const solemn = [];
  for (const item of list || []) {
    const matches = era === 'all' || item.era === era;
    if (!matches) continue;
    if (item.solemn) {
      solemn.push(item);
    } else {
      regular.push(item);
    }
  }
  return { regular, solemn };
}

export function createViewerController(modalEl, presentations) {
  const byId = new Map((presentations || []).map((p) => [p.id, p]));

  const titleEl = modalEl.querySelector('[data-viewer-title]');
  const periodEl = modalEl.querySelector('[data-viewer-period]');
  const counterEl = modalEl.querySelector('[data-viewer-counter]');
  const stageEl = modalEl.querySelector('[data-viewer-stage]');
  const imgEl = modalEl.querySelector('[data-viewer-image]');
  const thumbsEl = modalEl.querySelector('[data-viewer-thumbs]');
  const prevBtn = modalEl.querySelector('[data-viewer-prev]');
  const nextBtn = modalEl.querySelector('[data-viewer-next]');
  const zoomBtn = modalEl.querySelector('[data-viewer-zoom]');
  const closeBtn = modalEl.querySelector('[data-viewer-close]');
  const downloadEl = modalEl.querySelector('[data-viewer-download]');
  const swipeHintEl = modalEl.querySelector('[data-viewer-hint]');

  let activeDeck = null;
  let currentIndex = 0;
  let isZoomed = false;
  let lastTriggerEl = null;
  let swipeHintDismissed = false;
  let lastTapTime = 0;
  let openRafId = 0;

  let touchStartX = 0;
  let touchStartY = 0;
  let touchDeltaX = 0;
  let touchDeltaY = 0;
  let isTrackingTouch = false;

  const preloadCache = new Set();

  function resetTouchState() {
    isTrackingTouch = false;
    touchDeltaX = 0;
    touchDeltaY = 0;
    imgEl.style.transform = '';
  }

  function setBackgroundInert(inert) {
    if (!document || typeof document.querySelectorAll !== 'function') return;
    const regions = document.querySelectorAll('body > header, body > main, body > footer');
    regions.forEach((el) => {
      el.inert = Boolean(inert);
    });
  }

  function preloadSlide(deck, idx) {
    if (!deck || idx < 0 || idx >= deck.slides.length) return;
    const src = deck.slides[idx];
    if (preloadCache.has(src)) return;
    preloadCache.add(src);
    const loader = new Image();
    loader.decoding = 'async';
    loader.src = src;
  }

  function setZoom(zoomed) {
    isZoomed = Boolean(zoomed);
    stageEl.classList.toggle('is-zoomed', isZoomed);
    if (zoomBtn) {
      zoomBtn.setAttribute('aria-pressed', String(isZoomed));
      zoomBtn.textContent = isZoomed ? 'Փոքրացնել (1×)' : 'Խոշորացնել (2×)';
    }
    if (!isZoomed) {
      stageEl.scrollTop = 0;
      stageEl.scrollLeft = 0;
    }
  }

  function renderThumbs(deck) {
    thumbsEl.innerHTML = '';
    const frag = document.createDocumentFragment();
    deck.slides.forEach((src, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'viewer-thumb';
      btn.dataset.slideIdx = String(idx);
      btn.setAttribute('aria-label', `Սլայդ ${idx + 1}`);

      const thumbImg = document.createElement('img');
      thumbImg.src = src;
      thumbImg.alt = `${deck.title} — էջ ${idx + 1}`;
      thumbImg.loading = 'lazy';
      thumbImg.decoding = 'async';

      const num = document.createElement('span');
      num.className = 'viewer-thumb-num';
      num.textContent = String(idx + 1);

      btn.append(thumbImg, num);
      btn.addEventListener('click', () => goTo(idx));
      frag.appendChild(btn);
    });
    thumbsEl.appendChild(frag);
  }

  function renderSlide() {
    if (!activeDeck) return;
    const total = activeDeck.slides.length;
    currentIndex = clampSlideIndex(currentIndex, total);

    const src = activeDeck.slides[currentIndex];
    imgEl.style.transform = '';
    imgEl.src = src;
    imgEl.alt = `${activeDeck.title} — սլայդ ${currentIndex + 1} / ${total}`;

    counterEl.textContent = `${currentIndex + 1} / ${total}`;
    prevBtn.disabled = currentIndex === 0;
    nextBtn.disabled = currentIndex === total - 1;

    const thumbButtons = thumbsEl.querySelectorAll('.viewer-thumb');
    thumbButtons.forEach((btn, idx) => {
      const active = idx === currentIndex;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', active ? 'true' : 'false');
      if (active && typeof btn.scrollIntoView === 'function') {
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });

    preloadSlide(activeDeck, currentIndex + 1);
    preloadSlide(activeDeck, currentIndex - 1);
  }

  function goTo(index) {
    if (!activeDeck) return;
    const nextIdx = clampSlideIndex(index, activeDeck.slides.length);
    if (nextIdx !== currentIndex || !imgEl.getAttribute('src')) {
      setZoom(false);
      currentIndex = nextIdx;
      renderSlide();
    }
  }

  function next() {
    if (!activeDeck) return;
    goTo(currentIndex + 1);
  }

  function prev() {
    if (!activeDeck) return;
    goTo(currentIndex - 1);
  }

  function toggleZoom() {
    if (!activeDeck) return;
    setZoom(!isZoomed);
  }

  function open(deckId, startIndex = 0, triggerEl = null) {
    const deck = byId.get(deckId);
    if (!deck) return;

    if (!activeDeck || triggerEl) {
      lastTriggerEl = triggerEl || document.activeElement;
    }
    if (openRafId) {
      cancelAnimationFrame(openRafId);
      openRafId = 0;
    }
    resetTouchState();
    lastTapTime = 0;
    activeDeck = deck;
    currentIndex = clampSlideIndex(startIndex, deck.slides.length);
    setZoom(false);

    modalEl.dataset.aspect = deck.aspect || 'landscape';
    modalEl.dataset.solemn = deck.solemn ? 'true' : 'false';
    titleEl.textContent = deck.title;
    periodEl.textContent = deck.period;

    if (downloadEl) {
      downloadEl.href = deck.pdf;
      downloadEl.setAttribute('download', `${deck.id}.pdf`);
    }
    if (swipeHintEl) {
      swipeHintEl.hidden = swipeHintDismissed;
    }

    renderThumbs(deck);
    renderSlide();

    modalEl.hidden = false;
    setBackgroundInert(true);
    openRafId = requestAnimationFrame(() => {
      openRafId = 0;
      if (!activeDeck) return;
      modalEl.classList.add('is-open');
    });
    document.body.classList.add('modal-open');
    if (closeBtn) closeBtn.focus();
  }

  function close() {
    if (!activeDeck) return;
    if (openRafId) {
      cancelAnimationFrame(openRafId);
      openRafId = 0;
    }
    activeDeck = null;
    resetTouchState();
    lastTapTime = 0;
    setZoom(false);
    imgEl.removeAttribute('src');
    modalEl.classList.remove('is-open');
    modalEl.hidden = true;
    setBackgroundInert(false);
    document.body.classList.remove('modal-open');
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
    lastTriggerEl = null;
  }

  // Controls
  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);
  closeBtn.addEventListener('click', close);
  if (zoomBtn) zoomBtn.addEventListener('click', toggleZoom);

  // Backdrop click closes only if clicking directly outside the viewer panel
  modalEl.addEventListener('click', (e) => {
    if (e.target === modalEl) close();
  });

  // Touch swipe & double-tap zoom on stage (ignoring touches on buttons/links)
  stageEl.addEventListener(
    'touchstart',
    (e) => {
      if (!activeDeck) return;
      if (e.target && typeof e.target.closest === 'function' && e.target.closest('button, a')) {
        resetTouchState();
        return;
      }
      if (!e.touches || e.touches.length !== 1) {
        resetTouchState();
        return;
      }
      const touch = e.touches[0];
      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
      touchDeltaX = 0;
      touchDeltaY = 0;
      isTrackingTouch = true;
    },
    { passive: true }
  );

  stageEl.addEventListener(
    'touchmove',
    (e) => {
      if (!isTrackingTouch || !activeDeck) return;
      if (!e.touches || e.touches.length !== 1) {
        resetTouchState();
        return;
      }
      const touch = e.touches[0];
      touchDeltaX = touch.clientX - touchStartX;
      touchDeltaY = touch.clientY - touchStartY;

      if (!isZoomed && Math.abs(touchDeltaX) > Math.abs(touchDeltaY) * 1.25 && Math.abs(touchDeltaX) > 12) {
        const damped = Math.max(-90, Math.min(90, touchDeltaX * 0.42));
        imgEl.style.transform = `translateX(${damped}px)`;
      } else {
        imgEl.style.transform = '';
      }
    },
    { passive: true }
  );

  stageEl.addEventListener('touchcancel', () => {
    resetTouchState();
  });

  stageEl.addEventListener('touchend', () => {
    if (!isTrackingTouch || !activeDeck) return;
    const dx = touchDeltaX;
    const dy = touchDeltaY;
    resetTouchState();

    const dir = decideSwipeDirection(dx, dy, isZoomed);
    if (dir !== 0) {
      swipeHintDismissed = true;
      if (swipeHintEl) swipeHintEl.hidden = true;
      if (dir > 0) next();
      else prev();
      return;
    }

    // Double-tap on slide toggles zoom cleanly
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
      const now = Date.now();
      if (now - lastTapTime < 280) {
        toggleZoom();
        lastTapTime = 0;
      } else {
        lastTapTime = now;
      }
    }
  });

  // Single document keyboard listener (never duplicated)
  document.addEventListener('keydown', (e) => {
    if (!activeDeck) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      next();
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      prev();
    } else if (e.key === 'z' || e.key === 'Z' || e.key === '+') {
      e.preventDefault();
      toggleZoom();
    }
  });

  return { open, close, goTo, next, prev, toggleZoom };
}

if (typeof window !== 'undefined') {
  window.SlideViewer = {
    clampSlideIndex,
    decideSwipeDirection,
    filterPresentations,
    createViewerController,
  };
}
