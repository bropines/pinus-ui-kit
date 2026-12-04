import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

export const cardStyles: StyleDef = defineStyles('card', 180, css({
  '.__P__-ui-card': {
    display: 'flex',
    flexDirection: 'column',
    border: '1px solid var(--__P__-border)',
    borderRadius: 'calc(var(--__P__-radius) + 4px)',
    background: 'var(--__P__-card)',
    color: 'var(--__P__-card-foreground)',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
  '.__P__-ui-card__header': {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '12px',
    padding: '24px',
  },
  '.__P__-ui-card__heading': { display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 },
  '.__P__-ui-card__title': { fontSize: '16px', fontWeight: 600, lineHeight: 1.2, letterSpacing: '-0.01em' },
  '.__P__-ui-card__description': { fontSize: '14px', color: 'var(--__P__-muted-foreground)' },
  '.__P__-ui-card__content': { padding: '0 24px 24px' },
  '.__P__-ui-card__footer': { display: 'flex', alignItems: 'center', gap: '8px', padding: '0 24px 24px' },
  '.__P__-ui-card > .__P__-ui-card__content:first-child': { paddingTop: '24px' },
}));
