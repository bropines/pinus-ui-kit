import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from './tokens.styles';

const stretch = `scaleX(calc(1 + 0.25 * ${M.k}))`;

/** Switch: the thumb travels on a spring and stretches towards the other side while pressed. */
export const switchMotionStyles: StyleDef = defineStyles('switch-motion', 155, css({
  '.__P__-ui-switch': { transition: `background-color ${M.dur} ${M.out}`, WebkitTapHighlightColor: 'transparent' },
  '.__P__-ui-switch__thumb': {
    transformOrigin: 'left center',
    transition: `transform ${M.slow} ${M.spring}`,
  },
  '.__P__-ui-switch[aria-checked="true"] .__P__-ui-switch__thumb': { transformOrigin: 'right center' },
  '.__P__-ui-switch:active:not(:disabled) .__P__-ui-switch__thumb': { transform: stretch, transitionDuration: M.dur },
  '.__P__-ui-switch[aria-checked="true"]:active:not(:disabled) .__P__-ui-switch__thumb': {
    transform: `translateX(16px) ${stretch}`,
  },
}));
