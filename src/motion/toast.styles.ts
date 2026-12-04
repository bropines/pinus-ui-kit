import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from './tokens.styles';

// Set per toast by the toast code: --__P__-toast-i (0 = newest), --__P__-toast-y (px offset when the
// pile is spread out), --__P__-toast-dx (swipe distance) and --__P__-toast-out (exit direction)
const i = 'var(--__P__-toast-i, 0)';
const dx = 'var(--__P__-toast-dx, 0px)';
const piled = `translateX(${dx}) translateY(calc(${i} * -10px)) scale(calc(1 - ${i} * 0.05))`;
const spread = `translateX(${dx}) translateY(calc(var(--__P__-toast-y, 0px) * -1))`;
const gone = `translateX(calc(${dx} + var(--__P__-toast-out, 16px)))`;
const open = '.__P__-ui-toaster:is(:hover, :focus-within)';

/**
 * Toasts as a pile: the newest in front, older ones peeking above it, spread out on hover or focus.
 * Spring enter, exit, and swipe sideways to dismiss on touch.
 */
export const toastMotionStyles: StyleDef = defineStyles('toast-motion', 265, css({
  '.__P__-ui-toaster': { display: 'grid', alignItems: 'end', gap: 0 },
  '.__P__-ui-toast': {
    gridArea: '1 / 1',
    zIndex: `calc(100 - ${i})`,
    transformOrigin: 'bottom center',
    transform: piled,
    // Three show; older ones wait hidden behind
    opacity: `clamp(0, calc(3 - ${i}), 1)`,
    touchAction: 'pan-y',
    animation: `__P__-ui-m-toast-in ${M.slow} ${M.spring}`,
    transition: `transform ${M.slow} ${M.spring}, opacity ${M.dur} ${M.out}`,
  },
  // Keeps the pile open while the pointer crosses the gap between two spread toasts
  '.__P__-ui-toast::after': { content: '""', position: 'absolute', left: 0, right: 0, top: '100%', height: '8px' },
  [`${open} .__P__-ui-toast:not([data-state="closed"])`]: { transform: spread, opacity: 1 },
  '.__P__-ui-toaster .__P__-ui-toast[data-state="closed"]': {
    opacity: 0,
    transform: `${gone} translateY(calc(${i} * -10px)) scale(calc(0.95 - ${i} * 0.05))`,
    transition: `transform ${M.dur} ${M.in}, opacity ${M.fast} ${M.in}`,
  },
  [`${open} .__P__-ui-toast[data-state="closed"]`]: {
    transform: `${gone} translateY(calc(var(--__P__-toast-y, 0px) * -1)) scale(0.95)`,
  },
  '.__P__-ui-toaster .__P__-ui-toast[data-swiping]': { transition: 'none', animation: 'none' },
  '@keyframes __P__-ui-m-toast-in': {
    from: { opacity: 0, transform: `translateY(calc(100% * ${M.k})) scale(calc(1 - 0.1 * ${M.k}))` },
  },
}));
