import test from 'node:test';
import assert from 'node:assert/strict';

import {
  clampSlideIndex,
  decideSwipeDirection,
  filterPresentations,
  getSlideTransitionClass,
  createViewerController,
} from '../js/viewer.js';

test('clampSlideIndex bounds negative, overflow, and empty totals', () => {
  assert.equal(clampSlideIndex(-5, 10), 0);
  assert.equal(clampSlideIndex(0, 10), 0);
  assert.equal(clampSlideIndex(4, 10), 4);
  assert.equal(clampSlideIndex(10, 10), 9);
  assert.equal(clampSlideIndex(99, 10), 9);
  assert.equal(clampSlideIndex(2, 0), 0);
});

test('decideSwipeDirection distinguishes horizontal swipes from vertical scroll and zoomed pan', () => {
  // Clear horizontal swipes
  assert.equal(decideSwipeDirection(-70, 10, false), 1);
  assert.equal(decideSwipeDirection(70, -8, false), -1);

  // Too short
  assert.equal(decideSwipeDirection(-25, 0, false), 0);
  assert.equal(decideSwipeDirection(25, 0, false), 0);

  // Vertical or diagonal scrolling must not flip slides
  assert.equal(decideSwipeDirection(-50, 55, false), 0);
  assert.equal(decideSwipeDirection(55, -50, false), 0);

  // Zoomed-in panning (e.g. reading portrait A4 Genocide referat) must not flip slides
  assert.equal(decideSwipeDirection(-120, 5, true), 0);
  assert.equal(decideSwipeDirection(120, 5, true), 0);
});

test('filterPresentations keeps solemn work separated and hidden for non-matching eras', () => {
  const sample = [
    { id: '01-tigran-mets', era: 'ancient', solemn: false },
    { id: '06-azatagrakan-sharjumner', era: 'early-modern', solemn: false },
    { id: '07-hayoc-ceghaspanutyun', era: 'modern', solemn: true },
    { id: '08-hayastan-1920-1991', era: 'modern', solemn: false },
  ];

  const all = filterPresentations(sample, 'all');
  assert.deepEqual(all.regular.map((x) => x.id), [
    '01-tigran-mets',
    '06-azatagrakan-sharjumner',
    '08-hayastan-1920-1991',
  ]);
  assert.deepEqual(all.solemn.map((x) => x.id), ['07-hayoc-ceghaspanutyun']);

  const modern = filterPresentations(sample, 'modern');
  assert.deepEqual(modern.regular.map((x) => x.id), ['08-hayastan-1920-1991']);
  assert.deepEqual(modern.solemn.map((x) => x.id), ['07-hayoc-ceghaspanutyun']);

  const ancient = filterPresentations(sample, 'ancient');
  assert.deepEqual(ancient.regular.map((x) => x.id), ['01-tigran-mets']);
  assert.deepEqual(ancient.solemn, []);

  const earlyModern = filterPresentations(sample, 'early-modern');
  assert.deepEqual(earlyModern.regular.map((x) => x.id), ['06-azatagrakan-sharjumner']);
  assert.deepEqual(earlyModern.solemn, []);
});

function createMockElement(tag = 'div', attrs = {}) {
  const listeners = new Map();
  const classes = new Set();
  const attrMap = new Map(Object.entries(attrs));
  const children = [];

  const el = {
    tagName: tag.toUpperCase(),
    dataset: {},
    style: {},
    hidden: false,
    disabled: false,
    textContent: '',
    innerHTML: '',
    scrollTop: 0,
    scrollLeft: 0,
    parentNode: null,
    children,
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) classes.delete(c);
          else classes.add(c);
        } else if (force) {
          classes.add(c);
        } else {
          classes.delete(c);
        }
      },
    },
    setAttribute(k, v) {
      attrMap.set(k, String(v));
      if (k === 'src') this._src = String(v);
    },
    getAttribute(k) {
      return attrMap.has(k) ? attrMap.get(k) : null;
    },
    removeAttribute(k) {
      attrMap.delete(k);
      if (k === 'src') this._src = '';
    },
    get src() {
      return attrMap.get('src') || '';
    },
    set src(v) {
      attrMap.set('src', String(v));
    },
    append(...nodes) {
      for (const n of nodes) {
        n.parentNode = el;
        children.push(n);
      }
    },
    appendChild(node) {
      node.parentNode = el;
      children.push(node);
      return node;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatchEvent(evt) {
      const event = {
        defaultPrevented: false,
        preventDefault() {
          this.defaultPrevented = true;
        },
        target: el,
        ...evt,
      };
      for (const fn of listeners.get(event.type) || []) {
        fn(event);
      }
      return event;
    },
    closest(selector) {
      const wanted = selector.split(',').map((s) => s.trim().toUpperCase());
      let cur = el;
      while (cur) {
        if (wanted.includes(cur.tagName)) return cur;
        cur = cur.parentNode;
      }
      return null;
    },
    focus() {
      if (globalThis.document) globalThis.document.activeElement = el;
    },
    querySelectorAll(sel) {
      if (sel === '.viewer-thumb') return children;
      return [];
    },
  };
  return el;
}

function setupViewerHarness() {
  const docListeners = new Map();
  const body = createMockElement('body');
  const bgHeader = createMockElement('header');
  const bgMain = createMockElement('main');
  const bgFooter = createMockElement('footer');

  const titleEl = createMockElement('h3');
  const periodEl = createMockElement('span');
  const counterEl = createMockElement('span');
  const stageEl = createMockElement('div');
  const imgEl = createMockElement('img');
  const thumbsEl = createMockElement('div');
  const prevBtn = createMockElement('button');
  const nextBtn = createMockElement('button');
  const zoomBtn = createMockElement('button');
  const closeBtn = createMockElement('button');
  const downloadEl = createMockElement('a');
  const swipeHintEl = createMockElement('div');
  const modalEl = createMockElement('div');
  modalEl.hidden = true;

  prevBtn.parentNode = stageEl;
  nextBtn.parentNode = stageEl;
  imgEl.parentNode = stageEl;

  const selectorMap = {
    '[data-viewer-title]': titleEl,
    '[data-viewer-period]': periodEl,
    '[data-viewer-counter]': counterEl,
    '[data-viewer-stage]': stageEl,
    '[data-viewer-image]': imgEl,
    '[data-viewer-thumbs]': thumbsEl,
    '[data-viewer-prev]': prevBtn,
    '[data-viewer-next]': nextBtn,
    '[data-viewer-zoom]': zoomBtn,
    '[data-viewer-close]': closeBtn,
    '[data-viewer-download]': downloadEl,
    '[data-viewer-hint]': swipeHintEl,
  };
  modalEl.querySelector = (s) => selectorMap[s] || null;
  modalEl.querySelectorAll = () => [zoomBtn, downloadEl, closeBtn, prevBtn, nextBtn];

  let nextRafId = 1;
  const rafQueue = new Map();

  globalThis.Image = class {
    constructor() {
      this.decoding = '';
      this.src = '';
    }
  };
  globalThis.requestAnimationFrame = (cb) => {
    const id = nextRafId++;
    rafQueue.set(id, cb);
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    rafQueue.delete(id);
  };
  globalThis.document = {
    body,
    activeElement: null,
    createElement: (tag) => createMockElement(tag),
    createDocumentFragment: () => createMockElement('fragment'),
    querySelectorAll: (sel) => (sel === 'body > header, body > main, body > footer' ? [bgHeader, bgMain, bgFooter] : []),
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
    dispatchKey(evt) {
      const event = {
        defaultPrevented: false,
        ctrlKey: false,
        metaKey: false,
        altKey: false,
        shiftKey: false,
        preventDefault() {
          this.defaultPrevented = true;
        },
        ...evt,
      };
      for (const fn of docListeners.get('keydown') || []) fn(event);
      return event;
    },
  };

  const decks = [
    {
      id: 'deck-a',
      title: 'Առաջին',
      period: 'մ.թ.ա. 95–55',
      aspect: 'landscape',
      solemn: false,
      pdf: 'assets/pdfs/a.pdf',
      slides: ['assets/slides/a/slide-01.webp', 'assets/slides/a/slide-02.webp'],
    },
    {
      id: 'deck-b',
      title: 'Երկրորդ',
      period: '1915',
      aspect: 'portrait',
      solemn: true,
      pdf: 'assets/pdfs/b.pdf',
      slides: ['assets/slides/b/slide-01.webp'],
    },
  ];

  const controller = createViewerController(modalEl, decks);
  return {
    controller,
    modalEl,
    stageEl,
    imgEl,
    prevBtn,
    nextBtn,
    zoomBtn,
    closeBtn,
    counterEl,
    bgHeader,
    bgMain,
    bgFooter,
    flushRaf() {
      for (const [id, cb] of [...rafQueue.entries()]) {
        rafQueue.delete(id);
        cb();
      }
    },
  };
}

test('rapid taps on arrow buttons inside stage never trigger double-tap 2x zoom at boundaries', () => {
  const h = setupViewerHarness();
  h.controller.open('deck-a', 1); // last slide (2 / 2)
  assert.equal(h.counterEl.textContent, '2 / 2');

  // Two rapid touches originating on nextBtn within < 280ms
  h.stageEl.dispatchEvent({ type: 'touchstart', target: h.nextBtn, touches: [{ clientX: 350, clientY: 400 }] });
  h.stageEl.dispatchEvent({ type: 'touchend', target: h.nextBtn, touches: [] });
  h.stageEl.dispatchEvent({ type: 'touchstart', target: h.nextBtn, touches: [{ clientX: 350, clientY: 400 }] });
  h.stageEl.dispatchEvent({ type: 'touchend', target: h.nextBtn, touches: [] });

  assert.equal(h.stageEl.classList.contains('is-zoomed'), false);
});

test('touchcancel and multi-touch reset drag transform and never flip slides', () => {
  const h = setupViewerHarness();
  h.controller.open('deck-a', 0);

  // Mid-drag followed by touchcancel must clear transform
  h.stageEl.dispatchEvent({ type: 'touchstart', target: h.imgEl, touches: [{ clientX: 220, clientY: 300 }] });
  h.stageEl.dispatchEvent({ type: 'touchmove', target: h.imgEl, touches: [{ clientX: 120, clientY: 302 }] });
  h.stageEl.dispatchEvent({ type: 'touchcancel', target: h.imgEl, touches: [] });
  assert.equal(h.imgEl.style.transform, '');
  assert.equal(h.counterEl.textContent, '1 / 2');

  // Single-finger drag interrupted by second finger (pinch attempt) must NOT flip slide on touchend
  h.stageEl.dispatchEvent({ type: 'touchstart', target: h.imgEl, touches: [{ clientX: 250, clientY: 300 }] });
  h.stageEl.dispatchEvent({ type: 'touchmove', target: h.imgEl, touches: [{ clientX: 160, clientY: 300 }] });
  h.stageEl.dispatchEvent({
    type: 'touchstart',
    target: h.imgEl,
    touches: [
      { clientX: 160, clientY: 300 },
      { clientX: 280, clientY: 310 },
    ],
  });
  h.stageEl.dispatchEvent({ type: 'touchend', target: h.imgEl, touches: [] });
  assert.equal(h.imgEl.style.transform, '');
  assert.equal(h.counterEl.textContent, '1 / 2');
});

test('rapid open/close cancels pending rAF, clears stale src, and preserves trigger focus', () => {
  const h = setupViewerHarness();
  const trigger = createMockElement('button');

  h.controller.open('deck-a', 0, trigger);
  h.controller.close();
  h.flushRaf();

  assert.equal(h.modalEl.hidden, true);
  assert.equal(h.modalEl.classList.contains('is-open'), false);
  assert.equal(h.imgEl.getAttribute('src'), null);
  assert.equal(globalThis.document.activeElement, trigger);
  assert.equal(h.bgMain.inert, false);

  // Re-opening while open without trigger must keep original trigger
  h.controller.open('deck-a', 0, trigger);
  assert.equal(h.bgMain.inert, true);
  h.controller.open('deck-b', 0);
  h.controller.close();
  assert.equal(globalThis.document.activeElement, trigger);
  assert.equal(h.bgMain.inert, false);
});

test('keydown ignores browser modifier shortcuts like Ctrl++ and Cmd+Z', () => {
  const h = setupViewerHarness();
  h.controller.open('deck-a', 0);

  const ctrlPlus = globalThis.document.dispatchKey({ key: '+', ctrlKey: true });
  const metaZ = globalThis.document.dispatchKey({ key: 'z', metaKey: true });

  assert.equal(ctrlPlus.defaultPrevented, false);
  assert.equal(metaZ.defaultPrevented, false);
  assert.equal(h.stageEl.classList.contains('is-zoomed'), false);
});

test('getSlideTransitionClass returns directional 3D flip classes and solemn quiet fade', () => {
  assert.equal(getSlideTransitionClass(1, false), 'slide-flip-next');
  assert.equal(getSlideTransitionClass(-1, false), 'slide-flip-prev');
  assert.equal(getSlideTransitionClass(0, false), 'slide-fade-in');
  assert.equal(getSlideTransitionClass(1, true), 'slide-fade-solemn');
  assert.equal(getSlideTransitionClass(-1, true), 'slide-fade-solemn');
});
