import { el } from '../core/dom';
import { cx } from '../core/utils';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { skeletonStyles } from './skeleton.styles';

export interface SkeletonOptions {
  /** CSS width / height (any length); unset: the class or the content decides */
  width?: string;
  height?: string;
  /** Fully rounded ends (chips, badges) */
  pill?: boolean;
  tag?: 'span' | 'div';
  className?: string;
}

/**
 * A shimmering stand-in for content that is still loading. Size it like what will replace it, so the page does
 * not move when the content arrives (see `swapIn` / `collapseAway` in `behaviors/reserve.ts`).
 */
export function skeleton(options: SkeletonOptions = {}): HTMLElement {
  useStyles(skeletonStyles);
  const node = el(options.tag ?? 'span', { className: cx(`${P}-ui-skeleton`, options.pill && `${P}-ui-skeleton--pill`, options.className) });
  node.setAttribute('aria-hidden', 'true');
  if (options.width) node.style.width = options.width;
  if (options.height) node.style.height = options.height;
  return node;
}
