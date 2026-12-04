import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from '../motion/tokens.styles';

/** Number stepper: − value + in one box; the value rolls, a push past a limit nudges it. */
export const numberStepperStyles: StyleDef = defineStyles('number-stepper', 360, css({
  '.__P__-ui-stepper': {
    display: 'inline-flex',
    alignItems: 'stretch',
    height: '36px',
    border: '1px solid var(--__P__-input)',
    borderRadius: 'calc(var(--__P__-radius) - 2px)',
    background: 'var(--__P__-background)',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
    overflow: 'hidden',
  },
  '.__P__-ui-stepper__btn': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '34px',
    color: 'var(--__P__-muted-foreground)',
    WebkitTapHighlightColor: 'transparent',
    transition: 'color 0.15s, background-color 0.15s',
  },
  '.__P__-ui-stepper__btn:hover:not(:disabled)': { background: 'var(--__P__-accent)', color: 'var(--__P__-accent-foreground)' },
  '.__P__-ui-stepper__btn:disabled': { opacity: 0.4, cursor: 'not-allowed' },
  '.__P__-ui-stepper__btn > svg': { transition: `transform ${M.dur} ${M.spring}` },
  '.__P__-ui-stepper__btn:active:not(:disabled) > svg': { transform: `scale(calc(1 - 0.25 * ${M.k}))`, transitionDuration: '60ms' },
  '.__P__-ui-stepper__value': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '44px',
    padding: '0 6px',
    fontSize: '14px',
    fontWeight: 500,
    outline: 'none',
    cursor: 'default',
  },
  '.__P__-ui-stepper__value:focus-visible': { boxShadow: 'inset 0 0 0 2px var(--__P__-ring)' },
  '.__P__-ui-stepper[data-nudge] .__P__-ui-stepper__value > *': { animation: `__P__-ui-m-nudge ${M.dur} ${M.out}` },
  '@keyframes __P__-ui-m-nudge': {
    '30%': { transform: `translateX(calc(var(--__P__-nudge, 3px) * ${M.k}))` },
    '60%': { transform: `translateX(calc(var(--__P__-nudge, 3px) * -0.5 * ${M.k}))` },
  },
}));
