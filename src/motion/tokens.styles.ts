// Motion tokens and the keyframes the motion layer shares. Every motion style def is used together
// with this one. Not part of the classic (Kemono) set: kitStyles() never contains it.
//
// --__P__-motion is the amount of movement: 1 full, 0.4 subtle, 0 off. Distances and scales in the
// motion CSS are multiplied by it, durations go to 0s when motion is off.

import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

const ROOTS = ':host, .__P__-scope, .__P__-tokens';
const at = (level: string) => `:host([data-motion="${level}"]), .__P__-scope[data-motion="${level}"]`;

// A damped spring (about 8% overshoot) sampled for linear(); the cubic-bezier is the fallback
const SPRING_LINEAR =
  'linear(0, 0.04, 0.139, 0.271, 0.417, 0.561, 0.693, 0.807, 0.9, 0.971, 1.023, 1.056, 1.076, 1.083, 1.082, 1.075, 1.065, 1.053, 1.041, 1.029, 1.019, 1.011, 1.004, 0.999, 1)';
const SPRING_BEZIER = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** Token references with fallbacks, for the motion style defs (still `__P__` templates). */
export const M = {
  spring: `var(--__P__-ease-spring, ${SPRING_BEZIER})`,
  out: `var(--__P__-ease-out, ${EASE_OUT})`,
  in: 'var(--__P__-ease-in, cubic-bezier(0.4, 0, 1, 1))',
  fast: 'var(--__P__-dur-fast, 140ms)',
  dur: 'var(--__P__-dur, 240ms)',
  slow: 'var(--__P__-dur-slow, 420ms)',
  /** Amount of movement: multiply distances and scale deltas by it. */
  k: 'var(--__P__-motion, 1)',
} as const;

const off = {
  '--__P__-dur-fast': '0s',
  '--__P__-dur': '0s',
  '--__P__-dur-slow': '0s',
  '--__P__-motion': 0,
};

export const motionTokenStyles: StyleDef = defineStyles('motion-tokens', 19, css({
  [ROOTS]: {
    '--__P__-ease-spring': SPRING_BEZIER,
    '--__P__-ease-out': EASE_OUT,
    '--__P__-ease-in': 'cubic-bezier(0.4, 0, 1, 1)',
    '--__P__-dur-fast': '140ms',
    '--__P__-dur': '240ms',
    '--__P__-dur-slow': '420ms',
    '--__P__-motion': 1,
  },
  '@supports (transition-timing-function: linear(0, 1))': {
    [ROOTS]: { '--__P__-ease-spring': SPRING_LINEAR },
  },
  [at('subtle')]: { '--__P__-ease-spring': EASE_OUT, '--__P__-motion': 0.4 },
  [at('off')]: off,
  '@media (prefers-reduced-motion: reduce)': {
    [`${ROOTS}, ${at('full')}, ${at('subtle')}`]: off,
  },
  // Pops in from the transform-origin, optionally shifted by --__P__-m-dx / --__P__-m-dy
  '@keyframes __P__-ui-m-pop-in': {
    from: {
      opacity: 0,
      transform:
        'translate(calc(var(--__P__-m-dx, 0px) * var(--__P__-motion, 1)), calc(var(--__P__-m-dy, 0px) * var(--__P__-motion, 1))) scale(calc(1 - 0.1 * var(--__P__-motion, 1)))',
    },
  },
  '@keyframes __P__-ui-m-pop-out': {
    to: { opacity: 0, transform: 'scale(calc(1 - 0.05 * var(--__P__-motion, 1)))' },
  },
  '@keyframes __P__-ui-m-fade-in': { from: { opacity: 0 } },
  '@keyframes __P__-ui-m-fade-out': { to: { opacity: 0 } },
  // Draws a stroked path; give the path stroke-dasharray/-dashoffset 24 (Lucide's check is ~20 long)
  '@keyframes __P__-ui-m-draw': { to: { strokeDashoffset: 0 } },
}));
