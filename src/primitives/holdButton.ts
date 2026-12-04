import { el } from '../core/dom';
import { cx } from '../core/utils';
import { P } from '../core/config';
import type { IconName } from '../core/icons';
import { useStyles } from '../core/registry';
import { motionTokenStyles } from '../motion/tokens.styles';
import { button, type ButtonSize, type ButtonVariant } from './button';
import { holdButtonStyles } from './holdButton.styles';

export interface HoldButtonOptions {
  /** Visible text, e.g. "Hold to delete". */
  label: string;
  /** How long to hold, in ms (default 1200). */
  duration?: number;
  onConfirm: () => void;
  /** Accessible name (default: the label). */
  ariaLabel?: string;
  icon?: IconName;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  className?: string;
}

/**
 * Hold to confirm, for actions a stray click must not trigger: press and hold (pointer, Space or
 * Enter) while the fill sweeps across; letting go, leaving or Escape cancels.
 */
export function holdButton(options: HoldButtonOptions): HTMLButtonElement {
  useStyles(motionTokenStyles, holdButtonStyles);
  const duration = Math.max(0, options.duration ?? 1200);
  const btn = button({
    label: options.label,
    variant: options.variant ?? 'default',
    size: options.size ?? 'default',
    disabled: !!options.disabled,
    className: cx(`${P}-ui-hold`, options.className),
    ...(options.icon ? { icon: options.icon } : {}),
  });
  btn.prepend(el('span', { className: `${P}-ui-hold__fill` }));
  btn.style.setProperty(`--${P}-hold-ms`, `${duration}ms`);
  if (options.ariaLabel) btn.setAttribute('aria-label', options.ariaLabel);

  let timer = 0;
  let resetTimer = 0;
  const holding = () => btn.hasAttribute('data-holding');

  const cancel = () => {
    if (!holding()) return;
    clearTimeout(timer);
    btn.removeAttribute('data-holding');
  };
  const start = () => {
    if (btn.disabled || holding() || btn.hasAttribute('data-done')) return;
    btn.setAttribute('data-holding', '');
    timer = window.setTimeout(() => {
      btn.removeAttribute('data-holding');
      btn.setAttribute('data-done', '');
      clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => btn.removeAttribute('data-done'), 900);
      options.onConfirm();
    }, duration);
  };

  btn.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    btn.setPointerCapture?.(event.pointerId);
    start();
  });
  btn.addEventListener('pointerup', cancel);
  btn.addEventListener('pointercancel', cancel);
  btn.addEventListener('lostpointercapture', cancel);
  btn.addEventListener('pointerleave', cancel);
  // A long press on a phone opens the context menu otherwise
  btn.addEventListener('contextmenu', (event) => event.preventDefault());
  btn.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (holding()) event.preventDefault();
      cancel();
    } else if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
      event.preventDefault();
      start();
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
    }
  });
  btn.addEventListener('keyup', (event) => {
    if (event.key === ' ' || event.key === 'Enter') cancel();
  });
  btn.addEventListener('blur', cancel);
  return btn;
}
