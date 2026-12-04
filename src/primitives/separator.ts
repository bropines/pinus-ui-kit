import { el } from '../core/dom';
import { cx } from '../core/utils';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { separatorStyles } from './separator.styles';

export interface SeparatorOptions {
  orientation?: 'horizontal' | 'vertical';
  /** Purely visual (default true): hidden from assistive tech. */
  decorative?: boolean;
  className?: string;
}

export function separator(options: SeparatorOptions = {}): HTMLDivElement {
  useStyles(separatorStyles);
  const orientation = options.orientation ?? 'horizontal';
  const node = el('div', { className: cx(`${P}-ui-separator`, `${P}-ui-separator--${orientation}`, options.className) });
  if (options.decorative === false) {
    node.setAttribute('role', 'separator');
    node.setAttribute('aria-orientation', orientation);
  } else {
    node.setAttribute('role', 'none');
  }
  return node;
}
