import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from '../motion/tokens.styles';

const fillHeld = '.__P__-ui-hold[data-holding] .__P__-ui-hold__fill';

/**
 * Hold to confirm: a fill sweeps across while held (its speed is the hold time, so it stays even
 * with motion off), runs back when let go, and the button pops when it fires.
 */
export const holdButtonStyles: StyleDef = defineStyles('hold-button', 340, css({
  '.__P__-ui-hold': {
    position: 'relative',
    overflow: 'hidden',
    isolation: 'isolate',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    WebkitTouchCallout: 'none',
    touchAction: 'manipulation',
  },
  '.__P__-ui-hold__fill': {
    position: 'absolute',
    inset: 0,
    zIndex: -1,
    background: 'currentColor',
    opacity: 0.22,
    transform: 'scaleX(0)',
    transformOrigin: 'left center',
    pointerEvents: 'none',
    transition: `transform ${M.dur} ${M.out}`,
  },
  [fillHeld]: { transform: 'scaleX(1)', transition: 'transform var(--__P__-hold-ms, 1200ms) linear' },
  '.__P__-ui-hold[data-done] .__P__-ui-hold__fill': { transform: 'scaleX(1)', opacity: 0.32, transition: 'none' },
  '.__P__-ui-hold[data-done]': { animation: `__P__-ui-m-hold-done ${M.slow} ${M.out}` },
  '@keyframes __P__-ui-m-hold-done': {
    '40%': { transform: `scale(calc(1 + 0.06 * ${M.k}))` },
  },
  '@media (prefers-reduced-motion: reduce)': {
    // The fill is the countdown itself: it keeps its pace when the reset turns other motion off
    [fillHeld]: { transitionDuration: 'var(--__P__-hold-ms, 1200ms) !important' },
  },
}));
