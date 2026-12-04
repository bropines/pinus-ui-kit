import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

export const switchStyles: StyleDef = defineStyles('switch', 150, css({
  '.__P__-ui-switch': {
    display: 'inline-flex',
    alignItems: 'center',
    flexShrink: 0,
    width: '36px',
    height: '20px',
    border: '2px solid transparent',
    borderRadius: '9999px',
    background: 'var(--__P__-input)',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
    cursor: 'pointer',
    transition: 'background-color 0.15s',
  },
  '.__P__-ui-switch[aria-checked="true"]': { background: 'var(--__P__-primary)' },
  '.__P__-ui-switch:disabled': { cursor: 'not-allowed', opacity: 0.5 },
  '.__P__-ui-switch__thumb': {
    display: 'block',
    width: '16px',
    height: '16px',
    borderRadius: '9999px',
    background: 'var(--__P__-background)',
    boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
    pointerEvents: 'none',
    transition: 'transform 0.15s',
  },
  '.__P__-ui-switch[aria-checked="true"] .__P__-ui-switch__thumb': { transform: 'translateX(16px)' },
}));
