import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from './tokens.styles';

const rest = { transition: `transform ${M.slow} ${M.spring}, box-shadow ${M.dur} ${M.out}` };
const held = {
  transform: `scale(calc(1 + 0.3 * ${M.k}))`,
  boxShadow: '0 0 0 4px color-mix(in srgb, var(--__P__-primary) 20%, transparent), 0 1px 3px rgba(0,0,0,0.3)',
  transitionDuration: `${M.dur}, ${M.fast}`,
};

// webkit and moz pseudo-elements stay in separate rules: one unknown selector drops the whole rule
/** Slider: the thumb grows while held and springs back with a jelly overshoot on release. */
export const sliderMotionStyles: StyleDef = defineStyles('slider-motion', 165, css({
  '.__P__-ui-slider__input::-webkit-slider-thumb': rest,
  '.__P__-ui-slider__input::-moz-range-thumb': rest,
  '.__P__-ui-slider__input:active:not(:disabled)::-webkit-slider-thumb': held,
  '.__P__-ui-slider__input:active:not(:disabled)::-moz-range-thumb': held,
}));
