import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from '../motion/tokens.styles';

/**
 * Odometer: each digit is a window onto a reel of 0–9 that rolls to the new digit. The window is
 * sized by a hidden digit in the flow, so the reel follows the font (no em or rem).
 */
export const odometerStyles: StyleDef = defineStyles('odometer', 350, css({
  '.__P__-ui-odo': {
    display: 'inline-flex',
    verticalAlign: 'bottom',
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
  },
  '.__P__-ui-odo__digits': { display: 'inline-flex' },
  '.__P__-ui-odo__digit': { position: 'relative', display: 'block', overflow: 'hidden' },
  '.__P__-ui-odo__sizer': { display: 'block', visibility: 'hidden' },
  '.__P__-ui-odo__reel': {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    display: 'flex',
    flexDirection: 'column',
    textAlign: 'center',
    transform: 'translateY(calc(var(--__P__-odo-n, 0) * -10%))',
    transition: `transform ${M.slow} ${M.spring}`,
  },
  '.__P__-ui-odo__char': { display: 'block' },
  '.__P__-ui-odo__digits > [data-enter]': { '--__P__-m-dy': '8px', animation: `__P__-ui-m-pop-in ${M.dur} ${M.spring}` },
}));
