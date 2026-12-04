import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { controlBase, controlStates } from './input.styles';

export const textareaStyles: StyleDef = defineStyles('textarea', 120, css({
  '.__P__-ui-textarea': {
    ...controlBase,
    height: 'auto',
    minHeight: '60px',
    padding: '8px 12px',
    resize: 'vertical',
    fontFamily: 'inherit',
  },
  ...controlStates('.__P__-ui-textarea'),
}));
