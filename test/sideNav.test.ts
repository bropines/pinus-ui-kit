import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as kit from '../src/index';
import { usedCss } from '../src/core/registry';
import { pillTracker } from '../src/motion/pill';

beforeAll(() => kit.configureKit({ prefix: 'kdl' }));

const key = (node: Element, k: string) => node.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const btn = (nav: HTMLElement, label: string) =>
  [...nav.querySelectorAll<HTMLButtonElement>('.kdl-ui-nav__item')].find((b) => b.querySelector('.kdl-ui-nav__label')?.textContent === label) as HTMLButtonElement;

function tree(extra: Partial<kit.SideNavOptions> = {}) {
  const onChange = vi.fn();
  const onToggle = vi.fn();
  const action = vi.fn();
  const nav = kit.sideNav({
    ariaLabel: 'Settings',
    onChange,
    onToggle,
    items: [
      { type: 'group', label: 'Main', items: [
        { value: 'general', label: 'General', icon: 'info', badge: 3 },
        { value: 'look', label: 'Look', children: [
          { value: 'theme', label: 'Theme' },
          { value: 'fonts', label: 'Fonts' },
        ] },
        { label: 'Advanced', children: [{ value: 'net', label: 'Network' }, { value: 'off', label: 'Off', disabled: true }] },
      ] },
      { type: 'separator' },
      { label: 'Open docs', action },
    ],
    ...extra,
  });
  document.documentElement.append(nav.element);
  return { nav, el: nav.element, onChange, onToggle, action };
}

describe('switch looks', () => {
  it('segmented and tabs take a look class; the default adds none (Kemono names stay)', () => {
    const seg = kit.segmented({ options: ['a', 'b'], variant: 'underline', orientation: 'vertical' });
    expect(seg.classList.contains('kdl-ui-seg--underline')).toBe(true);
    expect(seg.classList.contains('kdl-ui-seg--vertical')).toBe(true);
    expect(seg.getAttribute('aria-orientation')).toBe('vertical');
    expect(kit.segmented({ options: ['a'], variant: 'pill' }).className).toBe('kdl-ui-seg');
    const t = kit.tabs({ variant: 'soft', items: [{ value: 'a', label: 'A', icon: 'eye', content: 'x' }] });
    expect(t.classList.contains('kdl-ui-tabs--soft')).toBe(true);
    expect(t.querySelector('.kdl-ui-tabs__trigger svg')).not.toBeNull();
    expect(kit.tabs({ items: [{ value: 'a', label: 'A', content: 'x' }] }).className).toBe('kdl-ui-tabs');
    const css = usedCss();
    expect(css).toContain('.kdl-ui-seg--accent');
    expect(css).toContain('kdl-ui-pill-squash-a');
  });

  it('the pill flips data-pill-move when the item changes, not when it is re-measured', () => {
    const box = document.createElement('div');
    const a = document.createElement('button');
    const b = document.createElement('button');
    box.append(a, b);
    document.documentElement.append(box);
    for (const node of [a, b]) Object.defineProperty(node, 'offsetWidth', { value: 40 });
    let active = a;
    const update = pillTracker(box, () => active);
    update();
    expect(box.dataset['pill']).toBe('on');
    expect(box.dataset['pillMove']).toBeUndefined();
    update();
    expect(box.dataset['pillMove']).toBeUndefined();
    active = b;
    update();
    expect(box.dataset['pillMove']).toBe('a');
    active = a;
    update();
    expect(box.dataset['pillMove']).toBe('b');
    update.disconnect();
    box.remove();
  });
});

describe('sideNav', () => {
  it('draws groups, a separator, badges and branches', () => {
    const { el } = tree();
    expect(el.localName).toBe('nav');
    expect(el.getAttribute('aria-label')).toBe('Settings');
    expect(el.querySelector('.kdl-ui-nav__heading')?.textContent).toBe('Main');
    expect(el.querySelector('[role="separator"]')).not.toBeNull();
    expect(btn(el, 'General').querySelector('.kdl-ui-nav__badge')?.textContent).toBe('3');
    expect(btn(el, 'Look').getAttribute('aria-expanded')).toBe('false');
    expect(btn(el, 'Theme').closest('ul')?.hidden).toBe(true);
    el.remove();
  });

  it('a click makes a place current; a branch with a value opens and is chosen, then toggles', () => {
    const { nav, el, onChange, onToggle } = tree();
    btn(el, 'General').click();
    expect(onChange).toHaveBeenLastCalledWith('general');
    expect(btn(el, 'General').getAttribute('aria-current')).toBe('page');
    btn(el, 'Look').click();
    expect(nav.value()).toBe('look');
    expect(btn(el, 'Look').getAttribute('aria-expanded')).toBe('true');
    expect(onToggle).toHaveBeenLastCalledWith('look', true);
    btn(el, 'Look').click();
    expect(btn(el, 'Look').getAttribute('aria-expanded')).toBe('false');
    expect(onChange).toHaveBeenCalledTimes(2);
    // A branch without a value only opens and closes
    btn(el, 'Advanced').click();
    expect(btn(el, 'Advanced').getAttribute('aria-expanded')).toBe('true');
    expect(nav.value()).toBe('look');
    el.remove();
  });

  it('an action item runs and leaves the current item alone', () => {
    const { nav, el, action } = tree({ value: 'general' });
    btn(el, 'Open docs').click();
    expect(action).toHaveBeenCalledTimes(1);
    expect(nav.value()).toBe('general');
    el.remove();
  });

  it('setValue opens the branches above; a closed branch carries the trail', () => {
    const { nav, el, onChange } = tree();
    nav.setValue('fonts');
    expect(onChange).not.toHaveBeenCalled();
    expect(btn(el, 'Look').getAttribute('aria-expanded')).toBe('true');
    expect(btn(el, 'Fonts').getAttribute('aria-current')).toBe('page');
    nav.setOpen('look', false);
    expect(btn(el, 'Look').hasAttribute('data-trail')).toBe(true);
    expect(btn(el, 'Look').tabIndex).toBe(0);
    el.remove();
  });

  it('arrows walk the shown items; Right opens and enters, Left closes and climbs; disabled is skipped', () => {
    const { el } = tree({ value: 'general' });
    const general = btn(el, 'General');
    general.focus();
    key(general, 'ArrowDown');
    expect(document.activeElement).toBe(btn(el, 'Look'));
    key(btn(el, 'Look'), 'ArrowDown');
    // Theme is inside a closed branch: skipped
    expect(document.activeElement).toBe(btn(el, 'Advanced'));
    key(btn(el, 'Advanced'), 'ArrowRight');
    expect(btn(el, 'Advanced').getAttribute('aria-expanded')).toBe('true');
    key(btn(el, 'Advanced'), 'ArrowRight');
    expect(document.activeElement).toBe(btn(el, 'Network'));
    key(btn(el, 'Network'), 'ArrowDown');
    // Off is disabled
    expect(document.activeElement).toBe(btn(el, 'Open docs'));
    key(btn(el, 'Open docs'), 'Home');
    expect(document.activeElement).toBe(general);
    key(general, 'ArrowUp');
    expect(document.activeElement).toBe(btn(el, 'Open docs'));
    btn(el, 'Network').focus();
    key(btn(el, 'Network'), 'ArrowLeft');
    expect(document.activeElement).toBe(btn(el, 'Advanced'));
    key(btn(el, 'Advanced'), 'ArrowLeft');
    expect(btn(el, 'Advanced').getAttribute('aria-expanded')).toBe('false');
    el.remove();
  });

  it('folds into a rail: names on buttons, a branch click picks its first place', () => {
    const { nav, el } = tree({ value: 'fonts' });
    nav.setCollapsed(true);
    expect(nav.isCollapsed()).toBe(true);
    expect(btn(el, 'General').title).toBe('General');
    expect(btn(el, 'General').getAttribute('aria-label')).toBe('General');
    // Fonts is hidden in the rail: its top-level branch carries the trail
    expect(btn(el, 'Look').hasAttribute('data-trail')).toBe(true);
    btn(el, 'Advanced').click();
    expect(nav.value()).toBe('net');
    nav.setCollapsed(false);
    expect(btn(el, 'General').hasAttribute('title')).toBe(false);
    el.remove();
  });

  it('setBadge changes and hides a badge; destroy stops the pill', () => {
    const { nav, el } = tree();
    const badge = btn(el, 'General').querySelector('.kdl-ui-nav__badge') as HTMLElement;
    nav.setBadge('general', 12);
    expect(badge.textContent).toBe('12');
    nav.setBadge('general', null);
    expect(badge.hidden).toBe(true);
    expect(() => nav.destroy()).not.toThrow();
    el.remove();
  });
});

describe('sideTabs', () => {
  function make(extra: Partial<kit.SideTabsOptions> = {}) {
    const drawn = vi.fn(() => kit.el('p', { textContent: 'theme panel' }));
    const onChange = vi.fn();
    const tabs = kit.sideTabs({
      ariaLabel: 'Demo',
      titles: true,
      onChange,
      items: [
        { value: 'a', label: 'Alpha', content: 'alpha panel' },
        { label: 'More', children: [{ value: 'b', label: 'Beta', content: drawn }] },
        { label: 'Docs', action: () => {} },
      ],
      ...extra,
    });
    document.documentElement.append(tabs.element);
    return { tabs, drawn, onChange };
  }

  it('shows the first panel, draws others on first open and keeps them', () => {
    const { tabs, drawn, onChange } = make();
    expect(tabs.value()).toBe('a');
    expect(tabs.element.querySelector('.kdl-ui-sidetabs__title')?.textContent).toBe('Alpha');
    expect(drawn).not.toHaveBeenCalled();
    btn(tabs.element, 'More').click();
    btn(tabs.element, 'Beta').click();
    expect(onChange).toHaveBeenLastCalledWith('b');
    expect(drawn).toHaveBeenCalledTimes(1);
    const panels = tabs.element.querySelectorAll<HTMLElement>('.kdl-ui-sidetabs__panel');
    expect([...panels].map((p) => p.hidden)).toEqual([true, false]);
    expect(panels[1]?.getAttribute('aria-label')).toBe('Beta');
    tabs.select('a');
    tabs.select('b');
    expect(drawn).toHaveBeenCalledTimes(1);
    tabs.element.remove();
  });

  it('the narrow menu names the section, opens, and closes on a choice or Escape', () => {
    const { tabs } = make();
    const menu = tabs.element.querySelector('.kdl-ui-sidetabs__menu') as HTMLButtonElement;
    expect(menu.textContent).toBe('Alpha');
    menu.click();
    expect(tabs.element.dataset['menu']).toBe('open');
    expect(menu.getAttribute('aria-expanded')).toBe('true');
    key(btn(tabs.element, 'Alpha'), 'Escape');
    expect(tabs.element.dataset['menu']).toBe('closed');
    menu.click();
    btn(tabs.element, 'More').click();
    btn(tabs.element, 'Beta').click();
    expect(tabs.element.dataset['menu']).toBe('closed');
    expect(menu.textContent).toBe('Beta');
    tabs.element.remove();
  });

  it('the rail button folds the nav and says what it will do', () => {
    const { tabs } = make({ collapsible: true });
    const rail = tabs.element.querySelector('.kdl-ui-sidetabs__rail') as HTMLButtonElement;
    expect(rail.getAttribute('aria-label')).toBe('Icons only');
    rail.click();
    expect(tabs.nav.isCollapsed()).toBe(true);
    expect(tabs.element.classList.contains('kdl-ui-sidetabs--rail')).toBe(true);
    expect(rail.getAttribute('aria-label')).toBe('Show labels');
    expect(usedCss()).toContain('@container kdl-sidetabs');
    tabs.element.remove();
  });
});

describe('sideNav chevron', () => {
  it('a click on the chevron opens and closes a branch that is also a place, without choosing it', () => {
    const onChange = vi.fn();
    const nav = kit.sideNav({ onChange, value: 'a', items: [{ value: 'a', label: 'A' }, { value: 'lib', label: 'Library', children: [{ value: 'img', label: 'Images' }] }] });
    document.documentElement.append(nav.element);
    const lib = btn(nav.element, 'Library');
    const chevron = lib.querySelector('.kdl-ui-nav__chevron svg') as SVGElement;
    chevron.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(lib.getAttribute('aria-expanded')).toBe('true');
    expect(nav.value()).toBe('a');
    chevron.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(lib.getAttribute('aria-expanded')).toBe('false');
    expect(onChange).not.toHaveBeenCalled();
    nav.element.remove();
  });
});

describe('sideNav header', () => {
  it('shows the rail header in the rail and the full one otherwise', () => {
    const nav = kit.sideNav({ header: 'Long project name', railHeader: 'P', items: [{ value: 'a', label: 'A' }] });
    expect(nav.element.querySelector('.kdl-ui-nav__header-full')?.textContent).toBe('Long project name');
    expect(nav.element.querySelector('.kdl-ui-nav__header-rail')?.textContent).toBe('P');
    expect(usedCss()).toContain('.kdl-ui-nav--collapsed .kdl-ui-nav__header-full');
  });
});
