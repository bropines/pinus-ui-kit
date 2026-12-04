import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { LAYERS } from '../layers';

export const popoverStyles: StyleDef = defineStyles('popover', 240, css({
  '.__P__-ui-popover': {
    position: 'fixed',
    zIndex: LAYERS.popover,
    width: '288px',
    maxWidth: 'calc(100vw - 16px)',
    maxHeight: 'calc(calc(100 * var(--__P__-vh, 1vh)) - 16px)',
    overflowY: 'auto',
    padding: '16px',
    border: '1px solid var(--__P__-border)',
    borderRadius: 'calc(var(--__P__-radius) - 2px)',
    background: 'var(--__P__-popover)',
    color: 'var(--__P__-popover-foreground)',
    boxShadow: 'var(--__P__-shadow)',
    outline: 'none',
    animation: '__P__-ui-pop-in 0.12s ease-out',
  },
}));
