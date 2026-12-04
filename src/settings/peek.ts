// Hold to peek: while the button is held, the project puts its theme (or any change) on the real page,
// the kit's dialogs, sheets and popovers fade out so the page shows, and a hint names what is shown.
// Letting go (or losing focus, or the page hiding) puts everything back.

import { P, text, type Label } from '../core/config';
import { el } from '../core/dom';
import type { IconName } from '../core/icons';
import { useStyles } from '../core/registry';
import { cx } from '../core/utils';
import { button, type ButtonSize, type ButtonVariant } from '../primitives/button';
import { getKitRoot, setKitHostData } from '../root';
import { peekStyles } from './pageMock.styles';

export interface PeekButtonOptions {
  /** Accessible name, e.g. "Preview Dense grid on this page". */
  ariaLabel: Label;
  /** Puts the change on the page. Called once per hold. */
  onStart: () => void;
  /** Takes it off again. Always follows an onStart. */
  onEnd: () => void;
  /** Tooltip (title), e.g. "Hold to see the page with this theme". */
  title?: Label | undefined;
  /** Shown at the bottom of the screen while held, e.g. "Previewing Dense grid". False for none. */
  hint?: Label | false | undefined;
  /** A disabled button can't peek (the theme does not apply here). */
  disabled?: boolean | undefined;
  /** Tooltip while disabled, e.g. "This theme does not apply to this page". */
  disabledTitle?: Label | undefined;
  /** Fade the kit's dialogs, sheets and popovers while held (default true). */
  hideOverlays?: boolean | undefined;
  /** Default 'eye'. */
  icon?: IconName | undefined;
  /** Visible text; without it the button is icon-only. */
  label?: Label | undefined;
  variant?: ButtonVariant | undefined;
  size?: ButtonSize | undefined;
  className?: string | undefined;
}

let activeEnd: (() => void) | null = null;
let hintNode: HTMLElement | null = null;

/** Ends any peek in progress (for example when the settings dialog closes). */
export function stopPeek(): void {
  activeEnd?.();
}

/**
 * An eye button: press and hold (pointer, Space or Enter) to see the page with a change applied.
 * `aria-pressed` is true while held. Only one peek runs at a time.
 */
export function peekButton(options: PeekButtonOptions): HTMLButtonElement {
  useStyles(peekStyles);
  const label = options.label === undefined ? undefined : text(options.label);
  const btn = button({
    icon: options.icon ?? 'eye',
    variant: options.variant ?? 'ghost',
    size: options.size ?? (label ? 'default' : 'icon'),
    ariaLabel: text(options.ariaLabel),
    disabled: !!options.disabled,
    className: cx(`${P}-ui-peek`, options.className),
    ...(label ? { label } : {}),
  });
  const title = options.disabled ? options.disabledTitle ?? options.title : options.title;
  if (title !== undefined) btn.title = text(title);
  btn.setAttribute('aria-pressed', 'false');

  let held = false;
  const end = () => {
    if (!held) return;
    held = false;
    activeEnd = null;
    btn.setAttribute('aria-pressed', 'false');
    setKitHostData('peek', null);
    hintNode?.remove();
    hintNode = null;
    document.removeEventListener('visibilitychange', end);
    window.removeEventListener('blur', end);
    options.onEnd();
  };
  const start = () => {
    if (held || btn.disabled) return;
    activeEnd?.();
    held = true;
    activeEnd = end;
    btn.setAttribute('aria-pressed', 'true');
    if (options.hideOverlays !== false) setKitHostData('peek', '');
    if (options.hint !== false && options.hint !== undefined) {
      hintNode = el('div', { className: `${P}-ui-peek-hint`, textContent: text(options.hint) });
      hintNode.setAttribute('role', 'status');
      getKitRoot().append(hintNode);
    }
    document.addEventListener('visibilitychange', end);
    window.addEventListener('blur', end);
    options.onStart();
  };

  btn.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    btn.focus({ preventScroll: true });
    try {
      btn.setPointerCapture(event.pointerId);
    } catch {
      // A synthetic or already-released pointer: the up/cancel listeners still end the peek
    }
    start();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) btn.addEventListener(type, end);
  btn.addEventListener('keydown', (event) => {
    if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
      event.preventDefault();
      start();
    } else if (event.key === 'Escape' && held) {
      // Let go of the peek, not the dialog behind it
      event.preventDefault();
      event.stopPropagation();
      end();
    }
  });
  btn.addEventListener('keyup', (event) => {
    if (event.key === ' ' || event.key === 'Enter') end();
  });
  // Clicks after a hold must not activate the button (Enter's click, a form submit)
  btn.addEventListener('click', (event) => event.preventDefault());
  // A long press on touch would open the context menu
  btn.addEventListener('contextmenu', (event) => event.preventDefault());
  return btn;
}
