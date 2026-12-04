import { el } from '../core/dom';
import { cx } from '../core/utils';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { setValueHook } from '../core/valueHooks';
import { switchStyles } from './switch.styles';
import { motionTokenStyles } from '../motion/tokens.styles';
import { switchMotionStyles } from '../motion/switch.styles';

export interface SwitchOptions {
  id?: string;
  checked?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  /** Key for redraw(): the state survives a locale redraw. */
  key?: string;
  className?: string;
  onChange?: (checked: boolean) => void;
}

/** role="switch" button; read state with isSwitchOn(), set it with setSwitch(). */
export function switchControl(options: SwitchOptions = {}): HTMLButtonElement {
  useStyles(switchStyles, motionTokenStyles, switchMotionStyles);
  const node = el(
    'button',
    { type: 'button', className: cx(`${P}-ui-switch`, options.className), disabled: !!options.disabled },
    [el('span', { className: `${P}-ui-switch__thumb` })]
  );
  node.setAttribute('role', 'switch');
  if (options.id) node.id = options.id;
  if (options.ariaLabel) node.setAttribute('aria-label', options.ariaLabel);
  setSwitch(node, !!options.checked);
  if (options.key) node.dataset['key'] = options.key;
  setValueHook(node, { get: () => String(isSwitchOn(node)), set: (v) => setSwitch(node, v === 'true') });
  node.addEventListener('click', () => {
    setSwitch(node, !isSwitchOn(node));
    options.onChange?.(isSwitchOn(node));
  });
  return node;
}

export function isSwitchOn(node: HTMLElement): boolean {
  return node.getAttribute('aria-checked') === 'true';
}

export function setSwitch(node: HTMLElement, checked: boolean): void {
  node.setAttribute('aria-checked', String(checked));
  node.dataset['state'] = checked ? 'checked' : 'unchecked';
}
