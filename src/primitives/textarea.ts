import { el } from '../core/dom';
import { cx } from '../core/utils';
import { applyControlOptions, type ControlOptions } from './input';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { inputStyles } from './input.styles';
import { textareaStyles } from './textarea.styles';

export interface TextareaOptions extends ControlOptions {
  rows?: number;
  /** CSS resize value (default "vertical"). */
  resize?: 'none' | 'vertical' | 'both';
}

export function textarea(options: TextareaOptions = {}): HTMLTextAreaElement {
  useStyles(inputStyles, textareaStyles);
  const node = el('textarea', { className: cx(`${P}-ui-textarea`, options.className), rows: options.rows ?? 3 });
  if (options.resize) node.style.resize = options.resize;
  applyControlOptions(node, options);
  return node;
}
