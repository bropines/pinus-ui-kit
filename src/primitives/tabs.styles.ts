import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

export const tabsStyles: StyleDef = defineStyles('tabs', 210, css({
  '.__P__-ui-tabs': { display: 'flex', flexDirection: 'column', gap: '8px' },
  '.__P__-ui-tabs__list': {
    display: 'inline-flex',
    alignItems: 'center',
    alignSelf: 'flex-start',
    maxWidth: '100%',
    overflowX: 'auto',
    height: '36px',
    padding: '4px',
    borderRadius: 'var(--__P__-radius)',
    background: 'var(--__P__-muted)',
    color: 'var(--__P__-muted-foreground)',
  },
  '.__P__-ui-tabs__trigger': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    padding: '0 12px',
    borderRadius: 'calc(var(--__P__-radius) - 2px)',
    fontSize: '14px',
    fontWeight: 500,
    whiteSpace: 'nowrap',
    transition: 'background-color 0.15s, color 0.15s',
  },
  '.__P__-ui-tabs__trigger:hover': { color: 'var(--__P__-foreground)' },
  '.__P__-ui-tabs__trigger[aria-selected="true"]': {
    background: 'var(--__P__-background)',
    color: 'var(--__P__-foreground)',
    boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
  },
  '.__P__-ui-tabs__trigger:disabled': { opacity: 0.5, pointerEvents: 'none' },
  '.__P__-ui-tabs__panel': { outline: 'none' },
  '.__P__-ui-tabs__panel:focus-visible': { outline: '2px solid var(--__P__-ring)', outlineOffset: '2px' },
  '.__P__-ui-tabs__panel[hidden]': { display: 'none' },
}));
