// The motion layer: the kit-wide switch, motion CSS that comes only with the components drawn (and
// never into the classic export), exit animations, and the small animated components.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as kit from '../src/index';
import { usedCss } from '../src/core/registry';
import { setKitMotion, getKitMotion, motionLevel } from '../src/motion/motion';
import { EXIT_MS } from '../src/motion/exit';
import { setButtonSuccess } from '../src/primitives/button';
import { segmented, getSegmentedValue, setSegmentedValue } from '../src/primitives/segmented';
import { copyButton } from '../src/primitives/copyButton';
import { holdButton } from '../src/primitives/holdButton';
import { odometer, setOdometer, getOdometerValue } from '../src/primitives/odometer';
import { numberStepper, getStepperValue, setStepperValue } from '../src/primitives/numberStepper';

beforeAll(() => kit.configureKit({ prefix: 'lt' }));
afterEach(() => {
  vi.useRealTimers();
  setKitMotion(null);
});

const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
const keyUp = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true }));
/** happy-dom does no layout: give an element a box. */
const box = (node: HTMLElement, left: number, width: number) => {
  Object.defineProperty(node, 'offsetLeft', { value: left, configurable: true });
  Object.defineProperty(node, 'offsetWidth', { value: width, configurable: true });
  Object.defineProperty(node, 'offsetHeight', { value: 28, configurable: true });
};

describe('motion CSS', () => {
  it('comes only with a drawn component, after the tokens', () => {
    expect(usedCss()).not.toContain('--lt-ease-spring');
    expect(usedCss()).not.toContain('.lt-ui-switch:active');
    kit.switchControl();
    const css = usedCss();
    expect(css).toContain('--lt-ease-spring');
    expect(css).toContain('.lt-ui-switch:active:not(:disabled) .lt-ui-switch__thumb');
    expect(css.indexOf('--lt-ease-spring:')).toBeLessThan(css.indexOf('.lt-ui-switch__thumb {\n  transform-origin'));
    expect(css).not.toContain('.lt-ui-seg');
    segmented({ options: ['a', 'b'] });
    expect(usedCss()).toContain('.lt-ui-seg');
  });

  it('never changes the classic export', () => {
    kit.button({ label: 'b' });
    kit.tabs({ items: [{ value: 'a', label: 'A', content: 'x' }] });
    kit.toast({ title: 't' });
    for (const css of [kit.kitStyles(), kit.lightDomKitStyles()]) {
      expect(css).not.toContain('ease-spring');
      expect(css).not.toContain('ui-m-');
      expect(css).not.toContain('data-motion');
    }
  });

  it('is keyed on data-motion for the host and for light-DOM scopes, and on reduced motion', () => {
    const css = usedCss();
    expect(css).toContain(':host([data-motion="off"]), .lt-scope[data-motion="off"]');
    expect(css).toContain(':host([data-motion="subtle"]), .lt-scope[data-motion="subtle"]');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\n {2}:host, \.lt-scope/);
    expect(css).toMatch(/@supports \(transition-timing-function: linear\(0, 1\)\)/);
    expect(css).not.toMatch(/\d(?:\.\d+)?rem\b/);
  });
});

describe('setKitMotion', () => {
  it('sets data-motion on the kit host; null removes it', () => {
    const host = kit.getKitRoot().host as HTMLElement;
    expect(getKitMotion()).toBe('full');
    setKitMotion('off');
    expect(host.dataset['motion']).toBe('off');
    expect(getKitMotion()).toBe('off');
    setKitMotion('subtle');
    expect(host.getAttribute('data-motion')).toBe('subtle');
    setKitMotion(null);
    expect(host.hasAttribute('data-motion')).toBe(false);
    expect(getKitMotion()).toBe('full');
  });

  it('motionLevel reads the nearest data-motion, through the shadow root, then the kit level', () => {
    const inRoot = kit.portal(kit.el('div'));
    setKitMotion('subtle');
    expect(motionLevel(inRoot)).toBe('subtle');
    const scope = kit.kitScope([]);
    scope.dataset['motion'] = 'off';
    const child = kit.el('span');
    scope.append(child);
    expect(motionLevel(child)).toBe('off');
    expect(motionLevel(kit.el('span'))).toBe('subtle');
    inRoot.remove();
  });

  it('the OS reduced-motion setting wins', () => {
    const spy = vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    setKitMotion('full');
    expect(motionLevel(kit.portal(kit.el('div')))).toBe('off');
    spy.mockRestore();
  });
});

describe('exit animations', () => {
  it('a closed dialog plays its exit, then leaves; reopening cancels the exit', () => {
    vi.useFakeTimers();
    const d = kit.dialog({ title: 'D' });
    d.open();
    d.close();
    expect(d.isOpen()).toBe(false);
    expect(d.element.isConnected).toBe(true);
    expect(d.element.dataset['state']).toBe('closed');
    const overlay = d.element.previousElementSibling as HTMLElement;
    expect(overlay.dataset['state']).toBe('closed');
    d.open();
    expect(d.element.hasAttribute('data-state')).toBe(false);
    expect(d.element.inert).toBe(false);
    vi.advanceTimersByTime(EXIT_MS + 10);
    expect(d.element.isConnected).toBe(true);
    d.close();
    vi.advanceTimersByTime(EXIT_MS + 10);
    expect(d.element.isConnected).toBe(false);
    expect(overlay.isConnected).toBe(false);
  });

  it('with motion off it goes at once', () => {
    setKitMotion('off');
    const s = kit.sheet({ title: 'S' });
    s.open();
    s.close();
    expect(s.element.isConnected).toBe(false);
  });

  it('a popover fades out and can open again', () => {
    vi.useFakeTimers();
    const trigger = kit.button({ label: 'p' });
    document.documentElement.append(trigger);
    const p = kit.popover({ trigger, content: 'x' });
    p.open();
    p.close();
    expect(p.element.dataset['state']).toBe('closed');
    p.open();
    expect(p.isOpen()).toBe(true);
    expect(p.element.hasAttribute('data-state')).toBe(false);
    vi.advanceTimersByTime(EXIT_MS + 10);
    expect(p.element.isConnected).toBe(true);
    p.close();
    trigger.remove();
  });
});

describe('button success', () => {
  it('ends loading with a check, then turns back', () => {
    vi.useFakeTimers();
    const b = kit.button({ label: 'Save', loading: true });
    setButtonSuccess(b, { duration: 500 });
    expect(b.querySelector('.lt-ui-btn__spinner')).toBeNull();
    expect(b.disabled).toBe(false);
    expect(b.dataset['success']).toBe('in');
    expect(b.querySelector('svg.lt-ui-btn__check')).not.toBeNull();
    vi.advanceTimersByTime(500);
    expect(b.dataset['success']).toBe('out');
    vi.advanceTimersByTime(EXIT_MS);
    expect(b.hasAttribute('data-success')).toBe(false);
    expect(b.querySelector('.lt-ui-btn__check')).toBeNull();
  });
});

describe('tabs pill', () => {
  it('measures the chosen tab in px and moves with it', () => {
    const t = kit.tabs({ items: [{ value: 'a', label: 'A', content: '1' }, { value: 'b', label: 'Bee', content: '2' }] });
    const list = t.querySelector<HTMLElement>('.lt-ui-tabs__list')!;
    const [a, b] = Array.from(list.querySelectorAll<HTMLButtonElement>('[role=tab]'));
    box(a!, 4, 30);
    box(b!, 34, 50);
    b!.click();
    expect(list.dataset['pill']).toBe('on');
    expect(list.style.getPropertyValue('--lt-pill-x')).toBe('34px');
    expect(list.style.getPropertyValue('--lt-pill-w')).toBe('50px');
    expect(list.className).toBe('lt-ui-tabs__list');
  });
});

describe('toast pile', () => {
  it('numbers toasts newest first and skips closing ones', () => {
    kit.dismissAllToasts();
    const one = kit.toast({ title: '1', duration: 0 });
    const two = kit.toast({ title: '2', duration: 0 });
    const three = kit.toast({ title: '3', duration: 0 });
    const i = (t: { element: HTMLElement }) => t.element.style.getPropertyValue('--lt-toast-i');
    expect([i(three), i(two), i(one)]).toEqual(['0', '1', '2']);
    three.dismiss();
    expect([i(two), i(one)]).toEqual(['0', '1']);
    kit.dismissAllToasts();
  });
});

describe('segmented', () => {
  const opts = [{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week', disabled: true }, { value: 'month', label: 'Month' }];

  it('is a radiogroup; arrows skip disabled items, wrap and choose', () => {
    const onChange = vi.fn();
    const seg = segmented({ options: opts, value: 'day', ariaLabel: 'Range', onChange });
    expect(seg.getAttribute('role')).toBe('radiogroup');
    expect(seg.getAttribute('aria-label')).toBe('Range');
    const [day, week, month] = Array.from(seg.querySelectorAll<HTMLButtonElement>('[role=radio]'));
    expect(day!.getAttribute('aria-checked')).toBe('true');
    expect([day!.tabIndex, week!.tabIndex, month!.tabIndex]).toEqual([0, -1, -1]);
    key(day!, 'ArrowRight');
    expect(onChange).toHaveBeenLastCalledWith('month');
    expect(month!.getAttribute('aria-checked')).toBe('true');
    key(month!, 'ArrowRight');
    expect(getSegmentedValue(seg)).toBe('day');
    key(day!, 'End');
    expect(getSegmentedValue(seg)).toBe('month');
    key(month!, 'Home');
    expect(getSegmentedValue(seg)).toBe('day');
    day!.click();
    expect(onChange).toHaveBeenCalledTimes(4);
  });

  it('setSegmentedValue moves without onChange; the pill gets the px box', () => {
    const onChange = vi.fn();
    const seg = segmented({ options: ['a', 'b'], onChange });
    expect(getSegmentedValue(seg)).toBe('a');
    const b = seg.querySelectorAll<HTMLButtonElement>('[role=radio]')[1]!;
    box(b, 40, 36);
    setSegmentedValue(seg, 'b');
    expect(onChange).not.toHaveBeenCalled();
    expect(b.getAttribute('aria-checked')).toBe('true');
    expect(seg.style.getPropertyValue('--lt-pill-x')).toBe('40px');
    expect(seg.dataset['pill']).toBe('on');
    setSegmentedValue(seg, 'nope');
    expect(getSegmentedValue(seg)).toBe('b');
  });

  it('keeps its value through a redraw', () => {
    const host = document.createElement('div');
    const handle = kit.redrawable(host, () => [segmented({ key: 'range', options: opts, value: 'day' })]);
    host.querySelectorAll<HTMLButtonElement>('[role=radio]')[2]!.click();
    handle.redraw();
    expect(getSegmentedValue(host.querySelector('[role=radiogroup]')!)).toBe('month');
    handle.dispose();
  });
});

describe('copyButton', () => {
  it('copies (text or factory) and morphs to a check', async () => {
    vi.useFakeTimers();
    const write = vi.fn();
    const onCopy = vi.fn();
    let n = 0;
    const btn = copyButton({ text: () => `v${++n}`, label: 'Copy', write, onCopy, duration: 800 });
    expect(btn.getAttribute('aria-label')).toBe('Copy');
    expect(btn.querySelectorAll('.lt-ui-copy__icons svg').length).toBe(2);
    btn.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(write).toHaveBeenCalledWith('v1');
    expect(onCopy).toHaveBeenCalledWith('v1');
    expect(btn.hasAttribute('data-copied')).toBe(true);
    expect(btn.querySelector('[role=status]')!.textContent).toBe('Copied');
    await vi.advanceTimersByTimeAsync(800);
    expect(btn.hasAttribute('data-copied')).toBe(false);
  });

  it('reports a failed write and shows no check', async () => {
    const onError = vi.fn();
    const btn = copyButton({ text: 'x', ariaLabel: 'Copy link', write: () => Promise.reject(new Error('denied')), onError });
    expect(btn.className).toContain('lt-ui-btn--size-icon');
    btn.click();
    await new Promise((r) => setTimeout(r, 0));
    expect(onError).toHaveBeenCalled();
    expect(btn.hasAttribute('data-copied')).toBe(false);
  });
});

describe('holdButton', () => {
  it('fires only after the full hold; letting go cancels', () => {
    vi.useFakeTimers();
    const onConfirm = vi.fn();
    const btn = holdButton({ label: 'Hold to delete', duration: 1000, onConfirm });
    expect(btn.style.getPropertyValue('--lt-hold-ms')).toBe('1000ms');
    btn.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 1 }));
    expect(btn.hasAttribute('data-holding')).toBe(true);
    vi.advanceTimersByTime(900);
    btn.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }));
    expect(btn.hasAttribute('data-holding')).toBe(false);
    vi.advanceTimersByTime(500);
    expect(onConfirm).not.toHaveBeenCalled();
    btn.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 1 }));
    vi.advanceTimersByTime(1000);
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(btn.hasAttribute('data-done')).toBe(true);
  });

  it('works from the keyboard; Escape cancels', () => {
    vi.useFakeTimers();
    const onConfirm = vi.fn();
    const btn = holdButton({ label: 'Hold', duration: 600, onConfirm });
    key(btn, ' ');
    vi.advanceTimersByTime(300);
    key(btn, 'Escape');
    vi.advanceTimersByTime(600);
    expect(onConfirm).not.toHaveBeenCalled();
    keyUp(btn, ' ');
    key(btn, 'Enter');
    vi.advanceTimersByTime(600);
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});

describe('odometer', () => {
  it('rolls digits in place, adds new columns, keeps a text for screen readers', () => {
    const odo = odometer(1234);
    const digits = odo.querySelector('.lt-ui-odo__digits')!;
    expect(digits.getAttribute('aria-hidden')).toBe('true');
    expect(odo.querySelector('.lt-ui-sr-only')!.textContent).toBe('1234');
    const before = Array.from(digits.children);
    expect(before.length).toBe(4);
    setOdometer(odo, 1250);
    const after = Array.from(digits.children);
    expect(after).toEqual(before);
    const reel = (col: Element) => (col.lastElementChild as HTMLElement).style.getPropertyValue('--lt-odo-n');
    expect(after.map(reel)).toEqual(['1', '2', '5', '0']);
    setOdometer(odo, 10250);
    expect(digits.children.length).toBe(5);
    expect(digits.children[0]!.hasAttribute('data-enter')).toBe(true);
    expect(getOdometerValue(odo)).toBe(10250);
  });

  it('formats, rolling the digits and swapping the rest', () => {
    const odo = odometer(1500, { format: (v) => v.toLocaleString('en-US') });
    expect(odo.querySelector('.lt-ui-sr-only')!.textContent).toBe('1,500');
    expect(odo.querySelectorAll('.lt-ui-odo__char').length).toBe(1);
    setOdometer(odo, 999);
    expect(odo.querySelectorAll('.lt-ui-odo__char').length).toBe(0);
    expect(odo.querySelectorAll('.lt-ui-odo__digit').length).toBe(3);
  });
});

describe('numberStepper', () => {
  it('is a spinbutton: arrows, pages, Home/End, clamped at the limits', () => {
    const onChange = vi.fn();
    const st = numberStepper({ value: 5, min: 0, max: 20, step: 1, ariaLabel: 'Copies', onChange });
    const spin = st.querySelector<HTMLElement>('[role=spinbutton]')!;
    const [less, more] = Array.from(st.querySelectorAll<HTMLButtonElement>('button'));
    expect(spin.getAttribute('aria-valuenow')).toBe('5');
    expect(spin.getAttribute('aria-valuemin')).toBe('0');
    expect(spin.getAttribute('aria-valuemax')).toBe('20');
    expect(spin.getAttribute('aria-label')).toBe('Copies');
    expect(less!.getAttribute('aria-label')).toBe('Decrease');
    key(spin, 'ArrowUp');
    expect(onChange).toHaveBeenLastCalledWith(6);
    key(spin, 'PageUp');
    expect(getStepperValue(st)).toBe(16);
    key(spin, 'PageUp');
    expect(getStepperValue(st)).toBe(20);
    expect(more!.disabled).toBe(true);
    key(spin, 'ArrowUp');
    expect(onChange).toHaveBeenCalledTimes(3);
    expect(st.hasAttribute('data-nudge')).toBe(true);
    key(spin, 'Home');
    expect(getStepperValue(st)).toBe(0);
    expect(less!.disabled).toBe(true);
    more!.click();
    expect(getStepperValue(st)).toBe(1);
    expect(st.querySelector('.lt-ui-sr-only')!.textContent).toBe('1');
  });

  it('steps in decimals without float noise; setStepperValue clamps and stays quiet', () => {
    const onChange = vi.fn();
    const st = numberStepper({ value: 0.1, step: 0.1, max: 1, onChange });
    const spin = st.querySelector<HTMLElement>('[role=spinbutton]')!;
    key(spin, 'ArrowUp');
    key(spin, 'ArrowUp');
    expect(getStepperValue(st)).toBe(0.3);
    expect(spin.getAttribute('aria-valuetext')).toBe('0.3');
    setStepperValue(st, 7);
    expect(getStepperValue(st)).toBe(1);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('keeps its value through a redraw', () => {
    const host = document.createElement('div');
    const handle = kit.redrawable(host, () => [numberStepper({ key: 'n', value: 2 })]);
    key(host.querySelector('[role=spinbutton]')!, 'ArrowUp');
    handle.redraw();
    expect(getStepperValue(host.querySelector('.lt-ui-stepper')!)).toBe(3);
    handle.dispose();
  });
});
