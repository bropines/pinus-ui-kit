import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

export const checkboxStyles: StyleDef = defineStyles('checkbox', 140, css({
  '.__P__-ui-checkbox': {
    appearance: 'none',
    WebkitAppearance: 'none',
    flexShrink: 0,
    width: '16px',
    height: '16px',
    margin: 0,
    border: '1px solid var(--__P__-primary)',
    borderRadius: '4px',
    background: 'transparent',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    backgroundSize: '12px',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
    cursor: 'pointer',
    transition: 'background-color 0.15s',
  },
  '.__P__-ui-checkbox:checked, .__P__-ui-checkbox:indeterminate': {
    background: 'var(--__P__-primary)',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    backgroundSize: '12px',
  },
  '.__P__-ui-checkbox:checked': { backgroundImage: 'var(--__P__-check)' },
  '.__P__-ui-checkbox:indeterminate': { backgroundImage: 'var(--__P__-dash)' },
  '.__P__-ui-checkbox:disabled': { cursor: 'not-allowed', opacity: 0.5 },
}));
