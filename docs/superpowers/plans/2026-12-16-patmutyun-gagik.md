# PatmutyunGagik Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and publish a mobile-first, Armenian-language end-of-year presentation showcase website for History teacher **ընկեր Մանուկյան** from **Ղամբարյան Գագիկ (2-րդ կուրս, 54-2)** with WebP swipe viewing, compact PDF downloads, cute cat memes, visual effects, and GitHub Pages deployment at `wazafab/PatmutyunGagik`.

**Architecture:** A local Python asset pipeline converts the 9 approved Armenian PDF sources (excluding both the Aral Sea and Tuff & Thames decks) into crisp WebP slides, cover thumbnails, compact downloadable PDFs, and a generated `js/presentations-data.js` manifest. The static frontend (`index.html`, `css/styles.css`, `js/viewer.js`, `js/effects.js`, `js/app.js`) loads zero external JS frameworks, renders the chronological gallery plus a separate solemn memorial band for the Genocide referat, powers a touch-swipe & zoomable full-screen viewer, and runs automated Node/Python integrity checks plus live mobile/desktop browser verification before pushing to GitHub Pages.

**Architecture Diagram:**

```mermaid
graph TD
    subgraph "Build-Time Media Pipeline (Python)"
        SRC["~/Downloads (9 Armenian PDFs)"] --> CONV["scripts/build_assets.py"]
        CONV --> WEBP["assets/slides/<slug>/slide-NN.webp"]
        CONV --> PDFS["assets/pdfs/<slug>.pdf"]
        CONV --> DATA["js/presentations-data.js"]
    end

    subgraph "Cat Visuals & Copy"
        UPLOAD["Uploaded Thinking Cat PNG"] --> CATS["assets/cats/*.webp"]
        GEN["Generated Cohesive Cat Memes (5)"] --> CATS
        CATDATA["js/cats-data.js"] --> APP
    end

    subgraph "Static GitHub Pages Frontend"
        INDEX["index.html"] --> CSS["css/styles.css"]
        INDEX --> DATA
        INDEX --> CATDATA
        INDEX --> VIEWER["js/viewer.js"]
        INDEX --> EFFECTS["js/effects.js"]
        INDEX --> APP["js/app.js"]
        DATA --> APP
        APP --> VIEWER
        APP --> EFFECTS
    end
```

**Tech Stack:** Python 3 (`pdftoppm`, `libreoffice`, `Pillow`), Vanilla HTML5 / CSS3 / ES6 Modules (zero build step), Node.js built-in test runner (`node --test`), `image-generator` for 5 bespoke cat stickers, Git + GitHub Pages.

**Spec:** [2026-12-16-patmutyun-gagik-design.md](file:///run/media/Roku/254f9718-84d5-4a62-aa64-5601fe0eacf9/Documents/Patm/docs/superpowers/specs/2026-12-16-patmutyun-gagik-design.md)

## Global Constraints

- Recipient name everywhere in Armenian copy: `ընկեր Մանուկյան` (`Հարգելի ընկեր Մանուկյան` / `Սիրելի ընկեր Մանուկյան`).
- Author attribution: `Ղամբարյան Գագիկ`, `2-րդ կուրս`, `54-2 խումբ` (no hardcoded academic calendar year).
- Exactly 9 Armenian works totaling 96 slides/pages; `The Vanishing Aral Sea (1).pdf` and `Tuff and Thames.pptx` MUST NOT appear anywhere in assets, data, or DOM.
- `07-hayoc-ceghaspanutyun` MUST have `solemn: true`, `aspect: "portrait"`, render in its own solemn memorial section, and NEVER contain or sit adjacent to cat images, memes, or festive emojis/animations.
- All asset URLs MUST be relative (`assets/...`, `css/...`, `js/...`) — zero leading `/` paths so GitHub Pages subpath `/PatmutyunGagik/` never 404s.
- Every file committed to Git MUST be `< 25 MB` (target compact PDFs `< 8 MB`, WebP slides `< 250 KB`).
- Pure literary Armenian copy throughout UI, annotations, memes, and closing letter (proper Armenian punctuation `։`, `՝`, `«»`, zero untranslated UI strings).
- Respect `@media (prefers-reduced-motion: reduce)` on all ambient particles, animations, and confetti.
- Fonts: `Noto Serif Armenian` + `Noto Sans Armenian` (Google Fonts with graceful Armenian system fallbacks).

## Review Focus

- **Swipe vs. vertical scroll conflict on phones:** Diagonal or slight horizontal movement while scrolling vertically in the viewer (or when zoomed in on portrait A4 pages) must not accidentally flip slides or lock scrolling.
- **GitHub Pages subpath broken links:** Any absolute path like `/assets/...` works on `localhost:8000` but 404s on `https://wazafab.github.io/PatmutyunGagik/` — automated tests must reject leading-slash local paths across HTML, CSS, and JS.
- **Portrait A4 legibility (`07-hayoc-ceghaspanutyun`):** Portrait referat pages must render at high enough resolution (min 1240px width) and support toggleable 2x zoom + pan/scroll inside the viewer without clipping top/bottom lines on 375×667 phones.
- **Rapid tap / keyboard boundary overflow:** Spamming Next/Prev or swiping at slide 1 / last slide or opening/closing modal rapidly must clamp indices cleanly, preserve body scroll lock/unlock, and never leak stale keyboard listeners.
- **Solemn separation under era filtering:** Selecting `Բոլորը` or `Նորագույն շրջան` must show the Genocide referat strictly inside the solemn memorial band (never duplicated in the playful grid), while selecting `Հին շրջան` or `Նոր շրջան` hides the solemn band cleanly without orphan headers.

---

### Task 1: Asset Conversion Pipeline & Generated Data Manifest

**Files:**
- Create: `scripts/build_assets.py`
- Create: `tests/test_assets.py`
- Generated: `assets/slides/<slug>/slide-01.webp` … `slide-NN.webp`, `assets/slides/<slug>/thumb.webp`, `assets/pdfs/<slug>.pdf`, `js/presentations-data.js`

**Interfaces:**
- Consumes: 9 Armenian PDF source files in `~/Downloads` defined in spec Section 5 (`The Vanishing Aral Sea (1).pdf` and `Tuff and Thames.pptx` excluded).
- Produces:
  - `assets/slides/<slug>/slide-NN.webp` (1-indexed zero-padded 2 digits; 1600px wide for landscape decks, 1400px wide for portrait A4 referat, quality 82)
  - `assets/slides/<slug>/thumb.webp` (640px wide cover preview)
  - `assets/pdfs/<slug>.pdf` (original for `07-hayoc-ceghaspanutyun` at 178 KB; crisp JPEG-compressed PDFs `< 8 MB` for the 8 slide decks)
  - `js/presentations-data.js` exporting `window.PRESENTATIONS` (array of 9 objects with keys: `id`, `order`, `era`, `eraLabel`, `period`, `title`, `subtitle`, `note`, `aspect`, `solemn`, `slideCount`, `thumb`, `pdf`, `slides`)

- [ ] **Step 1: Write the failing asset integrity test in `tests/test_assets.py`**

Create `tests/test_assets.py` verifying:
- `js/presentations-data.js` exists and parses into exactly 9 entries totaling `96` slides.
- No entry title, id, or path mentions `aral`, `арал`, `tuff`, or `thames` (case-insensitive).
- Every `thumb`, `pdf`, and `slides[i]` path is relative (does not start with `/`), exists on disk, and has size > 0 bytes.
- Every file under `assets/pdfs/` is `< 10 MB` and every WebP under `assets/slides/` is `< 450 KB`.
- `07-hayoc-ceghaspanutyun` has `solemn is True`, `aspect == "portrait"`, `slideCount == 6`, and slide 1 width >= 1240px.

- [ ] **Step 2: Run test to verify it fails**

Run: `python3 -m unittest tests/test_assets.py -v`  
Expected: FAIL (missing `js/presentations-data.js` and assets)

- [ ] **Step 3: Implement `scripts/build_assets.py` and run it**

Implement `build_all(downloads_dir: Path, project_root: Path) -> list[dict]` in `scripts/build_assets.py`:
- Renders each PDF's pages via `pdftoppm -png` (`-scale-to-x 1600` for landscape, `-scale-to-x 1400` for portrait A4), converts to WebP (`quality=82, method=4`) with Pillow, and creates `thumb.webp` (`width=640`).
- Copies `Հայոց_ցեղասպանություն_Ռեֆերատ_3.pdf` verbatim to `assets/pdfs/07-hayoc-ceghaspanutyun.pdf`, and builds compact high-clarity downloadable PDFs (from 1600px JPEG-compressed pages via Pillow `save_all=True`) for the 8 slide decks so each stays `< 8 MB`.
- Writes `js/presentations-data.js` assigning `window.PRESENTATIONS = [...]` with pure literary Armenian metadata matching Spec Section 5.

Run: `python3 scripts/build_assets.py`

- [ ] **Step 4: Run test to verify it passes**

Run: `python3 -m unittest tests/test_assets.py -v`  
Expected: PASS (all checks green, 9 decks / 96 slides verified)

- [ ] **Step 5: Commit**

```bash
git add docs/superpowers/ scripts/build_assets.py tests/test_assets.py assets/slides/ assets/pdfs/ js/presentations-data.js
git commit -m "feat: add asset pipeline and converted presentation decks"
```

---

### Task 2: Cat Meme Visuals & Armenian Copy Data (`js/cats-data.js`)

**Files:**
- Create: `assets/cats/thinking-cat.webp` (converted from user's uploaded PNG)
- Create: `assets/cats/king-tigran-cat.webp`, `assets/cats/late-night-slides-cat.webp`, `assets/cats/timeline-shock-cat.webp`, `assets/cats/ten-grade-cat.webp`, `assets/cats/thank-you-flowers-cat.webp` (5 cohesive expressive cat meme images via `image-generator`, converted to crisp WebP)
- Create: `js/cats-data.js`
- Create: `tests/test_cats.py`

**Interfaces:**
- Produces:
  - 6 WebP images under `assets/cats/` (all `< 300 KB`, relative paths)
  - `js/cats-data.js` defining:
    - `window.CAT_MEMES`: array of 6 objects `{ id, image, alt, caption, tag }` in natural, harmless Armenian student/history humor
    - `window.CAT_FORTUNES`: array of 10 lighthearted, teacher-friendly Armenian pet-the-cat messages (zero insensitive topics, zero reference to Genocide)
    - `window.TEACHER_LETTER`: `{ greeting, paragraphs: string[], signatureName, signatureMeta, flowerCatImage }`

- [ ] **Step 1: Write the failing test in `tests/test_cats.py`**

Verify `js/cats-data.js` loads cleanly, defines 6 `CAT_MEMES` (including `thinking-cat.webp`), >= 8 `CAT_FORTUNES`, and `TEACHER_LETTER` containing `ընկեր Մանուկյան`, `Ղամբարյան Գագիկ`, `54-2`, and `2-րդ կուրս`; verify all referenced `assets/cats/*.webp` paths are relative and exist; verify zero cat/meme strings mention genocide (`ցեղասպանություն` / `եղեռն`).

- [ ] **Step 2: Run test to verify it fails**

Run: `python3 -m unittest tests/test_cats.py -v`  
Expected: FAIL

- [ ] **Step 3: Copy & optimize user's Thinking Cat + generate 5 matching cat visuals + write `js/cats-data.js`**

- Convert `/home/Roku/.gemini/antigravity/brain/892ae066-99f5-4fdc-89b8-b12cc81c528c/.user_uploaded/media_1797437799925_04f8262b.png` → `assets/cats/thinking-cat.webp`.
- Invoke `image-generator` for 5 expressive, adorable, clean-background studio cat photos matching the playful meme vibe (no embedded text so Armenian captions stay razor-sharp in HTML!):
  1. `king-tigran-cat`: cute dignified tabby cat wearing a tiny golden Armenian royal crown, clean warm studio backdrop
  2. `late-night-slides-cat`: adorable sleepy fluffy cat with tiny round glasses sitting beside a glowing laptop and stack of history books at night, warm cozy lamp light
  3. `timeline-shock-cat`: hilarious wide-eyed surprised ginger cat staring in awe at an unrolled antique scroll/map, clean bright studio backdrop
  4. `ten-grade-cat`: super happy smiling proud cat raising a paw cheerfully with tiny sparkles, clean warm backdrop
  5. `thank-you-flowers-cat`: sweet polite British shorthair cat holding a small bouquet of Armenian apricot-orange and pomegranate-red wildflowers, soft sunlit backdrop
- Optimize all 5 generated PNGs into crisp `640px` WebP files in `assets/cats/`.
- Write `js/cats-data.js` with pure literary, warm, funny Armenian captions and closing letter to **ընկեր Մանուկյան**.

- [ ] **Step 4: Run test to verify it passes**

Run: `python3 -m unittest tests/test_cats.py -v`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add assets/cats/ js/cats-data.js tests/test_cats.py
git commit -m "feat: add cat meme visuals and Armenian copy data"
```

---

### Task 3: Pure Logic & Viewer State Module (`js/viewer.js`, `js/effects.js`) with Unit Tests

**Files:**
- Create: `js/viewer.js`
- Create: `js/effects.js`
- Create: `tests/viewer.test.mjs`

**Interfaces:**
- `js/viewer.js` attaches `window.SlideViewer` (and exports pure helpers for Node tests via UMD/dual export):
  - `clampSlideIndex(index: number, total: number): number`
  - `decideSwipeDirection(dx: number, dy: number, isZoomed: boolean, threshold?: number): -1 | 0 | 1` (returns `0` when zoomed in or when `|dy| * 1.2 >= |dx|`, solving vertical-scroll conflict)
  - `filterPresentations(list: Presentation[], era: string): { regular: Presentation[], solemn: Presentation[] }` (keeps `solemn: true` strictly separated and hides solemn when era doesn't match)
  - `createViewerController(modalEl, presentations)` → `{ open(deckId, startIndex?), close(), goTo(index), next(), prev(), toggleZoom() }` with clean keyboard/touch listener lifecycle, body scroll lock, `current ± 1` image preloading, and portrait A4 zoom support.
- `js/effects.js` attaches `window.SiteEffects`:
  - `initHeroParticles(canvasEl)` (gentle golden manuscript motes; disabled when `prefers-reduced-motion: reduce`)
  - `burstConfetti(originEl)` (festive pomegranate/gold/lapis confetti burst; disabled when reduced motion is active)
  - `burstPawHearts(originEl)` (floating cute paw/heart animation on petting the cat)
  - `initScrollReveal()` (`IntersectionObserver` progressive reveal with immediate fallback)

- [ ] **Step 1: Write the failing unit tests in `tests/viewer.test.mjs`**

Test using Node's built-in `node:test` + `node:assert/strict`:
- `clampSlideIndex` clamps negative values to `0`, values >= `total` to `total - 1`, and handles `total <= 0`.
- `decideSwipeDirection` returns `1` on clear left swipe (`dx = -70, dy = 10, isZoomed = false`), `-1` on right swipe (`dx = 70, dy = -8, isZoomed = false`), `0` on vertical/diagonal scroll (`dx = -50, dy = 55, isZoomed = false`), and `0` whenever `isZoomed === true`.
- `filterPresentations` separates `solemn: true` out of `regular` under `'all'` and `'modern'`, and returns empty `solemn` under `'ancient'`, `'early-modern'`, and `'bonus'`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/viewer.test.mjs`  
Expected: FAIL (module not found)

- [ ] **Step 3: Implement `js/viewer.js` and `js/effects.js`**

Implement clean touch-gesture handling (`touchstart`/`touchmove`/`touchend`), tap-zone & button navigation, thumbnail strip auto-centering, 2x zoom toggle with scrollable container for portrait A4 pages, keyboard shortcuts (`ArrowLeft`, `ArrowRight`, `Escape`, `+`/`z`), and lightweight canvas particles + confetti honoring `prefers-reduced-motion`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/viewer.test.mjs`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add js/viewer.js js/effects.js tests/viewer.test.mjs
git commit -m "feat: implement swipe slide viewer and motion effects with unit tests"
```

---

### Task 4: Full Responsive Website (`index.html`, `css/styles.css`, `js/app.js`) & Static Hygiene Check

**Files:**
- Create: `index.html`
- Create: `css/styles.css`
- Create: `js/app.js`
- Create: `.nojekyll`
- Create: `tests/test_site_hygiene.py`

**Interfaces:**
- Consumes: `window.PRESENTATIONS`, `window.CAT_MEMES`, `window.CAT_FORTUNES`, `window.TEACHER_LETTER`, `window.SlideViewer`, `window.SiteEffects`.
- Produces: Complete responsive Armenian site following Spec Section 4 tokens & typography:
  - Illuminated Manuscript Hero for **Հարգելի ընկեր Մանուկյան** with Armenian geometric SVG corners, ambient golden particles, author badge (**Ղամբարյան Գագիկ · 2-րդ կուրս · 54-2**), peeking Thinking Cat sticker, and CTA to jump to presentations.
  - Lapis Year-in-Numbers Ribbon (`9` աշխատանք, `96` սլայդ և էջ, `2000+` տարի, `∞` շնորհակալություն).
  - Apricot Cat & Harmless Memes Scrapbook (`Կատվիկների պատմական անկյուն`) displaying all 6 cat meme cards + interactive **"Շոյել կատվիկին"** counter & random funny/warm Armenian quote bubble.
  - Chronological Works Archive (`Ուսումնական տարվա աշխատանքները`) with accessible era filter tabs (`Բոլորը`, `Հին շրջան`, `Նոր շրջան`, `Նորագույն շրջան`), 8 landscape deck cards with real slide-1 thumbnails & direct PDF download links, and a **strictly separated Solemn Memorial Band** for `Հայոց ցեղասպանություն` featuring a clean SVG forget-me-not (`անմոռուկ`) emblem and zero cat imagery.
  - Full-Screen Cinema Slide Viewer modal (`role="dialog"`, `aria-modal="true"`) with slide image, zoom toggle, prev/next buttons, slide counter, PDF download link, and thumbnail scrubber strip.
  - Closing Thank-You Letter section (`Շնորհակալական խոսք`) with pure literary Armenian prose, flower-bouquet cat illustration, and festive **"Տոնել տարվա ավարտը"** confetti button.

- [ ] **Step 1: Write the failing static hygiene test in `tests/test_site_hygiene.py`**

Verify:
- `index.html`, `css/styles.css`, `js/app.js`, and `.nojekyll` exist.
- `index.html` has `<html lang="hy">`, Google Fonts links for `Noto Serif Armenian` and `Noto Sans Armenian`, and viewport meta tag.
- Zero leading-slash local asset links (`src="/`, `href="/`, `url(/`) across `index.html`, `css/styles.css`, and `js/*.js`.
- `index.html` contains `ընկեր Մանուկյան` and `Ղամբարյան Գագիկ`, and does NOT mention `Aral` / `Арал`.
- `css/styles.css` includes `prefers-reduced-motion`.

- [ ] **Step 2: Run test to verify it fails**

Run: `python3 -m unittest tests/test_site_hygiene.py -v`  
Expected: FAIL

- [ ] **Step 3: Build `index.html`, `css/styles.css`, `js/app.js`, and `.nojekyll`**

Implement all sections, responsive layouts (`375px` mobile → `768px` tablet → `1280px+` desktop), tactile visual polish, keyboard focus rings, and interactive bindings.

- [ ] **Step 4: Run full automated test suite**

Run: `python3 -m unittest discover -s tests -v && node --test tests/viewer.test.mjs`  
Expected: ALL PASS

- [ ] **Step 5: Commit**

```bash
git add index.html css/styles.css js/app.js .nojekyll tests/test_site_hygiene.py
git commit -m "feat: build Armenian end-of-year showcase site for teacher"
```

---

### Task 5: Live Browser Verification (Desktop 1280px + Mobile 375px)

**Files:**
- Artifacts only (screenshots saved to artifact directory for visual review; any UI polish fixes committed cleanly)

- [ ] **Step 1: Start a local static HTTP server (`python3 -m http.server 8765`) as a daemon**
- [ ] **Step 2: Delegate live visual & interactive verification to the `browser` subagent**
  - Inspect Desktop (`1280×800`) and Mobile (`375×812`) viewports.
  - Check zero console errors and zero 404 network failures.
  - Verify Armenian fonts render cleanly with zero clipping or horizontal overflow.
  - Test interactive flows: pet-the-cat button, era filter tabs (confirming Genocide solemn separation), opening a landscape deck + swiping/next slides, opening the portrait Genocide referat + toggling zoom, and clicking the closing confetti celebration button.
  - Capture screenshots for review.
- [ ] **Step 3: Fix any visual or layout defects discovered, re-verify, and commit**
- [ ] **Step 4: Stop the local HTTP server**

---

### Task 6: Publish to GitHub `wazafab/PatmutyunGagik` & Enable GitHub Pages

**Files:**
- Modify: none (Git remote & Pages config)

- [ ] **Step 1: Verify repo cleanliness & file size compliance (`git status`, check max tracked file size < 25 MB)**
- [ ] **Step 2: Create `wazafab/PatmutyunGagik` public repository on GitHub (via browser if authenticated, or guide user in one click) and push `main` via SSH (`git@github.com:wazafab/PatmutyunGagik.git`)**
- [ ] **Step 3: Enable GitHub Pages from `main` branch `/ (root)` and confirm live URL `https://wazafab.github.io/PatmutyunGagik/` responds HTTP 200**
- [ ] **Step 4: Share live link, QR-ready URL, and summary with user**
