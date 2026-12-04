import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from './tokens.styles';
import { originRules } from './shared.styles';

/** Popover: springs out of its trigger's side, fades out. */
export const popoverMotionStyles: StyleDef = defineStyles('popover-motion', 245, css({
  ...originRules('.__P__-ui-popover', 6),
  '.__P__-ui-popover': { animation: `__P__-ui-m-pop-in ${M.dur} ${M.spring}` },
  '.__P__-ui-popover[data-state="closed"]': { animation: `__P__-ui-m-pop-out ${M.fast} ${M.in} forwards` },
}));
