import { el, isElement } from '../core/dom';
import { contentNodes, cx, type Content } from '../core/utils';
import type { IconName } from '../core/icons';
import { kitIcon } from '../core/icons';
import { kitString, P, text, type Label } from '../core/config';
import { useStyles } from '../core/registry';
import { alertStyles } from './alert.styles';

export type AlertVariant = 'default' | 'destructive' | 'warning' | 'success';

export interface AlertOptions {
  title?: Label;
  description?: Label | Content;
  variant?: AlertVariant;
  /** Icon name, custom SVGElement, or `false` to omit the default variant icon. */
  icon?: IconName | SVGElement | false;
  action?: HTMLElement;
  dismissible?: boolean;
  onDismiss?: () => void;
  className?: string;
}

const DEFAULT_ICONS: Record<AlertVariant, IconName> = {
  default: 'info',
  destructive: 'circle-x',
  warning: 'triangle-alert',
  success: 'check',
};

function renderIcon(icon: AlertOptions['icon'], variant: AlertVariant): SVGElement | null {
  if (icon === false) return null;
  if (icon === undefined || typeof icon === 'string') {
    return kitIcon(icon ?? DEFAULT_ICONS[variant], `${P}-ui-alert__icon`);
  }
  if (isElement(icon)) {
    icon.classList.add(`${P}-ui-icon`, `${P}-ui-alert__icon`);
    if (!icon.hasAttribute('aria-hidden')) icon.setAttribute('aria-hidden', 'true');
    return icon;
  }
  return null;
}

export function alert(options: AlertOptions): HTMLDivElement {
  useStyles(alertStyles);
  const variant = options.variant ?? 'default';
  const titleText = text(options.title);
  const descNodes = options.description !== undefined ? contentNodes(options.description) : [];

  const body = el('div', { className: `${P}-ui-alert__body` }, [
    titleText ? el('div', { className: `${P}-ui-alert__title`, textContent: titleText }) : null,
    descNodes.length > 0 ? el('div', { className: `${P}-ui-alert__description` }, descNodes) : null,
  ]);

  const node = el('div', {
    className: cx(`${P}-ui-alert`, `${P}-ui-alert--${variant}`, options.className),
  });
  node.setAttribute('role', variant === 'destructive' || variant === 'warning' ? 'alert' : 'status');

  const iconNode = renderIcon(options.icon, variant);
  if (iconNode) node.append(iconNode);
  node.append(body);

  if (options.action) {
    node.append(el('div', { className: `${P}-ui-alert__action` }, [options.action]));
  }

  if (options.dismissible) {
    const closeBtn = el('button', {
      type: 'button',
      className: `${P}-ui-alert__close`,
      onClick: () => {
        node.remove();
        options.onDismiss?.();
      },
    }, [kitIcon('x')]);
    closeBtn.setAttribute('aria-label', kitString('dismiss'));
    node.append(closeBtn);
  }

  return node;
}
