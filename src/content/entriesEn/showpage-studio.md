---
title: Showpage Studio / Showcase-page pipeline
description: Turning hand-written showcase sites into a pipeline you can edit, validate and generate in bulk.
label: Product system · PWA / Mini program
---

## About the project

These pages all look alike: a full-bleed brand hero, category entries, a dated product feed, a product modal gallery, a saved list, WhatsApp / WeChat enquiries, a multilingual UI. High-end fashion catalogues, boutique buyers, reseller showrooms — the same template repainted.

Writing one by hand is fast. By the fifth, the repetition shows: one product edit touches three files, a theme change means a global search, and every release is verified by eye.

So the project is two halves: a hand-written **reference implementation** that pins down the layout and interactions, then a **pipeline** built from it — content lives in `manifest.json`, the admin edits it, the generator emits a static site, and humans only make judgements.

## Two repositories

**`showpage-demo1` — the reference implementation (pure static)**

A showcase site inspired by high-end fashion catalogues: plain HTML / CSS / JavaScript, no build step, no dependencies — `python3 -m http.server` is enough. It does everything the pipeline must eventually reproduce:

- Home page with brand hero, marquee, editorial category cards, New Arrivals rail and customer testimonials;
- Product feed: date timeline with multi-image mosaic cards, filters for all / new / video / image, three layout modes;
- Product modal: image gallery with video, thumbnails, keyboard and swipe navigation, image download, related items;
- Live search across name, collection, product code and category (`13045`, `Prada`, `bag` all hit);
- Saved list persisted to localStorage, one tap to compose a WhatsApp enquiry;
- 19 languages covering UI, categories, testimonials, product copy and specs, with automatic RTL for Arabic;
- Responsive from 320px phones to 1920px desktops, deep links like `#p03` that open a product directly.

No backend, cart, payment or login — that is what a "browse and enquire" catalogue should be. Deployed on Vercel.

**`showpage-app` — the pipeline (pnpm + turbo monorepo)**

Turns those pages into something manageable, validatable and generatable:

| Package | Responsibility |
| --- | --- |
| `apps/admin` | Taro 4 + React 18 admin app: one codebase for H5 / PWA and the WeChat mini program — login, overview, product list and editor, media library, site settings, native preview, update check |
| `packages/shared` | Domain model + zod validation + completeness metrics + demo data + repository interface — the single source of truth |
| `packages/api-client` | Mock / http transports behind one interface; switching is one env var, pages never notice |
| `packages/generator` | `renderSite(manifest)` → a static site (HTML / CSS / vanilla JS) that opens from `file://` |
| `apps/api` | Real backend: Hono + JWT, JSON file DB, collection repository, image processing, workflows |
| `server/mock` | Zero-dependency mock server sharing the exact same contract as the real API |
| `agent/showpage-producer` | A purpose-built agent for producing showcase pages: intake → brief → write the manifest, while the CLI validates, renders, lands assets and writes `report.md` |

## One content chain

```
Admin (PWA / mini program)     agent (showpage-producer)
   │ edit products / media / theme    │ intake → brief → write manifest
   ▼                                  ▼
manifest.json ──────────────────► generator
   ▲ (single source of truth)         │ render + validate + fetch assets
   │                                  ▼
local storage / backend API      dist/ static site (index.html + assets + media)
```

One publish: edit content → every write returns a fresh full site → re-validate → publish only once validation errors are zero → export the manifest (drafts filtered out, unreferenced media trimmed) → render to a static site → ship to Vercel or any object storage.

## Key trade-offs

- **A full snapshot, not scattered resource tables.** A showcase has a few hundred products; one `ShowcaseSite` snapshot makes the generator, preview and undo trivial. The price is that concurrent writes overwrite each other — `revision` only warns about the conflict, it never merges.
- **Static output instead of React SSR.** A showcase page must survive anywhere, including a double-click on `file://`. The price is that the generator's CSS / JS are strings, which is worse to edit than components.
- **Share the manifest, not the components.** The admin is native and the generated page is HTML — too different in shape; sharing the data model is enough. Preview is an approximation, not pixel-perfect.
- **No UI library in the admin.** Bundle size, mini-program styling limits and visual consistency made hand-written styles cheaper.
- **The model may not write HTML, the CLI may not invent content.** Judgement lives in the hand-written `AGENT.md` and prompts; facts live in `produce.mjs` (seed / validate / build, exit codes plus `report.md`). Their seam is `manifest.json`.

## Current state

The MVP works end to end: the reference site is publicly live, the admin can edit content and publish, the generator turns a manifest into a deployable static site, and the agent can take a pile of photos and selling points and produce a showcase page that is ready to ship. Next: run a real client's material through the whole chain, then add deployment and multi-site management.
