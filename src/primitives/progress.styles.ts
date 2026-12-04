import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

export const progressStyles: StyleDef = defineStyles('progress', 270, css({
  '.__P__-ui-progress': {
    position: 'relative',
    width: '100%',
    height: '8px',
    overflow: 'hidden',
    borderRadius: '9999px',
    background: 'color-mix(in srgb, var(--__P__-primary) 20%, transparent)',
  },
  '.__P__-ui-progress__indicator': {
    width: '100%',
    height: '100%',
    background: 'var(--__P__-primary)',
    transition: 'transform 0.3s ease',
  },
  '.__P__-ui-progress[data-state="indeterminate"] .__P__-ui-progress__indicator': {
    width: '40%',
    animation: '__P__-ui-progress-slide 1.2s ease-in-out infinite',
  },
  '@keyframes __P__-ui-progress-slide': {
    from: { transform: 'translateX(-100%)' },
    to: { transform: 'translateX(250%)' },
  },
}));
