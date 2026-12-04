import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

export const kbdStyles: StyleDef = defineStyles('kbd', 290, css({
  '.__P__-ui-kbd-group': { display: 'inline-flex', alignItems: 'center', gap: '4px', font: 'inherit' },
  '.__P__-ui-kbd': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '20px',
    height: '20px',
    padding: '0 4px',
    border: '1px solid var(--__P__-border)',
    borderRadius: '4px',
    background: 'var(--__P__-muted)',
    color: 'var(--__P__-muted-foreground)',
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    fontSize: '11px',
    fontWeight: 500,
    lineHeight: 1,
    userSelect: 'none',
  },
}));
