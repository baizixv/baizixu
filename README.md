# Baizixu · Personal Lab

[中文](README.zh.md) · [English](README.md)

Built with Astro + TypeScript + Markdown Content Collections, this site is made to maintain essays, projects, tools and bookmarks over the long term.

> Engineering rules, directory responsibilities, module conventions and the verification flow live in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Local development

```bash
npm install
npm run dev
```

Then open the local address printed in the terminal. Common commands:

```bash
npm run check             # Astro type check
npm run check:structure   # fail if a source file exceeds 300 lines
npm run build             # structure check + type check + static build into dist/
npm run preview           # preview the build output
```

## Directory structure

- `src/content/entries/`: Chinese Markdown content for essays, journal entries, Zhihu picks, ideas, projects, tools, games and bookmarks. Add a file and it appears on the site.
- `src/content/entriesEn/`: English translations matching the Chinese entry ids; falls back to Chinese when a translation is missing.
- `src/i18n/`: dictionary entry (`ui.ts`; Chinese and English dictionaries live in `zh.ts` / `en.ts`) and path/translation helpers (`utils.ts`).
- `src/pages/`: routes for the homepage, article/project/game/idea lists, about page and detail pages; the English routes live in `src/pages/en/`.
- `src/components/sections/`: homepage stage panels (now, projects, games, media, tools, links, essays, journal, ideas, about).
- `src/components/shared/`: cross-page components (ambient backdrop, desktop side / mobile bottom dock, footer, closing CTA, contact dialog, writing/Zhihu section tabs).
- `src/components/pages/`: page components shared by the Chinese and English routes.
- `src/scripts/`: global interaction scripts (atmosphere/dialog, ambient fireflies, site search, PWA install).
- `src/scripts/pages/`: tool/game scripts bound to a specific page.
- `src/styles/global.css`: global style entry, importing CSS modules in order.
- `src/styles/modules/`: 01-30 hold structure (base, content areas, standalone tools, games, pages and legacy responsive rules), 31-50 hold the immersive theme (atmosphere, shell, stage, cards, inner pages, standalone games and tool workbench), and 51-57 hold responsive rules and journal/Zhihu styles; the numeric prefix is the import (cascade) order and every file stays under 300 lines.
- `src/data/themes.ts`: atmosphere config (id / name / description). All four moods share one layout and only swap the backdrop, glow and accent.
- `src/data/navigation.ts`: single source of truth for homepage panels and the side dock; register a panel here when adding one.
- `src/lib/`: browser utilities shared across features, e.g. defensive localStorage helpers.
- `scripts/check-file-limits.mjs`: source line-limit check run before the build.
- `public/assets/`: local logo, favicon, original atmosphere backdrops, homepage illustrations and project covers.
- `scripts/generate_assets.py`: regenerate the whole set of site graphics with Pillow.
- `scripts/generate_ambient.py`: generate the four original 1920×1200 night-forest backdrop images (requires Pillow + numpy from system Python).

Files for games and tools:

- `src/pages/games/`: game list, game detail pages and the self-hosted human benchmark.
- `src/pages/tools/`: the Tiny Tools collection, the tools directory and standalone tool pages.
- `src/scripts/pages/tiny-tools.ts`: timestamp, Base64, MD5, color and JSON tool logic for Tiny Tools.
- `src/data/benchmark.ts`: test configuration for the human benchmark.
- `src/scripts/pages/benchmark.ts`: state, page control and scoring for the human benchmark.
- `src/scripts/pages/benchmark/`: benchmark implementations grouped by memory, speed and logic.
- `src/data/about.ts`: author intro, progress and changelog data in one place.
- `src/content/config.ts`: frontmatter fields and validation in one place.

## Languages and themes

- **Languages**: Chinese is the default with no URL prefix; English lives under `/en/`. UI copy is exported from `src/i18n/ui.ts` (dictionaries live in `zh.ts` / `en.ts` and must keep the same keys); components read it with `useTranslations(locale)` and build paths with `localizePath()`. Content translations live in `src/content/entriesEn/` and fall back to Chinese when missing.
- **Immersive homepage**: a single-screen stage where the dock switches content panels. Panels are identified by `data-panel`, and URL hashes such as `/#projects` and `/#about` open them directly. Desktop uses a vertical rail on the left; at ≤900px it becomes a swipeable bottom dock with full-width content, inner-page headers scroll away, and the footer clears the dock. The switching logic is inlined in `HomePage.astro` so first paint and navigation do not depend on an async module. Inactive panels are `inert` and `aria-hidden`, and each panel keeps its own scroll position. With JavaScript disabled, tiny `noscript` CSS degrades the stage into a complete scrollable document.
- **Atmosphere themes**: configured in `src/data/themes.ts` with four night-forest moods: Nightfall, Moss, Tide and Ember. Module 31 defines the tokens and backdrops; every theme is driven by tokens on `html[data-skin]`. The palette menu in the top bar switches them online and remembers the choice in `localStorage.bai-skin`.
- **PWA install**: `public/manifest.webmanifest` and `public/sw.js` provide installability. The download button in the top bar is shown on both desktop and mobile (hidden only when already running as a standalone app): browsers that support `beforeinstallprompt` open the native install prompt, while browsers such as iOS Safari show platform-specific “Add to Home Screen” instructions. Inside in-app browsers such as WeChat, QQ and Weibo, the button opens an “Open in your default browser” guide with top-right menu steps, a copy-link action, and an Android `intent://` jump attempt (newer WeChat versions may block it; web pages cannot force the system browser to open).

## Graphics

Site graphics and atmosphere backdrops are generated by local Python/Pillow scripts, with no online image service:

```bash
python3 scripts/generate_assets.py
/usr/bin/python3 scripts/generate_ambient.py   # requires Pillow + numpy in system Python
```

Change colors or drawing logic in a script and re-run; output goes to `public/assets/`. `generate_ambient.py` uses fixed seeds, so repeated runs reproduce the same images.

## Human benchmark

`/games/human-benchmark/` is a local rewrite built independently from a public reference project and now includes 18 tests. Scores are stored only in the browser localStorage, with no backend.

Reference project: <https://gitee.com/aring1998/human-benchmark>

The reference project uses GNU GPL v3. This implementation uses independent code and does not copy files from it; if you keep adapting or distributing the reference code, follow its license.

## Page conventions

- External links on detail pages must appear in the intro area: after the title, lede and cover, before the body, so readers do not have to scroll to find them.
- Action buttons on the same detail page go into `.detail-actions`, with the on-site experience first and external links after; buttons share a height and stay top-aligned.
- External links need a clearly different visual style (color, underline or an external icon) and open in a new tab.
- The homepage projects section uses a uniform grid and does not give the first project an extra column span or larger width; on mobile it drops to a single column. Project cards stay as text-only cards — type, title, description and arrow — without cover images.
- Online tools use `kind: tool`, entering the “more tools” collection via `area: tiny` or a standalone entry via `area: standalone`; prefer an on-site `demoUrl` and keep them out of the project archive.
- Based on the tool categories at baizixv.com, but every tool is implemented independently here; currently time, encoding, color, QR code and finance tools. Processing is local in the browser by default, with no upload or storage of input.
- `kind: media` is used for library entries, distinguishing books, screen, music and games via `mediaType: book | screen | music | game`, and may add creator/director, year, rating, book word count, `color` for a visual theme and an external link; the homepage and `/library/` group entries by `mediaType` into category tabs, and each entry has a `/library/[slug]/` intro page for notes and images; `status` is only set when a reading or watching state is explicitly given, and entries without it appear under “Unmarked” in the library archive; book titles always use the Chinese title marks.
- `kind: journal` is a journal entry: Markdown body with optional `tag`, `minutes` and `color`; it appears in the homepage Journal panel, `/journal/` archive and `/journal/[slug]/` detail page (English at `/en/journal/`).
- `kind: zhihu` is a saved Zhihu answer: `url` points to the original answer, `author` is optional, and the body holds the recommendation note; entries appear in the Writing panel's Zhihu Column category and the `/articles/` archive, with detail pages at `/articles/zhihu/[slug]/` (English at `/en/articles/zhihu/[slug]/`); the old `/articles/zhihu/` archive redirects to `/articles/`.
- `kind: article` is used for essays; `category: published` marks pieces published on WeChat, Zhihu or Xiaohongshu and groups them under the “WeChat · Zhihu · Xiaohongshu” category (fixed after Zhihu Column, with an empty state when there are no entries); `tag` holds the publishing platform, and an optional `url` points to the original with a “Read the original” link on the detail page.
- Ogden 850 is an independently implemented English learning project; data lives in `public/data/ogden850.json` and progress and saved words stay in browser `localStorage`.

## Versioning

- The version has a single source: `version` in `package.json`. The About page reads it directly (`currentVersion`).
- Release history lives in `src/data/about.ts` under `releases`; each entry only has `{ version, date }` (newest first), and the About page lists versions and dates only.
- To release, run `npm run release -- patch|minor|major`; it bumps `package.json` and prepends the new release in sync. `npm run check:version` (already part of `npm run build`) validates consistency, ordering and dates.
- Version rules: new features, sections or entry points → `minor`; fixes, polish, copy and content updates → `patch`; full redesigns or breaking changes → `major`. Internal-only changes do not trigger a release.

## Deployment

- **Vercel**: import the repo, set Framework Preset to `Astro`, Build Command to `npm run build`, Output Directory to `dist`.
- **Alibaba Cloud CAP / Tencent Cloud Makers**: use a Node.js build environment, run `npm install && npm run build`, and publish the `dist` directory.
- Output is fully static; no backend service or database is required.

## Adding an article

Create a Markdown file in `src/content/entries/`, for example:

```md
---
kind: article
title: A new article
description: Summary shown in the homepage list.
date: 2025-03-20
minutes: 06 min
tag: Notes
color: blue
featured: false
---

Write the body here; the build generates a standalone detail page.
```

### Journal and Zhihu pick examples

```md
---
kind: journal
title: A journal entry
description: One-line summary.
date: 2026-12-30
minutes: 02 min
tag: Daily
color: yellow
---

Write the entry here.
```

```md
---
kind: zhihu
title: An answer worth rereading
description: Why it is worth reading.
date: 2026-12-30
tag: Probability
url: https://www.zhihu.com/question/.../answer/...
author: Author name (optional)
---

Longer recommendation notes go here.
```
