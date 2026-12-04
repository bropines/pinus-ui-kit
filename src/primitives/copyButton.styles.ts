import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from '../motion/tokens.styles';

const icons = '.__P__-ui-copy__icons';

/** Copy button: the copy icon spins away and a check draws itself in its place. */
export const copyButtonStyles: StyleDef = defineStyles('copy-button', 330, css({
  [icons]: { display: 'inline-grid', placeItems: 'center', flexShrink: 0 },
  [`${icons} > svg`]: {
    gridArea: '1 / 1',
    transition: `opacity ${M.fast} ${M.out}, transform ${M.slow} ${M.spring}`,
  },
  [`${icons} > svg + svg`]: { opacity: 0, transform: `scale(0.5) rotate(calc(-45deg * ${M.k}))` },
  [`.__P__-ui-copy[data-copied] ${icons} > svg:first-child`]: {
    opacity: 0,
    transform: `scale(0.5) rotate(calc(45deg * ${M.k}))`,
  },
  [`.__P__-ui-copy[data-copied] ${icons} > svg + svg`]: { opacity: 1, transform: 'none', color: 'var(--__P__-success)' },
  [`.__P__-ui-copy[data-copied] ${icons} > svg + svg path`]: {
    strokeDasharray: 24,
    strokeDashoffset: 24,
    animation: `__P__-ui-m-draw ${M.dur} ${M.out} calc(${M.fast} / 2) forwards`,
  },
}));
