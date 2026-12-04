import { el } from '../core/dom';
import { portal } from '../root';
import { dismissable } from './dismissable';
import { trapFocus } from './focusTrap';
import { P } from '../core/config';

export interface ModalOptions {
  /**
   * Close on a click on the overlay (default true). A click, not a pointerdown: on a phone a
   * pointerdown that closed the sheet let the rest of the tap fall through to the page (readers turned a page).
   */
  closeOnOverlay?: boolean;
  /** Close on Escape (default true). */
  closeOnEscape?: boolean;
  initialFocus?: HTMLElement | null;
  onOpen?: () => void;
  onClose?: () => void;
}

export interface ModalHandle {
  open: () => void;
  close: () => void;
  isOpen: () => boolean;
}

let scrollLocks = 0;
let savedOverflow = '';

/** Page scroll lock, counted: the page scrolls again when the last holder lets go. */
export function lockPageScroll(lock: boolean): void {
  const html = document.documentElement;
  if (lock && scrollLocks++ === 0) {
    savedOverflow = html.style.overflow;
    html.style.overflow = 'hidden';
  } else if (!lock && scrollLocks > 0 && --scrollLocks === 0) {
    html.style.overflow = savedOverflow;
  }
}

/**
 * Shared mechanics for dialog and sheet: overlay, portal into the kit root,
 * focus trap, Escape / outside click, page scroll lock.
 */
export function createModal(panel: HTMLElement, options: ModalOptions = {}): ModalHandle {
  const overlay = el('div', { className: `${P}-ui-overlay` });
  overlay.setAttribute('aria-hidden', 'true');
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay && options.closeOnOverlay !== false) close();
  });
  let cleanup: Array<() => void> = [];
  let opened = false;

  const close = () => {
    if (!opened) return;
    opened = false;
    cleanup.forEach((fn) => fn());
    cleanup = [];
    overlay.remove();
    panel.remove();
    lockPageScroll(false);
    options.onClose?.();
  };

  const open = () => {
    if (opened) return;
    opened = true;
    portal(overlay);
    portal(panel);
    lockPageScroll(true);
    cleanup.push(
      trapFocus(panel, options.initialFocus ? { initialFocus: options.initialFocus } : {}),
      dismissable(panel, {
        escape: options.closeOnEscape !== false,
        // the overlay covers everything outside the panel and closes on its own click
        outside: false,
        onDismiss: close,
      })
    );
    options.onOpen?.();
  };

  return { open, close, isOpen: () => opened };
}
