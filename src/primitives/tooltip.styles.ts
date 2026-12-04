import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { LAYERS } from '../layers';

export const tooltipStyles: StyleDef = defineStyles('tooltip', 250, css({
  '.__P__-ui-tooltip': {
    position: 'fixed',
    zIndex: LAYERS.tooltip,
    maxWidth: '280px',
    padding: '6px 12px',
    borderRadius: 'calc(var(--__P__-radius) - 2px)',
    background: 'var(--__P__-primary)',
    color: 'var(--__P__-primary-foreground)',
    fontSize: '12px',
    lineHeight: 1.4,
    pointerEvents: 'none',
    overflowWrap: 'break-word',
    animation: '__P__-ui-fade-in 0.1s ease-out',
  },
}));
