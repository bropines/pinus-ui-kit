import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from './tokens.styles';
import { pillRules } from './shared.styles';

/** Tabs: a pill slides between the triggers; the panel fades in. */
export const tabsMotionStyles: StyleDef = defineStyles('tabs-motion', 215, css({
  ...pillRules('.__P__-ui-tabs__list', '.__P__-ui-tabs__trigger[aria-selected="true"]'),
  '.__P__-ui-tabs__trigger': { transition: `color 0.15s, transform ${M.dur} ${M.spring}` },
  '.__P__-ui-tabs__trigger:active': { transform: `scale(calc(1 - 0.04 * ${M.k}))` },
  '.__P__-ui-tabs__panel:not([hidden])': { animation: `__P__-ui-m-fade-in ${M.dur} ${M.out}` },
}));
