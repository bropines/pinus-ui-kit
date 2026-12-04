import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

const track = {
  height: '6px',
  borderRadius: '9999px',
  background:
    'linear-gradient(to right, var(--__P__-primary) var(--__P__-ui-fill, 0%), var(--__P__-secondary) var(--__P__-ui-fill, 0%))',
};
const thumb = {
  width: '16px',
  height: '16px',
  border: '1px solid var(--__P__-primary)',
  borderRadius: '9999px',
  background: 'var(--__P__-background)',
  boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
  cursor: 'pointer',
};

// webkit and moz pseudo-elements must stay in separate rules: one unknown selector drops the whole rule
export const sliderStyles: StyleDef = defineStyles('slider', 160, css({
  '.__P__-ui-slider': { display: 'flex', alignItems: 'center', gap: '12px', width: '100%' },
  '.__P__-ui-slider__input': {
    appearance: 'none',
    WebkitAppearance: 'none',
    flex: 1,
    width: '100%',
    height: '16px',
    margin: 0,
    background: 'transparent',
    cursor: 'pointer',
  },
  '.__P__-ui-slider__input:disabled': { opacity: 0.5, cursor: 'not-allowed' },
  '.__P__-ui-slider__input::-webkit-slider-runnable-track': track,
  '.__P__-ui-slider__input::-webkit-slider-thumb': { ...thumb, WebkitAppearance: 'none', marginTop: '-5px' },
  '.__P__-ui-slider__input::-moz-range-track': track,
  '.__P__-ui-slider__input::-moz-range-thumb': thumb,
  '.__P__-ui-slider__value': {
    minWidth: '36px',
    textAlign: 'right',
    fontSize: '13px',
    fontVariantNumeric: 'tabular-nums',
    color: 'var(--__P__-muted-foreground)',
  },
}));
