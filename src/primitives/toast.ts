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

/** Shows a toast in the single kit queue (bottom-right). Newest on top, oldest dropped past MAX_VISIBLE. */
export function toast(options: ToastOptions): ToastHandle {
  useStyles(buttonStyles, toastStyles);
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
    setTimeout(() => element.remove(), 150);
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

  render();
  list.prepend(element);
  Array.from(list.children).slice(MAX_VISIBLE).forEach((old) => old.remove());

  return {
    element,
    dismiss,
    update: (next) => {
      current = { ...current, ...next };
      render();
    },
  };
}

export function dismissAllToasts(): void {
  region?.replaceChildren();
}
