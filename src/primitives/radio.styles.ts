import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

export const radioStyles: StyleDef = defineStyles('radio', 142, css({
  '.__P__-ui-radio': {
    appearance: 'none',
    WebkitAppearance: 'none',
    flexShrink: 0,
    display: 'inline-grid',
    placeContent: 'center',
    width: '16px',
    height: '16px',
    margin: 0,
    border: '1px solid var(--__P__-primary)',
    borderRadius: '9999px',
    background: 'transparent',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
    cursor: 'pointer',
    transition: 'border-color 0.15s, box-shadow 0.15s',
  },
  '.__P__-ui-radio::after': {
    content: '""',
    width: '8px',
    height: '8px',
    borderRadius: '9999px',
    background: 'var(--__P__-primary)',
    transform: 'scale(0)',
    transition: 'transform 0.12s ease',
  },
  '.__P__-ui-radio:checked::after': {
    transform: 'scale(1)',
  },
  '.__P__-ui-radio:focus-visible': {
    outline: 'none',
    boxShadow: '0 0 0 2px var(--__P__-ring)',
  },
  '.__P__-ui-radio:disabled': {
    cursor: 'not-allowed',
    opacity: 0.5,
  },
  '.__P__-ui-radio-group': {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  '.__P__-ui-radio-group--row': {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: '12px',
  },
  '.__P__-ui-radio-item': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    color: 'var(--__P__-foreground)',
    cursor: 'pointer',
    userSelect: 'none',
  },
  '.__P__-ui-radio-item--disabled': {
    cursor: 'not-allowed',
    opacity: 0.5,
  },
}));
