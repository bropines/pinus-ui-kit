// CSS of the settings pattern (from BetterFanbox): option tiles with samples, setting rows with the
// chosen option's example, swatches, the live mock-up frame, the colour picker and schematics.
// Kit tokens only, px only, `__P__` for the prefix.

import { defineStyles, type StyleDef } from '../core/registry';

export const tilesStyles: StyleDef = defineStyles(
  'tiles',
  400,
  String.raw`
.__P__-ui-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(var(--__P__-tile-min, 104px), 1fr)); gap: 6px; width: 100%; }
.__P__-ui-tile { display: flex; flex-direction: column; align-items: stretch; gap: 5px; padding: 6px; border-radius: calc(var(--__P__-radius) + 2px); cursor: pointer;
  border: 1px solid var(--__P__-border); background: var(--__P__-card); color: var(--__P__-foreground); font: 500 11px/1.25 var(--__P__-font); text-align: left;
  transition: border-color .15s, box-shadow .15s, transform .15s; }
.__P__-ui-tile:hover { border-color: color-mix(in srgb, var(--__P__-foreground) 30%, var(--__P__-border)); }
.__P__-ui-tile:active { transform: scale(.97); }
.__P__-ui-tile[aria-checked="true"] { border-color: var(--__P__-primary); box-shadow: 0 0 0 1px var(--__P__-primary); }
.__P__-ui-tile:disabled { opacity: .5; cursor: not-allowed; }
.__P__-ui-tile:focus-visible { outline: 2px solid var(--__P__-ring); outline-offset: 2px; }
.__P__-ui-tile__sample { display: grid; place-items: center; height: var(--__P__-tile-sample, 38px); border-radius: var(--__P__-radius); overflow: hidden; background: var(--__P__-muted); }
.__P__-ui-tile__sample > svg { max-width: 100%; max-height: 100%; }
.__P__-ui-tile__label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.__P__-ui-tile__hint { color: var(--__P__-muted-foreground); font-weight: 400; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`
);

export const rowStyles: StyleDef = defineStyles(
  'set-row',
  410,
  String.raw`
.__P__-ui-set { display: grid; grid-template-columns: 1fr auto; gap: 4px 16px; align-items: center; padding: 10px 2px; border-bottom: 1px solid var(--__P__-border); }
.__P__-ui-set:last-child { border-bottom: 0; }
.__P__-ui-set--stack { grid-template-columns: 1fr; }
.__P__-ui-set__label { font-size: 13px; font-weight: 500; }
.__P__-ui-set__badge { margin-left: 8px; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .05em; color: var(--__P__-warning); }
.__P__-ui-set__hint { grid-column: 1 / -1; font-size: 12px; color: var(--__P__-muted-foreground); line-height: 1.45; }
.__P__-ui-set__control { display: flex; align-items: center; gap: 6px; justify-content: flex-end; min-width: 0; }
.__P__-ui-set--stack .__P__-ui-set__control { justify-content: stretch; }
.__P__-ui-set--stack .__P__-ui-set__control > * { flex: 1 1 auto; }
.__P__-ui-set__control input[type="number"] { width: 96px; }
.__P__-ui-set__control .__P__-ui-select { min-width: 150px; }
.__P__-ui-set__unit { font-size: 12px; color: var(--__P__-muted-foreground); }
.__P__-ui-set__example { grid-column: 1 / -1; font-size: 12px; line-height: 1.45; color: var(--__P__-foreground); opacity: .78; padding: 6px 8px;
  border-radius: var(--__P__-radius); background: var(--__P__-muted); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.__P__-ui-set__example[hidden] { display: none; }
`
);

export const swatchStyles: StyleDef = defineStyles(
  'swatches',
  420,
  String.raw`
.__P__-ui-sw { display: block; width: 100%; height: 100%; }
.__P__-ui-sw-dot { display: block; width: 18px; height: 18px; border-radius: 999px; box-shadow: 0 0 0 2px rgba(255,255,255,.18), 0 1px 3px rgba(0,0,0,.3); }
.__P__-ui-sw-dot--none { background: transparent; border: 1.5px dashed var(--__P__-muted-foreground); box-shadow: none; }
.__P__-ui-sw-text { font-size: 18px; line-height: 1; color: var(--__P__-muted-foreground); }
.__P__-ui-sw-corner { display: block; width: 26px; height: 26px; background: var(--__P__-primary); opacity: .85; }
.__P__-ui-sw-backdrop { display: grid; place-items: center; color: var(--__P__-t-text); }
.__P__-ui-sw-backdrop .__P__-ui-icon { width: 18px; height: 18px; opacity: .7; }
.__P__-ui-sw-font { font-size: 17px; line-height: 1; color: var(--__P__-foreground); }
`
);

export const previewStyles: StyleDef = defineStyles(
  'preview',
  430,
  String.raw`
.__P__-ui-mock { position: relative; border: 1px solid var(--__P__-border); border-radius: calc(var(--__P__-radius) + 4px); overflow: hidden; }
.__P__-ui-mock--stage { min-height: 140px; padding: 12px; background: repeating-linear-gradient(45deg, var(--__P__-muted) 0 10px, transparent 10px 20px); }
.__P__-ui-mock__caption { font-size: 11px; font-weight: 600; letter-spacing: .05em; text-transform: uppercase; color: var(--__P__-muted-foreground); margin-bottom: 6px; }
.__P__-ui-preview { display: flex; flex-direction: column; }
`
);

export const colorPickerStyles: StyleDef = defineStyles(
  'color-picker',
  440,
  String.raw`
.__P__-ui-cp-trigger { display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 10px 0 4px; border: 1px solid var(--__P__-border); border-radius: var(--__P__-radius);
  background: var(--__P__-card); color: var(--__P__-foreground); font: 500 12px/1 ui-monospace, SFMono-Regular, Consolas, monospace; cursor: pointer; transition: border-color .15s; }
.__P__-ui-cp-trigger:hover, .__P__-ui-cp-trigger[aria-expanded="true"] { border-color: var(--__P__-ring); }
.__P__-ui-cp-trigger:focus-visible { outline: 2px solid var(--__P__-ring); outline-offset: 2px; }
.__P__-ui-cp-chip { width: 24px; height: 24px; border-radius: calc(var(--__P__-radius) - 2px); box-shadow: inset 0 0 0 1px rgba(127,127,127,.35); }
.__P__-ui-popover.__P__-ui-cp { width: 248px; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
.__P__-ui-cp-sv { position: relative; height: 150px; border-radius: calc(var(--__P__-radius) - 2px); cursor: crosshair; touch-action: none;
  background: linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, var(--__P__-cp-hue, red)); }
.__P__-ui-cp-hue { position: relative; height: 12px; border-radius: 999px; cursor: pointer; touch-action: none; margin: 0 6px;
  background: linear-gradient(to right, #f00, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00); }
.__P__-ui-cp-thumb { position: absolute; width: 16px; height: 16px; border-radius: 999px; transform: translate(-50%, -50%); top: 50%;
  border: 2px solid #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.35), 0 2px 6px rgba(0,0,0,.35); outline: none; }
.__P__-ui-cp-thumb:focus-visible { box-shadow: 0 0 0 1px rgba(0,0,0,.35), 0 0 0 4px var(--__P__-ring); }
.__P__-ui-cp-row { display: flex; align-items: center; gap: 8px; }
.__P__-ui-cp-preview { flex: none; width: 32px; height: 32px; border-radius: var(--__P__-radius); box-shadow: inset 0 0 0 1px rgba(127,127,127,.35); }
.__P__-ui-input.__P__-ui-cp-hex { flex: 1 1 auto; min-width: 0; height: 32px; font-family: ui-monospace, SFMono-Regular, Consolas, monospace; text-transform: lowercase; }
.__P__-ui-cp-swatches { display: grid; grid-template-columns: repeat(9, 1fr); gap: 5px; border-top: 1px solid var(--__P__-border); padding-top: 10px; }
.__P__-ui-cp-swatch { aspect-ratio: 1; border: 0; border-radius: 999px; cursor: pointer; box-shadow: inset 0 0 0 1px rgba(127,127,127,.35); transition: transform .12s; }
.__P__-ui-cp-swatch:hover { transform: scale(1.15); }
.__P__-ui-cp-swatch:focus-visible { outline: 2px solid var(--__P__-ring); outline-offset: 2px; }
`
);

export const schematicStyles: StyleDef = defineStyles(
  'schematic',
  450,
  String.raw`
.__P__-ui-schem { display: block; width: 100%; height: 100%; overflow: visible; }
.__P__-ui-schem__dim { fill: none; stroke: var(--__P__-muted-foreground); stroke-width: 1.2; }
.__P__-ui-schem__ink { fill: none; stroke: var(--__P__-foreground); stroke-width: 1.6; stroke-linecap: round; }
.__P__-ui-schem__solid { fill: var(--__P__-foreground); stroke: none; }
.__P__-ui-schem__soft { fill: color-mix(in srgb, var(--__P__-primary) 28%, transparent); stroke: none; }
.__P__-ui-schem__accent { fill: var(--__P__-primary); stroke: none; }
text.__P__-ui-schem__dim, text.__P__-ui-schem__ink, text.__P__-ui-schem__solid { stroke: none; fill: var(--__P__-foreground); font: 600 9px/1 var(--__P__-font); }
text.__P__-ui-schem__dim { fill: var(--__P__-muted-foreground); }
`
);
