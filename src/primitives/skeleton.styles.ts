import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

export const skeletonStyles: StyleDef = defineStyles('skeleton', 310, css({
  '.__P__-ui-skeleton': {
    display: 'block',
    flex: '0 0 auto',
    borderRadius: 'var(--__P__-radius)',
    background: 'linear-gradient(90deg, var(--__P__-muted) 0%, color-mix(in srgb, var(--__P__-muted) 55%, var(--__P__-foreground) 8%) 50%, var(--__P__-muted) 100%) 0 0 / 200% 100%',
    animation: '__P__-ui-skeleton-shimmer 1.4s ease-in-out infinite',
  },
  '.__P__-ui-skeleton--pill': { borderRadius: '9999px' },
  '@keyframes __P__-ui-skeleton-shimmer': {
    from: { backgroundPosition: '100% 0' },
    to: { backgroundPosition: '-100% 0' },
  },
  '@media (prefers-reduced-motion: reduce)': {
    '.__P__-ui-skeleton': { animation: 'none' },
  },
}));
