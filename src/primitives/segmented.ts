import { el } from '../core/dom';
import { cx } from '../core/utils';
import { P, text, type Label } from '../core/config';
import { kitIcon, type IconName } from '../core/icons';
import { useStyles } from '../core/registry';
import { setValueHook } from '../core/valueHooks';
import { motionTokenStyles } from '../motion/tokens.styles';
import { pillTracker } from '../motion/pill';
import { segmentedStyles } from './segmented.styles';
import { switchLookStyles, type SwitchLook } from './switchLooks.styles';

export interface SegmentedOption {
  value: string;
  /** Visible text; leave it out for an icon-only segment (then give ariaLabel). */
  label?: Label;
  icon?: IconName;
  ariaLabel?: string;
  disabled?: boolean;
}

export interface SegmentedOptions {
  /** Plain strings are value and label at once. */
  options: ReadonlyArray<string | SegmentedOption>;
  value?: string;
  ariaLabel?: string;
  /** Key for redraw(): the choice survives a locale redraw. */
  key?: string;
  size?: 'sm' | 'default';
  /** The look: 'pill' (default, a raised pill), 'accent' (filled with the accent), 'soft' (an accent tint),
   *  'outline' (a frame), 'underline' (a sliding line under the chosen item, like tabs). */
  variant?: SwitchLook;
  /** 'vertical' stacks the options; the pill slides up and down. */
  orientation?: 'horizontal' | 'vertical';
  /** Stretch over the full width, segments sharing it. */
  fullWidth?: boolean;
  disabled?: boolean;
  className?: string;
  onChange?: (value: string) => void;
}

const selects = new WeakMap<HTMLElement, (value: string) => void>();

/**
 * A segmented control: role="radiogroup" with one role="radio" button per option and a pill that
 * slides to the chosen one. Arrows / Home / End move and choose. Read it with getSegmentedValue(),
 * set it with setSegmentedValue() (no onChange).
 */
export function segmented(options: SegmentedOptions): HTMLDivElement {
  useStyles(motionTokenStyles, segmentedStyles, switchLookStyles);
  const root = el('div', {
    className: cx(
      `${P}-ui-seg`,
      options.size === 'sm' && `${P}-ui-seg--sm`,
      options.fullWidth && `${P}-ui-seg--full`,
      options.variant && options.variant !== 'pill' && `${P}-ui-seg--${options.variant}`,
      options.orientation === 'vertical' && `${P}-ui-seg--vertical`,
      options.className
    ),
  });
  root.setAttribute('role', 'radiogroup');
  if (options.ariaLabel) root.setAttribute('aria-label', options.ariaLabel);
  if (options.orientation === 'vertical') root.setAttribute('aria-orientation', 'vertical');
  if (options.key) root.dataset['key'] = options.key;

  const items = options.options.map((raw) => {
    const option: SegmentedOption = typeof raw === 'string' ? { value: raw, label: raw } : raw;
    const label = option.label === undefined ? '' : text(option.label);
    const item = el('button', { type: 'button', className: `${P}-ui-seg__item`, disabled: !!(option.disabled || options.disabled) }, [
      option.icon ? kitIcon(option.icon) : null,
      label ? el('span', { textContent: label }) : null,
    ]);
    item.setAttribute('role', 'radio');
    item.dataset['value'] = option.value;
    if (option.ariaLabel) item.setAttribute('aria-label', option.ariaLabel);
    item.addEventListener('click', () => select(option.value, true));
    return item;
  });
  root.append(...items);

  const chosen = () => items.find((item) => item.dataset['value'] === root.dataset['value']);
  const movePill = pillTracker(root, chosen, items);

  function select(value: string, notify: boolean, focus = false): void {
    const target = items.find((item) => item.dataset['value'] === value);
    if (!target) return;
    const changed = root.dataset['value'] !== value;
    root.dataset['value'] = value;
    for (const item of items) {
      item.setAttribute('aria-checked', String(item === target));
      item.tabIndex = item === target ? 0 : -1;
    }
    if (focus) target.focus();
    movePill();
    if (notify && changed) options.onChange?.(value);
  }

  root.addEventListener('keydown', (event) => {
    const enabled = items.filter((item) => !item.disabled);
    const current = enabled.indexOf(event.target as HTMLButtonElement);
    if (current < 0) return;
    const last = enabled.length - 1;
    const next: Record<string, number> = {
      ArrowRight: current === last ? 0 : current + 1,
      ArrowDown: current === last ? 0 : current + 1,
      ArrowLeft: current === 0 ? last : current - 1,
      ArrowUp: current === 0 ? last : current - 1,
      Home: 0,
      End: last,
    };
    const index = next[event.key];
    if (index === undefined) return;
    event.preventDefault();
    const target = enabled[index];
    if (target?.dataset['value'] !== undefined) select(target.dataset['value'], true, true);
  });

  const initial = options.value ?? items.find((item) => !item.disabled)?.dataset['value'];
  if (initial !== undefined) select(initial, false);
  if (!chosen() && items[0]) items[0].tabIndex = 0;
  selects.set(root, (value) => select(value, false));
  setValueHook(root, { get: () => root.dataset['value'] ?? '', set: (value) => select(value, false) });
  return root;
}

/** The chosen value of a segmented control ('' when none). */
export function getSegmentedValue(node: HTMLElement): string {
  return node.dataset['value'] ?? '';
}

/** Chooses a value without calling onChange; the pill slides there. */
export function setSegmentedValue(node: HTMLElement, value: string): void {
  selects.get(node)?.(value);
}
