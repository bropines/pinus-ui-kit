import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as kit from '../src/index';
import { usedCss } from '../src/core/registry';

beforeAll(() => kit.configureKit({ prefix: 'kdl' }));

const host = () => kit.getKitHost();
const hint = () => kit.getKitRoot().querySelector('.kdl-ui-peek-hint');
const press = (btn: HTMLElement, type: string, init: PointerEventInit = {}) =>
  btn.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId: 1, ...init }));
const key = (btn: HTMLElement, type: 'keydown' | 'keyup', k: string, init: KeyboardEventInit = {}) =>
  btn.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true, cancelable: true, ...init }));

function make(extra: Partial<kit.PeekButtonOptions> = {}) {
  const onStart = vi.fn();
  const onEnd = vi.fn();
  const btn = kit.peekButton({ ariaLabel: 'Preview Nord', hint: 'Previewing Nord', onStart, onEnd, ...extra });
  document.documentElement.append(btn);
  return { btn, onStart, onEnd };
}

describe('mockLength', () => {
  it('scales px, rem and bare numbers and caps them', () => {
    expect(kit.mockLength('12px', 0.4, 6)).toBe('4.8px');
    expect(kit.mockLength('1rem', 0.25, 6)).toBe('4.0px');
    expect(kit.mockLength(40, 0.4, 6)).toBe('6.0px');
    expect(kit.mockLength('calc(1px + 2px)', 0.4, 6)).toBeNull();
    expect(kit.mockLength(undefined, 0.4, 6)).toBeNull();
  });
});

describe('pageMock', () => {
  it('draws the page and variant with the theme colours, radius and gap', () => {
    const fig = kit.pageMock({ page: 'grid', variant: 'dense', colors: { bg: '#111', text: '#eee', accent: 'red' }, radius: '10px', gap: '12px', caption: 'Dense' });
    const frame = fig.querySelector('.kdl-ui-pm') as HTMLElement;
    expect(frame.dataset['page']).toBe('grid');
    expect(frame.dataset['variant']).toBe('dense');
    expect(fig.querySelectorAll('.kdl-ui-pm__card')).toHaveLength(15);
    expect(frame.style.getPropertyValue('--kdl-pm-bg')).toBe('#111');
    // Muted falls back to the text colour, so a theme with only a text colour still reads
    expect(frame.style.getPropertyValue('--kdl-pm-muted')).toBe('#eee');
    expect(frame.style.getPropertyValue('--kdl-pm-surface')).toBe('');
    expect(frame.style.getPropertyValue('--kdl-pm-radius')).toBe('4.0px');
    expect(frame.style.getPropertyValue('--kdl-pm-gap')).toBe('4.2px');
    expect(fig.querySelector('.kdl-ui-pm-figure__caption')?.textContent).toBe('Dense');
    expect(frame.getAttribute('aria-hidden')).toBe('true');
  });

  it('draws a post and a profile, dims seen cards, and can be named', () => {
    expect(kit.pageMock({ page: 'post' }).querySelector('.kdl-ui-pm__post')).not.toBeNull();
    const profile = kit.pageMock({ page: 'profile', variant: 'dim', ariaLabel: 'Forest' });
    expect(profile.querySelector('.kdl-ui-pm__banner')).not.toBeNull();
    expect(profile.querySelectorAll('.kdl-ui-pm__card--seen').length).toBeGreaterThan(0);
    const frame = profile.querySelector('.kdl-ui-pm') as HTMLElement;
    expect(frame.getAttribute('role')).toBe('img');
    expect(frame.getAttribute('aria-label')).toBe('Forest');
  });
});

describe('peekButton', () => {
  it('peeks while the pointer is held: overlays fade, a hint shows, letting go restores', () => {
    const { btn, onStart, onEnd } = make();
    press(btn, 'pointerdown');
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(host().hasAttribute('data-peek')).toBe(true);
    expect(hint()?.textContent).toBe('Previewing Nord');
    press(btn, 'pointerup');
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    expect(host().hasAttribute('data-peek')).toBe(false);
    expect(hint()).toBeNull();
    // A second up does not end twice
    press(btn, 'pointerup');
    expect(onEnd).toHaveBeenCalledTimes(1);
    btn.remove();
  });

  it('ignores the right button', () => {
    const { btn, onStart } = make();
    press(btn, 'pointerdown', { button: 2 });
    expect(onStart).not.toHaveBeenCalled();
    btn.remove();
  });

  it('peeks while Space or Enter is held, without repeats; Escape lets go before the dialog sees it', () => {
    const { btn, onStart, onEnd } = make();
    key(btn, 'keydown', ' ');
    key(btn, 'keydown', ' ', { repeat: true });
    expect(onStart).toHaveBeenCalledTimes(1);
    key(btn, 'keyup', ' ');
    expect(onEnd).toHaveBeenCalledTimes(1);

    key(btn, 'keydown', 'Enter');
    const outer = vi.fn();
    document.addEventListener('keydown', outer);
    key(btn, 'keydown', 'Escape');
    document.removeEventListener('keydown', outer);
    expect(onEnd).toHaveBeenCalledTimes(2);
    expect(outer).not.toHaveBeenCalled();
    // Escape when not peeking is left alone (it closes the dialog)
    const free = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    btn.dispatchEvent(free);
    expect(free.defaultPrevented).toBe(false);
    btn.remove();
  });

  it('ends when the button loses focus or the window does', () => {
    const { btn, onEnd } = make();
    press(btn, 'pointerdown');
    btn.dispatchEvent(new FocusEvent('blur'));
    expect(onEnd).toHaveBeenCalledTimes(1);
    press(btn, 'pointerdown');
    window.dispatchEvent(new Event('blur'));
    expect(onEnd).toHaveBeenCalledTimes(2);
    expect(host().hasAttribute('data-peek')).toBe(false);
    btn.remove();
  });

  it('runs one peek at a time, and stopPeek() ends it', () => {
    const a = make();
    const b = make();
    press(a.btn, 'pointerdown');
    press(b.btn, 'pointerdown');
    expect(a.onEnd).toHaveBeenCalledTimes(1);
    expect(b.onStart).toHaveBeenCalledTimes(1);
    kit.stopPeek();
    expect(b.onEnd).toHaveBeenCalledTimes(1);
    expect(hint()).toBeNull();
    a.btn.remove();
    b.btn.remove();
  });

  it('does nothing when disabled, and shows the disabled title', () => {
    const { btn, onStart } = make({ disabled: true, title: 'Hold to preview', disabledTitle: 'Not on this page' });
    expect(btn.disabled).toBe(true);
    expect(btn.title).toBe('Not on this page');
    press(btn, 'pointerdown');
    key(btn, 'keydown', 'Enter');
    expect(onStart).not.toHaveBeenCalled();
    btn.remove();
  });

  it('can keep overlays and skip the hint', () => {
    const { btn } = make({ hideOverlays: false, hint: false });
    press(btn, 'pointerdown');
    expect(host().hasAttribute('data-peek')).toBe(false);
    expect(hint()).toBeNull();
    press(btn, 'pointerup');
    btn.remove();
  });

  it('ships the CSS that fades the kit overlays while peeking', () => {
    make().btn.remove();
    const css = usedCss();
    expect(css).toContain(':host([data-peek])');
    expect(css).toContain('.kdl-ui-peek-hint');
    // The hint wraps inside a phone screen instead of running off both sides
    const rule = css.slice(css.indexOf('.kdl-ui-peek-hint'));
    expect(rule.slice(0, rule.indexOf('}')).replace(/\s/g, '')).toContain('max-width:calc(100vw-24px)');
    expect(rule.slice(0, rule.indexOf('}'))).not.toContain('nowrap');
  });
});
