# userscript-ui-kit

A small shadcn/ui look-alike in vanilla TypeScript for userscripts and browser extensions. Each component is a
function that returns a real DOM element. It has no runtime dependencies and no framework, and nothing runs on import.

It was built from the kit that kemono-download-button, BetterFanbox and Lens Translate each carried a copy of.
The rules the three projects learned the hard way are kept:

- **CSP-proof.** All CSS goes in through constructed stylesheets (`adoptedStyleSheets`), with a `<style>` fallback.
  Inline styles go through the CSSOM (`element.style`, `style.cssText`). There are no `style=""` attributes and no markup strings.
  The kit renders on pages whose `style-src` has no `'unsafe-inline'`.
- **px only, never rem.** Inside a shadow root, `rem` is the page's root size, so a site with `html { font-size: 10px }` would shrink the controls.
- **Your prefix.** With `kdl`, every class, id, data attribute and CSS variable is `kdl-…`: `#kdl-root`, `.kdl-ui-btn`, `--kdl-primary`, `.kdl-scope`.
- **Text is text.** Labels go in through `textContent`. A label can be a string or a factory, and screens redraw on a locale change without losing what the user typed.
- **Phone-safe.** Sheets close on a *click* on the backdrop, not on pointerdown. Nothing closes on resize. The on-screen keyboard inset is measured from `visualViewport`.
- **Fullscreen-safe.** The kit host moves into the fullscreen element and back. Nothing is tied to `document.body`.
- **Tree-shakeable.** `"sideEffects": false`, and each component adds only its own CSS when it is first drawn. A bundle that draws one button carries one button.
- **Host-agnostic.** No `GM_*`, no dynamic `import()`, no globals. It runs in Tampermonkey, Violentmonkey, AdGuard (desktop and Android) and MV3 extensions, and builds pass Greasy Fork and Sleazy Fork review.

**Demo:** <https://bropines.github.io/userscript-ui-kit/>, or `npm run demo` to build `demo-dist/index.html`, a static page you open in the browser.
It shows every component and the settings pattern in dark, light and preset themes, with a "Code" toggle on each block. The page runs under a strict CSP.

## Install

The kit is used as a git dependency pinned to a tag and bundled by each project (Vite + vite-plugin-monkey). It is not published to npm and needs no `@require`.

```sh
npm i -D github:bropines/userscript-ui-kit#v0.2.0
```

npm may write the dependency to `package-lock.json` as `git+ssh://git@github.com/bropines/userscript-ui-kit.git#…`.
A CI runner without an SSH key then fails on `npm ci`. Change it to `git+https://github.com/bropines/userscript-ui-kit.git#…`
(the commit hash stays), or run `git config --global url."https://github.com/".insteadOf ssh://git@github.com/` in the CI job before `npm ci`.

The package ships readable TypeScript (`exports` → `src/index.ts`), so it bundles unminified into the userscript.
It typechecks under the strictest flags the projects use: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
`verbatimModuleSyntax` and `noPropertyAccessFromIndexSignature`, with `moduleResolution: "bundler"`.

## Start

```ts
import { configureKit, button, dialog, toast } from 'userscript-ui-kit';

configureKit({
  prefix: 'lt',                                    // lowercase letters/digits; default "uik"
  strings: { close: () => t('close'), search: () => t('search') },
  icons: (name, className) => myIcon(name, className),   // your registry; null → the kit's own few
});

const d = dialog({
  title: 'Settings',
  content: () => [/* nodes */],
  footer: [button({ label: 'Save', onClick: () => d.close() })],
});
d.open();
toast({ title: 'Saved', variant: 'success' });
```

Call `configureKit` once at startup, before anything is drawn. Later calls merge, for example new `strings`.
The kit's own strings, with English defaults, are `close`, `dismiss`, `notifications`, `search`, `noResults`, `colorShade`, `colorHue`, `colorPick`, `preview`, `viewer`, `previous`, `next` and `imageFailed`.

| option | meaning |
| --- | --- |
| `prefix` | Prefix of every name. `kdl` reproduces the Kemono kit. |
| `strings` | The kit's own texts (`close`, `dismiss`, `notifications`, `search`, `noResults`, `colorShade`, `colorHue`, `colorPick`, `preview`), as strings or factories. |
| `icons` | `(name, className) => SVGElement \| null`. Your registry comes first. The kit falls back to its built-ins (`x`, `check`, chevrons, `search`, `loader-circle`, `circle-x`, `triangle-alert`, `info`, `pipette`, `image`), drawn with `createElementNS`. |
| `root` | `() => ShadowRoot`: draw overlays into **your** shadow root, for example Lens's `uiRoot()`. The kit styles it and creates no host of its own. |
| `container` | Where the kit's host goes (default `document.documentElement`). Kemono can pass `() => document.body`. |
| `followFullscreen` | Move the host into `document.fullscreenElement` (default `true`). |
| `hostZIndex` | z-index of the host (default `2147483000`). |

## Two places to render

**Overlays** (dialog, sheet, popover, tooltip, toast, combobox list, colour picker) live in one open shadow root on a
zero-size fixed host. The host is styled through `style.cssText` with `all: initial !important` and the font set again after it.
Overlays portal themselves; you only call `open()`. For a custom floating panel use `portal(node)` and a z-index from `LAYERS`.
Add a screen's own CSS with `addKitStyles(id, css)`; `__P__` in it becomes the prefix.

**Inline widgets in the page** stay in the light DOM. Call `ensureKit()` once, then wrap the widget in `kitScope()`:

```ts
ensureKit();                    // <style id="lt-kit-styles"> first in <head>; adopted sheet if CSP blocks it
card.append(kitScope([button({ label: 'Download', icon: 'download' })]));
```

In the light DOM every `.lt-ui-*` rule is rewritten to also require `:is(.lt-scope, .lt-scope *)`, which makes it two classes strong.
That beats the site's `button {}` and `.post button {}` rules without `!important`.
A call-site override needs two classes too. `.lt-tokens` carries only the variables, without the reset, for third-party markup.

A project with its own shadow root can call `mountKitStyles(root)` on it. The root then receives the kit CSS that is in use, and more as new components are drawn.

## Components

`button`, `setButtonLoading`, `input`, `textarea`, `select` (native), **`combobox`** (searchable select), `checkbox`,
`switchControl` / `setSwitch` / `isSwitchOn`, `slider` / `setSliderValue`, `label`, `field` / `setFieldError`, `card` and its parts,
`badge`, `separator`, `tabs`, `dialog`, `sheet`, `popover`, `tooltip` / `setTooltip`, `toast` / `dismissAllToasts`,
`progress` / `setProgress`, `scrollArea`, `kbd`, `emptyState`, `skeleton` with `swapIn` / `collapseAway`.

Behaviours: `dismissable` (Escape and outside press, stacked so the topmost layer closes first), `trapFocus`, `computePosition` / `autoPosition`, `createModal`.

Conventions:

- Classes are `<p>-ui-<block>`, `<p>-ui-<block>__<part>` and `<p>-ui-<block>--<modifier>`. Every component takes `className`.
- Stateful controls return the native element, and setters come separately.
- Overlays return `{ open, close, isOpen, element }`.
- `Content` can be a factory, which runs on first show.

### Combobox: a select with search

Use it for long lists, like Lens's 100+ languages. The search ignores case and diacritics and matches the label, value, hint and keywords.
Labels that start with the query come first. Keys: arrows, PgUp/PgDn, Enter, Escape. Typing on the closed trigger opens it and starts a search.

```ts
combobox({
  ariaLabel: 'Translate to',
  value: 'ja',
  options: codes.map((c) => ({ value: c, label: names.of(c), hint: native.of(c), keywords: c })),
  onChange: (code) => save(code),
});
```

## The settings pattern: tiles, examples, live preview

This is BetterFanbox's pattern. Options are tiles, and each tile has a sample of what it does.
The example for the chosen option shows under the control. A live mock-up redraws as values change.

```ts
import { optionSetting, schematic, cornerSample, paletteSwatch, previewSlot, colorPicker, PRESETS } from 'userscript-ui-kit';

const preview = previewSlot({ stage: true, render: () => myPanelMockup(state) });   // a slot: you draw it

form.append(
  optionSetting({
    label: () => t('corner'),
    value: state.corner,
    onChange: (v) => { state.corner = v; preview.refresh(); },
    options: [
      { value: 'br', label: 'Bottom right', preview: () => schematic(cornerShapes('br')), example: 'Opens up and to the left.' },
      { value: 'bl', label: 'Bottom left',  preview: () => schematic(cornerShapes('bl')), example: 'Opens up and to the right.' },
    ],
  }),
  optionSetting({ label: 'Theme', value, onChange, options: PRESETS.map((p) => ({ value: p.id, label: p.label, preview: () => paletteSwatch(p) })) }),
  optionSetting({ label: 'Language', mode: 'combobox', value, onChange, options: languages }),
  preview.element,
);
```

- `optionTiles` is a radio group with arrow-key navigation. `preview` takes **any element factory**, including SVG built with `createElementNS`.
- `optionSetting` builds the whole row with `mode: 'tiles' | 'select' | 'combobox'` and keeps the example in step without a redraw.
- `settingRow({ label, control, hint, unit, example, stacked, badge })` builds a single row. `setSettingExample(row, text)` updates the example.
- Sample helpers: `paletteSwatch`, `splitSwatch`, `colorDot`, `glyph`, `cornerSample`, `fontSample`, `backdropSample`.
- `schematic(shapes, { width, height, label, toneClass })` draws pictures as data, the Lens pattern. Shapes are `rect`, `line`, `ellipse`, `polygon` and `text`, with tones `dim | ink | solid | soft | accent` mapped to classes. Pass `toneClass` to use your own colours.
- `previewSlot({ render, caption, stage, debounce })` returns `{ element, frame, refresh, flush }`. Return nodes from `render` and they replace the frame's content. Return nothing and the frame is yours to fill, for async renderers such as Lens's canvas.
- `colorPicker({ value, ariaLabel, swatches, onInput, onChange })` is a picker in the kit's theme: an SV square, a hue strip, a hex field, the EyeDropper where the browser has one, and swatches. It is live while picking, and `onChange` fires once on close.

## Image viewer

`lightbox` is a full-screen viewer for a list of pictures. Your project fills its two slots:

```ts
const box = lightbox({
  items: links.map((a) => ({ src: a.dataset.originalPath ?? a.href, fallback: a.href, data: a })),
  counter: true,                                     // "3 / 12"
  actions: (box) => [downloadBtn, copyBtn],          // toolbar, before the close button
  layer: (box) => settingsPanel,                     // your own UI above the picture
  onChange: (i, item) => resetFor(item),             // a new picture is about to load
  onLoad: (img, item, box) => box.setDisplay(translated ?? null),
});
box.open(index);
```

- **Showing a picture:** the picture is drawn on a canvas in device pixels. Zoom, position and gestures are in CSS pixels.
- **Gestures:** wheel zoom around the pointer, drag to pan, pinch, and double tap or double click to zoom 2.5× or back to fit. A touch swipe sideways at fit size pages to the next picture.
- **Paging:** ← and → page, Escape closes. Escape closes popovers from the toolbar before it closes the viewer. The site never sees these keys while the viewer is open.
- **Your layer:** keys pressed inside your layer (sliders, fields) are left to those controls. Claim other keys with `ownsKey(event)`.
- **Mounting:** the viewer mounts in the kit root, so it follows fullscreen and site CSS never reaches it. It locks page scroll, traps focus and is `aria-modal`.
- **Fallback address:** `src` that fails falls back to `fallback`. If both fail, you get `onError`, or a toast if you didn't pass one.
- **`setDisplay(source)`:** draws another picture (a translated copy at 2×, a filtered version) stretched over the original's size. Zoom and position survive the switch. `setDisplay(null)` shows the original again.
- **Toggle buttons:** `setActionState(button, on)` colours a toolbar toggle and sets `aria-pressed`.
- **The handle:** `open`, `close`, `go`, `prev`, `next`, `index`, `item`, `setItems`, `image`, `loaded`, `view()` (the zoom canvas), `element()`, `toolbar()` and `layer()`.

The engine works on its own, in any box with a size:

```ts
const view = zoomCanvas({ onSwipe: (dir) => page(dir), afterDraw: (ctx) => drawBoxes(ctx) });
container.append(view.element);
view.setSource(img);                   // fits it
view.zoomTo(2); view.fit(); view.toContent(x, y);
```

The arithmetic is exported as pure functions: `fitZoom`, `fitted`, `zoomAround`, `wheelZoom`, `pinchView`, `toContent` and `toView`.

## Themes, palettes, presets

- Dark is the default (no attribute). Use `setKitTheme('light' | 'dark' | 'system' | null)` for the kit root, or `data-theme` on a `.<p>-scope`.
- `setKitAccent('green' | … | null)` sets `data-accent` on the host and uses the `ACCENTS` names. For your own names, add CSS that sets `--<p>-primary`, `--<p>-ring` and the icon tokens.
- `applyPalette(node, palette | null)` derives every token from four colours (`bg`, `surface`, `text`, `accent`) and sets them inline through the CSSOM. `applyAccent(node, hex | null)` sets only the accent and always wins over the palette. `applyTokens(node, tokens, channel)` is the general form.
- `PRESETS` (dark, midnight, dim, nord, dusk, forest, rose, coffee, sepia, paper) and `ACCENTS` come from BetterFanbox. Helpers: `paletteTokens`, `accentTokens`, `isDarkPalette`, `mixHex`, `readableOn`, `parseColor`, `normalizeHex`, `hexToHsv` / `hsvToHex`.
- The site-theme layer is `paletteVars(base, { backdrop, surfaceOpacity })`, which returns the `--<p>-t-*` variables, plus `paletteVarsCss`, `backdropLayers`, `backdropCss` and `safeImageUrl`.
- `kitThemeTokens('dark' | 'light')`, `kitDarkTokens()` and `kitIconTokens()` return the token maps, for mapping onto markup the kit does not own.

## Locale changes

Labels can be factories (`() => t('key')`), which are read when a component is drawn. To switch languages:

```ts
const settings = redrawable(container, () => buildSettingsForm());   // fills it now
// later, after the language changed:
configureKit({ strings: newKitStrings });   // if they are plain strings
localeChanged();                            // every redrawable rebuilds
```

A redraw keeps the values of keyed controls: `data-key` (components take a `key` option), else `name`, else `id`.
That covers inputs, text areas, selects, checkboxes, switches, tiles, comboboxes and colour pickers.
Focus and scroll position are kept too, so an unsaved form survives the language switch.

## CSP notes

- `adoptedStyleSheets` are exempt from `style-src`, so they come first. The sheet is built with the page window's own `CSSStyleSheet`, so it can be adopted from a Firefox userscript sandbox. If that throws, the kit falls back to `<style>`.
- In the light DOM, `ensureKit()` puts a `<style>` first in `<head>` (cascade order: call-site overrides win). If CSP blocks it, the kit detects the empty sheet, removes the element and adopts a sheet instead. The browser logs one CSP message for the blocked attempt. `ensureKit({ mode: 'adopted' })` skips the attempt.
- Element styles are set only through `element.style.x = …`, `style.setProperty` and `style.cssText`. These are CSSOM calls, which CSP allows. `el()` refuses `innerHTML`/`outerHTML`, and `svgEl()` refuses a `style` attribute.
- The test suite scans the sources for `rem`, `setAttribute('style'`, `innerHTML`, dynamic `import()`, `GM_`, `document.body` and writes to `window`.

## Hosts

- **Greasy Fork / Sleazy Fork:** the kit bundles into your script as readable code. External libraries are only allowed from approved CDNs, and the kit needs none.
- **Tampermonkey / Violentmonkey / AdGuard:** no `GM_*`. Everything is plain DOM. On AdGuard for Android, bottom sheets use `--<p>-kb` for the keyboard.
- **MV3 extensions:** works in content scripts. Use `configureKit({ root })` when the extension owns a shadow root.

## Migrating from the per-project copies

See [MIGRATION.md](MIGRATION.md) for Kemono, Lens and BetterFanbox.

## Development

```sh
npm install --legacy-peer-deps
npm test           # vitest + happy-dom
npm run typecheck
npm run demo       # → demo-dist/index.html
```

`test/kemono.test.ts` checks that with prefix `kdl` the classic CSS (`kitStyles('kdl')`, `lightDomKitStyles('kdl')`) equals Kemono's,
byte for byte. The one intended difference is `--kdl-radius: 8px` instead of `0.5rem`.
The test also checks that components set only class names Kemono knows. The fixtures in `test/fixtures` were dumped from Kemono's `src/ui/kit`.

## Credits

The kit started in kemono-download-button (MIT, bropines) and gained the settings pattern, colour picker and palettes in BetterFanbox.
Lens Translate added the CSP, phone and fullscreen rules and the schematics idea.
The icon shapes come from [Lucide](https://lucide.dev) (ISC).

MIT license.
