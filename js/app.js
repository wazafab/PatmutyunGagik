import { createViewerController, filterPresentations } from './viewer.js';
import {
  burstConfetti,
  burstPawHearts,
  burstSlideSparkle,
  initHeroParticles,
  initPeekerCats,
  initScrollReveal,
  initTapSparkles,
} from './effects.js';

const PET_STORAGE_KEY = 'patmutyun_gagik_cat_pets_v1';

function createForgetMeNotSvg() {
  return `
    <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true">
      <g fill="none" stroke="currentColor" stroke-width="1.6">
        <circle cx="16" cy="8.5" r="4.2"/>
        <circle cx="23.1" cy="13.7" r="4.2"/>
        <circle cx="20.4" cy="22.1" r="4.2"/>
        <circle cx="11.6" cy="22.1" r="4.2"/>
        <circle cx="8.9" cy="13.7" r="4.2"/>
      </g>
      <circle cx="16" cy="16" r="3.4" fill="currentColor"/>
    </svg>
  `;
}

function renderCatSection(memes, fortunes) {
  const grid = document.getElementById('cat-memes-grid');
  const quoteEl = document.getElementById('cat-fortune-text');
  const petBtn = document.getElementById('pet-cat-btn');
  const counterEl = document.getElementById('pet-counter');

  if (grid && Array.isArray(memes)) {
    grid.innerHTML = '';
    const frag = document.createDocumentFragment();
    for (const meme of memes) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'cat-card';
      card.setAttribute('aria-expanded', 'false');
      card.setAttribute('data-reveal', '');

      const wrap = document.createElement('div');
      wrap.className = 'cat-photo-wrap';

      const img = document.createElement('img');
      img.src = meme.image;
      img.alt = meme.alt;
      img.width = 480;
      img.height = 480;
      img.loading = 'lazy';
      img.decoding = 'async';

      const tag = document.createElement('span');
      tag.className = 'cat-tag';
      tag.textContent = meme.tag;

      const secretBadge = document.createElement('span');
      secretBadge.className = 'cat-secret-pill';
      secretBadge.setAttribute('aria-hidden', 'true');
      secretBadge.textContent = '✨';

      wrap.append(img, tag, secretBadge);

      const caption = document.createElement('p');
      caption.className = 'cat-caption';
      caption.textContent = meme.caption;

      const secretNote = document.createElement('p');
      secretNote.className = 'cat-secret-note';
      secretNote.textContent = meme.backText || '54-2-ի կատվիկը ժպտում է Ձեզ։';
      secretNote.hidden = true;

      card.append(wrap, caption, secretNote);
      card.addEventListener('click', () => {
        const revealed = !card.classList.contains('is-revealed-secret');
        card.classList.toggle('is-revealed-secret', revealed);
        card.setAttribute('aria-expanded', String(revealed));
        secretNote.hidden = !revealed;
        secretBadge.textContent = revealed ? '🐾' : '✨';
        if (revealed) burstPawHearts(card);
      });

      frag.appendChild(card);
    }
    grid.appendChild(frag);
  }

  let pets = 0;
  try {
    pets = Number.parseInt(window.localStorage.getItem(PET_STORAGE_KEY) || '0', 10) || 0;
  } catch {
    pets = 0;
  }

  let fortuneIndex = 0;
  const safeFortunes = Array.isArray(fortunes) && fortunes.length ? fortunes : ['54-2-ի կատվիկը ժպտում է Ձեզ։'];

  if (quoteEl) quoteEl.textContent = safeFortunes[0];
  if (counterEl) counterEl.textContent = `Շոյվել է՝ ${pets} անգամ`;

  if (petBtn) {
    petBtn.addEventListener('click', () => {
      pets += 1;
      fortuneIndex = (fortuneIndex + 1) % safeFortunes.length;
      if (quoteEl) quoteEl.textContent = safeFortunes[fortuneIndex];
      if (counterEl) counterEl.textContent = `Շոյվել է՝ ${pets} անգամ`;
      try {
        window.localStorage.setItem(PET_STORAGE_KEY, String(pets));
      } catch {
        // Ignore private browsing storage limits
      }
      burstPawHearts(petBtn);
    });
  }
}

function buildRegularDeckCard(deck, openDeck) {
  const card = document.createElement('article');
  card.className = 'deck-card';

  const coverBtn = document.createElement('button');
  coverBtn.type = 'button';
  coverBtn.className = 'deck-cover-btn';
  coverBtn.setAttribute('aria-label', `Բացել «${deck.title}» շնորհանդեսը`);

  const img = document.createElement('img');
  img.src = deck.thumb;
  img.alt = deck.title;
  img.loading = 'lazy';
  img.decoding = 'async';

  const orderBadge = document.createElement('span');
  orderBadge.className = 'deck-order-badge';
  orderBadge.textContent = String(deck.order).padStart(2, '0');

  const countBadge = document.createElement('span');
  countBadge.className = 'deck-count-badge';
  countBadge.textContent = `${deck.slideCount} սլայդ`;

  coverBtn.append(img, orderBadge, countBadge);
  coverBtn.addEventListener('click', () => openDeck(deck.id, coverBtn));

  const body = document.createElement('div');
  body.className = 'deck-body';

  const period = document.createElement('div');
  period.className = 'deck-period';
  period.textContent = deck.period;

  const title = document.createElement('h3');
  title.className = 'deck-title';
  title.textContent = deck.title;

  const note = document.createElement('p');
  note.className = 'deck-note';
  note.textContent = deck.note;

  const actions = document.createElement('div');
  actions.className = 'deck-actions';

  const openBtn = document.createElement('button');
  openBtn.type = 'button';
  openBtn.className = 'btn btn-primary btn-open';
  openBtn.textContent = 'Դիտել սլայդները';
  openBtn.addEventListener('click', () => openDeck(deck.id, openBtn));

  const pdfLink = document.createElement('a');
  pdfLink.className = 'btn btn-secondary btn-pdf';
  pdfLink.href = deck.pdf;
  pdfLink.setAttribute('download', `${deck.id}.pdf`);
  pdfLink.textContent = 'PDF';
  pdfLink.setAttribute('aria-label', `Ներբեռնել «${deck.title}» PDF տարբերակը`);

  actions.append(openBtn, pdfLink);
  body.append(period, title, note, actions);
  card.append(coverBtn, body);

  return card;
}

function buildSolemnCard(deck, openDeck) {
  const card = document.createElement('article');
  card.className = 'solemn-card';

  const thumbBtn = document.createElement('button');
  thumbBtn.type = 'button';
  thumbBtn.className = 'solemn-thumb-btn';
  thumbBtn.setAttribute('aria-label', `Կարդալ «${deck.title}» ռեֆերատը`);

  const img = document.createElement('img');
  img.src = deck.thumb;
  img.alt = `${deck.title} — ռեֆերատի առաջին էջը`;
  img.loading = 'lazy';
  img.decoding = 'async';
  thumbBtn.appendChild(img);
  thumbBtn.addEventListener('click', () => openDeck(deck.id, thumbBtn));

  const content = document.createElement('div');

  const header = document.createElement('div');
  header.className = 'solemn-header';
  header.innerHTML = createForgetMeNotSvg();
  const headerText = document.createElement('span');
  headerText.textContent = `Հիշողության էջ · ${deck.period}`;
  header.appendChild(headerText);

  const title = document.createElement('h3');
  title.className = 'solemn-title';
  title.textContent = deck.title;

  const subtitle = document.createElement('p');
  subtitle.className = 'solemn-subtitle';
  subtitle.textContent = deck.subtitle;

  const note = document.createElement('p');
  note.className = 'solemn-note';
  note.textContent = deck.note;

  const actions = document.createElement('div');
  actions.className = 'solemn-actions';

  const readBtn = document.createElement('button');
  readBtn.type = 'button';
  readBtn.className = 'btn btn-solemn-primary';
  readBtn.textContent = `Կարդալ ռեֆերատը (${deck.slideCount} էջ)`;
  readBtn.addEventListener('click', () => openDeck(deck.id, readBtn));

  const pdfLink = document.createElement('a');
  pdfLink.className = 'btn btn-solemn-secondary';
  pdfLink.href = deck.pdf;
  pdfLink.setAttribute('download', `${deck.id}.pdf`);
  pdfLink.textContent = 'Ներբեռնել PDF';

  actions.append(readBtn, pdfLink);
  content.append(header, title, subtitle, note, actions);
  card.append(thumbBtn, content);

  return card;
}

function renderWorks(presentations, era, openDeck) {
  const grid = document.getElementById('works-grid');
  const solemnBand = document.getElementById('solemn-band');
  if (!grid || !solemnBand) return;

  const { regular, solemn } = filterPresentations(presentations, era);

  grid.innerHTML = '';
  const regFrag = document.createDocumentFragment();
  for (const deck of regular) {
    regFrag.appendChild(buildRegularDeckCard(deck, openDeck));
  }
  grid.appendChild(regFrag);

  solemnBand.innerHTML = '';
  if (solemn.length > 0) {
    solemnBand.hidden = false;
    for (const item of solemn) {
      solemnBand.appendChild(buildSolemnCard(item, openDeck));
    }
  } else {
    solemnBand.hidden = true;
  }
}

function renderTeacherLetter(letter) {
  if (!letter) return;
  const greetingEl = document.getElementById('letter-heading');
  const proseEl = document.getElementById('letter-paragraphs');
  const signNameEl = document.getElementById('letter-sign-name');
  const signMetaEl = document.getElementById('letter-sign-meta');
  const catImgEl = document.getElementById('letter-cat-img');

  if (greetingEl) greetingEl.textContent = letter.greeting;
  if (proseEl && Array.isArray(letter.paragraphs)) {
    proseEl.innerHTML = '';
    for (const text of letter.paragraphs) {
      const p = document.createElement('p');
      p.textContent = text;
      proseEl.appendChild(p);
    }
  }
  if (signNameEl) signNameEl.textContent = letter.signatureName;
  if (signMetaEl) signMetaEl.textContent = letter.signatureMeta;
  if (catImgEl && letter.flowerCatImage) catImgEl.src = letter.flowerCatImage;
}

function init() {
  const presentations = Array.isArray(window.PRESENTATIONS) ? window.PRESENTATIONS : [];
  const memes = Array.isArray(window.CAT_MEMES) ? window.CAT_MEMES : [];
  const fortunes = Array.isArray(window.CAT_FORTUNES) ? window.CAT_FORTUNES : [];
  const quips = window.PEEKER_QUIPS || null;
  const letter = window.TEACHER_LETTER || null;

  const modalEl = document.getElementById('slide-viewer-modal');
  const viewer = modalEl
    ? createViewerController(modalEl, presentations, {
        onSlideFlip: (stageEl, dir) => burstSlideSparkle(stageEl, dir),
      })
    : null;
  const openDeck = (id, triggerEl) => {
    if (viewer) viewer.open(id, 0, triggerEl);
  };

  renderCatSection(memes, fortunes);
  renderWorks(presentations, 'all', openDeck);
  renderTeacherLetter(letter);

  // Era filter tabs
  const tabs = document.querySelectorAll('.era-tab');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const era = tab.dataset.era || 'all';
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderWorks(presentations, era, openDeck);
    });
  });

  // Side-peeking cats (automatically hidden while #solemn-band is visible)
  const peekerLayer = document.getElementById('peeker-layer');
  const solemnBand = document.getElementById('solemn-band');
  const peekers = initPeekerCats(peekerLayer, solemnBand, quips);

  // Closing 10/10 interactive teacher wax stamp + confetti celebration
  const celebrateBtn = document.getElementById('celebrate-btn');
  const celebrateToast = document.getElementById('celebrate-toast');
  const teacherStamp = document.getElementById('teacher-stamp');
  if (celebrateBtn) {
    celebrateBtn.addEventListener('click', () => {
      burstConfetti(celebrateBtn);
      if (teacherStamp) {
        teacherStamp.classList.remove('is-stamped');
        void teacherStamp.offsetWidth;
        teacherStamp.classList.add('is-stamped');
      }
      if (celebrateToast) {
        celebrateToast.hidden = false;
        celebrateToast.textContent =
          '10 / 10 կնիքը դրված է։ Շնորհակալ ենք ամբողջ 54-2-ի անունից, սիրելի ընկեր Մանուկյան։';
      }
      peekers.cheerPeekers();
    });
  }

  // Ambient hero particles, subtle tap sparkles, & scroll reveals
  const heroCanvas = document.getElementById('hero-particles');
  if (heroCanvas) initHeroParticles(heroCanvas);
  initTapSparkles();
  initScrollReveal();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
