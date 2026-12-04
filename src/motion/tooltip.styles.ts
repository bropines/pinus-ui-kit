import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from './tokens.styles';
import { originRules } from './shared.styles';

/** Tooltip: springs out of its target's side, fades out, cross-fades a new text (setTooltip). */
export const tooltipMotionStyles: StyleDef = defineStyles('tooltip-motion', 255, css({
  ...originRules('.__P__-ui-tooltip', 4),
  '.__P__-ui-tooltip': { animation: `__P__-ui-m-pop-in ${M.dur} ${M.spring}` },
  '.__P__-ui-tooltip[data-state="closed"]': { animation: `__P__-ui-m-fade-out ${M.fast} ${M.in} forwards` },
  '.__P__-ui-tooltip[data-morph]': { overflow: 'hidden', animation: `__P__-ui-m-text-swap ${M.dur} ${M.out}` },
  '@keyframes __P__-ui-m-text-swap': { from: { color: 'transparent' } },
}));
