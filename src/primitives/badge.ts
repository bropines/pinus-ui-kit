import { el } from '../core/dom';
import { cx } from '../core/utils';
import type { IconName } from '../core/icons';
import { kitIcon } from '../core/icons';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { badgeStyles } from './badge.styles';

export type BadgeVariant = 'default' | 'secondary' | 'outline' | 'destructive' | 'success' | 'warning';

export interface BadgeOptions {
  text: string;
  variant?: BadgeVariant;
  icon?: IconName;
  /** Extra classes for the icon, e.g. "kdl-ui-spin". */
  iconClassName?: string;
  title?: string;
  className?: string;
}

export function badge(options: BadgeOptions): HTMLSpanElement {
  useStyles(badgeStyles);
  const node = el('span', {
    className: cx(`${P}-ui-badge`, `${P}-ui-badge--${options.variant ?? 'default'}`, options.className),
  }, [options.icon ? kitIcon(options.icon, options.iconClassName) : null, options.text]);
  if (options.title) node.title = options.title;
  return node;
}
