import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from './tokens.styles';

/** Dialog and the modal overlay: spring in from the centre, fade out. Sheets use the overlay part. */
export const dialogMotionStyles: StyleDef = defineStyles('dialog-motion', 225, css({
  '.__P__-ui-overlay': { animation: `__P__-ui-m-fade-in ${M.dur} ${M.out}` },
  '.__P__-ui-overlay[data-state="closed"]': { animation: `__P__-ui-m-fade-out ${M.fast} ${M.in} forwards` },
  '.__P__-ui-dialog': { '--__P__-m-dy': '12px', animation: `__P__-ui-m-pop-in ${M.slow} ${M.spring}` },
  '.__P__-ui-dialog[data-state="closed"]': {
    animation: `__P__-ui-m-pop-out ${M.fast} ${M.in} forwards`,
    pointerEvents: 'none',
  },
}));
