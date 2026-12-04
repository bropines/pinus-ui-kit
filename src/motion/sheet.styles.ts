import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from './tokens.styles';

const out = (side: string, to: string) => ({
  [`.__P__-ui-sheet--${side}[data-state="closed"]`]: { animationName: `__P__-ui-m-sheet-${side}-out` },
  [`@keyframes __P__-ui-m-sheet-${side}-out`]: { to: { transform: to } },
});

/** Sheet: slides in on the kit's timing and slides back out to its edge. */
export const sheetMotionStyles: StyleDef = defineStyles('sheet-motion', 238, css({
  '.__P__-ui-sheet': { animationDuration: M.slow },
  '.__P__-ui-sheet[data-state="closed"]': {
    animationDuration: M.dur,
    animationTimingFunction: M.in,
    animationFillMode: 'forwards',
    pointerEvents: 'none',
  },
  ...out('left', 'translateX(-100%)'),
  ...out('right', 'translateX(100%)'),
  ...out('top', 'translateY(-100%)'),
  ...out('bottom', 'translateY(100%)'),
}));
