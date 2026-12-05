// The Material 3 Expressive skin: M3 shapes, state layers, components and springs over the kit's own
// markup. On with data-skin="material" on the kit host (setKitSkin) or on a `.__P__-scope`. Colours
// come from the M3 role tokens (--__P__-m3-*, set by applyMaterial) and fall back to the kit tokens,
// so the skin works over any theme. Kept out of the classic defs: kitStyles('kdl') is unchanged.
//
// One exception to the motion rules: M3 Expressive morphs shapes, so buttons animate border-radius
// (paint only, no layout).

import { defineStyles, type StyleDef } from '../core/registry';
import { M } from '../motion/tokens.styles';

const roots = [':host([data-skin="material"])', '.__P__-scope[data-skin="material"]'];
/** A rule for both skin roots: the shadow host and a light-DOM scope. `sel` has no top-level comma. */
const rule = (sel: string, body: string) => `${roots.map((r) => (sel ? `${r} ${sel}` : r)).join(',\n')} { ${body} }`;

const m = (role: string, fallback: string) => `var(--__P__-m3-${role}, ${fallback})`;
const C = {
  primary: 'var(--__P__-primary)',
  onPrimary: 'var(--__P__-primary-foreground)',
  primaryContainer: m('primary-container', 'color-mix(in srgb, var(--__P__-primary) 22%, var(--__P__-background))'),
  onPrimaryContainer: m('on-primary-container', 'var(--__P__-foreground)'),
  secondary: m('secondary', 'var(--__P__-muted-foreground)'),
  secondaryContainer: m('secondary-container', 'var(--__P__-secondary)'),
  onSecondaryContainer: m('on-secondary-container', 'var(--__P__-secondary-foreground)'),
  surface: m('surface', 'var(--__P__-background)'),
  onSurface: m('on-surface', 'var(--__P__-foreground)'),
  onSurfaceVariant: m('on-surface-variant', 'var(--__P__-muted-foreground)'),
  low: m('surface-container-low', 'var(--__P__-card)'),
  container: m('surface-container', 'var(--__P__-popover)'),
  high: m('surface-container-high', 'color-mix(in srgb, var(--__P__-foreground) 9%, var(--__P__-background))'),
  highest: m('surface-container-highest', 'var(--__P__-muted)'),
  outline: m('outline', 'var(--__P__-input)'),
  outlineVariant: m('outline-variant', 'var(--__P__-border)'),
  inverseSurface: m('inverse-surface', 'var(--__P__-foreground)'),
  inverseOnSurface: m('inverse-on-surface', 'var(--__P__-background)'),
  inversePrimary: m('inverse-primary', 'var(--__P__-primary)'),
  error: m('error', 'var(--__P__-danger)'),
  onError: m('on-error', 'var(--__P__-destructive-foreground)'),
};

/** An M3 state layer: currentColor at `pct` over whatever background the element has. */
const layer = (pct: number) => `linear-gradient(color-mix(in srgb, currentColor ${pct}%, transparent), color-mix(in srgb, currentColor ${pct}%, transparent))`;

const ELEVATION_1 = '0 1px 2px rgba(0, 0, 0, 0.3), 0 1px 3px 1px rgba(0, 0, 0, 0.15)';
const ELEVATION_2 = '0 1px 2px rgba(0, 0, 0, 0.3), 0 2px 6px 2px rgba(0, 0, 0, 0.15)';
const ELEVATION_3 = '0 1px 3px rgba(0, 0, 0, 0.3), 0 4px 8px 3px rgba(0, 0, 0, 0.15)';

// ---- motion: M3 Expressive springs --------------------------------------------------------------

/**
 * A damped spring (mass 1, from 0 to 1) as a CSS linear() easing, and the time it takes to settle.
 * M3 Expressive moves on springs, not on curves: this keeps their real stiffness and damping.
 */
function spring(stiffness: number, damping: number): { ease: string; ms: number } {
  const friction = 2 * damping * Math.sqrt(stiffness);
  const dt = 0.001;
  let x = 0;
  let v = 0;
  let still = 0;
  const xs = [0];
  while (xs.length < 2000) {
    v += (-stiffness * (x - 1) - friction * v) * dt;
    x += v * dt;
    xs.push(x);
    if (Math.abs(x - 1) < 0.002 && Math.abs(v) < 0.1) {
      if (++still > 8) break;
    } else still = 0;
  }
  const n = 48;
  // Even steps in time, read between the 1ms samples
  const at = (t: number) => {
    const k = Math.floor(t);
    const a = xs[k] ?? 1;
    return a + ((xs[k + 1] ?? 1) - a) * (t - k);
  };
  const points = Array.from({ length: n + 1 }, (_, i) => (i === 0 ? 0 : i === n ? 1 : Number(at((i * (xs.length - 1)) / n).toFixed(3))));
  return { ease: `linear(${points.join(', ')})`, ms: xs.length };
}

// The M3 Expressive motion scheme (Compose's ExpressiveMotionTokens). Spatial springs (position, size,
// shape) bounce; effects springs (colour, opacity) do not.
const SPRINGS = {
  'fast-spatial': spring(800, 0.6),
  'default-spatial': spring(380, 0.8),
  'slow-spatial': spring(200, 0.8),
  'fast-effects': spring(3800, 1),
  'default-effects': spring(1600, 1),
} as const;
type Spring = keyof typeof SPRINGS;
const SPRING_NAMES = Object.keys(SPRINGS) as Spring[];
/** Close cubic-beziers, for browsers without linear(). */
const BEZIER: Record<Spring, string> = {
  'fast-spatial': 'cubic-bezier(0.42, 1.67, 0.21, 0.9)',
  'default-spatial': 'cubic-bezier(0.38, 1.21, 0.22, 1)',
  'slow-spatial': 'cubic-bezier(0.39, 1.29, 0.35, 0.98)',
  'fast-effects': 'cubic-bezier(0.31, 0.94, 0.34, 1)',
  'default-effects': 'cubic-bezier(0.34, 0.8, 0.34, 1)',
};

/**
 * `property <duration> <easing>` on an M3 spring. The spring vars are set only under the motion
 * guard; elsewhere the kit's own tokens apply, so data-motion and reduced motion still stop it.
 */
function on(property: string, name: Spring): string {
  const effects = name.endsWith('effects');
  return `${property} var(--__P__-m3-${name}-dur, ${effects ? M.fast : M.dur}) var(--__P__-m3-${name}, ${effects ? M.out : M.spring})`;
}
const springVars = (ease: (name: Spring) => string, withDur: boolean) =>
  SPRING_NAMES.map((name) => `--__P__-m3-${name}: ${ease(name)};${withDur ? ` --__P__-m3-${name}-dur: ${SPRINGS[name].ms}ms;` : ''}`).join(' ');
const MOTION_ROOTS = [
  ':host([data-skin="material"]:not([data-motion="off"]):not([data-motion="subtle"]))',
  '.__P__-scope[data-skin="material"]:not([data-motion="off"]):not([data-motion="subtle"])',
].join(',\n');
const FS = SPRINGS['fast-spatial'];
const FE = SPRINGS['fast-effects'];
const DE = SPRINGS['default-effects'];

// ---- the wavy progress line -----------------------------------------------------------------------
// As Compose draws it (LinearProgressIndicatorTokens): a sine with a 4px stroke in a 10px box, 40px
// long (20px while indeterminate), moving one wavelength a second (waveSpeed's default); a 4px gap, the track, a 4px stop
// dot. The sine is a tile of SVG path used as a mask (the kit's icons are data: SVGs too).

const WAVE_H = 10;
const STROKE = 4;
const GAP = 4;
function waveMask(length: number): string {
  const amp = (WAVE_H - STROKE) / 2;
  const points: string[] = [];
  for (let x = -2; x <= length + 2; x += 1) points.push(`${x} ${(WAVE_H / 2 - amp * Math.sin((2 * Math.PI * x) / length)).toFixed(2)}`);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${length}' height='${WAVE_H}'><path d='M${points.join('L')}' fill='none' stroke='#000' stroke-width='${STROKE}' stroke-linejoin='round'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 50% / ${length}px ${WAVE_H}px repeat-x`;
}
/** A flat 4px line through the middle of the box, as a background layer. */
const line = (color: string, height: string) => `linear-gradient(${color}, ${color}) 0 50% / 100% ${height} no-repeat`;

// Pills and controls that are not in a non-default look
const plainSeg = '.__P__-ui-seg:not(:is(.__P__-ui-seg--accent, .__P__-ui-seg--soft, .__P__-ui-seg--outline, .__P__-ui-seg--underline))';
const plainTabs = '.__P__-ui-tabs:not(:is(.__P__-ui-tabs--accent, .__P__-ui-tabs--soft, .__P__-ui-tabs--outline, .__P__-ui-tabs--underline)) > .__P__-ui-tabs__list';
const plainNav = '.__P__-ui-nav:not(:is(.__P__-ui-nav--soft, .__P__-ui-nav--accent, .__P__-ui-nav--line))';

const pillMove = [on('translate', 'default-spatial'), on('width', 'default-spatial'), on('height', 'default-spatial'), on('background-color', 'default-effects')].join(', ');
const progressSel = '.__P__-ui-progress:not(.__P__-ui-progress--circle)';
const ringSel = '.__P__-ui-progress.__P__-ui-progress--circle';
/** The skin roots when CSP blocks data: images (skin.ts marks them data-wave="flat"). */
const flatRoots = [':host([data-skin="material"][data-wave="flat"])', '.__P__-scope[data-skin="material"][data-wave="flat"]'];
const ind = '.__P__-ui-progress__indicator';
const bar = `${progressSel}:not([data-state="indeterminate"])`;

export const materialSkinStyles: StyleDef = defineStyles(
  'skin-material',
  480,
  [
    // ---- tokens: shape, type, springs ----
    rule('', `--__P__-radius: 16px; --__P__-font: 'Google Sans Flex', 'Google Sans', Roboto, system-ui, -apple-system, 'Segoe UI', sans-serif;`),
    // The kit's own motion (dialogs, popovers, lists) moves on the M3 springs too
    `@media (prefers-reduced-motion: no-preference) {
${MOTION_ROOTS} { ${springVars((name) => BEZIER[name], true)} --__P__-ease-spring: ${BEZIER['fast-spatial']}; --__P__-ease-out: ${BEZIER['default-effects']}; --__P__-dur-fast: ${FE.ms}ms; --__P__-dur: ${FS.ms}ms; --__P__-dur-slow: 500ms; }
@supports (transition-timing-function: linear(0, 1)) {
${MOTION_ROOTS} { ${springVars((name) => SPRINGS[name].ease, false)} --__P__-ease-spring: ${FS.ease}; --__P__-ease-out: ${DE.ease}; }
}
}`,
    rule(':focus-visible', `outline: 3px solid ${C.secondary}; outline-offset: 2px;`),

    // ---- buttons: pills that squeeze to a rounded square while pressed, and spring back ----
    rule('.__P__-ui-btn', `height: 40px; padding: 0 24px; gap: 8px; border-radius: 20px; font-weight: 500; font-size: 14px; letter-spacing: 0.1px; box-shadow: none; transition: ${[on('border-radius', 'fast-spatial'), on('scale', 'fast-spatial'), on('background-color', 'fast-effects'), on('color', 'fast-effects'), on('box-shadow', 'default-effects')].join(', ')};`),
    rule('.__P__-ui-btn:not(:disabled):not([aria-disabled="true"]):hover', `background-image: ${layer(8)};`),
    rule('.__P__-ui-btn:not(:disabled):not([aria-disabled="true"]):active', `border-radius: 8px; scale: calc(1 - 0.04 * ${M.k}); background-image: ${layer(12)};`),
    rule('.__P__-ui-btn--size-sm', 'height: 32px; padding: 0 16px; border-radius: 16px; font-size: 13px;'),
    rule('.__P__-ui-btn--size-lg', 'height: 56px; padding: 0 28px; border-radius: 28px; font-size: 16px;'),
    rule('.__P__-ui-btn--size-lg:not(:disabled):active', 'border-radius: 16px;'),
    rule('.__P__-ui-btn--size-icon', 'width: 40px; padding: 0;'),
    rule('.__P__-ui-btn--size-icon:not(:disabled):active', 'border-radius: 12px;'),
    rule('.__P__-ui-btn--default', `background: ${C.primary}; color: ${C.onPrimary};`),
    rule('.__P__-ui-btn--default:not(:disabled):hover', `box-shadow: ${ELEVATION_1};`),
    rule('.__P__-ui-btn--secondary', `background: ${C.secondaryContainer}; color: ${C.onSecondaryContainer};`),
    rule('.__P__-ui-btn--outline', `background: transparent; border: 1px solid ${C.outlineVariant}; color: ${C.onSurfaceVariant};`),
    rule('.__P__-ui-btn--ghost', `background: transparent; color: ${C.primary}; padding: 0 12px;`),
    rule('.__P__-ui-btn--destructive', `background: ${C.error}; color: ${C.onError};`),
    rule('.__P__-ui-btn--link', `background: transparent; color: ${C.primary}; padding: 0 4px; height: auto;`),

    // ---- text fields: outlined ----
    rule(':is(.__P__-ui-input, .__P__-ui-select)', `height: 44px; padding: 0 14px; border: 1px solid ${C.outline}; border-radius: 8px; background: transparent; box-shadow: none; font-size: 15px; transition: ${on('border-color', 'fast-effects')}, ${on('box-shadow', 'fast-effects')};`),
    rule('.__P__-ui-textarea', `padding: 10px 14px; border: 1px solid ${C.outline}; border-radius: 8px; background: transparent; box-shadow: none; font-size: 15px; transition: ${on('border-color', 'fast-effects')}, ${on('box-shadow', 'fast-effects')};`),
    rule(':is(.__P__-ui-input, .__P__-ui-select, .__P__-ui-textarea):hover', `border-color: ${C.onSurface};`),
    rule(':is(.__P__-ui-input, .__P__-ui-select, .__P__-ui-textarea):focus-visible', `outline: none; border-color: ${C.primary}; box-shadow: inset 0 0 0 1px ${C.primary};`),
    rule('.__P__-ui-input.__P__-ui-combobox__search', 'height: 40px;'),

    // ---- checkbox ----
    rule('.__P__-ui-checkbox', `width: 18px; height: 18px; border: 2px solid ${C.onSurfaceVariant}; border-radius: 2px; transition: ${on('background-color', 'fast-effects')}, ${on('border-color', 'fast-effects')};`),
    rule('.__P__-ui-checkbox:is(:checked, :indeterminate)', `border-color: ${C.primary}; background-color: ${C.primary};`),

    // ---- switch: an outlined track; the thumb slides on a bouncy spring, grows, shows a check ----
    rule('.__P__-ui-switch', `width: 52px; height: 32px; border: 2px solid ${C.outline}; background: ${C.highest}; box-shadow: none; transition: ${on('background-color', 'default-effects')}, ${on('border-color', 'default-effects')};`),
    rule('.__P__-ui-switch[aria-checked="true"]', `border-color: ${C.primary}; background: ${C.primary};`),
    rule('.__P__-ui-switch__thumb', `display: grid; place-items: center; width: 24px; height: 24px; background: ${C.outline}; box-shadow: none; transform: none; translate: 2px 0; scale: 0.6667; transition: ${on('translate', 'fast-spatial')}, ${on('scale', 'fast-spatial')}, ${on('background-color', 'default-effects')};`),
    rule('.__P__-ui-switch[aria-checked="true"] .__P__-ui-switch__thumb', `transform: none; translate: 22px 0; scale: 1; background: ${C.onPrimary};`),
    rule('.__P__-ui-switch:active:not(:disabled) .__P__-ui-switch__thumb', `scale: 1.1667; background: ${C.onSurfaceVariant};`),
    rule('.__P__-ui-switch[aria-checked="true"]:active:not(:disabled) .__P__-ui-switch__thumb', `background: ${C.primaryContainer};`),
    rule('.__P__-ui-switch[aria-checked="true"] .__P__-ui-switch__thumb::after', `content: ''; width: 5px; height: 10px; margin-top: -2px; border: solid ${C.primary}; border-width: 0 2px 2px 0; rotate: 45deg; animation: __P__-m3-check-in var(--__P__-m3-fast-spatial-dur, ${M.dur}) var(--__P__-m3-fast-spatial, ${M.spring}) backwards;`),
    `@keyframes __P__-m3-check-in { from { opacity: 0; scale: 0.3; rotate: 0deg; } }`,

    // ---- slider: a thick track and a bar handle that narrows while held ----
    rule('.__P__-ui-slider__input', 'height: 44px;'),
    rule('.__P__-ui-slider__input::-webkit-slider-runnable-track', `height: 16px; border-radius: 8px; background: linear-gradient(to right, ${C.primary} var(--__P__-ui-fill, 0%), ${C.secondaryContainer} var(--__P__-ui-fill, 0%));`),
    rule('.__P__-ui-slider__input::-moz-range-track', `height: 16px; border-radius: 8px; background: linear-gradient(to right, ${C.primary} var(--__P__-ui-fill, 0%), ${C.secondaryContainer} var(--__P__-ui-fill, 0%));`),
    rule('.__P__-ui-slider__input::-webkit-slider-thumb', `width: 4px; height: 44px; margin-top: -14px; border: 0; border-radius: 2px; background: ${C.primary}; box-shadow: 0 0 0 6px var(--__P__-slider-gap, var(--__P__-card)); transition: ${on('width', 'fast-spatial')};`),
    rule('.__P__-ui-slider__input::-moz-range-thumb', `width: 4px; height: 44px; border: 0; border-radius: 2px; background: ${C.primary}; box-shadow: 0 0 0 6px var(--__P__-slider-gap, var(--__P__-card)); transition: ${on('width', 'fast-spatial')};`),
    rule('.__P__-ui-slider__input:active::-webkit-slider-thumb', 'width: 2px;'),
    rule('.__P__-ui-slider__input:active::-moz-range-thumb', 'width: 2px;'),

    // ---- progress: the M3 Expressive wavy line, a gap, the flat rest of the track and a stop dot ----
    rule(progressSel, `height: ${WAVE_H}px; overflow: hidden; border-radius: 0; background: transparent;`),
    rule(`${progressSel}[data-state="indeterminate"]`, `background: ${line(C.secondaryContainer, `${STROKE}px`)};`),
    rule(`${bar}::after`, `content: ''; position: absolute; top: 50%; right: 0; width: ${STROKE}px; height: ${STROKE}px; border-radius: 50%; background: ${C.primary}; translate: 0 -50%;`),
    // The indicator moves on the default-effects spring (the bar's progress is not a bouncy thing)
    rule(ind, `position: relative; background: ${line(C.primary, '0px')}; transition: ${on('transform', 'default-spatial')}, ${on('background-size', 'default-effects')};`),
    rule(`${ind}::before`, `content: ''; position: absolute; inset: 0; border-radius: ${WAVE_H / 2}px; background: ${C.primary}; mask: ${waveMask(40)}; transform-origin: 50% 50%; transition: ${on('scale', 'default-spatial')}, ${on('opacity', 'default-effects')}; animation: __P__-m3-wave calc(1s / max(${M.k}, 0.001)) linear infinite;`),
    rule(`${bar} ${ind}::after`, `content: ''; position: absolute; top: 50%; left: calc(100% + ${GAP}px); width: 100vw; height: ${STROKE}px; border-radius: ${STROKE / 2}px; background: ${C.secondaryContainer}; translate: 0 -50%;`),
    // Near the ends (and when done) the wave lies flat, as M3's amplitude goes to zero there
    rule(`${progressSel}:is([data-edge], [data-state="complete"]) ${ind}`, `background-size: 100% ${STROKE}px;`),
    rule(`${progressSel}:is([data-edge], [data-state="complete"]) ${ind}::before`, 'scale: 1 0.4; opacity: 0;'),
    rule(`${progressSel}[data-state="indeterminate"] ${ind}::before`, `mask: ${waveMask(20)}; animation-duration: calc(2s / max(${M.k}, 0.001));`),
    // CSP blocks data: images here (skin.ts probes): no mask, a flat bar
    `${flatRoots.map((r) => `${r} ${ind}`).join(', ')} { background-size: 100% ${STROKE}px; }`,
    `${flatRoots.map((r) => `${r} ${ind}::before`).join(', ')} { display: none; }`,
    `@keyframes __P__-m3-wave { to { mask-position: 40px 50%; } }`,
    `@media (prefers-reduced-motion: reduce) { ${roots.map((r) => `${r} ${ind}::before`).join(', ')} { animation: none; } }`,

    // ---- ring progress: M3's circular wavy indicator (48px, 4px stroke, 1.6px waves, a 4px gap) ----
    rule(ringSel, 'width: var(--__P__-ui-ring-size, 48px); height: var(--__P__-ui-ring-size, 48px);'),
    rule(`${ringSel} .__P__-ui-progress__track`, `stroke: ${C.secondaryContainer}; stroke-linecap: round; stroke-dasharray: var(--__P__-ui-rest, 100 0); stroke-dashoffset: var(--__P__-ui-rest-offset, 0); transition: ${on('stroke-dasharray', 'default-spatial')}, ${on('stroke-dashoffset', 'default-spatial')};`),
    rule(`${ringSel} .__P__-ui-progress__wave`, `display: inline; stroke: ${C.primary}; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: var(--__P__-ui-arc, 0 100); transition: ${on('stroke-dasharray', 'default-spatial')}, ${on('opacity', 'default-effects')};`),
    rule(`${ringSel} .__P__-ui-progress__arc`, `opacity: 0; transition: ${on('stroke-dasharray', 'default-spatial')}, ${on('opacity', 'default-effects')};`),
    // Near the ends the wave lies flat: the smooth arc takes over
    rule(`${ringSel}:is([data-edge], [data-state="complete"]) .__P__-ui-progress__wave`, 'opacity: 0;'),
    rule(`${ringSel}:is([data-edge], [data-state="complete"]):not([aria-valuenow="0"]) .__P__-ui-progress__arc`, 'opacity: 1;'),
    rule(`${ringSel}[data-state="indeterminate"] .__P__-ui-progress__track`, 'stroke-dasharray: none;'),
    rule(`${ringSel}[data-state="indeterminate"] .__P__-ui-progress__wave`, 'transition: none; animation: __P__-ui-ring-dash 1.4s ease-in-out infinite;'),
    rule(`${ringSel}[data-state="indeterminate"] .__P__-ui-progress__arc`, 'animation: none; opacity: 0;'),

    // ---- surfaces ----
    rule('.__P__-ui-card', `border: 0; border-radius: 16px; background: ${C.low}; box-shadow: none;`),
    rule('.__P__-ui-dialog', `border: 0; border-radius: 28px; background: ${C.high}; box-shadow: ${ELEVATION_3};`),
    rule('.__P__-ui-dialog__title', 'font-size: 24px; line-height: 32px; font-weight: 400;'),
    rule('.__P__-ui-sheet', `border: 0; background: ${C.low}; box-shadow: ${ELEVATION_1};`),
    rule('.__P__-ui-sheet--bottom', 'border-radius: 28px 28px 0 0;'),
    rule('.__P__-ui-popover', `border: 0; border-radius: 12px; background: ${C.container}; box-shadow: ${ELEVATION_2};`),
    rule('.__P__-ui-tooltip', `border: 0; border-radius: 4px; background: ${C.inverseSurface}; color: ${C.inverseOnSurface}; font-size: 12px;`),
    rule('.__P__-ui-toast', `border: 0; border-radius: 8px; background: ${C.inverseSurface}; color: ${C.inverseOnSurface}; box-shadow: ${ELEVATION_3};`),
    rule('.__P__-ui-toast__description', 'color: inherit; opacity: 0.8;'),
    rule('.__P__-ui-badge', 'border-radius: 9999px;'),
    rule('.__P__-ui-badge--secondary', `background: ${C.secondaryContainer}; color: ${C.onSecondaryContainer};`),

    // ---- switchers: full pills that glide on the default spatial spring ----
    rule(':is(.__P__-ui-seg, .__P__-ui-tabs__list)', 'height: 40px; padding: 4px; border-radius: 9999px;'),
    rule(':is(.__P__-ui-seg__item, .__P__-ui-tabs__trigger)', 'border-radius: 9999px;'),
    rule(':is(.__P__-ui-seg, .__P__-ui-tabs__list)[data-pill]::before', `border-radius: 9999px; transition: ${pillMove};`),
    rule(`:is(${plainSeg}, ${plainTabs})`, `background: ${C.high};`),
    rule(`:is(${plainSeg}, ${plainTabs})[data-pill]::before`, `background: ${C.secondaryContainer}; box-shadow: none;`),
    rule(`${plainSeg} .__P__-ui-seg__item[aria-checked="true"]`, `background: ${C.secondaryContainer}; color: ${C.onSecondaryContainer}; box-shadow: none;`),
    rule(`${plainTabs} .__P__-ui-tabs__trigger[aria-selected="true"]`, `background: ${C.secondaryContainer}; color: ${C.onSecondaryContainer}; box-shadow: none;`),
    rule(`${plainSeg}[data-pill] .__P__-ui-seg__item[aria-checked="true"]`, 'background: transparent;'),
    rule(`${plainTabs}[data-pill] .__P__-ui-tabs__trigger[aria-selected="true"]`, 'background: transparent;'),
    // A pressed item squeezes a little, like an M3E button
    rule(':is(.__P__-ui-seg__item, .__P__-ui-tabs__trigger, .__P__-ui-nav__item):not(:disabled):active', `scale: calc(1 - 0.04 * ${M.k});`),
    rule(':is(.__P__-ui-seg__item, .__P__-ui-tabs__trigger, .__P__-ui-nav__item)', `transition: ${on('color', 'default-effects')}, ${on('background-color', 'default-effects')}, ${on('scale', 'fast-spatial')};`),
    rule(':is(.__P__-ui-seg--underline, .__P__-ui-tabs--underline > .__P__-ui-tabs__list)', 'height: auto; padding: 0; border-radius: 0;'),
    rule(':is(.__P__-ui-seg--underline, .__P__-ui-tabs--underline > .__P__-ui-tabs__list)[data-pill]::before', 'height: 3px; border-radius: 3px 3px 0 0;'),
    rule(':is(.__P__-ui-seg--underline .__P__-ui-seg__item, .__P__-ui-tabs--underline .__P__-ui-tabs__trigger)', 'border-radius: 0;'),

    // ---- side nav: M3 drawer items with a full-pill indicator ----
    rule('.__P__-ui-nav__item', 'min-height: 44px; padding-left: calc(16px + var(--__P__-nav-depth, 0) * 14px); border-radius: 9999px; font-weight: 500;'),
    rule('.__P__-ui-nav__list[data-pill]::before', `border-radius: 9999px; transition: ${pillMove};`),
    rule(`${plainNav} .__P__-ui-nav__list[data-pill]::before`, `background: ${C.secondaryContainer};`),
    rule(`${plainNav} :is(.__P__-ui-nav__item[aria-current="page"], .__P__-ui-nav__item[data-trail])`, `color: ${C.onSecondaryContainer};`),
    rule('.__P__-ui-nav__heading', `color: ${C.onSurfaceVariant}; text-transform: none; letter-spacing: 0.1px; font-size: 13px; padding-left: 16px;`),
    rule('.__P__-ui-nav--collapsed .__P__-ui-nav__item', 'width: 56px; height: 36px; min-height: 36px; padding: 0;'),
  ].join('\n')
);
