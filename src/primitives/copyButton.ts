import { el } from '../core/dom';
import { cx } from '../core/utils';
import { P } from '../core/config';
import { kitIcon } from '../core/icons';
import { useStyles } from '../core/registry';
import { motionTokenStyles } from '../motion/tokens.styles';
import { button, type ButtonSize, type ButtonVariant } from './button';
import { copyButtonStyles } from './copyButton.styles';

export interface CopyButtonOptions {
  /** What to copy, or a function read at click time. */
  text: string | (() => string);
  /** Visible label; without one the button is icon-only (give ariaLabel). */
  label?: string;
  /** Accessible name (default: the label). */
  ariaLabel?: string;
  /** Announced to screen readers after copying (default "Copied"). */
  copiedLabel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** How long the check shows, in ms (default 1500). */
  duration?: number;
  /** Your own clipboard writer (GM_setClipboard, an extension API); default navigator.clipboard. */
  write?: (text: string) => void | Promise<void>;
  onCopy?: (text: string) => void;
  onError?: (error: unknown) => void;
  className?: string;
}

const timers = new WeakMap<HTMLElement, number>();

async function writeClipboard(value: string): Promise<void> {
  const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
  if (!clipboard?.writeText) throw new Error('pinus-ui-kit: no clipboard API here; pass copyButton({ write })');
  await clipboard.writeText(value);
}

/** Shows the copied state (the icon morphs to a check) for `duration` ms. */
function markCopied(btn: HTMLButtonElement, status: HTMLElement, label: string, duration: number): void {
  clearTimeout(timers.get(btn));
  // Copied again while it shows: restart the check drawing
  btn.removeAttribute('data-copied');
  void btn.offsetWidth;
  btn.setAttribute('data-copied', '');
  status.textContent = label;
  timers.set(
    btn,
    window.setTimeout(() => {
      btn.removeAttribute('data-copied');
      status.textContent = '';
    }, duration)
  );
}

/** A button that copies text to the clipboard; its icon morphs into a check when it worked. */
export function copyButton(options: CopyButtonOptions): HTMLButtonElement {
  useStyles(motionTokenStyles, copyButtonStyles);
  const btn = button({
    ...(options.label ? { label: options.label } : {}),
    variant: options.variant ?? 'outline',
    size: options.size ?? (options.label ? 'default' : 'icon'),
    className: cx(`${P}-ui-copy`, options.className),
  });
  const icons = el('span', { className: `${P}-ui-copy__icons` }, [kitIcon('copy'), kitIcon('check')]);
  icons.setAttribute('aria-hidden', 'true');
  const status = el('span', { className: `${P}-ui-sr-only` });
  status.setAttribute('role', 'status');
  btn.prepend(icons);
  btn.append(status);
  const name = options.ariaLabel ?? options.label;
  if (name) btn.setAttribute('aria-label', name);

  btn.addEventListener('click', () => {
    const value = typeof options.text === 'function' ? options.text() : options.text;
    Promise.resolve()
      .then(() => (options.write ?? writeClipboard)(value))
      .then(
        () => {
          markCopied(btn, status, options.copiedLabel ?? 'Copied', options.duration ?? 1500);
          options.onCopy?.(value);
        },
        (error: unknown) => options.onError?.(error)
      );
  });
  return btn;
}
