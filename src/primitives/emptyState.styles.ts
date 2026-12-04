import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

export const emptyStateStyles: StyleDef = defineStyles('emptyState', 300, css({
  '.__P__-ui-empty': {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '32px 24px',
    border: '1px dashed var(--__P__-border)',
    borderRadius: 'var(--__P__-radius)',
    textAlign: 'center',
  },
  '.__P__-ui-empty__icon': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '48px',
    height: '48px',
    marginBottom: '8px',
    borderRadius: '9999px',
    background: 'var(--__P__-muted)',
    color: 'var(--__P__-muted-foreground)',
  },
  '.__P__-ui-empty__icon svg.__P__-ui-icon': { width: '24px', height: '24px' },
  '.__P__-ui-empty__title': { fontSize: '16px', fontWeight: 600 },
  '.__P__-ui-empty__description': { maxWidth: '360px', fontSize: '14px', color: 'var(--__P__-muted-foreground)' },
  '.__P__-ui-empty__action': { marginTop: '8px' },
}));
