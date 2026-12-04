// Fixes from the environment audit and from the projects' feedback.
import { beforeAll, describe, expect, it } from 'vitest';
import * as kit from '../src/index';

beforeAll(() => kit.configureKit({ prefix: 'kdl' }));

describe('realm-safe element checks', () => {
  it('recognise elements by nodeType and localName, not instanceof', () => {
    const input = document.createElement('input');
    expect(kit.isElement(input)).toBe(true);
    expect(kit.isElement(document.createTextNode('x'))).toBe(false);
    expect(kit.isElement(null)).toBe(false);
    expect(kit.isTag(input, 'input')).toBe(true);
    expect(kit.isTag(input, 'select')).toBe(false);
    // A look-alike from another realm: only the shape matters
    const foreign = { nodeType: 1, localName: 'textarea' };
    expect(kit.isTag(foreign, 'textarea')).toBe(true);
  });

  it('a popover anchored to a foreign element still measures it', () => {
    const anchor = { nodeType: 1, getBoundingClientRect: () => ({ top: 100, bottom: 120, left: 50, right: 150, width: 100, height: 20 }) };
    const floating = document.createElement('div');
    const at = kit.computePosition(anchor as unknown as Element, floating, { side: 'bottom' });
    expect(Number.isNaN(at.y)).toBe(false);
    expect(at.y).toBeGreaterThanOrEqual(120);
  });
});

describe('Escape across kit copies', () => {
  it('a layer ignores an Escape another copy already handled', () => {
    let closed = 0;
    const node = document.createElement('div');
    document.body.append(node);
    const off = kit.dismissable(node, { onDismiss: () => closed++, outside: false });
    const handled = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    handled.preventDefault();
    document.dispatchEvent(handled);
    expect(closed).toBe(0);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(closed).toBe(1);
    off();
    node.remove();
  });
});

describe('combobox options carry their value', () => {
  it('sets data-value on every option', () => {
    const box = kit.combobox({ options: [{ value: 'fr', label: 'Français' }, { value: 'de', label: 'Deutsch' }], value: 'fr', ariaLabel: 'Language' });
    document.documentElement.append(box);
    box.click();
    const options = [...kit.getKitRoot().querySelectorAll<HTMLElement>('.kdl-ui-combobox__option')];
    expect(options.map((o) => o.dataset['value'])).toEqual(expect.arrayContaining(['fr', 'de']));
    box.remove();
  });
});

describe('the kit sheet comes first in a project root', () => {
  it('stays ahead of a sheet the project adopted earlier', () => {
    const host = document.createElement('div');
    document.documentElement.append(host);
    const root = host.attachShadow({ mode: 'open' }) as ShadowRoot & { adoptedStyleSheets: CSSStyleSheet[] };
    if (!Array.isArray(root.adoptedStyleSheets) || typeof CSSStyleSheet !== 'function') return;
    const mine = new CSSStyleSheet();
    mine.replaceSync('.mine { color: red; }');
    root.adoptedStyleSheets = [mine];
    kit.mountKitStyles(root);
    expect(root.adoptedStyleSheets.length).toBe(2);
    expect(root.adoptedStyleSheets[1]).toBe(mine);
    host.remove();
  });
});
