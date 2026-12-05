# pinus-ui-kit: notes for agents

Read this before changing the kit. README.md is the user documentation; MIGRATION.md says how each project moves to the kit.

## What this is

Our own UI library, built from modules. It draws all the UI of our projects:

| project | prefix | notes |
| --- | --- | --- |
| kemono-download-button | `kdl` | Its classic CSS must stay byte-equal (see "Kemono equality"). |
| lens-translate-userscript | `lt` | Has its own shadow root (`configureKit({ root })`). Strict CSP. Type-checks the kit with TypeScript 7. |
| BetterFanbox | `pfd` | The settings pattern, colour picker and palettes came from here. |

- It runs on sites, in userscripts (Tampermonkey, Violentmonkey, AdGuard) and in browser extensions (MV3 content scripts, popup and options pages).
- Projects pull it as a git dependency pinned to a tag (`github:bropines/pinus-ui-kit#vX.Y.Z`) and bundle it with Vite. There is no npm publish and no `@require`.
- The package ships readable TypeScript (`exports` → `src/index.ts`), and it bundles unminified into userscripts that people read at install.
- No runtime dependencies, ever. A feature that needs a library (hls.js, dash.js) gets a hook where the project plugs that library in. The kit itself never imports it.
- Every module stands on its own. A project imports only what it draws, and the rest is tree-shaken away (`test/treeshake.test.ts`). The video player is a complete module: it replaced Plyr in Kemono.
- Do not edit or commit in the consuming projects from this repo. When a change affects one, write it in MIGRATION.md and tell that project's session.

## Layout

```
src/core/        config (prefix P, strings, icons), css() → CSS text, dom (el, svgEl, isElement, isTag),
                 registry (defineStyles / useStyles), sheets (adoptedStyleSheets or <style>), utils
src/root.ts      the kit's shadow host for overlays (zero-size, fixed; follows fullscreen)
src/behaviors/   dismissable layer stack, focus trap, modal + lockPageScroll, position (computePosition), redraw
src/primitives/  one component per file + its <name>.styles.ts
src/motion/      motion tokens (M), setKitMotion, exit (closed overlays linger), one *-motion def per component
src/primitives/  (also) sideNav + sideTabs (side navigation), switchLooks.styles (the looks of every sliding pill)
src/settings/    tiles, rows, colour picker, swatches, live preview, schematics, page mock + hold-to-peek (theme pickers)
src/theme/       palettes, colour maths, backdrop; material (M3 scheme from a seed), material.styles (the M3 Expressive skin), skin (setKitSkin / applySkin)
src/viewer/      zoomCanvas + lightbox (image viewer), viewMath, frames
src/player/      videoPlayer, playerGestures, prefs + labels, playerSettings, media helpers, icons
demo/            the demo page (GitHub Pages: https://bropines.github.io/pinus-ui-kit/), runs under a strict CSP
test/            vitest + happy-dom
```

## Hard rules (`test/lint.test.ts` checks most of them)

- **CSP:** no `style` attributes, no `innerHTML` / `outerHTML` / `insertAdjacentHTML`, no `document.write`. Build DOM with `el()` / `svgEl()`. Set dynamic styles through CSSOM (`element.style.setProperty`), which a CSP allows.
- **px only,** never `rem`: a site's root font size must not resize the kit.
- **No dynamic `import()`**, and no `GM_*`, `GM.*` or `unsafeWindow`. Storage and clipboard come from the project through options, for example `PlayerStore {get, set}` or `copyButton({ write })`.
- **No `document.body`.** The host goes on `document.documentElement` or where `configureKit({ container })` says.
- **No globals:** no `window.x =`, no `globalThis.x =`.
- **Nothing touches the DOM at module load.** Work starts when a function is called.
- **Prefix:** CSS sources write `__P__` (`'.__P__-ui-btn'`, `'--__P__-radius'`); `renderCss` swaps in the prefix. Only `*.styles.ts`, `tokens.ts`, `coreStyles.ts`, `core/css.ts`, `core/lightCss.ts` and `theme/palette.ts` may contain `__P__`. JS uses the live binding `P` (`` `${P}-ui-btn` ``), never a fixed prefix and never `__P__` in a selector or class API.
- **Realm-safe checks:** use `isElement(node)` / `isTag(node, 'input')` (nodeType / localName), not `instanceof HTMLElement`. Extension content scripts and iframes hand you elements from another realm.
- **Strictest TypeScript:** `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax` and `noPropertyAccessFromIndexSignature`. It must pass under TypeScript 5.9 **and 7** (`npm run typecheck:ts7`), because Lens compiles the kit from source with TS 7.
- **No `!important`** except on the host's own `all: initial`. Light-DOM rules win by being scoped twice (`:is(.P-scope, .P-scope *)`).
- **Names:** classes are `P-ui-<component>`, `P-ui-<component>__<part>` and `P-ui-<component>--<state>`, and CSS variables are `--P-…`. State goes in `data-state` or `aria-*` where it has a meaning, otherwise in a `--modifier` class.

## Kemono equality

`test/kemono.test.ts` checks that with prefix `kdl` the classic CSS (`kitStyles('kdl')`, `lightDomKitStyles('kdl')`) equals Kemono's fixtures byte for byte. The test also checks that components set only class names Kemono knows.

- **Never edit a classic style def** (`button`, `input`, `dialog`… the ones in `test/fixtures`) to add something. Put new CSS in a separate def, such as `button-motion` or a new component's own def.
- If a classic def truly must change, that is a breaking change for Kemono. Update the fixture on purpose and write it in MIGRATION.md.

## Adding a component

1. Create `src/primitives/<name>.ts` (or the module's folder) and `<name>.styles.ts` with `defineStyles('<id>', <order>, css({...}))`. Call `useStyles(...)` inside the component function, so the CSS loads only when the component is drawn.
2. **Style order** decides the cascade: tokens 10–19, base 20, primitives 100–380 in steps of 10 (switch-looks 325, side-nav 370, side-tabs 380), settings 400–459 (page-mock 452, peek 454), viewer 460–465, player 470–475, skins 480+ (skin-material 480). A component's motion def is its order + 5 (`button` 100 → `button-motion` 105). Take the next free slot.
3. Export the component and its option and handle types from `src/index.ts`.
4. Add a demo block in `demo/main.ts` that shows every state.
5. Document it in README.md: a line in "Components", or its own section if it is a module.
6. Write tests in `test/*.test.ts`. Cover what a user does (click, keys, pointer), not only that the DOM exists. Give every bug fix a test that fails without the fix: check it by turning the fix off once.
7. Check that `test/treeshake.test.ts` still passes: a button-only bundle must not pull your component in.

Options objects take labels as `Label` (a string or a factory, for locale changes), and offer `className`, `onX` callbacks and an `ariaLabel` where there is no visible text. Handles return `element` and `destroy()` when they hold listeners or timers.

## Motion

- **The reference is https://designbookmark.com/motion.** New motion ideas come from there: springy, fast micro-interactions (a press squash, a check that draws itself, an icon that spins away, a number that rolls, a pill that slides between options). Copy the feel, not the code.
- Use the tokens in `src/motion/tokens.styles.ts` through `M`: `M.spring`, `M.out`, `M.fast` (140 ms), `M.dur` (240 ms), `M.slow` (420 ms). Multiply every distance and scale change by `M.k` (`--P-motion`: 1 full, 0.4 subtle, 0 off). Durations become 0 when motion is off.
- `setKitMotion('full' | 'subtle' | 'off')` sets `data-motion` on the host. JS-driven motion asks `motionLevel(node)`. The OS "reduce motion" setting always counts as off.
- Animate only `transform`, `opacity`, `scale` and `filter`; never animate width, height, top or left. One motion def per component, kept apart from the classic def.
- **Closing overlays linger:** popovers, dialogs and sheets stay in the DOM for about 160 ms with `data-state="closed"` while they animate out (`src/motion/exit.ts`). Code that looks for open overlays must check `data-state`.

## Skins

- A skin is one style def whose every rule starts at a skin root: `:host([data-skin="x"])` or `.P-scope[data-skin="x"]`. `test/material.test.ts` checks that no selector escapes. Use the `rule()` helper in `theme/material.styles.ts` and never write a top-level comma in its selector (use `:is()`).
- Skin colours read `--P-m3-<role>` and fall back to kit tokens, so a skin works over any theme.
- A skin must not undo motion off or subtle: its easing and duration overrides sit behind `:not([data-motion="off"]):not([data-motion="subtle"])` and `prefers-reduced-motion: no-preference`.
- The Material skin animates `border-radius` on buttons (M3 Expressive shape morph). It is paint only, and it is the one exception to "transform, opacity, scale, filter".
- The skin's motion is the M3 Expressive spring scheme (Compose's `ExpressiveMotionTokens`), turned into `linear()` by `spring()` in `theme/material.styles.ts`, with cubic-bezier fallbacks. Use `on(property, 'fast-spatial' | 'default-spatial' | 'fast-effects' | …)` for transitions: spatial springs for position, size and shape, effects springs for colour and opacity.
- The ring progress (`progressCircle.styles.ts`, order 277, not classic) is an SVG made with `svgEl`: track, wave path and arc, each with `pathLength=100`. `setProgress()` writes the dash patterns into `--P-ui-arc`, `--P-ui-rest` and `--P-ui-rest-offset`. The skin's bar rules use `.P-ui-progress:not(.P-ui-progress--circle)` so they never reach a ring.
- The wavy progress follows Compose's tokens (40px sine, 10px box, 4px stroke, 4px gap, 4px stop dot) and is an SVG mask from a data: URL. A blocked mask image hides the element completely, so `skin.ts` probes data: images once and marks the roots `data-wave="flat"` when CSP blocks them; the bar is then flat.

## Sliding pills

`motion/pill.ts` (`pillTracker`) measures the chosen item into `--P-pill-x/-y/-w/-h` and the container's `::before` draws the pill (`pillRules`).

- It moves by `translate`, so a look's `scale` squash pivots on the pill itself.
- The box is summed up the offsetParent chain: an ancestor that animates `translate` becomes the offsetParent in Chrome.
- A change of item flips `data-pill-move` a/b to restart the squash, and a resize does not.
- Looks are modifier classes on the container. They live in `switch-looks` (325) for segmented and tabs, and in `side-nav` for the nav. Never add them to the classic `tabs` def.

## Performance

The kit runs inside other people's pages, so keep its footprint small:

- **Hot paths** (timeupdate, pointermove, scroll, resize) write only values that changed. Cache the last value, and don't rebuild icons or lists that did not change.
- **Throttle work the user cannot see:** the player's idle timer restarts at most every 200 ms.
- **Don't read layout after writing it in the same handler.** Measure once (on pointerenter or pointerdown, or through a `ResizeObserver`) and reuse the measurement.
- **Move things by transform or by a CSS variable used in a transform.** Not by `left` or `width`.
- **Clean up everything you start:** listeners on `document` or `window`, observers, timers, `requestAnimationFrame` loops. `destroy()` undoes it all.
- **Watch bundle size** when you add a module. Today the player alone with its CSS and icons is 84 KB minified (24 KB gzip), against Plyr's 113 KB script without its CSS.

## Video player (src/player)

- Plyr is no longer used: the kit's own player replaced it in Kemono and must stay at least as good. It has been checked against Kemono's Plyr setup, and a real Kemono stand confirmed v0.4.1 on desktop and phone.
- **Keys:** keys pressed in the player are handled on the player box, before the site's `document` listeners (Kemono opens the next post on ArrowRight). `keyboard: 'global'` adds a `window` listener for keys pressed elsewhere. There the arrows, Home and End stay the page's, unless `globalKeys: 'all'`.
- **Captions** are drawn by the player above the controls, except in iPhone video-only fullscreen, where the browser draws them.
- **Where the Fullscreen API is missing (iPhone),** the player fills the window itself.
- **Media Session:** the player that played last owns it (metadata, action handlers, `playbackState`).
- **Formats:** plain files (mp4, webm) work everywhere, and HLS works natively in Safari. Elsewhere HLS and DASH go through engines (`src/player/engines.ts`): `hlsEngine(Hls)` and `dashEngine(dashjs)` take the library the project bundles, so the kit never imports one. Other libraries implement `PlayerEngine`. Chrome plays HLS natively too (it answers `canPlayType` with "maybe") but without levels, so hls.js wins everywhere except Safari (told apart by its AirPlay event).
- **Quality:** a menu for stream levels (with Auto) and for files in several sizes (`source.qualities`). The picked height is remembered; picking Auto forgets it (stores 0). Two levels of one height (DASH ladders have them) show their bitrate.
- **Casting:** through the Remote Playback API. Never through the Cast SDK, which is a remote script that Greasy Fork and CSP forbid.
- **Never verified on real devices:** screen rotation, lock-screen buttons, AirPlay, casting.
- **Verified with the real libraries** (Dec 2026, Chrome 156): hls.js 1.7.4 and dash.js 5.3.0 (dev dependencies) on public streams in `demo/public/streams.html` (`demo/streams.ts`, built by `npm run demo`): playback, the quality menu, picking a level, Auto, the remembered height after a reload, seeking, switching source and destroy. dash.js 4.7.4 was checked by types only. The stand-ins in `test/player.test.ts` follow what the real libraries sent: hls.js event names and free-text `NAME`s, dash.js 5 representations (`absoluteIndex`, `newRepresentation` in the switch event), dash.js 4 typings.

## Checking a change

```sh
npm install --legacy-peer-deps
npm run check          # typecheck (TS 5.9) + tests + demo build
npm run typecheck:ts7  # TypeScript 7, as Lens compiles it
```

Look at anything visible in a real browser: build the demo (`npm run demo`) and serve it with `vite preview --config demo/vite.config.ts`.

- The page runs under a strict CSP, so it shows CSP breaks.
- One console error is expected: the kit probes whether inline styles are allowed.
- Use the real pointer and keys, not only scripted clicks.

## Releasing

- **Versions:** a patch (0.4.0 → 0.4.1) for fixes, a minor version (0.4 → 0.5) for new features or behaviour changes. Until 1.0 a minor version may break things; say how in MIGRATION.md.
- **Bump** `package.json` and `package-lock.json` (two places in the lock), and the `#vX.Y.Z` install links in README.md and MIGRATION.md.
- **Publish:** commit, push `main`, tag `vX.Y.Z` and push the tag. CI (`.github/workflows/ci.yml`) runs the checks and deploys the demo to Pages. The repo is public, so CI costs nothing; watch it until it is green.
- **Tell the projects** what changed and what they must do: Kemono, Lens and BetterFanbox. Name the tag and the commit.

## Open work

- The streaming adapters are checked in Chrome only: run `demo/streams.html` in Firefox and Safari (native HLS there), and dash.js 4 on a real stream.
