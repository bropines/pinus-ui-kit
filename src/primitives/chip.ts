import { el, isElement } from '../core/dom';
import { cx } from '../core/utils';
import type { IconName } from '../core/icons';
import { kitIcon } from '../core/icons';
import { kitString, P, text, type Label } from '../core/config';
import { useStyles } from '../core/registry';
import { chipStyles } from './chip.styles';

export type ChipVariant = 'default' | 'secondary' | 'outline' | 'destructive' | 'success' | 'warning';

export interface ChipOptions {
  label: Label;
  /** Muted namespace prefix, e.g. "female:". */
  prefix?: Label;
  variant?: ChipVariant;
  active?: boolean;
  icon?: IconName | SVGElement;
  onClick?: (e: MouseEvent) => void;
  onRemove?: (e: MouseEvent) => void;
  removeLabel?: Label;
  title?: string;
  className?: string;
}

function renderIcon(icon: ChipOptions['icon']): SVGElement | null {
  if (!icon) return null;
  if (typeof icon === 'string') return kitIcon(icon);
  if (isElement(icon)) {
    icon.classList.add(`${P}-ui-icon`);
    if (!icon.hasAttribute('aria-hidden')) icon.setAttribute('aria-hidden', 'true');
    return icon;
  }
  return null;
}

export function chip(options: ChipOptions): HTMLSpanElement {
  useStyles(chipStyles);
  const variant = options.variant ?? 'default';
  const labelText = text(options.label);
  const prefixText = text(options.prefix);
  const clickable = typeof options.onClick === 'function';
  const removable = typeof options.onRemove === 'function';

  const bodyChildren = [
    renderIcon(options.icon),
    prefixText ? el('span', { className: `${P}-ui-chip__prefix`, textContent: prefixText }) : null,
    el('span', { className: `${P}-ui-chip__label`, textContent: labelText }),
  ];

  const body = clickable
    ? el('button', { type: 'button', className: `${P}-ui-chip__body` }, bodyChildren)
    : el('span', { className: `${P}-ui-chip__body` }, bodyChildren);

  if (clickable && options.active !== undefined) {
    body.setAttribute('aria-pressed', String(options.active));
  }

  const node = el('span', {
    className: cx(
      `${P}-ui-chip`,
      `${P}-ui-chip--${variant}`,
      clickable && `${P}-ui-chip--clickable`,
      removable && `${P}-ui-chip--removable`,
      options.active && `${P}-ui-chip--active`,
      options.className
    ),
  }, [body]);

  if (options.active !== undefined) {
    node.dataset['state'] = options.active ? 'active' : 'inactive';
  }
  if (options.title) node.title = options.title;

  if (clickable) {
    node.addEventListener('click', (e) => {
      options.onClick?.(e);
    });
  }

  if (removable) {
    const removeBtn = el('button', {
      type: 'button',
      className: `${P}-ui-chip__remove`,
      onClick: (e: MouseEvent) => {
        e.stopPropagation();
        options.onRemove?.(e);
      },
    }, [kitIcon('x')]);
    const removeAria = options.removeLabel !== undefined
      ? text(options.removeLabel)
      : `${kitString('dismiss')} ${prefixText}${labelText}`.trim();
    removeBtn.setAttribute('aria-label', removeAria);
    node.append(removeBtn);
  }

  return node;
}
