import { el, isTag } from '../core/dom';
import { cx } from '../core/utils';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { sliderStyles } from './slider.styles';
import { motionTokenStyles } from '../motion/tokens.styles';
import { sliderMotionStyles } from '../motion/slider.styles';

export interface SliderOptions {
  id?: string;
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  disabled?: boolean;
  ariaLabel?: string;
  /** Show the current value next to the track; a function formats it. */
  showValue?: boolean | ((value: number) => string);
  className?: string;
  onInput?: (value: number) => void;
  onChange?: (value: number) => void;
}

// Redraws fill + readout; keyed by the input so setSliderValue works with either element
const syncers = new WeakMap<HTMLInputElement, () => void>();

const rangeOf = (node: HTMLElement): HTMLInputElement | null =>
  // localName, not instanceof: the node may come from another realm (a userscript sandbox)
  isTag(node, 'input') ? node : node.querySelector<HTMLInputElement>(`.${P}-ui-slider__input`);

/** Native range input with a filled track. Returns a wrapper; the input is `.<prefix>-ui-slider__input`. */
export function slider(options: SliderOptions = {}): HTMLDivElement {
  useStyles(sliderStyles, motionTokenStyles, sliderMotionStyles);
  const { min = 0, max = 100, step = 1 } = options;
  const range = el('input', { type: 'range', className: `${P}-ui-slider__input`, disabled: !!options.disabled });
  range.min = String(min);
  range.max = String(max);
  range.step = String(step);
  range.value = String(options.value ?? min);
  if (options.id) range.id = options.id;
  if (options.ariaLabel) range.setAttribute('aria-label', options.ariaLabel);

  const format = typeof options.showValue === 'function' ? options.showValue : (v: number) => String(v);
  const output = options.showValue ? el('output', { className: `${P}-ui-slider__value` }) : null;
  const sync = () => {
    const value = Number(range.value);
    range.style.setProperty(`--${P}-ui-fill`, `${((value - min) / (max - min || 1)) * 100}%`);
    if (output) output.textContent = format(value);
  };
  syncers.set(range, sync);
  range.addEventListener('input', () => {
    sync();
    options.onInput?.(Number(range.value));
  });
  if (options.onChange) range.addEventListener('change', () => options.onChange!(Number(range.value)));
  sync();
  return el('div', { className: cx(`${P}-ui-slider`, options.className) }, [range, output]);
}

/** Moves a slider (wrapper or its input) to a value, with fill and readout; fires no events. */
export function setSliderValue(node: HTMLElement, value: number): void {
  const range = rangeOf(node);
  if (!range) return;
  range.value = String(value);
  syncers.get(range)?.();
}

export function getSliderValue(node: HTMLElement): number {
  return Number(rangeOf(node)?.value ?? NaN);
}
