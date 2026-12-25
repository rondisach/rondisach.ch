# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Website of rondisach Pizza Catering (rondisach.ch), a static Astro site. The owner is not a professional developer and writes in (Swiss) German: code comments, commit messages and all site copy are German, using "ss" instead of "ß".

## Commands

```bash
npm install
npm run dev       # http://localhost:4321 (also: .claude/launch.json → "rondisach")
npm run build     # output in dist/
npm run preview
```

There are no tests and no linter. `npm run build` is the check: it fails on type errors in `.astro` frontmatter and on missing imports.

`node guide/build-guide.mjs` regenerates `guide/pizza-guide.html` (template for the PDF that oven renters receive; printed to PDF by hand, A4, no margins). It is not part of the site build.

## Deploy

Every push to `main` is built and published to GitHub Pages by `.github/workflows/deploy.yml` (`withastro/action`). Work happens on feature branches; merging to `main` means going live.

## Content model

Content is edited by non-developers through Pages CMS (app.pagescms.org), configured in `.pages.yml`. That file and the data files must stay in sync: if you add, rename or remove a field in `src/data/*.json` or in the album frontmatter, update the matching entry in `.pages.yml` too.

- `src/data/*.json`: all copy, prices, pizzas, FAQ, dates, banner, contact data and the Umami ID. Pages import these JSON files directly.
- `src/content/impressionen/*.md`: event photo albums (frontmatter only). They are loaded via `import.meta.glob` in `src/lib/albums.ts`, not through Astro content collections.
- `src/assets/uploads/`: CMS uploads. Data files store images as path strings (`/src/assets/uploads/x.webp`); `upload()` in `src/lib/images.ts` resolves them to `ImageMetadata` for `astro:assets` and warns when a file is missing.
- The enquiry form posts to Formspree (`formEndpoint` in `src/pages/index.astro`; the recipient address is set in the Formspree account, not in `kontakt.json`). JavaScript sends it in the background; on failure the form shows WhatsApp and e-mail links prefilled with the entered data.
- Past entries in `termine.json` are hidden automatically at build time.

## Pages and layout

`build.format: 'file'` outputs `/impressum.html` etc. so old links keep working; internal links use the `.html` form. `buchung-storno` is excluded from the sitemap. `Layout.astro` renders the banner, nav, footer, JSON-LD and the Umami script (only when `umamiWebsiteId` is set); legal pages use `LegalLayout.astro`. Analytics events go through `src/lib/umami.ts` (`track`, `trackPage`) or `data-umami-event` attributes.

## Hero (`src/components/HeroStand.astro` + `src/scripts/hero/stand/`)

The current intro on desktop and phone: real HTML text next to (phone: above and below) a Three.js scene of the wooden stand, a seamless 15 s loop (dough → oven → buffet → guests) in a flat, warm illustration style in front of a bright landscape. It does not depend on scrolling. No models or textures, everything is built from primitives.

- `REGIE.md` holds the idea, beat table and camera rules. Read it before changing the timing.
- `szene.ts`: `createStand(canvas, { kompakt })` → `bereit()`, `start()`, `stop()`. Every frame is a pure function of the time `t` (`T = 15`), so anything that moves must be periodic: `welle()` with whole-number harmonics or `bahn()` keyframes that wrap. `kompakt` (≤760px) has fewer guests, less detail and a smaller shadow map.
- Stage and canvas: the stage is `.hsRahmen`, the element around the canvas, and the size of the stand follows the stage. From 761px the canvas is a little larger than the stage at the top and at both sides (CSS in `HeroStand.astro`), because the meadow and the steam of the giant pizza reach past the stage edge while the camera moves and would otherwise be cut off in a straight line. `groesse()` tells the camera with `setViewOffset` that the canvas shows a larger cut-out of the same picture. Posters (`foto()`) show exactly the stage.
- Resolution: the phone draws at the screen's own pixel ratio (up to 3, anything in between gets blurry when scaled up), desktop up to 1.9. On slow devices it drops in steps. Before dropping, and at every start, the loop pauses for a few frames and measures how often the screen delivers frames at all (`taktMessen()`): in Low Power Mode iPhone and Mac only give 30 per second, and that must not count as slow.
- Size changes: a new size empties the canvas, so `groesse()` redraws at once after `renderer.setSize`. The loop only draws again on the next frame, and by then the browser has already shown the empty canvas; without the redraw the stand vanished for as long as the size kept changing (dragging a window, browser bars sliding in and out on the phone). On the phone the stage is half the small viewport height (`50svh`). Safari and Chrome keep `svh` constant while their bars move, but other iPhone browsers resize the whole web view, so there `svh` changed with every scroll: the stand grew and shrank and the page below it moved along. `ruhigeHoehe()` in `HeroStand.astro` therefore pins the height as `--hs-svh` on touch devices as soon as the height changes while the width stays the same. Bars shown is the smallest height and wins; a height more than 220px larger or a new width counts as a real resize; nothing changes while a form field has focus (keyboard). Where `svh` never changes the script sets nothing. To test, change only the height of a phone-sized touch viewport (402×706 ↔ 402×812, one step per frame): the stage must keep its height and the canvas must never be empty.
- `form.ts` (helpers, merged vertex-colour geometry), `stand.ts` (hut, oven, buffet, sign with the real logo SVG, colours `F`, layout `L`; the sign sits exactly in the middle on the front edge of the roof, the giant pizza stands centred behind it: `L.schild`, `L.riese`; inside the oval the lettering is placed so that it has the same distance to the rim all around, not by its bounding box, which would look too low because the wordmark is wide at the bottom and narrow at the top), `leute.ts` (people; the two at the stand are modelled on the owners' «über uns» photos: Maurice with curls and striped shirt at the dough, Andrin with dark fringe and black glasses at the oven), `pizza.ts` (pizza with shader uniforms for sauce, topping, baking, cut slices, bites).
- `HeroStand.astro` loads the scene after `load` + idle and pauses it when off-screen or the tab is hidden. With `prefers-reduced-motion`, without WebGL2 and while loading it shows the posters `src/assets/hero/stand-*.webp`. They are frames of the scene at `START` (13.45 s): **if the look of the scene changes, render them again** (`await __stand.foto(1670, 1380, 13.45)` on desktop width with `?wetter=sonnig`, `foto(1230, 1380, 13.45)` on phone width, transparent background, save as WebP).
- **Live weather** (`src/lib/wetter.ts`): the browser fetches the MeteoSwiss measurements of station Luzern (`VQHA80.csv` on data.geo.admin.ch, new every 10 minutes, open data with attribution, mentioned in `datenschutz.astro`). `deute()` turns them into `lage` (`sonnig`, `wolkig`, `bedeckt`, `regen`, `schnee`) and, from the sun's position, `zeit` (`tag`, `abend`, `nacht`). `HeroStand.astro` sets `data-wetter`/`data-zeit` on `.hs`, the landscape colours as CSS variables (`farben()`) and calls `szene.wetter(w)` (lights, parasols in rain and snow, snow cover). Night is meant to look like a friendly evening of lights, not gloomy: blue moonlit landscape, and the stand lit warmly (`lichtFuer()`: brighter sky light, lantern, and `schildlicht`, a spotlight in front of the sign that is off by day, so the logo stays readable). If the night light changes, adjust the poster filter for `data-zeit='nacht'` in `HeroStand.astro` to match (stand at night ≈ 0.8 of the day's brightness). Rain and snow are tiled CSS layers (`.fall` in `HeroKulisse.astro`). If the fetch fails it stays sunny. Cloud cover is not measured at night, so dry nights are always `wolkig`. In dev, `?wetter=regen&zeit=nacht` (plus `&stark`) shows any combination.
- `HeroKulisse.astro` is the landscape behind text and scene (sky, sun, Pilatus, village, lake with the Kapellbrücke, meadow): an inline SVG generated at build time with a fixed seed (`src/lib/zufall.ts`), animated with a little CSS. The canvas and posters are transparent and sit on top. From 761px the landscape is sized by the height of the intro only and is never stretched wider: stretching it to cover very wide screens (3000px and more) pushed the sky and the Pilatus out of the top. Instead the drawing continues to the left and right of its 2400-wide view box, from `LINKS` to `RECHTS` (hills, forest, lake, meadow, trees, stars, clouds; made with a second random generator so the middle stays exactly the same; sparse on the left, where the veil covers it), and `.land` has `overflow: visible`. The Pilatus is traced from a public-domain photo in photo coordinates and placed by a matrix; `.berg` moves and scales it per breakpoint so the summit stays clear of the text; on the phone it stands to the right of the giant pizza, and `.dorf` is nudged left so the church tower is not hidden by it; on desktop (from 1001px) it is enlarged and stands between the title and the stand, with the summit left of the roof and only its right flank behind the stand, so it is clearly visible; `.schwarm`, the three birds, flies in the pocket of sky left above the summit, between the end of the small line above the title and the clouds, with a shorter path (`gleitenKurz`) because that pocket is small; `.wasserturm` is moved a little to the left along the bridge so the stand's left tree does not hide it. Keep it soft; `.schleier` is the cream veil that keeps the text readable. It is shifted so that mountain and bridge sit beside the title and not behind the lead text; check 1440×860, 1366×768, 1024×768, 3200×1300 (very wide, the owner's own screen), 820×1180 and 390×844 after changes.
- The text block (three-line title, lead, two buttons, Google rating from `rezensionen.json`) is black on a cream veil, taken over from the old `Hero.astro`. On the phone the lead is hidden, so title, stand, both buttons and the rating fit on the first screen.
- Dev helpers on `window.__stand`: `at(t)` shows a fixed moment, `schau(from, at, fov)` moves the camera, `stats()`.

## Previous 3D hero (`src/components/Hero.astro` + `src/scripts/hero/`, not used by any page at the moment)

`Hero.astro` (desktop) and `HandyPizza.astro` (phone) are kept, but `index.astro` no longer imports them. To go back, swap `<HeroStand />` for `<HandyPizza />` + `<Hero />` there.

A scroll-driven Three.js scene: the camera walks through a low-poly garden at golden hour, past guests eating pizza, to the rondisach stand where a pizza is baked. Everything is built from primitive geometry, with no external models or textures.

- `Hero.astro` dynamically imports `scene.ts` only on desktop (>760px), with WebGL and without `prefers-reduced-motion`. Otherwise the static image fallback stays. It maps scroll progress through the tall section to `scene.setProgress(p)` (starting at `START = 0.22`), and uses the `onProgress` callback to fade captions (`data-from`/`data-to`) and to position the "Jetzt anfragen" button over the stand's projected screen anchor.
- `scene.ts`: the timeline. Progress `0..WALK_END (0.74)` is the walk along a `CatmullRomCurve3`; `WALK_END..1` is the oven sequence. Sub-phases use `seg(p, a, b)` (eased clamp from `oven.ts`). Rendering runs only while the stage is visible (IntersectionObserver → `start()`/`stop()`).
- `garden.ts` (sky, ground, trees, people and `animatePerson`, tables, stand, lights), `props.ts` (house, fence, shed, trampoline…), `oven.ts` (oven, peel, pizza, `COLORS`, `ease`/`seg`), `pizzas.ts` (the seven menu pizzas as 3D variants, matching `pizzen.json`).
- `batch.ts` `batchStatic(root, dynamic)` merges all non-moving meshes into a few large meshes, because the garden has 2000+ parts. **Anything that animates must be passed in the `dynamic` list**, or it gets baked into a static mesh and stops moving. See the `batchStatic` calls in `scene.ts`.
- Randomness is seeded (`rng(seed)`), so the layout is deterministic across reloads.
- Performance on Safari and laptops matters (recent commits were about load and smoothness). Avoid per-frame allocations and per-frame DOM style writes (Hero.astro caches style values for this reason).
- In dev, `window.__hero.jump(p)` jumps straight to a progress value. Use it to inspect a specific moment in the browser preview.
