# Migrating to pinus-ui-kit

Each project replaces its `src/ui/kit` copy with the package. Install it the same way everywhere:

```sh
npm i -D github:bropines/pinus-ui-kit#v0.10.0
```

If the lock file records `git+ssh://git@github.com/…`, switch it to `git+https://github.com/…` so `npm ci` works on CI without an SSH key (see README, Install).

## Changes in 0.10.0

- **New:** `alert` (inline callout banner with `default` / `destructive` / `warning` / `success` variants, auto-picked icon, optional action and dismiss button) and `chip` (interactive pill/tag with optional muted namespace `prefix`, `active` state, `icon`, `onClick` and `onRemove`). Nothing changes in projects until they import them.

## Changes in 0.9.0

`progress({ shape: 'circle', size })` draws a ring; `setProgress()` fills it like a bar (null spins). The Material skin draws it as M3's wavy circle. Nothing to change in projects.

## Changes in 0.8.1

The Material skin's motion now uses M3 Expressive's real springs, and its wavy progress is a proper sine. `setProgress()` adds `data-edge="start"` up to 10% and `data-edge="end"` from 95%. Nothing to change in projects.

## Changes in 0.8.0 (every project)

- **New:** the Material 3 Expressive skin (`setKitSkin`, `applySkin`) and the M3 colour scheme from a seed (`materialScheme`, `materialTokens`, `applyMaterial`, `tonalPalette`, `hctColor`, `hctOf`). Nothing changes until a project calls them.
- A project could offer "Material You" as a theme choice: call `setKitSkin('material')` and `applyMaterial(host, accent, { dark })` with the user's accent as the seed.

## Changes in 0.7.0 (every project)

- **New:** `sideNav` and `sideTabs`, `variant` on `segmented` and `tabs`, `segmented({ orientation: 'vertical' })`, and `icon` on tab items. Without the new options the markup is unchanged, so Kemono's class names stay the same.
- **The sliding pill moves by the `translate` property, not `transform`.** Its box is now measured up the offsetParent chain, so nested items work.
  If your own CSS moved or restyled the pill with `transform` on `.P-ui-seg[data-pill]::before` or `.P-ui-tabs__list[data-pill]::before`, use `translate` instead.
- The pill squashes once on each move. `setKitMotion('off')` and the OS "reduce motion" setting turn the squash off.
- New strings: `expand`, `collapse` and `sections` (side tabs). Pass them in `configureKit({ strings })` if you translate the kit.

## The rename (0.3.0)

The package is now `pinus-ui-kit` (repo `bropines/pinus-ui-kit`; the old URLs redirect). Change the dependency to `github:bropines/pinus-ui-kit#v0.10.0` and replace `'userscript-ui-kit'` with `'pinus-ui-kit'` in imports.

## kemono-download-button (prefix `kdl`)

With prefix `kdl`, the classic CSS equals the current kit byte for byte, and so do the light-DOM copy, `LAYERS`, `HOST_Z_INDEX` and every class, id and data attribute (`#kdl-root`, `kdl-ui-*`, `--kdl-*`, `.kdl-scope`, `.kdl-tokens`, `data-kdl-dismiss-ignore`, `kdl-kit-styles`). The only CSS change is `--kdl-radius: 8px` instead of `0.5rem`.

1. Call `configureKit` at startup, before any kit call:
   ```ts
   configureKit({
     prefix: 'kdl',
     icons: (name, cls) => icon(name as IconName, cls),   // config/icons.ts stays yours
     strings: { close: () => t('common.close'), dismiss: () => t('common.dismiss'), notifications: () => t('common.notifications') },
     container: () => document.body,                      // where #kdl-root lived; optional
   });
   ```
2. Replace imports from `../kit` (or `src/ui/kit`) with `'pinus-ui-kit'`. The names are the same, except for these:
   - `KIT_ROOT_ID` becomes `kitRootId()`.
   - `kitStyles` and `lightDomKitStyles` become functions: `kitStyles()`, `lightDomKitStyles()`.
   - `KIT_DARK_TOKENS` becomes `kitDarkTokens()`. It returns the `--kdl-*` variables only, without `colorScheme: dark`; set `color-scheme` yourself if you relied on it. `kitIconTokens(onPrimary, muted)` is unchanged.
   - `kitIcon` comes from the package and uses your registry through `icons`.
3. `ensureKit()` keeps the `<style id="kdl-kit-styles">` first in `<head>`. To mark it with `keepInHead`, pass `ensureKit({ onStyleElement: keepInHead })`.
   On a CSP page that blocks it, the kit switches to an adopted sheet by itself.
4. The shadow root now gets its CSS through `adoptedStyleSheets` instead of `<style id="kdl-kit-shadow-styles">`.
   That element still appears where constructed sheets are missing. Nothing else selects it.
5. Changes in behaviour:
   - Dialogs and sheets close on a *click* on the overlay, not on pointerdown.
   - The host has `all: initial !important` and the font set inline.
   - The host follows the fullscreen element.
   - Each component's CSS is added the first time it is drawn. Call `kitStyles()` if you need the whole sheet as a string.
6. **Image viewer (0.2.0):** `features/kui/lightbox.ts` keeps the Lens part and hands the rest to `lightbox`:
   - The canvas, zoom, gestures, paging, keys, scroll lock and fade go to the kit.
   - `actions` returns your download, copy, Lens search, translate and panel buttons. `layer` returns `createLensPanel(…)`, and its sliders keep their arrow keys.
   - Paging resets the translation in `onChange`. `onLoad` starts `requestRender('final')`, with `image().src` as the address that actually loaded.
   - Draw the translation with `box.setDisplay(translationCanvas)`, and turn it off with `setDisplay(null)`.
   - Toggles use `setActionState(btn, on)`. The Ask popover closes on Escape before the viewer does, through the shared layer stack.
   - Items are `{ src: link.dataset.originalPath || link.href, fallback: link.href, data: link }`.
   - Classes become `kdl-ui-lightbox*` and `kdl-ui-zoom*`. The ids `#kui-lightbox` and `#kui-image-canvas` are gone. The viewer locks scroll on `<html>`, not on `body`.
   - **0.5.0 changes in behaviour:**
     - A picture that fails (after `fallback`) shows an error with a retry button inside the viewer instead of a toast. `onError` is still called, so drop Kemono's own toast if it doubles up.
     - A click beside the picture closes the viewer (`closeOnBackdrop: false` keeps it open), and so does a drag up or down at fit size (`closeOnSwipe: false`).
     - At fit size a mouse drag pages or closes; it no longer does nothing.
     - `onLoad` fires one microtask after the picture is ready, and `onViewChange` once per frame instead of on every event.
     - The backdrop is now the child `.kdl-ui-lightbox__backdrop`; CSS that coloured `.kdl-ui-lightbox` itself must move there.
     - New, optional: `thumb`, `width`, `height`, `alt` and `caption` on items, and the `controls`, `thumbnails` and `preload` options. Passing `thumb` (the post's preview) makes the picture show at once.
7. **Video player (0.3.0):** `features/kui/videoGallery.ts` keeps finding the site's videos and hiding the originals, and hands the rest to `videoPlayer`. Plyr and its `@require` go away:
   - The list, playlist toggle and Plyr setup become `videoPlayer({ playlist: videosData.map((v) => ({ src: v.src, title: v.title, type: 'video/mp4' })), store, storePrefix: 'kui.', labels })`. Add `container.append(player.element)`.
   - `playerGestures.ts` is built in, with the same zones, timings and seek streak. It adds volume and brightness swipes in fullscreen.
   - The loop button (`addLoopControl`) is built in. Loop is remembered as `player.loop`; the old `kui.video.loop` value can be copied over once.
   - The aspect ratio on `loadedmetadata` is built in.
   - The `flushHiddenOriginalListeners` / htmx hooks and the Fluid Player guard stay in Kemono: they deal with the site's own players, not ours. Call `player.destroy()` where `destroyVideoGallery` destroyed Plyr.
   - Labels: `plyrI18n()` becomes `labels` (`play`, `pause`, `mute`, `unmute`, `volume`, `seek`, `speed`, `normal`, `loop`, `captions`, `pip`, `fullscreen`, `exitFullscreen`, `playlist`, `player`).
   - The player settings section becomes `...playerSettings({ store, storePrefix: 'kui.', labels })`.
   - CSS: remove `kuiPlyr.styles.ts` and the `--plyr-*` mapping. Classes are `kdl-ui-player*` and `kdl-ui-gesture-*`.
   - To keep Plyr instead, call `playerGestures(host, adapter)` on it (README, "Video player") and keep the rest as it is.
   - **0.4.0:** Kemono's Plyr ran with `keyboard: { global: true }`, so its keys worked without focusing the player. Pass `keyboard: 'global'` to keep that. With several players on a page, only the one used last answers. Outside the player the arrows, Home and End stay the site's (its next-post keys keep working); inside it they seek and change the volume, before the site sees them.
   - **0.4.0:** new labels: `captionsOff`, `airplay`, `remaining`, `error`, `openFile`. Without them the English defaults show.
   - **0.5.0:** new labels `cast`, `quality` and `auto`. The quality and cast buttons appear on their own when they apply; Kemono's plain mp4 files need nothing.
   - **0.6.0:** with `hlsEngine`, hls.js now plays HLS everywhere but Safari (Chrome's own HLS has no levels to pick). Picking Auto in the quality menu forgets the remembered height. Kemono passes no engines, so nothing changes for it.
8. **Theme previews (0.6.0):** `src/ui/settings/themePreview.ts` keeps only what is Kemono's (`compileTheme`, `scopeSelector`, the preset table, `pageDefaults()`, the i18n names) and hands the drawing to the kit:
   - `themeThumbnail(theme)` becomes `pageMock({ page, variant, colors, radius: v['--kdl-radius'], gap: v['--kdl-grid-gap'], font: v['--kdl-font'], caption })`. The page `creator` is now `profile`, and the variant `creator-compact` is now `compact-profile`. `colors` takes `{ bg, surface, text, muted, accent }` from `theme.vars['--kdl-site-*']` over `pageDefaults()`; `muted` falls back to `text` by itself.
   - `peekButton(theme)` becomes the kit's `peekButton({ ariaLabel, title, disabled: !applies, disabledTitle, hint, onStart, onEnd })`. `onStart` adds the `<style id="kdl-peek-theme">` with the compiled theme, and `onEnd` removes it. The kit fades the dialog and shows the hint itself, so drop the `kdl-peek` class on the root, `peekHint` and `themePreviewStyles`.
   - Call the kit's `stopPeek()` where Kemono called its own.
   - Classes change from `kdl-tp*` to `kdl-ui-pm*`, and from `kdl-tp-peek*` to `kdl-ui-peek*`.
9. Delete `src/ui/kit/` and keep `demo.ts` only if you still want the in-script demo. The package demo covers every component.

## lens-translate-userscript (prefix `lt`)

Lens keeps its own shadow root and host:

```ts
configureKit({
  prefix: 'lt',
  root: () => uiRoot(),          // the kit styles this root and portals into it; no second host
  icons: (name, cls) => icon(name, cls),
  strings: { close: () => t('close'), search: () => t('search'), noResults: () => t('noResults') },
});
```

- The rules from the Lens debugging sessions are built in. Keep moving the host into the fullscreen element yourself, since with `root` the kit does not own the host.
  - CSSOM only;
  - px only;
  - `data-theme`/`data-accent` on the host (`setKitTheme`, `setKitAccent`, or set them yourself);
  - sheets close on click;
  - no close on resize;
  - `--lt-kb` from visualViewport, written onto your root's host (`uiRoot().host`), so you can drop your own measuring code.
- **Languages:** `combobox({ options, value, ariaLabel, onChange })`, or `optionSetting({ mode: 'combobox', … })` to get the example line too.
- **Schematics:** tile `preview` takes any element. Either pass your `ui/schematics.ts` renderer as is, or map your shapes to the kit's `schematic(shapes)`. The shape types are the same, plus an `accent` tone.
  To keep your colours, pass `toneClass: (tone) => 'lt-schem--' + tone`.
- **Live preview:** `previewSlot({ render: (frame) => { void drawPreview(frame); } })`. Returning nothing leaves the frame to your async renderer. Call `refresh()` on input (it is coalesced, or set `debounce: 150`).
- **Locale switch:** build the settings panel with `redrawable(panel, build)` and call `localeChanged()`. Give controls a `key` (or `name`) so unsaved values survive.
- **Settings panel (0.7.0):** the panel's own sidebar and panes can become `sideTabs({ items, titles: true })`. It brings the sliding pill, groups, a tree for sub-pages, an icon rail, and a menu button on narrow screens. Search can stay in `header`. The per-site mode is `segmented({ fullWidth: true })`.
- **Theme:** `--lt-*` tokens. To map your existing `--lt-*` names, add CSS through `addKitStyles` or `applyTokens(host, map)`.

## BetterFanbox (prefix `pfd`)

```ts
configureKit({ prefix: 'pfd', icons: (name, cls) => icon(name, cls), strings: { close: () => t('common.close'), /* … */ } });
```

- `src/ui/kit` goes away. Imports change as for Kemono.
- `src/ui/colorPicker.ts` becomes `colorPicker` from the package. It has the same options plus `key`.
  The classes become `pfd-ui-cp-*` (was `pfd-cp-*`). The eyedropper is now a real kit button, so the old `pfd-ui-button` class, which had no CSS, is gone.
- `src/ui/previews.ts`: `paletteSwatch`, `splitSwatch`, `colorDot`, `glyph`, `cornerSample` and `backdropSample` come from the package, with classes `pfd-ui-sw-*` (was `pfd-sw-*`).
  `dockSample`, `cornerOfScreen`, `panelPreview` and `sitePreview` stay in BetterFanbox as tile previews and `previewSlot` renderers. Wrap them in `previewSlot({ render })` and call `refresh()` instead of redrawing the whole list.
- `src/ui/kitPalette.ts` → `paletteTokens`, `accentTokens`, `mixHex`, `readableOn` (the prefix comes from `configureKit`). Keep `setSitePalette`/`getSitePalette` in the project.
- `PRESETS`, `parseHex`, `isDarkPalette`, `paletteVars`, `backdropLayers`, `backdropCss` and `safeImageUrl` come from the package.
  `ACCENTS` no longer has `fanbox`: spread it, `{ fanbox: '#0096fa', ...ACCENTS }`.
  `paletteVars` now returns a variables object. Use `paletteVarsCss(base, ':root', opts)` for the old `:root{…}` string, and `applyTokens(node, paletteVars(base))` instead of `style.cssText +=`.
  The colour remap (`mapColor`, `themeSheets`…) is Fanbox-specific and stays.
- `settings.ts`: `optionTiles(m, s, …)` becomes `optionTiles({ options, value, ariaLabel, onChange })`, with arrow keys now.
  `settingRow` with `example` replaces the `.pfd-set__example` markup, and `setSettingExample(row, text)` updates it without a rerender.
  `optionSetting` builds the whole row from `options[].example` (your `optionHints`).
  The classes become `pfd-ui-set*`, `pfd-ui-tiles` and `pfd-ui-tile*` (were `pfd-set*`, `pfd-tiles`, `pfd-tile*`). Update `appStyles` overrides that select them.
- Remove the moved CSS blocks (`.pfd-tiles`, `.pfd-tile`, `.pfd-sw-*`, `.pfd-cp-*`, `.pfd-mock`, `.pfd-set*`) from `src/ui/styles.ts`.
  Keep `.pfd-lookpv` and `.pfd-sitepv`, which are BetterFanbox's own mock-ups.
