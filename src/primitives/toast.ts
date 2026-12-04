import { el } from '../core/dom';
import { portal } from '../root';
import { cx } from '../core/utils';
import type { IconName } from '../core/icons';
import { kitString } from '../core/config';
import { kitIcon } from '../core/icons';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { buttonStyles } from './button.styles';
import { toastStyles } from './toast.styles';
import { motionTokenStyles } from '../motion/tokens.styles';
import { toastMotionStyles } from '../motion/toast.styles';
import { motionLevel } from '../motion/motion';

export type ToastVariant = 'default' | 'success' | 'destructive' | 'warning' | 'loading';

export interface ToastOptions {
  title: string;
  description?: string;
  variant?: ToastVariant;
  /** Auto-dismiss after ms (default 4000, 6000 for destructive); 0 keeps it until dismissed. */
  duration?: number;
  action?: { label: string; onClick: () => void };
  /** A real link opening in a new tab, for an address a script may not open by itself (a blocked popup). */
  link?: { label: string; href: string };
  className?: string;
}

export interface ToastHandle {
  element: HTMLLIElement;
  dismiss: () => void;
  /** Changes text / variant in place, e.g. a "loading" toast turning into "success". */
  update: (options: Partial<ToastOptions>) => void;
}

const MAX_VISIBLE = 4;
const ICONS: Partial<Record<ToastVariant, IconName>> = {
  success: 'check',
  destructive: 'circle-x',
  warning: 'triangle-alert',
  loading: 'loader-circle',
};
let region: HTMLOListElement | null = null;

function getRegion(): HTMLOListElement {
  if (region?.isConnected) return region;
  region = el('ol', { className: `${P}-ui-toaster` });
  region.setAttribute('aria-label', kitString('notifications'));
  region.setAttribute(`data-${P}-dismiss-ignore`, '');
  return portal(region);
}

function linkButton(link: { label: string; href: string }, onClick: () => void): HTMLAnchorElement {
  const anchor = el('a', {
    href: link.href,
    target: '_blank',
    rel: 'noopener noreferrer',
    className: `${P}-ui-btn ${P}-ui-btn--outline ${P}-ui-btn--size-sm`,
    textContent: link.label,
  });
  anchor.addEventListener('click', onClick);
  return anchor;
}

const GAP = 8;

/**
 * Pile order and spread-out offsets: --<prefix>-toast-i (0 = newest) and --<prefix>-toast-y (px from
 * the bottom when the pile spreads on hover). Closing toasts keep their place and are skipped.
 */
function restack(list: HTMLElement): void {
  let y = 0;
  let i = 0;
  for (const item of Array.from(list.children) as HTMLElement[]) {
    if (item.dataset['state'] === 'closed') continue;
    item.style.setProperty(`--${P}-toast-i`, String(i++));
    item.style.setProperty(`--${P}-toast-y`, `${y}px`);
    y += item.offsetHeight + GAP;
  }
}

/** Touch: drag a toast sideways to throw it away; a short drag springs back. */
function swipeToDismiss(element: HTMLElement, dismiss: () => void): void {
  const dxVar = `--${P}-toast-dx`;
  let startX = 0;
  let startT = 0;
  let dx = 0;
  let id: number | null = null;
  element.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' || element.dataset['state'] === 'closed') return;
    if ((event.target as Element).closest('button, a')) return;
    id = event.pointerId;
    startX = event.clientX;
    startT = event.timeStamp;
    dx = 0;
  });
  element.addEventListener('pointermove', (event) => {
    if (event.pointerId !== id) return;
    dx = event.clientX - startX;
    if (!('swiping' in element.dataset) && Math.abs(dx) > 6) {
      element.dataset['swiping'] = '';
      element.setPointerCapture?.(event.pointerId);
    }
    if ('swiping' in element.dataset) element.style.setProperty(dxVar, `${dx}px`);
  });
  const end = (event: PointerEvent) => {
    if (event.pointerId !== id) return;
    id = null;
    if (!('swiping' in element.dataset)) return;
    delete element.dataset['swiping'];
    const speed = Math.abs(dx) / Math.max(1, event.timeStamp - startT);
    if (event.type === 'pointerup' && (Math.abs(dx) > 80 || (Math.abs(dx) > 24 && speed > 0.5))) {
      element.style.setProperty(`--${P}-toast-out`, dx > 0 ? '110%' : '-110%');
      dismiss();
    } else {
      element.style.setProperty(dxVar, '0px');
    }
  };
  element.addEventListener('pointerup', end);
  element.addEventListener('pointercancel', end);
}

/** Shows a toast in the single kit queue (bottom-right). Newest on top, oldest dropped past MAX_VISIBLE. */
export function toast(options: ToastOptions): ToastHandle {
  useStyles(buttonStyles, toastStyles, motionTokenStyles, toastMotionStyles);
  const list = getRegion();
  const element = el('li', { className: `${P}-ui-toast` });
  let current: ToastOptions = { ...options };
  let timer = 0;
  let remaining = 0;
  let startedAt = 0;

  const dismiss = () => {
    clearTimeout(timer);
    if (!element.isConnected) return;
    element.dataset['state'] = 'closed';
    restack(list);
    setTimeout(() => element.remove(), motionLevel(element) === 'off' ? 150 : 240);
  };
  const arm = (ms: number) => {
    clearTimeout(timer);
    remaining = ms;
    startedAt = Date.now();
    if (ms > 0) timer = window.setTimeout(dismiss, ms);
  };

  const render = () => {
    const variant = current.variant ?? 'default';
    element.className = cx(`${P}-ui-toast`, `${P}-ui-toast--${variant}`, current.className);
    element.setAttribute('role', variant === 'destructive' ? 'alert' : 'status');
    element.setAttribute('aria-live', variant === 'destructive' ? 'assertive' : 'polite');
    const iconName = ICONS[variant];
    const closeBtn = el('button', { type: 'button', className: `${P}-ui-toast__close`, onClick: dismiss }, [
      kitIcon('x'),
    ]);
    closeBtn.setAttribute('aria-label', kitString('dismiss'));
    element.replaceChildren(
      ...[
        iconName ? kitIcon(iconName, cx(`${P}-ui-toast__icon`, variant === 'loading' && `${P}-ui-spin`)) : null,
        el('div', { className: `${P}-ui-toast__text` }, [
          el('div', { className: `${P}-ui-toast__title`, textContent: current.title }),
          current.description
            ? el('div', { className: `${P}-ui-toast__description`, textContent: current.description })
            : null,
        ]),
        current.action
          ? el('button', {
              type: 'button',
              className: `${P}-ui-btn ${P}-ui-btn--outline ${P}-ui-btn--size-sm`,
              textContent: current.action.label,
              onClick: () => {
                current.action!.onClick();
                dismiss();
              },
            })
          : null,
        current.link ? linkButton(current.link, dismiss) : null,
        closeBtn,
      ].filter((n): n is NonNullable<typeof n> => !!n)
    );
    const fallback = variant === 'loading' ? 0 : variant === 'destructive' ? 6000 : 4000;
    arm(current.duration ?? fallback);
  };

  element.addEventListener('mouseenter', () => {
    if (!remaining) return;
    clearTimeout(timer);
    remaining = Math.max(0, remaining - (Date.now() - startedAt));
  });
  element.addEventListener('mouseleave', () => remaining && arm(remaining));

  swipeToDismiss(element, dismiss);
  render();
  list.prepend(element);
  Array.from(list.children).slice(MAX_VISIBLE).forEach((old) => old.remove());
  restack(list);

  return {
    element,
    dismiss,
    update: (next) => {
      current = { ...current, ...next };
      render();
      restack(list);
    },
  };
}

export function dismissAllToasts(): void {
  region?.replaceChildren();
}
