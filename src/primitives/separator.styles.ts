import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

export const separatorStyles: StyleDef = defineStyles('separator', 200, css({
  '.__P__-ui-separator': { flexShrink: 0, background: 'var(--__P__-border)' },
  '.__P__-ui-separator--horizontal': { width: '100%', height: '1px' },
  '.__P__-ui-separator--vertical': { width: '1px', alignSelf: 'stretch', minHeight: '16px' },
}));
