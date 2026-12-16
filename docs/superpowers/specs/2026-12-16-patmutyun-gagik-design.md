# PatmutyunGagik — Design Specification

**Date:** 2026-12-16  
**Author:** Ղամբարյան Գագիկ (2-րդ կուրս, 54-2 խումբ)  
**Recipient:** Հարգելի ընկեր Մանուկյան (Հայոց պատմության ուսուցչուհի)  
**Repository & Pages Target:** `wazafab/PatmutyunGagik` → `https://wazafab.github.io/PatmutyunGagik/`

---

## 1. Intent & Why

Create a heartfelt, memorable, mobile-first Armenian-language end-of-year web showcase presenting all of Gagik's historical presentations and essay from the academic year to his History teacher, **ընկեր Մանուկյան**. She will primarily open the site on her smartphone, so every presentation must load fast, swipe smoothly with touch gestures, and feel like a thoughtful handmade gift combining Armenian cultural beauty with lighthearted, harmless cat memes.

## 2. Goals, Non-Goals & Anti-Goals

**Goals:**
- Present all **9 selected Armenian historical works** (chronological from Tigranes the Great to the Third Republic; `The Vanishing Aral Sea` and `Tuff and Thames` explicitly excluded), totaling **96 slides/pages**.
- Provide an instant, mobile-friendly full-screen **swipeable slide viewer** backed by pre-rendered WebP slide images, plus lightweight downloadable PDFs for every work.
- Write all UI copy, greetings, annotations, jokes, and the closing thank-you letter in natural, warm, pure literary Armenian (respecting Armenian typography and punctuation `։`, `՝`, `«»`).
- Feature the user's uploaded **Thinking Cat** image alongside 5 cohesive, harmless cat-meme visuals and delightful interactive effects (floating ambient manuscript motes, interactive cat-petting / meme-quote button, celebratory end-of-year confetti).
- Treat the Armenian Genocide referat (`Հայոց ցեղասպանություն`) with complete solemnity and dignity — visually separated in its own memorial band, with zero cat imagery or jokes nearby.
- Deploy cleanly to GitHub repository `PatmutyunGagik` with GitHub Pages enabled.

**Non-Goals:**
- No backend server, user accounts, database, or build-time JS framework (React/Next/Vite).
- No raw 24 MB PDF `<iframe>` embeds that break or stall on mobile Safari/Chrome.
- No hardcoded calendar year that could disagree with the school term.

**Anti-Goals (what would make this fail even if it works technically):**
- Generic AI template chrome (ALL-CAPS tracked eyebrows, terracotta-on-cream SaaS cards, `→` on every button, broken Armenian fallback fonts).
- Any cat sticker, joke, or playful animation touching the Armenian Genocide referat.
- Unreadable tiny A4 text on phone screens (the viewer must support portrait scaling and zoom for the 6-page A4 referat).
- Slow initial load or broken image paths on GitHub Pages subpath (`/PatmutyunGagik/`).

## 3. Approaches Considered

1. **Static HTML/CSS/JS + pre-rendered WebP slide decks + compact PDFs (Selected)**
   - *Trade-offs:* Requires a one-time local Python build script to render all 10 sources into WebP slides and compact downloadable PDFs. Zero runtime framework overhead, relative URLs work cleanly on GitHub Pages subpaths, instant mobile swiping, and total site size stays light (~25–40 MB vs ~155 MB raw).
2. **Static HTML with native `<iframe src="*.pdf">` embeds**
   - *Rejected:* Mobile Safari/Chrome often render only page 1 or force downloads on 15–24 MB PDFs, ruining the teacher's mobile experience.
3. **React/Vite SPA deployed via GitHub Actions**
   - *Rejected:* Unnecessary build toolchain complexity for a single-page portfolio gift; adds maintenance risk on GitHub Pages routing and assets.

## 4. Visual Direction & Design Tokens (Two-Pass Reviewed)

Grounded in **Matenadaran illuminated manuscripts (`Մանրանկարչություն`)** paired with **cozy warm scrapbook moments**:

- **Palette:**
  - `--bg-parchment: #FAF6EE` (warm sunlit ivory paper)
  - `--surface-card: #FFFFFF` (crisp slide presentation sheets with tinted lapis elevation `rgba(27, 58, 107, 0.09)`)
  - `--surface-apricot: #F6E6D0` (warm apricot `ծիրանագույն` band for the playful cat corner)
  - `--accent-lapis: #1B3A6B` (Matenadaran ultramarine blue for headings, timeline anchors, solemn memorial frame)
  - `--accent-pomegranate: #9E2A3B` (Vordan Karmir crimson for primary actions, active filters, festive accents)
  - `--accent-gold: #C6923A` (illuminated gold for SVG Armenian geometric ornaments, borders, period highlights)
  - `--ink: #1D2230` (deep legible ink)
- **Typography:** `Noto Serif Armenian` (display titles, quotes, closing letter) + `Noto Sans Armenian` (body copy, controls, badges) loaded via Google Fonts with system Armenian fallbacks.
- **Self-Critique Adjustments Made:** Avoided generic `#F4F1EA` + `#D97757` terracotta defaults, avoided ALL-CAPS tracked labels and repeated `A · B · C` dots, varied section rhythms (hero manuscript cover → lapis stats ribbon → apricot cat scrapbook → chronological archive + separate solemn memorial band → full-screen cinema viewer → closing thank-you card), and respected `prefers-reduced-motion`.

## 5. Content Inventory (9 Works, 96 Slides/Pages)

| # | Slug | Era | Period | Aspect | Pages | Armenian Title |
|---|---|---|---|---|---|---|
| 1 | `01-tigran-mets` | `ancient` | մ.թ.ա. 95–55 թթ. | landscape | 10 | Տիգրան Մեծ. Կայսրության ճարտարապետությունը |
| 2 | `02-petakanutyan-anatomia` | `ancient` | մ.թ.ա. I – մ.թ. I դ. | landscape | 10 | Պետականության անատոմիան |
| 3 | `03-arshakuniner-hastatum` | `ancient` | I դար | landscape | 9 | Պետականության վերականգնումը. Արշակունիների թագավորության հաստատումը |
| 4 | `04-arshakuniner-hamakarg` | `ancient` | I–V դարեր | landscape | 9 | Արշակունյաց համակարգը. Իշխանություն, ազնվականություն և գոյատևում |
| 5 | `05-petakanutyan-ankum` | `ancient` | V դար և հետո | landscape | 14 | Հայկական պետականության անկումը |
| 6 | `06-azatagrakan-sharjumner` | `early-modern` | XVII–XVIII դարեր | landscape | 14 | Հայկական ազատագրական շարժումները 17–18-րդ դարերում |
| 7 | `07-hayoc-ceghaspanutyun` | `modern` (`solemn: true`) | 1915 թ. | portrait | 6 | Հայոց ցեղասպանություն (Ռեֆերատ) |
| 8 | `08-hayastan-1920-1991` | `modern` | 1920–1991 թթ. | landscape | 14 | Հայաստանի խորհրդայնացումը, պետականության վերափոխումը և ազգային ինքնագիտակցությունը |
| 9 | `09-errord-hanrapetutyun` | `modern` | 1995–2017 թթ. | landscape | 10 | Հայաստանի երրորդ հանրապետություն (1995–2017 թթ.) |

## 6. Constraints & Deployment

- All asset URLs must be **relative** (`assets/...`, `css/...`, `js/...`) so the site works identically on `http://localhost` and `https://wazafab.github.io/PatmutyunGagik/`.
- Individual files in Git must stay well below GitHub's 50 MB warning threshold (target `< 8 MB` per compact PDF, `< 220 KB` per WebP slide).
- SSH push is authenticated as GitHub user `wazafab`; repository creation and GitHub Pages enablement happen at the final step.
