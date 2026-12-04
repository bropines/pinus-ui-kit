// Side tabs: the nav column and the panels. The root is a size container, so the layout follows the
// box it sits in (a dialog, a page), not the screen. Narrow: the nav folds behind a menu button.

import { defineStyles, type StyleDef } from '../core/registry';
import { M } from '../motion/tokens.styles';

const s = '.__P__-ui-sidetabs';

export const sideTabsStyles: StyleDef = defineStyles(
  'side-tabs',
  380,
  String.raw`
${s} { container: __P__-sidetabs / inline-size; display: flex; flex-direction: column; min-width: 0; min-height: 0; }
${s}__body { flex: 1 1 auto; display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-areas: 'nav panels'; min-height: 0; }
${s}__menu { display: none; }
${s}__nav { grid-area: nav; display: flex; flex-direction: column; box-sizing: border-box; width: 232px; min-height: 0; padding: 12px 10px; border-right: 1px solid var(--__P__-border); }
${s}--rail ${s}__nav { width: auto; padding: 12px 8px; }
${s}__nav > .__P__-ui-nav { flex: 1 1 auto; }
${s}__foot { display: flex; align-items: center; gap: 8px; padding-top: 8px; border-top: 1px solid var(--__P__-border); }
${s}__rail {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  margin: 0 0 0 auto;
  padding: 0;
  border: 0;
  border-radius: calc(var(--__P__-radius) - 2px);
  background: transparent;
  color: var(--__P__-muted-foreground);
  cursor: pointer;
  transition: color 0.15s, background-color 0.15s, scale ${M.dur} ${M.spring};
}
${s}__rail:hover { color: var(--__P__-foreground); background: var(--__P__-muted); }
${s}__rail:active { scale: calc(1 - 0.08 * ${M.k}); }
${s}__rail:focus-visible { outline: 2px solid var(--__P__-ring); outline-offset: 1px; }
${s}__rail .__P__-ui-icon { width: 16px; height: 16px; transition: rotate ${M.dur} ${M.spring}; }
${s}--rail ${s}__rail { margin: 0 auto; }
${s}--rail ${s}__rail .__P__-ui-icon { rotate: 180deg; }
${s}__panels { grid-area: panels; min-width: 0; min-height: 0; overflow: auto; padding: 16px 20px; }
${s}__panel[hidden] { display: none; }
${s}__panel:not([hidden]) { animation: __P__-ui-sidetabs-in ${M.dur} ${M.out}; }
@keyframes __P__-ui-sidetabs-in { from { opacity: 0; translate: 0 calc(6px * ${M.k}); } }
${s}__title { margin: 0 0 14px; color: var(--__P__-foreground); font: 600 18px/26px var(--__P__-font); letter-spacing: -0.01em; }

@container __P__-sidetabs (max-width: 600px) {
  ${s}__body { grid-template-columns: minmax(0, 1fr); grid-template-areas: 'menu' 'panels'; }
  ${s}__menu {
    grid-area: menu;
    position: relative;
    display: flex;
    align-items: center;
    gap: 8px;
    box-sizing: border-box;
    height: 40px;
    margin: 12px 12px 0;
    padding: 0 12px;
    border: 1px solid var(--__P__-border);
    border-radius: var(--__P__-radius);
    background: var(--__P__-background);
    color: var(--__P__-foreground);
    font: 500 14px/20px var(--__P__-font);
    text-align: left;
    cursor: pointer;
  }
  ${s}__menu:focus-visible { outline: 2px solid var(--__P__-ring); outline-offset: 1px; }
  ${s}__menu .__P__-ui-icon { flex: none; width: 16px; height: 16px; }
  ${s}__menu-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  ${s}__menu-chevron { color: var(--__P__-muted-foreground); transition: rotate ${M.dur} ${M.spring}; }
  ${s}[data-menu="open"] ${s}__menu-chevron { rotate: 180deg; }
  ${s}__nav {
    grid-area: menu;
    align-self: start;
    position: relative;
    z-index: 2;
    width: auto;
    max-height: min(420px, 70vh);
    margin: 56px 12px 0;
    padding: 6px;
    border: 1px solid var(--__P__-border);
    border-radius: var(--__P__-radius);
    background: var(--__P__-popover);
    box-shadow: var(--__P__-shadow);
    transform-origin: top center;
  }
  ${s}[data-menu="closed"] ${s}__nav { display: none; }
  ${s}[data-menu="open"] ${s}__nav { animation: __P__-ui-sidetabs-drop ${M.dur} ${M.spring}; }
  ${s}__rail { display: none; }
  /* The rail button is hidden here: a footer holding only it goes too */
  ${s}__foot:not(:has(> :not(${s}__rail))) { display: none; }
  ${s}__panels { padding: 12px; }
}
@keyframes __P__-ui-sidetabs-drop { from { opacity: 0; scale: 1 calc(1 - 0.06 * ${M.k}); translate: 0 calc(-4px * ${M.k}); } }
`
);
