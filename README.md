# pinus-ui-kit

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

**Demo:** <https://bropines.github.io/pinus-ui-kit/>, or `npm run demo` to build `demo-dist/index.html`, a static page you open in the browser.
It shows every component and the settings pattern in dark, light and preset themes, with a "Code" toggle on each block. The page runs under a strict CSP.

## Install

The kit is used as a git dependency pinned to a tag and bundled by each project (Vite + vite-plugin-monkey). It is not published to npm and needs no `@require`.

```sh
npm i -D github:bropines/pinus-ui-kit#v0.10.0
```

npm may write the dependency to `package-lock.json` as `git+ssh://git@github.com/bropines/pinus-ui-kit.git#…`.
A CI runner without an SSH key then fails on `npm ci`. Change it to `git+https://github.com/bropines/pinus-ui-kit.git#…`
(the commit hash stays), or run `git config --global url."https://github.com/".insteadOf ssh://git@github.com/` in the CI job before `npm ci`.

The package ships readable TypeScript (`exports` → `src/index.ts`), so it bundles unminified into the userscript.
It typechecks under the strictest flags the projects use: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
`verbatimModuleSyntax` and `noPropertyAccessFromIndexSignature`, with `moduleResolution: "bundler"`.

## Start

```ts
import { configureKit, button, dialog, toast } from 'pinus-ui-kit';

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
The kit's sheet always goes first in `adoptedStyleSheets` (and its `<style>` fallback first in the root), so the project's own rules win ties of specificity with the kit's `:host *` reset, whatever order the two were added in.

## Components

`button`, `setButtonLoading`, `input`, `textarea`, `select` (native), **`combobox`** (searchable select), `checkbox`,
`switchControl` / `setSwitch` / `isSwitchOn`, `slider` / `setSliderValue`, `label`, `field` / `setFieldError`, `card` and its parts,
`badge`, `chip` (interactive pill/tag with optional namespace prefix and remove button), `alert` (inline callout banner, dismissible), `separator`, `tabs`, `dialog`, `sheet`, `popover`, `tooltip` / `setTooltip`, `toast` / `dismissAllToasts`,
`progress` / `setProgress` (a bar, or a ring with `shape: 'circle'`), `scrollArea`, `kbd`, `emptyState`, `skeleton` with `swapIn` / `collapseAway`,
`setButtonSuccess`, `segmented`, `copyButton`, `holdButton`, `numberStepper`, `odometer` / `setOdometer`, and **`sideNav`** / **`sideTabs`** (see "Side navigation and side tabs").

**Motion.** Controls answer with short spring micro-interactions:

- buttons squish and lift, and `setButtonSuccess` morphs a button into a check and back;
- switch thumbs stretch and checks draw;
- tabs, `segmented` and `sideNav` slide a pill that squashes once on the way;
- overlays spring in from their origin and fade out, and tooltips morph between texts;
- toasts pile up, spread on hover and swipe away on touch;
- `holdButton` fills while held, and `numberStepper` and `odometer` roll their digits.

Each component adds only its own motion CSS, outside the classic sheet, so `kitStyles('kdl')` is unchanged.
`setKitMotion('full' | 'subtle' | 'off' | null)` sets `data-motion` on the kit host. For light-DOM widgets, put `data-motion` on the `kitScope()`. The OS "reduce motion" setting always counts as off.
Closed overlays stay in the root for about 160 ms with `data-state="closed"` while they animate out. Code that queries the root right after a close should skip `[data-state="closed"]`.
`copyButton` takes a `write` function for `GM_setClipboard`.

Behaviours: `dismissable` (Escape and outside press, stacked so the topmost layer closes first), `trapFocus`, `computePosition` / `autoPosition`, `createModal`.

Conventions:

- Classes are `<p>-ui-<block>`, `<p>-ui-<block>__<part>` and `<p>-ui-<block>--<modifier>`. Every component takes `className`.
- Stateful controls return the native element, and setters come separately.
- Overlays return `{ open, close, isOpen, element }`.
- `Content` can be a factory, which runs on first show.

### Switchers: five looks

`segmented` and `tabs` take `variant`:

- `'pill'` is the default: a raised pill on a muted track;
- `'accent'` fills the pill with the accent colour;
- `'soft'` tints it with the accent;
- `'outline'` draws a frame;
- `'underline'` slides a line under the chosen item, like classic tabs.

Every look slides the same pill, which squashes once in the direction it travels. Motion `'off'` turns the squash off. The chosen item's icon pops.
`segmented({ orientation: 'vertical' })` stacks the options, and its pill slides up and down. Tab items take an `icon`. Without `variant`, the markup is the same as before.

```ts
segmented({ ariaLabel: 'On this site', options: ['Off', 'On request', 'Automatic'], variant: 'outline', fullWidth: true, onChange });
tabs({ variant: 'underline', items: [{ value: 'a', label: 'Overview', icon: 'house', content: () => nodes }] });
```

Three modes of one setting are a segmented control, not tiles. Tiles are for options that need a picture.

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

## Side navigation and side tabs

`sideNav` is a column of buttons with a pill that slides to the current one. It can hold:

- places with an icon and a `badge`;
- action buttons (`action`), which run and leave the current item alone;
- groups under a heading;
- separators;
- a tree. An item with `children` is a branch. A branch with a `value` is also a place: a click chooses it, and the chevron opens and closes it.

When a branch is closed over the current item, the pill waits on the branch.

```ts
const nav = sideNav({
  ariaLabel: 'Settings',
  variant: 'soft',                    // 'pill' (default) | 'soft' | 'accent' | 'line'
  value: 'general',
  onChange: (value) => show(value),
  items: [
    { type: 'group', label: 'Main', items: [
      { value: 'general', label: 'General', icon: 'sliders' },
      { value: 'sites', label: 'Sites', icon: 'layers', badge: 12 },
      { label: 'Appearance', icon: 'droplet', children: [{ value: 'theme', label: 'Theme' }, { value: 'buttons', label: 'Buttons' }] },
    ] },
    { type: 'separator' },
    { label: 'Open the docs', icon: 'external-link', action: () => open(url) },
  ],
});
nav.setValue('theme');        // opens the branches above it; onChange only with setValue(v, true)
nav.setBadge('sites', 13);
nav.setCollapsed(true);       // an icon rail: labels become tooltips, badges become dots
```

Keys: the up and down arrows walk the shown items, Right opens a branch and enters it, Left closes it and climbs, and Home and End jump. The current item has `aria-current="page"`.
`destroy()` stops the pill's resize watch.

`sideTabs` puts a side nav next to a panel per item. An item's `content` is drawn the first time it opens, then kept.
The root is a size container, so the layout follows its box (a dialog or a page) and not the screen. Under 600 px of width the nav folds behind a menu button that names the current section.
`collapsible` adds a button that folds the nav into a rail (pass `railHeader`, a logo mark, to stand in for a wide `header` there; without it the header hides in the rail), and `titles` shows the section's name above its panel. The demo page itself is built with `sideTabs`.

```ts
const settings = sideTabs({
  ariaLabel: 'Settings', titles: true, collapsible: true, header: logo,
  items: [{ value: 'general', label: 'General', icon: 'sliders', content: () => generalPane() }, …],
  onChange: (value) => remember(value),
});
dialog({ title: 'Settings', size: 'xl', content: () => [settings.element] });
```

Give `sideTabs` a height (a fixed one, or a flex parent), and the panels scroll inside it.

## The settings pattern: tiles, examples, live preview

This is BetterFanbox's pattern. Options are tiles, and each tile has a sample of what it does.
The example for the chosen option shows under the control. A live mock-up redraws as values change.

```ts
import { optionSetting, schematic, cornerSample, paletteSwatch, previewSlot, colorPicker, PRESETS } from 'pinus-ui-kit';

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

### Theme pickers: a mini page and hold to peek

```ts
const card = pageMock({
  page: 'grid',                                  // 'grid' | 'post' | 'profile'
  variant: 'dense',                              // what a structural preset does, drawn small
  colors: { bg, surface, text, muted, accent },  // missing ones come from the kit theme
  radius: theme.vars['--radius'], gap: '16px',   // the full-size values; drawn scaled down
  caption: 'More, smaller cards',
});
const eye = peekButton({
  ariaLabel: `Preview ${name} on this page`,
  title: 'Hold to see the page with this theme',
  hint: `Previewing ${name}`,                    // a pill at the bottom while held
  disabled: !appliesHere, disabledTitle: 'This theme does not apply to this page',
  onStart: () => putThemeOnPage(theme),
  onEnd: () => takeThemeOff(theme),              // always follows an onStart
});
```

- `pageMock` draws a 152 × 96 px page (120 × 76 on narrow screens): sidebar, header, banner, then cards, a post or a profile. Variants: `dense`, `rail`, `compact-header`, `reader`, `compact-profile` and `dim`. It is plain markup and CSS, so a list of dozens of themes stays cheap. `mockLength(value, factor, max)` is the scaling it uses for radius and gap.
- `peekButton` is an eye button you press and hold (mouse, finger, Space or Enter). While it is held, the kit's dialogs, sheets and popovers fade out so the page shows through; give your own panels the class `<prefix>-peek-hide` to fade them too. Letting go, losing focus, switching tabs or pressing Escape ends the peek; Escape then goes no further, so the dialog stays open. Only one peek runs at a time, and `stopPeek()` ends it from outside (call it when your settings dialog closes).

## Image viewer

`lightbox` is a full-screen viewer for a list of pictures. Your project fills its two slots:

```ts
const box = lightbox({
  items: links.map((a) => ({
    src: a.dataset.originalPath ?? a.href, fallback: a.href, data: a,
    thumb: a.querySelector('img')?.src,               // drawn at once, swapped for the original in place
    width: 2400, height: 1600,                         // optional: the thumbnail then never jumps
    alt: 'What it shows', caption: 'Shown under the picture',
  })),
  counter: true,                                     // "3 / 12"
  controls: ['zoom', 'rotate', 'slideshow', 'fullscreen'],   // optional built-in buttons
  thumbnails: true,                                  // optional strip from `thumb`
  actions: (box) => [downloadBtn, copyBtn],          // toolbar, before the close button
  layer: (box) => settingsPanel,                     // your own UI above the picture
  onChange: (i, item) => resetFor(item),             // a new picture is about to load
  onLoad: (img, item, box) => box.setDisplay(translated ?? null),
});
box.open(index, { from: (i) => thumbnails[i] });     // grows out of the thumbnail, flies back on close
```

- **Showing a picture:** it is drawn on a canvas in device pixels, while zoom, position and gestures are in CSS pixels. Each picture is decoded off the main thread (`img.decode()`) before its first frame. A big one gets a copy scaled down by `createImageBitmap`, drawn while it is at fit size.
- **Loading:**
  - The page's thumbnail (the `<img>` in `from`) or the item's `thumb` shows at once, then the original replaces it where it stands.
  - The neighbours on each side load ahead (`preload`, default 1), so paging is instant, and far pictures are let go.
  - A picture that fails tries `fallback`, then shows an error with a retry button (and calls `onError`).
- **Gestures:**
  - Zoom: the wheel zooms around the pointer, and trackpad pinch and finger pinch work too. A double tap or double click zooms to 2.5× or back to fit.
  - Pan: drag, and the picture glides on when released. Edges and zoom limits stretch and spring back.
  - Paging: at fit size a sideways swipe pages, with the next picture following the finger (the mouse too).
  - Closing: a drag up or down closes as the backdrop fades (`closeOnSwipe: false` turns it off), and so does pinching well below fit. A click beside the picture closes too (`closeOnBackdrop: false` turns it off), while a finger tap shows or hides the toolbar.
- **Keys:**
  - ← → page, plus Home and End.
  - \+ and − zoom, 0 fits, 1 is 1:1.
  - R rotates (Shift+R back), P plays the slideshow and F toggles fullscreen, when their control is on.
  - Escape closes the viewer, but first closes any popover from the toolbar.
  - The site never sees these keys while the viewer is open.
- **Your layer:** keys pressed inside your layer (sliders, fields) are left to those controls. Claim other keys with `ownsKey(event)`.
- **Built-in controls** (texts come from `labels`):
  - `zoom`: − and + buttons;
  - `rotate`;
  - `slideshow`: a new picture every `slideshowInterval` ms (default 4000), with a progress bar; a press on the picture stops it;
  - `fullscreen`: the page, which the viewer covers; hidden where the browser has no Fullscreen API.
- **Screen readers:** the canvas is `role="img"` named by `alt` (or the caption), and a hidden status line reads "3 / 12: …" on every change.
- **Motion:** springy and short, from the kit's motion tokens. `setKitMotion('subtle')` drops the overshoot, and `'off'` or the OS "reduce motion" setting makes everything jump.
- **Mounting:** the viewer mounts in the kit root, so it follows fullscreen and site CSS never reaches it. It locks page scroll, traps focus and is `aria-modal`. Nothing runs while it is closed.
- **On the page:** pointer input is drawn once per frame, the canvas is measured once per gesture, and the idle timer restarts at most every 200 ms.
- **`setDisplay(source)`:** draws another picture (a translated copy at 2×, a filtered version) stretched over the original's size. Zoom and position survive the switch. `setDisplay(null)` shows the original again.
- **Toggle buttons:** `setActionState(button, on)` colours a toolbar toggle and sets `aria-pressed`.
- **The handle:** `open`, `close`, `go`, `prev`, `next`, `index`, `item`, `setItems`, `image`, `loaded`, `zoomIn`, `zoomOut`, `rotate`, `toggleFullscreen`, `play`, `pause`, `playing`, `retry`, `view()` (the zoom canvas), `element()`, `toolbar()` and `layer()`.

The engine works on its own, in any box with a size:

```ts
const view = zoomCanvas({ onSwipe: (dir) => page(dir), onDismiss: () => close(), afterDraw: (ctx) => drawBoxes(ctx) });
container.append(view.element);
view.setSource(img);                   // fits it
view.setSource(full, { upgrade: true });   // the same picture in better quality, kept where it stands
view.setNeighbours({ prev, next });    // drawn beside it while a swipe drags it
view.zoomTo(2); view.fit(); view.rotate(1); view.toContent(x, y);
```

The arithmetic is exported as pure functions: `fitZoom`, `fitted`, `zoomAround`, `wheelZoom`, `wheelScale`, `pinchView`, `rubberBand`, `rubberView`, `clampToBounds`, `softZoom`, `turnedSize`, `toContent` and `toView`.

## Video player

`videoPlayer` is a complete player drawn with the kit. It has no dependencies (no Plyr, no `@require`), so it bundles into a userscript that Greasy Fork accepts.

It covers what Plyr 3.7 does in a project like Kemono, and more. Bundled alone with its CSS and icons, minified, it is 84 KB (24 KB gzip), against 113 KB (33 KB gzip) for Plyr's script without its CSS and icon sprite. While playing, it writes to the page only what changed: the time text once a second, and the bar by transforms. Its icons are rebuilt only when they change, the mouse restarts the hide timer at most every 200 ms, and the seek bar is measured once per hover or resize.

```ts
const player = videoPlayer({
  playlist: videos.map((v) => ({ src: v.url, title: v.name, poster: v.thumb, tracks: [] })),  // or source: url
  store: { get: (k) => GM_getValue(k), set: (k, v) => GM_setValue(k, v) },   // any sync key-value store
  storePrefix: 'kdl.',
  labels: { play: () => t('player.play'), /* … every label can be a factory */ },
  actions: (p) => [downloadButton],      // your buttons in the bar, before speed / loop / fullscreen
  onSelect: (i, source) => markActive(i),
});
container.append(player.element);
```

- **Controls:**
  - play/pause and a big play button before the first start;
  - a seek bar you can drag, showing the buffered part and the time under the pointer;
  - volume, which opens on hover;
  - time, a speed menu, loop, captions (when tracks exist), AirPlay (Safari, when a target is around), picture in picture, fullscreen, and the playlist toggle.
  
  Choose and order them with `controls: ['play', 'volume', 'time', 'speed', 'quality', 'loop', 'captions', 'cast', 'airplay', 'pip', 'fullscreen', 'playlist']`. They hide after 2.5 s without movement while playing, or as soon as the mouse leaves the player, and stay while the pointer is on them or a menu is open.
- **Time:** a click switches between elapsed and remaining (`remainingTime: true` starts with remaining). The wheel over the volume changes it.
- **Captions:** the player draws the cues itself, above the controls while they show. With several tracks the CC button opens a language menu, and the choice is remembered (`player.captionsLang`). The track used is the chosen language, else the track marked `default`, else the page's language, else the first.
- **Fullscreen:**
  - Where the Fullscreen API is missing (iPhone), the player fills the window itself and keeps its controls, gestures and captions; Escape leaves. `nativeFullscreen: true` hands the bare video to the system player instead.
  - On a phone, a landscape video turns the screen sideways where the browser allows it.
- **System media controls:** the title, play and pause, seeking, and next and previous in the playlist show on the lock screen, headset keys and the browser's media hub (`mediaSession: false` turns this off). The player that played last owns them.
- **Several players on a page:** starting one pauses the others (`autopause: false` turns this off). With `keyboard: 'global'`, only the player used last answers the keys.
- **Streams (HLS, DASH):** the kit imports no streaming library. Give the player the one your project bundles, and it is used for sources the browser cannot play itself, and for HLS in every browser but Safari (Chrome's native HLS has no levels to pick; Safari's keeps AirPlay):

  ```ts
  import Hls from 'hls.js';
  import * as dashjs from 'dashjs';
  videoPlayer({ source: 'https://…/master.m3u8', engines: [hlsEngine(Hls), dashEngine(dashjs)] });
  ```

  A source is HLS by its type (`application/vnd.apple.mpegurl`) or a `.m3u8` URL, DASH by `application/dash+xml` or `.mpd`. A fatal hls.js media or network error is retried once before the error screen. Another library (shaka, a DRM player) plugs in through the same `PlayerEngine` interface: `canPlay(source, video)`, then `attach(video, source, { qualities, switched, fail })` returning `{ setQuality?, destroy }`. The demo's `streams.html` page plays public HLS and DASH test streams through hls.js and dash.js.
- **Quality:** a stream's levels appear in a menu with Auto, which shows the level playing ("Auto · 720p"). Plain files in several sizes go in `source.qualities: [{ src, height, label? }]`; switching keeps the time and the play state. The picked height is remembered (`player.qualityHeight`) and used for the next video. Without a remembered height, files start at the largest that fits the screen.
- **Casting:** the cast button uses the browser's Remote Playback API (Chromecast and other devices in Chrome), with no Cast SDK, and shows only while a device is around. It hides for streams played through an engine, which a device cannot open by URL. Safari has the AirPlay button instead.
- **A video that cannot be played** (a codec the browser lacks, a missing file) shows a message and a link to the file instead of a black box.
- **Keys** (when the player has focus, or `keyboard: 'global'`):
  - `k` or Space: play;
  - ← →: seek by the seek step; ↑ ↓: volume;
  - `m`: mute; `f`: fullscreen; `l`: loop; `c`: captions;
  - `<` `>`: speed;
  - `0`–`9`: jump to 0–90%; Home and End.
  
  Keys typed into fields are left alone. Keys pressed in the player are taken on the player itself, before the page's own key handlers see them. With `keyboard: 'global'`, keys pressed elsewhere on the page work too, except the arrows, Home and End, which stay the page's (scrolling, galleries, next post); `globalKeys: 'all'` takes those as well.
- **Gestures (`playerGestures`):**
  - Middle: tap to play or pause (an icon flashes), double tap for fullscreen.
  - Sides: tap to show or hide the controls, double tap to seek. Further taps keep seeking: +10, +20, +30.
  - In fullscreen, by touch: swipe up and down on the right for volume, on the left for brightness.
- **Playlist:** a list beside the video. It moves under the video when the player itself is narrow (a container query, so a player in a small card behaves like one on a phone). The next video plays at the end unless looping (`advance: false` turns that off).
- **Remembered** in your store, under `player.<name>` (with `storePrefix`):
  - volume, mute, speed, loop and captions, as last used;
  - autoplay, the seek step, gestures, and resuming each video where it was left (`player.pos.<src>`).
  
  The project's defaults go in `defaults`.
- **Settings rows:** `playerSettings({ store })` returns kit setting rows that use the same keys: default speed, default volume, seek step, autoplay, loop, captions, gestures and resume. Put them in any settings panel.
- **The handle:** `play`, `pause`, `togglePlay`, `seek`, `seekBy`, `select`, `setSource`, `setPlaylist`, `setVolume`, `setMuted`, `setRate`, `setLoop`, `setCaptions`, `toggleFullscreen`, `togglePip`, `showControls`, `prefs`, `relabel` (after a locale change) and `destroy`.

The gestures work on any player through a small adapter, Plyr included:

```ts
const off = playerGestures(plyr.elements.container, {
  media: () => plyr.media,
  togglePlay: () => plyr.togglePlay(),
  showControls: (show) => plyr.toggleControls(show),
  controlsHidden: () => plyr.elements.container.classList.contains('plyr--hide-controls'),
  toggleFullscreen: () => plyr.fullscreen.toggle(),
}, { seekStep: 10, formatSeek: (n) => t('seek', { n }) });
```

The helpers are exported too: `isHls`, `isDash`, `playsNatively`, `formatTime`, `seekTo`, `seekBy`, `seekWindow` (live streams included), `bufferedEnd`, `sideOf`, `toggleFullscreen`, and `readPlayerPrefs` / `writePlayerPref`.

## Material You (M3 Expressive)

A skin restyles the kit's own markup, so the same `button()`, `switchControl()` and `progress()` calls draw Material 3 Expressive. What it changes:

- buttons become pills that morph into rounded squares while pressed;
- `variant: 'secondary'` becomes a tonal button;
- the switch gets an outlined track, and its thumb grows and shows a check;
- the slider gets a thick track and a bar handle;
- progress becomes the wavy line (a 40px sine that travels, and lies flat near 0% and 100%), then a gap, the flat rest of the track and a stop dot; a ring becomes M3's wavy circle (48px, 1.6px waves) with a gap before its track;
- fields are outlined, surfaces use M3's containers and radii;
- the motion is M3 Expressive's spring scheme with its real stiffness and damping: pills and switch thumbs bounce, colours settle without overshoot, pressed buttons and items squeeze and spring back.

The colours come from one seed. `materialScheme` builds tonal palettes, where tone is CIELAB L* as in M3's HCT, and from them every role for light and dark: primary, containers, surfaces, outline, inverse. The baseline seed `#6750a4` gives Google's baseline scheme to within a few RGB steps.

```ts
setKitSkin('material');                                  // the kit host: dialogs, popovers, toasts
applySkin(scope, 'material');                            // a light-DOM .<prefix>-scope
applyMaterial(getKitHost(), seed, { dark: true });       // every kit token, plus --<prefix>-m3-<role>
applyMaterial(scope, seed, { dark: true, variant: 'vibrant' });   // 'tonal' (default) | 'vibrant' | 'neutral'
materialScheme('#6750a4', { dark: true }).primaryContainer;       // the roles as hex
```

The skin also works over any other theme or palette, because each M3 role falls back to a kit token. `setKitSkin(null)` and `applySkin(scope, null)` go back to the kit's own look.
Motion `'off'`, motion `'subtle'` and the OS "reduce motion" setting still win over the skin's springs, and the wave stops.
The skin is its own style def (`skin-material`). A project that never calls it carries none of it.

## Themes, palettes, presets

- Dark is the default (no attribute). Use `setKitTheme('light' | 'dark' | 'system' | null)` for the kit root, or `data-theme` on a `.<p>-scope`.
- `setKitAccent('green' | … | null)` sets `data-accent` on the host and uses the `ACCENTS` names. For your own names, add CSS that sets `--<p>-primary`, `--<p>-ring` and the icon tokens.
- `applyPalette(node, palette | null)` derives every token from four colours (`bg`, `surface`, `text`, `accent`) and sets them inline through the CSSOM. `applyAccent(node, hex | null)` sets only the accent and always wins over the palette. `applyTokens(node, tokens, channel)` is the general form.
- `PRESETS` (dark, midnight, dim, nord, dusk, forest, rose, coffee, sepia, paper) and `ACCENTS` come from BetterFanbox. Helpers: `paletteTokens`, `accentTokens`, `isDarkPalette`, `mixHex`, `readableOn`, `parseColor`, `normalizeHex`, `hexToHsv` / `hsvToHex`.
- The site-theme layer is `paletteVars(base, { backdrop, surfaceOpacity })`, which returns the `--<p>-t-*` variables, plus `paletteVarsCss`, `backdropLayers`, `backdropCss` and `safeImageUrl`.
- `kitThemeTokens('dark' | 'light')`, `kitDarkTokens()` and `kitIconTokens()` return the token maps, for mapping onto markup the kit does not own.
- The colour tokens have shadcn/ui's names (`background`, `card`, `primary-foreground`, `muted`, `border`, `ring`…) with your prefix, so a shadcn theme's colours map one to one.
- The demo's **Create** page makes a theme (style, base colour, theme colour, fonts, radius, mode) on a canvas of real cards and gives it back as CSS, as TypeScript, or as a short preset code.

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
- `img-src` is a separate directive. The checkbox tick and the select chevron are small `data:` SVG images in the CSS, and a page whose `img-src` lacks `data:` hides them. Backdrop pictures (`backdropCss`) need their host allowed in `img-src`. The video player needs `media-src` for its sources (`blob:` for recorded clips).
- Nothing evaluates strings (`eval`, `new Function`), and nothing writes markup, so the kit works under Trusted Types and under the MV3 extension CSP.

## Where it runs

The same code serves a website, a userscript and a browser extension. What differs is where the UI lives and who stores settings.

- **A website** (the kit in the site's own bundle):
  - Overlays go into the kit's own host on `<html>`, or render in place with `kitScope`.
  - Server-rendered pages are fine, because nothing runs on import.
  - Give every copy of the kit on one page its own prefix. Two copies with the same prefix share one host and one stylesheet.
  - Each copy's Escape closes only its own top layer.
- **Userscripts** (Tampermonkey, Violentmonkey, AdGuard on desktop and Android):
  - No `GM_*` and no `@require`. The kit bundles into your script as readable code, which Greasy Fork and Sleazy Fork accept, since external libraries are only allowed from approved CDNs.
  - Storage is yours: pass `GM_getValue`/`GM_setValue` to the player as `store`.
  - Elements from the page realm (`unsafeWindow`, iframes, a Firefox sandbox) are recognised by `nodeType`/`localName`, never `instanceof`.
  - On AdGuard for Android, bottom sheets use `--<p>-kb` for the keyboard.
- **Extensions** (MV3, Chrome and Firefox):
  - **Content scripts:** like a userscript. Use `configureKit({ root })` when the extension owns a shadow root.
  - **Popup, options page and side panel:** the kit can draw the whole page. Render the main UI in place (`ensureKit()` + `kitScope(document.body)`, or `mountKitStyles` on your own root), and keep overlays for real overlays.
  - **Popup size:** a popup is as big as its content. Give `body` a `min-width`/`min-height` big enough for any dialog you open, or prefer sheets and popovers there.
  - **Storage:** `chrome.storage` is async. Load it into memory at startup and write through, and the sync `store` interface works.
- **A filter or transform on `<html>`** (Dark Reader's filter mode, some site themes) moves and recolours `position: fixed` overlays. Put the host in `body` instead: `configureKit({ container: () => document.body })`.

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
The look and the token names follow [shadcn/ui](https://ui.shadcn.com) (MIT); the code is the kit's own, since shadcn/ui is React and Tailwind source to copy, not a package.

MIT license.
