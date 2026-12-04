import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

/** Look shared by input, textarea and select. */
export const controlBase = {
  display: 'flex',
  width: '100%',
  height: '36px',
  padding: '4px 12px',
  border: '1px solid var(--__P__-input)',
  borderRadius: 'calc(var(--__P__-radius) - 2px)',
  background: 'transparent',
  color: 'var(--__P__-foreground)',
  fontSize: '14px',
  lineHeight: '20px',
  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
  outline: 'none',
  transition: 'border-color 0.15s, box-shadow 0.15s',
};

export const controlStates = (sel: string) => ({
  [`${sel}::placeholder`]: { color: 'var(--__P__-muted-foreground)', opacity: 1 },
  [`${sel}:focus-visible`]: {
    outline: 'none',
    borderColor: 'var(--__P__-ring)',
    boxShadow: '0 0 0 1px var(--__P__-ring)',
  },
  [`${sel}:disabled`]: { cursor: 'not-allowed', opacity: 0.5 },
  [`${sel}[aria-invalid="true"]`]: { borderColor: 'var(--__P__-danger)' },
  [`${sel}[aria-invalid="true"]:focus-visible`]: { boxShadow: '0 0 0 1px var(--__P__-danger)' },
});

export const inputStyles: StyleDef = defineStyles('input', 110, css({
  '.__P__-ui-input': controlBase,
  ...controlStates('.__P__-ui-input'),
  '.__P__-ui-input[type="file"]': { padding: '6px 12px', fontSize: '13px' },
  '.__P__-ui-input::file-selector-button': {
    border: 0,
    background: 'transparent',
    color: 'var(--__P__-foreground)',
    fontWeight: 500,
    marginRight: '8px',
  },
}));
