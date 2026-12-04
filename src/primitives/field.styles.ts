import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

export const fieldStyles: StyleDef = defineStyles('field', 170, css({
  '.__P__-ui-label': {
    display: 'inline-block',
    fontSize: '14px',
    fontWeight: 500,
    lineHeight: 1,
    color: 'var(--__P__-foreground)',
    cursor: 'default',
  },
  '.__P__-ui-label[for]': { cursor: 'pointer' },
  '.__P__-ui-label__required': { color: 'var(--__P__-danger)' },
  '.__P__-ui-field': { display: 'flex', flexDirection: 'column', gap: '8px' },
  '.__P__-ui-field--horizontal': { flexDirection: 'row', alignItems: 'flex-start', gap: '12px' },
  '.__P__-ui-field--horizontal > .__P__-ui-checkbox': { marginTop: '1px' },
  '.__P__-ui-field__text': { display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0, paddingTop: '1px' },
  '.__P__-ui-field__description': { fontSize: '13px', lineHeight: 1.4, color: 'var(--__P__-muted-foreground)' },
  '.__P__-ui-field__error': { fontSize: '13px', fontWeight: 500, lineHeight: 1.4, color: 'var(--__P__-danger)' },
  '.__P__-ui-field__error[hidden]': { display: 'none' },
}));
