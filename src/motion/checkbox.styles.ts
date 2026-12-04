import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from './tokens.styles';

// The check "draws" as a cover in the box colour slides off it from left to right
const layers = 'linear-gradient(var(--__P__-primary), var(--__P__-primary)), var(--__P__-check)';

/** Checkbox: the box squishes when pressed and pops when checked; the check mark draws in. */
export const checkboxMotionStyles: StyleDef = defineStyles('checkbox-motion', 145, css({
  '.__P__-ui-checkbox': {
    transition: `background-color 0.15s, transform ${M.dur} ${M.spring}`,
    WebkitTapHighlightColor: 'transparent',
  },
  '.__P__-ui-checkbox:active:not(:disabled)': {
    transform: `scale(calc(1 - 0.12 * ${M.k}))`,
    transitionDuration: '0.15s, 60ms',
  },
  '.__P__-ui-checkbox:checked': {
    animation: `__P__-ui-m-check-pop ${M.slow} ${M.out}, __P__-ui-m-check-draw ${M.dur} ${M.out}`,
  },
  '.__P__-ui-checkbox:indeterminate': { animation: `__P__-ui-m-check-pop ${M.slow} ${M.out}` },
  '@keyframes __P__-ui-m-check-pop': {
    '0%': { transform: `scale(calc(1 - 0.15 * ${M.k}))` },
    '45%': { transform: `scale(calc(1 + 0.15 * ${M.k}))` },
    '100%': { transform: 'scale(1)' },
  },
  '@keyframes __P__-ui-m-check-draw': {
    from: { backgroundImage: layers, backgroundSize: '16px 16px, 12px', backgroundPosition: '0 0, center' },
    to: { backgroundImage: layers, backgroundSize: '16px 16px, 12px', backgroundPosition: '16px 0, center' },
  },
}));
