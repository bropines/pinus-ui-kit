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

// M3 Expressive spring tokens, as the cubic-beziers Google publishes for the web
const FAST_SPATIAL = 'cubic-bezier(0.42, 1.67, 0.21, 0.9)';
const DEFAULT_SPATIAL = 'cubic-bezier(0.38, 1.21, 0.22, 1)';
const EFFECTS = 'cubic-bezier(0.31, 0.94, 0.34, 1)';

// Pills and controls that are not in a non-default look
const plainSeg = '.__P__-ui-seg:not(:is(.__P__-ui-seg--accent, .__P__-ui-seg--soft, .__P__-ui-seg--outline, .__P__-ui-seg--underline))';
const plainTabs = '.__P__-ui-tabs:not(:is(.__P__-ui-tabs--accent, .__P__-ui-tabs--soft, .__P__-ui-tabs--outline, .__P__-ui-tabs--underline)) > .__P__-ui-tabs__list';
const plainNav = '.__P__-ui-nav:not(:is(.__P__-ui-nav--soft, .__P__-ui-nav--accent, .__P__-ui-nav--line))';

// The wavy progress line: two rows of half rings (radius R, thickness T) alternating up and down
const R = 'var(--__P__-wave-r, 4px)';
const T = 'var(--__P__-wave-t, 4px)';
const ring = `#0000 calc(${R} - ${T} / 2 - 0.5px), #000 calc(${R} - ${T} / 2), #000 calc(${R} + ${T} / 2), #0000 calc(${R} + ${T} / 2 + 0.5px)`;
const tile = `calc(4 * ${R}) calc(${R} + ${T} / 2)`;
const WAVE_MASK = `radial-gradient(circle at 25% 100%, ${ring}) 0 0 / ${tile} repeat-x, radial-gradient(circle at 75% 0%, ${ring}) 0 100% / ${tile} repeat-x`;

export const materialSkinStyles: StyleDef = defineStyles(
  'skin-material',
  480,
  [
    // ---- tokens: shape, type, springs ----
    rule('', `--__P__-radius: 16px; --__P__-font: 'Google Sans Flex', 'Google Sans', Roboto, system-ui, -apple-system, 'Segoe UI', sans-serif;`),
    `@media (prefers-reduced-motion: no-preference) {\n${[
      ':host([data-skin="material"]:not([data-motion="off"]):not([data-motion="subtle"]))',
      '.__P__-scope[data-skin="material"]:not([data-motion="off"]):not([data-motion="subtle"])',
    ].join(',\n')} { --__P__-ease-spring: ${FAST_SPATIAL}; --__P__-ease-out: ${EFFECTS}; --__P__-dur: 300ms; --__P__-dur-slow: 500ms; }\n}`,
    rule(':focus-visible', `outline: 3px solid ${C.secondary}; outline-offset: 2px;`),

    // ---- buttons: pills that morph to a rounded square while pressed ----
    rule('.__P__-ui-btn', `height: 40px; padding: 0 24px; gap: 8px; border-radius: 20px; font-weight: 500; font-size: 14px; letter-spacing: 0.1px; box-shadow: none; transition: border-radius ${M.dur} ${M.spring}, background-color ${M.fast} ${M.out}, color ${M.fast}, box-shadow ${M.fast}, transform ${M.dur} ${M.spring};`),
    rule('.__P__-ui-btn:not(:disabled):not([aria-disabled="true"]):hover', `background-image: ${layer(8)};`),
    rule('.__P__-ui-btn:not(:disabled):not([aria-disabled="true"]):active', `border-radius: 8px; background-image: ${layer(12)};`),
    rule('.__P__-ui-btn--size-sm', 'height: 32px; padding: 0 16px; border-radius: 16px; font-size: 13px;'),
    rule('.__P__-ui-btn--size-lg', 'height: 56px; padding: 0 28px; border-radius: 28px; font-size: 16px;'),
    rule('.__P__-ui-btn--size-lg:not(:disabled):active', 'border-radius: 16px;'),
    rule('.__P__-ui-btn--size-icon', 'width: 40px; padding: 0;'),
    rule('.__P__-ui-btn--default', `background: ${C.primary}; color: ${C.onPrimary};`),
    rule('.__P__-ui-btn--default:not(:disabled):hover', `box-shadow: ${ELEVATION_1};`),
    rule('.__P__-ui-btn--secondary', `background: ${C.secondaryContainer}; color: ${C.onSecondaryContainer};`),
    rule('.__P__-ui-btn--outline', `background: transparent; border: 1px solid ${C.outlineVariant}; color: ${C.onSurfaceVariant};`),
    rule('.__P__-ui-btn--ghost', `background: transparent; color: ${C.primary}; padding: 0 12px;`),
    rule('.__P__-ui-btn--destructive', `background: ${C.error}; color: ${C.onError};`),
    rule('.__P__-ui-btn--link', `background: transparent; color: ${C.primary}; padding: 0 4px; height: auto;`),

    // ---- text fields: outlined ----
    rule(':is(.__P__-ui-input, .__P__-ui-select)', `height: 44px; padding: 0 14px; border: 1px solid ${C.outline}; border-radius: 8px; background: transparent; box-shadow: none; font-size: 15px;`),
    rule('.__P__-ui-textarea', `padding: 10px 14px; border: 1px solid ${C.outline}; border-radius: 8px; background: transparent; box-shadow: none; font-size: 15px;`),
    rule(':is(.__P__-ui-input, .__P__-ui-select, .__P__-ui-textarea):hover', `border-color: ${C.onSurface};`),
    rule(':is(.__P__-ui-input, .__P__-ui-select, .__P__-ui-textarea):focus-visible', `outline: none; border-color: ${C.primary}; box-shadow: inset 0 0 0 1px ${C.primary};`),
    rule('.__P__-ui-input.__P__-ui-combobox__search', 'height: 40px;'),

    // ---- checkbox ----
    rule('.__P__-ui-checkbox', `width: 18px; height: 18px; border: 2px solid ${C.onSurfaceVariant}; border-radius: 2px;`),
    rule('.__P__-ui-checkbox:is(:checked, :indeterminate)', `border-color: ${C.primary}; background-color: ${C.primary};`),

    // ---- switch: an outlined track; the thumb grows and shows a check when on ----
    rule('.__P__-ui-switch', `width: 52px; height: 32px; border: 2px solid ${C.outline}; background: ${C.highest}; box-shadow: none; transition: background-color ${M.dur} ${M.out}, border-color ${M.dur} ${M.out};`),
    rule('.__P__-ui-switch[aria-checked="true"]', `border-color: ${C.primary}; background: ${C.primary};`),
    rule('.__P__-ui-switch__thumb', `display: grid; place-items: center; width: 24px; height: 24px; background: ${C.outline}; box-shadow: none; transform-origin: center; transform: translateX(2px) scale(0.6667); transition: transform ${M.slow} ${M.spring}, background-color ${M.dur} ${M.out};`),
    rule('.__P__-ui-switch[aria-checked="true"] .__P__-ui-switch__thumb', `background: ${C.onPrimary}; transform: translateX(22px) scale(1); transform-origin: center;`),
    rule('.__P__-ui-switch:active:not(:disabled) .__P__-ui-switch__thumb', `transform: translateX(2px) scale(1.1667); background: ${C.onSurfaceVariant};`),
    rule('.__P__-ui-switch[aria-checked="true"]:active:not(:disabled) .__P__-ui-switch__thumb', `transform: translateX(22px) scale(1.1667); background: ${C.primaryContainer};`),
    rule('.__P__-ui-switch[aria-checked="true"] .__P__-ui-switch__thumb::after', `content: ''; width: 5px; height: 10px; margin-top: -2px; border: solid ${C.primary}; border-width: 0 2px 2px 0; rotate: 45deg; animation: __P__-m3-check-in ${M.dur} ${M.spring};`),
    `@keyframes __P__-m3-check-in { from { opacity: 0; scale: 0.4; } }`,

    // ---- slider: a thick track and a bar handle that narrows while held ----
    rule('.__P__-ui-slider__input', 'height: 44px;'),
    rule('.__P__-ui-slider__input::-webkit-slider-runnable-track', `height: 16px; border-radius: 8px; background: linear-gradient(to right, ${C.primary} var(--__P__-ui-fill, 0%), ${C.secondaryContainer} var(--__P__-ui-fill, 0%));`),
    rule('.__P__-ui-slider__input::-moz-range-track', `height: 16px; border-radius: 8px; background: linear-gradient(to right, ${C.primary} var(--__P__-ui-fill, 0%), ${C.secondaryContainer} var(--__P__-ui-fill, 0%));`),
    rule('.__P__-ui-slider__input::-webkit-slider-thumb', `width: 4px; height: 44px; margin-top: -14px; border: 0; border-radius: 2px; background: ${C.primary}; box-shadow: 0 0 0 6px var(--__P__-slider-gap, var(--__P__-card)); transition: width ${M.fast} ${M.out};`),
    rule('.__P__-ui-slider__input::-moz-range-thumb', `width: 4px; height: 44px; border: 0; border-radius: 2px; background: ${C.primary}; box-shadow: 0 0 0 6px var(--__P__-slider-gap, var(--__P__-card));`),
    rule('.__P__-ui-slider__input:active::-webkit-slider-thumb', 'width: 2px;'),
    rule('.__P__-ui-slider__input:active::-moz-range-thumb', 'width: 2px;'),

    // ---- progress: the M3 Expressive wavy line, a gap, the flat rest of the track and a stop dot ----
    rule('.__P__-ui-progress', `height: calc(2 * ${R} + ${T}); overflow: hidden; border-radius: 0; background: transparent;`),
    rule('.__P__-ui-progress::after', `content: ''; position: absolute; top: 50%; right: 0; width: 4px; height: 4px; border-radius: 50%; background: ${C.primary}; translate: 0 -50%;`),
    rule('.__P__-ui-progress__indicator', 'position: relative; background: none;'),
    rule('.__P__-ui-progress__indicator::before', `content: ''; position: absolute; inset: 0; background: ${C.primary}; mask: ${WAVE_MASK}; animation: __P__-m3-wave calc(1.2s / max(${M.k}, 0.001)) linear infinite;`),
    rule('.__P__-ui-progress__indicator::after', `content: ''; position: absolute; top: 50%; left: calc(100% + 6px); width: 100vw; height: 4px; border-radius: 2px; background: ${C.secondaryContainer}; translate: 0 -50%;`),
    `@keyframes __P__-m3-wave { to { mask-position: calc(4 * ${R}) 0, calc(4 * ${R}) 100%; } }`,
    `@media (prefers-reduced-motion: reduce) { ${roots.map((r) => `${r} .__P__-ui-progress__indicator::before`).join(', ')} { animation: none; } }`,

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

    // ---- switchers: full pills; the default look's pill is the secondary container ----
    rule(':is(.__P__-ui-seg, .__P__-ui-tabs__list)', 'height: 40px; padding: 4px; border-radius: 9999px;'),
    rule(':is(.__P__-ui-seg__item, .__P__-ui-tabs__trigger)', 'border-radius: 9999px;'),
    rule(':is(.__P__-ui-seg, .__P__-ui-tabs__list)[data-pill]::before', `border-radius: 9999px; transition: translate ${M.slow} ${DEFAULT_SPATIAL}, width ${M.slow} ${DEFAULT_SPATIAL};`),
    rule(`:is(${plainSeg}, ${plainTabs})`, `background: ${C.high};`),
    rule(`:is(${plainSeg}, ${plainTabs})[data-pill]::before`, `background: ${C.secondaryContainer}; box-shadow: none;`),
    rule(`${plainSeg} .__P__-ui-seg__item[aria-checked="true"]`, `background: ${C.secondaryContainer}; color: ${C.onSecondaryContainer}; box-shadow: none;`),
    rule(`${plainTabs} .__P__-ui-tabs__trigger[aria-selected="true"]`, `background: ${C.secondaryContainer}; color: ${C.onSecondaryContainer}; box-shadow: none;`),
    rule(`${plainSeg}[data-pill] .__P__-ui-seg__item[aria-checked="true"]`, 'background: transparent;'),
    rule(`${plainTabs}[data-pill] .__P__-ui-tabs__trigger[aria-selected="true"]`, 'background: transparent;'),
    rule(':is(.__P__-ui-seg--underline, .__P__-ui-tabs--underline > .__P__-ui-tabs__list)', 'height: auto; padding: 0; border-radius: 0;'),
    rule(':is(.__P__-ui-seg--underline, .__P__-ui-tabs--underline > .__P__-ui-tabs__list)[data-pill]::before', 'height: 3px; border-radius: 3px 3px 0 0;'),
    rule(':is(.__P__-ui-seg--underline .__P__-ui-seg__item, .__P__-ui-tabs--underline .__P__-ui-tabs__trigger)', 'border-radius: 0;'),

    // ---- side nav: M3 drawer items with a full-pill indicator ----
    rule('.__P__-ui-nav__item', 'min-height: 44px; padding-left: calc(16px + var(--__P__-nav-depth, 0) * 14px); border-radius: 9999px; font-weight: 500;'),
    rule('.__P__-ui-nav__list[data-pill]::before', `border-radius: 9999px; transition: translate ${M.slow} ${DEFAULT_SPATIAL}, width ${M.slow} ${DEFAULT_SPATIAL}, height ${M.slow} ${DEFAULT_SPATIAL};`),
    rule(`${plainNav} .__P__-ui-nav__list[data-pill]::before`, `background: ${C.secondaryContainer};`),
    rule(`${plainNav} :is(.__P__-ui-nav__item[aria-current="page"], .__P__-ui-nav__item[data-trail])`, `color: ${C.onSecondaryContainer};`),
    rule('.__P__-ui-nav__heading', `color: ${C.onSurfaceVariant}; text-transform: none; letter-spacing: 0.1px; font-size: 13px; padding-left: 16px;`),
    rule('.__P__-ui-nav--collapsed .__P__-ui-nav__item', 'width: 56px; height: 36px; min-height: 36px; padding: 0;'),
  ].join('\n')
);
