import { el } from '../core/dom';
import { cx } from '../core/utils';
import { P } from '../core/config';
import { kitIcon } from '../core/icons';
import { useStyles } from '../core/registry';
import { setValueHook } from '../core/valueHooks';
import { motionTokenStyles } from '../motion/tokens.styles';
import { odometer, setOdometer } from './odometer';
import { numberStepperStyles } from './numberStepper.styles';

export interface NumberStepperOptions {
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  /** Accessible name of the value (role="spinbutton"). */
  ariaLabel?: string;
  /** Names of the − and + buttons (default "Decrease" / "Increase"). */
  decreaseLabel?: string;
  increaseLabel?: string;
  /** Shown text of a value (default String); also its aria-valuetext. */
  format?: (value: number) => string;
  /** Key for redraw(): the value survives a locale redraw. */
  key?: string;
  disabled?: boolean;
  className?: string;
  onChange?: (value: number) => void;
}

const setters = new WeakMap<HTMLElement, (value: number) => void>();

/** Decimals of a step, so 0.1 + 0.2 shows as 0.3. */
const decimals = (n: number) => (Number.isInteger(n) ? 0 : (String(n).split('.')[1] ?? '').length);

/**
 * − value + with the value as a role="spinbutton": arrows step, PageUp/PageDown step ten times,
 * Home/End go to min/max. The digits roll like an odometer. Read it with getStepperValue(), set it
 * with setStepperValue() (no onChange).
 */
export function numberStepper(options: NumberStepperOptions = {}): HTMLDivElement {
  useStyles(motionTokenStyles, numberStepperStyles);
  const min = options.min ?? -Infinity;
  const max = options.max ?? Infinity;
  const step = options.step && options.step > 0 ? options.step : 1;
  const places = decimals(step);
  const format = options.format ?? ((v: number) => v.toFixed(places));
  const clamp = (v: number) => Math.min(max, Math.max(min, Number(v.toFixed(places))));
  let value = clamp(options.value ?? (Number.isFinite(min) ? min : 0));

  const reading = odometer(value, { format });
  const display = el('div', { className: `${P}-ui-stepper__value` }, [reading]);
  display.setAttribute('role', 'spinbutton');
  display.tabIndex = options.disabled ? -1 : 0;
  if (options.ariaLabel) display.setAttribute('aria-label', options.ariaLabel);
  if (Number.isFinite(min)) display.setAttribute('aria-valuemin', String(min));
  if (Number.isFinite(max)) display.setAttribute('aria-valuemax', String(max));
  if (options.disabled) display.setAttribute('aria-disabled', 'true');

  const stepButton = (icon: string, label: string, dir: 1 | -1) => {
    const btn = el('button', { type: 'button', className: `${P}-ui-stepper__btn`, tabIndex: -1 }, [kitIcon(icon)]);
    btn.setAttribute('aria-label', label);
    btn.addEventListener('click', () => nudgeBy(dir));
    return btn;
  };
  const less = stepButton('minus', options.decreaseLabel ?? 'Decrease', -1);
  const more = stepButton('plus', options.increaseLabel ?? 'Increase', 1);
  const root = el('div', { className: cx(`${P}-ui-stepper`, options.className) }, [less, display, more]);
  root.setAttribute('role', 'group');
  if (options.ariaLabel) root.setAttribute('aria-label', options.ariaLabel);
  if (options.key) root.dataset['key'] = options.key;

  const sync = () => {
    display.setAttribute('aria-valuenow', String(value));
    display.setAttribute('aria-valuetext', format(value));
    less.disabled = !!options.disabled || value <= min;
    more.disabled = !!options.disabled || value >= max;
    setOdometer(reading, value);
  };
  const set = (next: number, notify: boolean) => {
    if (!Number.isFinite(next)) return false;
    const clamped = clamp(next);
    if (clamped === value) return false;
    value = clamped;
    sync();
    if (notify) options.onChange?.(value);
    return true;
  };
  // Stepping against a limit: a small nudge instead of nothing
  const bump = (dir: number) => {
    root.style.setProperty(`--${P}-nudge`, `${dir * 3}px`);
    root.removeAttribute('data-nudge');
    void root.offsetWidth;
    root.setAttribute('data-nudge', '');
  };
  const nudgeBy = (dir: number, times = 1) => {
    if (options.disabled) return;
    if (!set(value + dir * step * times, true)) bump(dir);
  };

  display.addEventListener('keydown', (event) => {
    const moves: Record<string, () => void> = {
      ArrowUp: () => nudgeBy(1),
      ArrowRight: () => nudgeBy(1),
      ArrowDown: () => nudgeBy(-1),
      ArrowLeft: () => nudgeBy(-1),
      PageUp: () => nudgeBy(1, 10),
      PageDown: () => nudgeBy(-1, 10),
      Home: () => Number.isFinite(min) && !options.disabled && set(min, true),
      End: () => Number.isFinite(max) && !options.disabled && set(max, true),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    move();
  });
  root.addEventListener('animationend', () => root.removeAttribute('data-nudge'));

  sync();
  setters.set(root, (next) => set(next, false));
  setValueHook(root, { get: () => String(value), set: (v) => set(Number(v), false) });
  return root;
}

/** The value of a number stepper (NaN for an element that is not one). */
export function getStepperValue(node: HTMLElement): number {
  const text = node.querySelector(`.${P}-ui-stepper__value`)?.getAttribute('aria-valuenow');
  return text == null ? NaN : Number(text);
}

/** Sets a number stepper's value (clamped to min/max) without calling onChange. */
export function setStepperValue(node: HTMLElement, value: number): void {
  setters.get(node)?.(value);
}
