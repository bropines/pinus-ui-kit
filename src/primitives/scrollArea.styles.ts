import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

export const scrollAreaStyles: StyleDef = defineStyles('scrollArea', 280, css({
  '.__P__-ui-scroll': {
    position: 'relative',
    overflow: 'hidden',
    scrollbarWidth: 'thin',
    scrollbarColor: 'var(--__P__-border) transparent',
    overscrollBehavior: 'contain',
  },
  '.__P__-ui-scroll--vertical': { overflowY: 'auto' },
  '.__P__-ui-scroll--horizontal': { overflowX: 'auto' },
  '.__P__-ui-scroll--both': { overflow: 'auto' },
  '.__P__-ui-scroll::-webkit-scrollbar': { width: '10px', height: '10px' },
  '.__P__-ui-scroll::-webkit-scrollbar-track': { background: 'transparent' },
  '.__P__-ui-scroll::-webkit-scrollbar-thumb': {
    background: 'var(--__P__-border)',
    borderRadius: '9999px',
    border: '3px solid transparent',
    backgroundClip: 'padding-box',
  },
  '.__P__-ui-scroll::-webkit-scrollbar-thumb:hover': { backgroundColor: 'var(--__P__-muted-foreground)' },
}));
