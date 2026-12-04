import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from './tokens.styles';

const live = ':not(:disabled):not([aria-disabled="true"])';

/** Button: hover lift, press squish, spinner pop-in and the loading → success check. */
export const buttonMotionStyles: StyleDef = defineStyles('button-motion', 105, css({
  '.__P__-ui-btn': {
    transition: `background-color 0.15s, color 0.15s, border-color 0.15s, opacity 0.15s, box-shadow ${M.fast}, transform ${M.dur} ${M.spring}`,
    WebkitTapHighlightColor: 'transparent',
  },
  '@media (hover: hover)': {
    [`.__P__-ui-btn${live}:not(.__P__-ui-btn--link):hover`]: { transform: `translateY(calc(-1px * ${M.k}))` },
  },
  [`.__P__-ui-btn${live}:active`]: {
    transform: `scale(calc(1 - 0.04 * ${M.k}))`,
    transitionDuration: `0.15s, 0.15s, 0.15s, 0.15s, ${M.fast}, 60ms`,
  },
  '.__P__-ui-btn > .__P__-ui-btn__spinner.__P__-ui-spin': {
    animation: `__P__-ui-spin 0.8s linear infinite, __P__-ui-m-pop-in ${M.dur} ${M.spring}`,
  },
  '.__P__-ui-btn > *': { transition: `opacity ${M.fast} ${M.out}, transform ${M.dur} ${M.spring}` },
  '.__P__-ui-btn[data-success]': { position: 'relative' },
  '.__P__-ui-btn[data-success="in"]': {
    background: 'var(--__P__-success)',
    borderColor: 'transparent',
    color: '#ffffff',
    opacity: 1,
  },
  '.__P__-ui-btn[data-success="in"] > :not(.__P__-ui-btn__check)': {
    opacity: 0,
    transform: `scale(calc(1 - 0.4 * ${M.k}))`,
  },
  '.__P__-ui-btn > .__P__-ui-btn__check': {
    position: 'absolute',
    inset: 0,
    margin: 'auto',
    animation: `__P__-ui-m-pop-in ${M.slow} ${M.spring}`,
  },
  '.__P__-ui-btn > .__P__-ui-btn__check path': {
    strokeDasharray: 24,
    strokeDashoffset: 24,
    animation: `__P__-ui-m-draw ${M.dur} ${M.out} calc(${M.fast} / 2) forwards`,
  },
  '.__P__-ui-btn[data-success="out"] > .__P__-ui-btn__check': {
    animation: `__P__-ui-m-pop-out ${M.fast} ${M.in} forwards`,
  },
}));
