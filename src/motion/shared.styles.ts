// Rule builders shared by several motion style defs. No style defs here, so importing a builder
// never pulls another component's CSS into a bundle.

import { M } from './tokens.styles';

type Rules = Record<string, Record<string, string | number>>;

/**
 * The sliding pill behind a chosen item, drawn by the container's ::before from the px box that
 * pillTracker() measures. `active` selects the chosen item inside the container.
 */
export function pillRules(container: string, active: string): Rules {
  return {
    [container]: { position: 'relative', isolation: 'isolate' },
    [`${container}[data-pill]::before`]: {
      content: '""',
      position: 'absolute',
      top: 0,
      left: 0,
      zIndex: -1,
      width: 'var(--__P__-pill-w, 0px)',
      height: 'var(--__P__-pill-h, 0px)',
      // The translate property, not transform, so a look's scale squash pivots on the pill itself
      translate: 'var(--__P__-pill-x, 0px) var(--__P__-pill-y, 0px)',
      borderRadius: 'calc(var(--__P__-radius) - 2px)',
      background: 'var(--__P__-background)',
      boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
      pointerEvents: 'none',
    },
    [`${container}[data-pill="on"]::before`]: {
      transition: `translate ${M.slow} ${M.spring}, width ${M.slow} ${M.spring}, height ${M.slow} ${M.spring}`,
    },
    [`${container}[data-pill] ${active}`]: { background: 'transparent', boxShadow: 'none' },
  };
}

/**
 * Where a floating element grows from, by the side it sits on (data-side): `name` is the block
 * selector, `gap` how far it travels in px.
 */
export function originRules(name: string, gap: number): Rules {
  return {
    [`${name}, ${name}[data-side="bottom"]`]: { transformOrigin: 'top center', '--__P__-m-dx': '0px', '--__P__-m-dy': `${-gap}px` },
    [`${name}[data-side="top"]`]: { transformOrigin: 'bottom center', '--__P__-m-dx': '0px', '--__P__-m-dy': `${gap}px` },
    [`${name}[data-side="left"]`]: { transformOrigin: 'right center', '--__P__-m-dx': `${gap}px`, '--__P__-m-dy': '0px' },
    [`${name}[data-side="right"]`]: { transformOrigin: 'left center', '--__P__-m-dx': `${-gap}px`, '--__P__-m-dy': '0px' },
  };
}
