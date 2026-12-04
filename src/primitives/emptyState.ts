import { el } from '../core/dom';
import { cx, type Child } from '../core/utils';
import type { IconName } from '../core/icons';
import { kitIcon } from '../core/icons';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { emptyStateStyles } from './emptyState.styles';

export interface EmptyStateOptions {
  title: string;
  description?: string;
  icon?: IconName;
  /** Usually a button(). */
  action?: Child;
  className?: string;
}

export function emptyState(options: EmptyStateOptions): HTMLDivElement {
  useStyles(emptyStateStyles);
  return el('div', { className: cx(`${P}-ui-empty`, options.className) }, [
    options.icon ? el('div', { className: `${P}-ui-empty__icon` }, [kitIcon(options.icon)]) : null,
    el('p', { className: `${P}-ui-empty__title`, textContent: options.title }),
    options.description ? el('p', { className: `${P}-ui-empty__description`, textContent: options.description }) : null,
    options.action ? el('div', { className: `${P}-ui-empty__action` }, [options.action]) : null,
  ]);
}
