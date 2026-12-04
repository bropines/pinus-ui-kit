import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from './tokens.styles';

/** Progress: the bar eases to each new value. */
export const progressMotionStyles: StyleDef = defineStyles('progress-motion', 275, css({
  '.__P__-ui-progress__indicator': { transition: `transform ${M.slow} ${M.out}` },
}));
