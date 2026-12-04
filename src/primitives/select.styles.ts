import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { controlBase, controlStates } from './input.styles';

export const selectStyles: StyleDef = defineStyles('select', 130, css({
  '.__P__-ui-select': {
    ...controlBase,
    appearance: 'none',
    WebkitAppearance: 'none',
    paddingRight: '32px',
    backgroundImage: 'var(--__P__-chevron)',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'right 10px center',
    backgroundSize: '16px',
    cursor: 'pointer',
    textOverflow: 'ellipsis',
    // One line: a long choice ("-- Load a saved template --") wrapped onto three and spilled out of the box
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    minWidth: 0,
  },
  ...controlStates('.__P__-ui-select'),
  '.__P__-ui-select option': { background: 'var(--__P__-popover)', color: 'var(--__P__-popover-foreground)' },
  // Customizable select (Chrome 135+): the open list is styled like a popover menu; other engines keep theirs
  '@supports (appearance: base-select)': {
    '.__P__-ui-select, .__P__-ui-select::picker(select)': { appearance: 'base-select' },
    '.__P__-ui-select': { display: 'flex', alignItems: 'center' },
    // The shown value is the select's own content here: kept to one line, cut with an ellipsis
    '.__P__-ui-select selectedcontent, .__P__-ui-select > button': { display: 'block', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
    '.__P__-ui-select::picker-icon': { display: 'none' },
    '.__P__-ui-select::picker(select)': {
      marginBlock: '4px',
      padding: '4px',
      border: '1px solid var(--__P__-border)',
      borderRadius: 'var(--__P__-radius)',
      background: 'var(--__P__-popover)',
      color: 'var(--__P__-popover-foreground)',
      boxShadow: 'var(--__P__-shadow)',
      maxHeight: 'min(320px, calc(60 * var(--__P__-vh, 1vh)))',
      overflowY: 'auto',
      scrollbarWidth: 'thin',
    },
    '.__P__-ui-select option': {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      minHeight: '32px',
      padding: '6px 8px',
      borderRadius: 'calc(var(--__P__-radius) - 2px)',
      background: 'transparent',
      fontSize: '14px',
      cursor: 'pointer',
    },
    '.__P__-ui-select option:is(:hover, :focus-visible)': { background: 'var(--__P__-accent)', color: 'var(--__P__-accent-foreground)', outline: 'none' },
    '.__P__-ui-select option:checked': { fontWeight: 500 },
    '.__P__-ui-select option::checkmark': { order: 1, marginLeft: 'auto', color: 'var(--__P__-primary)' },
    '.__P__-ui-select option:disabled': { opacity: 0.5, cursor: 'default' },
  },
}));
