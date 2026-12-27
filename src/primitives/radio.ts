import { el } from '../core/dom';
import { cx, uid } from '../core/utils';
import { P, text, type Label } from '../core/config';
import { useStyles } from '../core/registry';
import { radioStyles } from './radio.styles';

export interface RadioOptions {
  id?: string;
  name?: string;
  value?: string;
  checked?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  onChange?: (checked: boolean, event: Event) => void;
}

export interface RadioGroupOption {
  value: string;
  label: Label;
  disabled?: boolean;
}

export interface RadioGroupOptions {
  name?: string;
  value?: string;
  options: readonly RadioGroupOption[];
  orientation?: 'column' | 'row';
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  onChange?: (value: string, event: Event) => void;
}

/** Native radio input (keeps form + keyboard behaviour), drawn shadcn-style. */
export function radio(options: RadioOptions = {}): HTMLInputElement {
  useStyles(radioStyles);
  const node = el('input', {
    type: 'radio',
    className: cx(`${P}-ui-radio`, options.className),
    checked: !!options.checked,
    disabled: !!options.disabled,
  });
  if (options.id) node.id = options.id;
  if (options.name) node.name = options.name;
  if (options.value !== undefined) node.value = options.value;
  if (options.ariaLabel) node.setAttribute('aria-label', options.ariaLabel);
  if (options.onChange) node.addEventListener('change', (e) => options.onChange!(node.checked, e));
  return node;
}

/** Accessible group of native radio inputs with labels. */
export function radioGroup(options: RadioGroupOptions): HTMLDivElement {
  useStyles(radioStyles);
  const groupName = options.name ?? uid(`${P}-radio`);
  const group = el('div', {
    className: cx(
      `${P}-ui-radio-group`,
      options.orientation === 'row' && `${P}-ui-radio-group--row`,
      options.className,
    ),
  });
  group.setAttribute('role', 'radiogroup');
  if (options.ariaLabel) group.setAttribute('aria-label', options.ariaLabel);

  for (const opt of options.options) {
    const isDisabled = !!options.disabled || !!opt.disabled;
    const input = radio({
      name: groupName,
      value: opt.value,
      checked: options.value === opt.value,
      disabled: isDisabled,
      onChange: (checked, e) => {
        if (checked && options.onChange) options.onChange(opt.value, e);
      },
    });
    const item = el(
      'label',
      {
        className: cx(`${P}-ui-radio-item`, isDisabled && `${P}-ui-radio-item--disabled`),
      },
      [input, el('span', { textContent: text(opt.label) })],
    );
    group.appendChild(item);
  }
  return group;
}
