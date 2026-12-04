import { el } from '../core/dom';
import { cx } from '../core/utils';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { motionTokenStyles } from '../motion/tokens.styles';
import { odometerStyles } from './odometer.styles';

export interface OdometerOptions {
  /** Turns the number into text (default String); digits roll, other characters swap. */
  format?: (value: number) => string;
  className?: string;
}

interface OdoState {
  value: number;
  format: (value: number) => string;
  digits: HTMLElement;
  text: HTMLElement;
}

const states = new WeakMap<HTMLElement, OdoState>();
const isDigit = (ch: string) => ch >= '0' && ch <= '9';

function digitColumn(ch: string): HTMLElement {
  const reel = el(
    'span',
    { className: `${P}-ui-odo__reel` },
    Array.from({ length: 10 }, (_, n) => el('span', { textContent: String(n) }))
  );
  const column = el('span', { className: `${P}-ui-odo__digit` }, [el('span', { className: `${P}-ui-odo__sizer`, textContent: '0' }), reel]);
  column.dataset['char'] = ch;
  reel.style.setProperty(`--${P}-odo-n`, ch);
  return column;
}

function staticChar(ch: string): HTMLElement {
  const node = el('span', { className: `${P}-ui-odo__char`, textContent: ch });
  node.dataset['char'] = ch;
  return node;
}

/** Brings the columns in line with `next`, matching them from the right so digits roll in place. */
function render(state: OdoState, next: string, animate: boolean): void {
  const old = Array.from(state.digits.children) as HTMLElement[];
  const chars = Array.from(next);
  const out: HTMLElement[] = [];
  for (let i = 1; i <= chars.length; i++) {
    const ch = chars[chars.length - i] ?? '';
    const prev = old[old.length - i];
    if (prev && isDigit(ch) && isDigit(prev.dataset['char'] ?? '')) {
      prev.dataset['char'] = ch;
      prev.removeAttribute('data-enter');
      (prev.lastElementChild as HTMLElement).style.setProperty(`--${P}-odo-n`, ch);
      out.unshift(prev);
    } else if (prev && prev.dataset['char'] === ch) {
      out.unshift(prev);
    } else {
      const node = isDigit(ch) ? digitColumn(ch) : staticChar(ch);
      if (animate) node.setAttribute('data-enter', '');
      out.unshift(node);
    }
  }
  state.digits.replaceChildren(...out);
  state.text.textContent = next;
}

/**
 * A number whose digits roll like an odometer when it changes (setOdometer). Screen readers get
 * the plain text; the rolling columns are hidden from them.
 */
export function odometer(value: number, options: OdometerOptions = {}): HTMLSpanElement {
  useStyles(motionTokenStyles, odometerStyles);
  const digits = el('span', { className: `${P}-ui-odo__digits` });
  digits.setAttribute('aria-hidden', 'true');
  const text = el('span', { className: `${P}-ui-sr-only` });
  const root = el('span', { className: cx(`${P}-ui-odo`, options.className) }, [text, digits]);
  const state: OdoState = { value, format: options.format ?? String, digits, text };
  states.set(root, state);
  render(state, state.format(value), false);
  return root;
}

/** Rolls an odometer to a new number. */
export function setOdometer(node: HTMLElement, value: number): void {
  const state = states.get(node);
  if (!state || state.value === value) return;
  state.value = value;
  render(state, state.format(value), true);
}

/** The number an odometer shows (NaN for an element that is not one). */
export function getOdometerValue(node: HTMLElement): number {
  return states.get(node)?.value ?? NaN;
}
