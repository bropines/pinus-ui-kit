// The side nav: a column of buttons, groups and a tree, with the shared sliding pill and its looks.

import { defineStyles, type StyleDef } from '../core/registry';
import { M } from '../motion/tokens.styles';
import { pillRules } from '../motion/shared.styles';
import { css } from '../core/css';

const n = '.__P__-ui-nav';
const current = `${n}__item[aria-current="page"]`;
const trail = `${n}__item[data-trail]`;
const look = (name: string) => `${n}--${name}`;

export const sideNavStyles: StyleDef = defineStyles(
  'side-nav',
  370,
  css(pillRules(`${n}__list`, `:is(${current}, ${trail})`)) +
    String.raw`
${n} { display: flex; flex-direction: column; gap: 8px; min-width: 0; min-height: 0; color: var(--__P__-foreground); font: 500 14px/20px var(--__P__-font); }
${n}__header, ${n}__footer { flex: none; display: flex; flex-direction: column; gap: 8px; }
${n} ul { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 2px; }
${n}__list { flex: 1 1 auto; min-height: 0; overflow: hidden auto; padding: 2px; }
${n}__list[data-pill]::before { background: var(--__P__-muted); box-shadow: none; }
${n}__children { padding-top: 2px; background: linear-gradient(var(--__P__-border), var(--__P__-border)) no-repeat; background-size: 1px 100%; background-position: calc(18px + var(--__P__-nav-depth, 0) * 14px) 0; }
${n}__children[hidden] { display: none; }
${n}__children:not([hidden]) > ${n}__node { animation: __P__-ui-nav-in ${M.dur} ${M.out}; }
@keyframes __P__-ui-nav-in { from { opacity: 0; translate: 0 calc(-4px * ${M.k}); } }
${n}__heading { padding: 14px 10px 4px; color: var(--__P__-muted-foreground); font-size: 11px; font-weight: 600; line-height: 16px; letter-spacing: 0.06em; text-transform: uppercase; }
${n}__list > ${n}__group:first-child > ${n}__heading { padding-top: 4px; }
${n}__separator { height: 1px; margin: 6px 8px; background: var(--__P__-border); }

${n}__item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  box-sizing: border-box;
  width: 100%;
  min-height: 34px;
  margin: 0;
  padding: 6px 10px 6px calc(10px + var(--__P__-nav-depth, 0) * 14px);
  border: 0;
  border-radius: calc(var(--__P__-radius) - 2px);
  background: transparent;
  color: var(--__P__-muted-foreground);
  font: inherit;
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: color 0.15s, background-color 0.15s, scale ${M.dur} ${M.spring};
}
${n}__item:hover:not(:disabled) { color: var(--__P__-foreground); background: color-mix(in srgb, var(--__P__-foreground) 5%, transparent); }
${n}__item:active:not(:disabled) { scale: calc(1 - 0.03 * ${M.k}); }
${n}__item:focus-visible { outline: 2px solid var(--__P__-ring); outline-offset: -2px; }
${n}__item:disabled { opacity: 0.5; cursor: default; }
:is(${current}, ${trail}) { color: var(--__P__-foreground); background: var(--__P__-muted); }
${n}__list[data-pill] :is(${current}, ${trail}):hover { background: transparent; }
${n}__icon { flex: none; width: 16px; height: 16px; }
${current} > ${n}__icon { animation: __P__-ui-look-pop ${M.dur} ${M.spring}; }
${n}__label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
${n}__badge { flex: none; box-sizing: border-box; min-width: 20px; height: 18px; padding: 0 6px; border-radius: 9px; background: color-mix(in srgb, var(--__P__-foreground) 10%, transparent); color: var(--__P__-foreground); font-size: 11px; font-weight: 600; line-height: 18px; text-align: center; }
${n}__badge[hidden] { display: none; }
${n}__chevron { flex: none; display: inline-grid; place-items: center; width: 24px; height: 24px; margin: -5px -6px -5px 0; border-radius: 4px; color: var(--__P__-muted-foreground); transition: rotate ${M.dur} ${M.spring}, background-color 0.15s; }
${n}__chevron:hover { background: color-mix(in srgb, var(--__P__-foreground) 10%, transparent); color: var(--__P__-foreground); }
${n}__chevron > .__P__-ui-icon { width: 14px; height: 14px; }
${n}__item[aria-expanded="true"] > ${n}__chevron { rotate: 90deg; }

${look('soft')} ${n}__list[data-pill]::before { background: color-mix(in srgb, var(--__P__-primary) 16%, transparent); }
${look('soft')} :is(${current}, ${trail}) { color: var(--__P__-primary); background: color-mix(in srgb, var(--__P__-primary) 16%, transparent); }
${look('soft')} ${current} > ${n}__badge { background: var(--__P__-primary); color: var(--__P__-primary-foreground); }

${look('accent')} ${n}__list[data-pill]::before { background: var(--__P__-primary); box-shadow: 0 4px 14px -6px color-mix(in srgb, var(--__P__-primary) 80%, transparent); }
${look('accent')} :is(${current}, ${trail}) { color: var(--__P__-primary-foreground); background: var(--__P__-primary); }
${look('accent')} :is(${current}, ${trail}) > ${n}__chevron { color: inherit; }
${look('accent')} ${current} > ${n}__badge { background: var(--__P__-primary-foreground); color: var(--__P__-primary); }

/* line: a tint (::after) and a bar on the left edge (::before), both following the current item */
${look('line')} ${n}__list[data-pill]::before { width: 3px; height: calc(var(--__P__-pill-h, 0px) - 14px); translate: var(--__P__-pill-x, 0px) calc(var(--__P__-pill-y, 0px) + 7px); border-radius: 3px; background: var(--__P__-primary); }
${look('line')} ${n}__list[data-pill]::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  z-index: -2;
  width: var(--__P__-pill-w, 0px);
  height: var(--__P__-pill-h, 0px);
  translate: var(--__P__-pill-x, 0px) var(--__P__-pill-y, 0px);
  border-radius: calc(var(--__P__-radius) - 2px);
  background: color-mix(in srgb, var(--__P__-foreground) 6%, transparent);
  pointer-events: none;
}
${look('line')} ${n}__list[data-pill="on"]::after { transition: translate ${M.slow} ${M.spring}, width ${M.slow} ${M.spring}, height ${M.slow} ${M.spring}; }
${look('line')} :is(${current}, ${trail}) { background: color-mix(in srgb, var(--__P__-foreground) 6%, transparent); box-shadow: inset 3px 0 0 var(--__P__-primary); }
${look('line')} ${n}__list[data-pill] :is(${current}, ${trail}) { box-shadow: none; }

/* The icon rail */
${n}__header-rail { display: none; }
${look('collapsed')} ${n}__header-full { display: none; }
${look('collapsed')} ${n}__header-rail { display: flex; justify-content: center; }
${look('collapsed')} ${n}__header:not(:has(${n}__header-rail)) { display: none; }
${look('collapsed')} { align-items: center; }
${look('collapsed')} ${n}__list { padding: 2px; }
${look('collapsed')} ${n}__item { justify-content: center; width: 38px; height: 38px; min-height: 38px; padding: 0; }
${look('collapsed')} :is(${n}__label, ${n}__chevron, ${n}__heading, ${n}__children) { display: none; }
${look('collapsed')} ${n}__badge:not([hidden]) { position: absolute; top: 5px; right: 5px; min-width: 0; width: 8px; height: 8px; padding: 0; border-radius: 50%; background: var(--__P__-primary); font-size: 0; }
${look('collapsed')} ${n}__separator { margin: 6px 4px; }
${look('collapsed')} ${n}__icon { width: 18px; height: 18px; }
`
);
