import { beforeEach, describe, expect, it, vi } from 'vitest';
import { configureKit, kitIcon, radio, radioGroup } from '../src/index';

beforeEach(() => {
  configureKit({ prefix: 'uik', strings: {}, icons: null });
  document.documentElement.replaceChildren();
});

describe('radio', () => {
  it('renders a native radio input with defaults and optional attributes', () => {
    const onChange = vi.fn();
    const node = radio({
      id: 'r-1',
      name: 'choice',
      value: 'alpha',
      checked: true,
      ariaLabel: 'Alpha option',
      className: 'custom-radio',
      onChange,
    });
    expect(node.tagName).toBe('INPUT');
    expect(node.type).toBe('radio');
    expect(node.classList.contains('uik-ui-radio')).toBe(true);
    expect(node.classList.contains('custom-radio')).toBe(true);
    expect(node.id).toBe('r-1');
    expect(node.name).toBe('choice');
    expect(node.value).toBe('alpha');
    expect(node.checked).toBe(true);
    expect(node.disabled).toBe(false);
    expect(node.getAttribute('aria-label')).toBe('Alpha option');

    node.dispatchEvent(new Event('change'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(true, expect.any(Event));
  });

  it('supports disabled state', () => {
    const node = radio({ disabled: true });
    expect(node.disabled).toBe(true);
  });
});

describe('radioGroup', () => {
  it('renders a radiogroup with labelled options and fires onChange', () => {
    const onChange = vi.fn();
    const group = radioGroup({
      name: 'size',
      value: 'm',
      ariaLabel: 'Size',
      options: [
        { value: 's', label: 'Small' },
        { value: 'm', label: () => 'Medium' },
        { value: 'l', label: 'Large', disabled: true },
      ],
      onChange,
    });
    expect(group.tagName).toBe('DIV');
    expect(group.getAttribute('role')).toBe('radiogroup');
    expect(group.getAttribute('aria-label')).toBe('Size');
    expect(group.classList.contains('uik-ui-radio-group')).toBe(true);
    expect(group.classList.contains('uik-ui-radio-group--row')).toBe(false);

    const items = group.querySelectorAll('label.uik-ui-radio-item');
    expect(items.length).toBe(3);
    expect(items[0]?.textContent).toBe('Small');
    expect(items[1]?.textContent).toBe('Medium');
    expect(items[2]?.classList.contains('uik-ui-radio-item--disabled')).toBe(true);

    const inputs = group.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    expect(inputs[0]?.name).toBe('size');
    expect(inputs[1]?.checked).toBe(true);
    expect(inputs[2]?.disabled).toBe(true);

    inputs[0]!.checked = true;
    inputs[0]!.dispatchEvent(new Event('change'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('s', expect.any(Event));
  });

  it('supports orientation row and group-level disabled', () => {
    const group = radioGroup({
      orientation: 'row',
      disabled: true,
      options: [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ],
    });
    expect(group.classList.contains('uik-ui-radio-group--row')).toBe(true);
    const items = group.querySelectorAll('label.uik-ui-radio-item');
    expect(items[0]?.classList.contains('uik-ui-radio-item--disabled')).toBe(true);
    expect(items[1]?.classList.contains('uik-ui-radio-item--disabled')).toBe(true);
    const inputs = group.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    expect(inputs[0]?.disabled).toBe(true);
    expect(inputs[1]?.disabled).toBe(true);
    expect(inputs[0]?.name).toBeTruthy();
    expect(inputs[0]?.name).toBe(inputs[1]?.name);
  });
});

describe('kitIcon settings', () => {
  it('renders the built-in Lucide settings gear icon', () => {
    const icon = kitIcon('settings');
    expect(icon.tagName.toLowerCase()).toBe('svg');
    expect(icon.classList.contains('uik-ui-icon')).toBe(true);
    expect(icon.querySelectorAll('path').length).toBe(1);
    expect(icon.querySelectorAll('circle').length).toBe(1);
  });
});
