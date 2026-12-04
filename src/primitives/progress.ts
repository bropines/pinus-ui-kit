import { el } from '../core/dom';
import { cx } from '../core/utils';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { progressStyles } from './progress.styles';
import { motionTokenStyles } from '../motion/tokens.styles';
import { progressMotionStyles } from '../motion/progress.styles';

export interface ProgressOptions {
  /** 0..max; omit or null for an indeterminate bar. */
  value?: number | null;
  max?: number;
  ariaLabel?: string;
  className?: string;
}

export function progress(options: ProgressOptions = {}): HTMLDivElement {
  useStyles(progressStyles, motionTokenStyles, progressMotionStyles);
  const node = el('div', { className: cx(`${P}-ui-progress`, options.className) }, [
    el('div', { className: `${P}-ui-progress__indicator` }),
  ]);
  node.setAttribute('role', 'progressbar');
  node.setAttribute('aria-valuemin', '0');
  node.setAttribute('aria-valuemax', String(options.max ?? 100));
  if (options.ariaLabel) node.setAttribute('aria-label', options.ariaLabel);
  setProgress(node, options.value ?? null);
  return node;
}

/** Updates the bar; null switches to indeterminate. */
export function setProgress(node: HTMLElement, value: number | null): void {
  const max = Number(node.getAttribute('aria-valuemax')) || 100;
  const indicator = node.firstElementChild as HTMLElement | null;
  if (value === null) {
    node.removeAttribute('aria-valuenow');
    node.dataset['state'] = 'indeterminate';
    delete node.dataset['edge'];
    if (indicator) indicator.style.transform = '';
    return;
  }
  const clamped = Math.max(0, Math.min(max, value));
  node.setAttribute('aria-valuenow', String(clamped));
  node.dataset['state'] = clamped >= max ? 'complete' : 'loading';
  // Near either end (as M3's wavy bar flattens there): 'start' up to 10%, 'end' from 95%
  const share = clamped / max;
  if (share <= 0.1) node.dataset['edge'] = 'start';
  else if (share >= 0.95) node.dataset['edge'] = 'end';
  else delete node.dataset['edge'];
  if (indicator) indicator.style.transform = `translateX(-${100 - (clamped / max) * 100}%)`;
}
