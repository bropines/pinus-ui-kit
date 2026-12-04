import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as kit from '../src/index';

beforeAll(() => kit.configureKit({ prefix: 'kdl' }));

const root = () => kit.getKitRoot();

describe('view math', () => {
  const content = { width: 2000, height: 1000 };
  const view = { width: 1000, height: 800 };

  it('fits without upscaling small pictures, and centres', () => {
    expect(kit.fitZoom(content, view)).toBe(0.5);
    expect(kit.fitZoom({ width: 100, height: 50 }, view)).toBe(1);
    expect(kit.fitZoom({ width: 100, height: 50 }, view, true)).toBe(10);
    expect(kit.fitted(content, view)).toEqual({ zoom: 0.5, x: 0, y: 150 });
  });

  it('zooms around a point, keeping the content under it in place', () => {
    const start = kit.fitted(content, view);
    const under = kit.toContent(start, 300, 400);
    const zoomed = kit.zoomAround(start, 2, 300, 400);
    expect(zoomed.zoom).toBe(2);
    const after = kit.toView(zoomed, under.x, under.y);
    expect(after.x).toBeCloseTo(300);
    expect(after.y).toBeCloseTo(400);
  });

  it('clamps zoom to the limits', () => {
    expect(kit.zoomAround({ zoom: 1, x: 0, y: 0 }, 100, 0, 0).zoom).toBe(20);
    expect(kit.zoomAround({ zoom: 1, x: 0, y: 0 }, 0.001, 0, 0, { min: 0.1, max: 5 }).zoom).toBe(0.1);
  });

  it('wheel steps 15% around the pointer', () => {
    expect(kit.wheelZoom({ zoom: 1, x: 0, y: 0 }, -100, 0, 0).zoom).toBeCloseTo(1.15);
    expect(kit.wheelZoom({ zoom: 1, x: 0, y: 0 }, 100, 0, 0).zoom).toBeCloseTo(0.85);
  });

  it('pinch scales by the finger distance and follows the midpoint', () => {
    const start = { view: { zoom: 1, x: 0, y: 0 }, distance: 100, midX: 50, midY: 50 };
    const v = kit.pinchView(start, 200, 60, 50);
    expect(v.zoom).toBe(2);
    // around (50, 50): x = 50 - 50 * 2 = -50, then +10 for the midpoint moving right
    expect(v.x).toBeCloseTo(-40);
    expect(v.y).toBeCloseTo(-50);
  });

  it('isAtFit allows 1%', () => {
    expect(kit.isAtFit(0.505, 0.5)).toBe(true);
    expect(kit.isAtFit(0.6, 0.5)).toBe(false);
  });
});

describe('zoomCanvas', () => {
  it('draws into a view of its own with prefixed classes, and maps points', () => {
    const z = kit.zoomCanvas();
    expect(z.element.className).toBe('kdl-ui-zoom');
    expect(z.canvas.className).toBe('kdl-ui-zoom__canvas');
    const pic = document.createElement('canvas');
    pic.width = 400;
    pic.height = 200;
    z.setSource(pic);
    expect(z.contentSize()).toEqual({ width: 400, height: 200 });
    z.setView({ zoom: 2, x: 10, y: 20 });
    expect(z.toContent(30, 40)).toEqual({ x: 10, y: 10 });
    expect(z.toView(10, 10)).toEqual({ x: 30, y: 40 });
    const changed = vi.fn();
    const z2 = kit.zoomCanvas({ onViewChange: changed });
    z2.setSource(pic);
    z2.setView({ zoom: 1, x: 0, y: 0 });
    z2.zoomTo(3, 0, 0);
    expect(changed).toHaveBeenLastCalledWith({ zoom: 3, x: 0, y: 0 });
    z.destroy();
    z2.destroy();
  });
});

describe('lightbox', () => {
  const items = [{ src: 'a.png', data: 1 }, { src: 'b.png', data: 2 }, { src: 'c.png', data: 3 }];
  let open: kit.LightboxHandle<number> | null = null;
  afterEach(() => {
    open?.close();
    open = null;
  });

  const key = (k: string, target: EventTarget = document) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, composed: true, cancelable: true }));

  it('opens in the kit root as a modal dialog with the slots in place', () => {
    const lb = kit.lightbox({
      items,
      index: 1,
      counter: true,
      actions: () => [kit.button({ icon: 'check', size: 'icon', ariaLabel: 'Mine', className: 'mine' })],
      layer: () => kit.el('div', { className: 'my-panel' }),
    });
    open = lb;
    lb.open();
    const node = root().querySelector<HTMLElement>('.kdl-ui-lightbox');
    expect(node).toBe(lb.element());
    expect(node?.getAttribute('role')).toBe('dialog');
    expect(node?.getAttribute('aria-modal')).toBe('true');
    expect(node?.getAttribute('aria-label')).toBe('Image viewer');
    const buttons = [...(lb.toolbar()?.children ?? [])].map((b) => b.className);
    expect(buttons[0]).toContain('mine');
    expect(buttons.at(-1)).toContain('kdl-ui-lightbox__close');
    expect(lb.layer()?.querySelector('.my-panel')).not.toBeNull();
    expect(node?.querySelector('.kdl-ui-lightbox__counter')?.textContent).toBe('2 / 3');
    expect(node?.querySelectorAll('.kdl-ui-lightbox__nav')).toHaveLength(2);
    expect(lb.item()?.data).toBe(2);
    expect(document.documentElement.style.overflow).toBe('hidden');
  });

  it('pages with the arrow keys and wraps; reports every change', () => {
    const seen: number[] = [];
    const lb = kit.lightbox({ items, onChange: (i) => seen.push(i) });
    open = lb;
    lb.open();
    key('ArrowRight');
    key('ArrowLeft');
    key('ArrowLeft');
    expect(seen).toEqual([0, 1, 0, 2]);
    expect(lb.image()?.getAttribute('src')).toBe('c.png');
  });

  it('keeps arrow keys away from the site while open', () => {
    const site = vi.fn();
    document.addEventListener('keydown', site);
    const lb = kit.lightbox({ items });
    open = lb;
    lb.open();
    key('ArrowRight');
    expect(site).not.toHaveBeenCalled();
    document.removeEventListener('keydown', site);
  });

  it('leaves keys typed in its layer to the field, and lets the project claim keys', () => {
    let input!: HTMLInputElement;
    const lb = kit.lightbox({
      items,
      layer: () => (input = kit.el('input', { type: 'range' })),
      ownsKey: (e) => e.key === 'ArrowRight' && e.shiftKey,
    });
    open = lb;
    lb.open();
    key('ArrowRight', input);
    expect(lb.index()).toBe(0);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }));
    expect(lb.index()).toBe(0);
    key('ArrowRight');
    expect(lb.index()).toBe(1);
  });

  it('stops at the ends without loop', () => {
    const lb = kit.lightbox({ items, loop: false });
    open = lb;
    lb.open(2);
    lb.next();
    expect(lb.index()).toBe(2);
    lb.go(-5);
    expect(lb.index()).toBe(0);
  });

  it('closes on Escape and gives back the page scroll; the close button closes too', () => {
    const closed = vi.fn();
    const lb = kit.lightbox({ items, onClose: closed });
    lb.open();
    key('Escape');
    expect(lb.isOpen()).toBe(false);
    expect(closed).toHaveBeenCalledTimes(1);
    expect(document.documentElement.style.overflow).toBe('');
    lb.open();
    lb.element()?.querySelector<HTMLButtonElement>('.kdl-ui-lightbox__close')?.click();
    expect(lb.isOpen()).toBe(false);
  });

  it('hides the arrows for one picture and shows them when the list grows', () => {
    const lb = kit.lightbox({ items: [items[0]!] });
    open = lb;
    lb.open();
    const navs = () => [...(lb.element()?.querySelectorAll<HTMLElement>('.kdl-ui-lightbox__nav') ?? [])];
    expect(navs().every((n) => n.hidden)).toBe(true);
    lb.setItems(items, 2);
    expect(navs().every((n) => !n.hidden)).toBe(true);
    expect(lb.index()).toBe(2);
  });

  it('tries the fallback when the original fails, then reports the error', () => {
    const errors = vi.fn();
    const lb = kit.lightbox<number>({ items: [{ src: 'api.png', fallback: 'site.png' }], onError: errors });
    open = lb;
    lb.open();
    const img = lb.image()!;
    img.onerror?.(new Event('error'));
    expect(img.getAttribute('src')).toBe('site.png');
    expect(errors).not.toHaveBeenCalled();
    img.onerror?.(new Event('error'));
    expect(errors).toHaveBeenCalledTimes(1);
  });

  it('setActionState marks toolbar toggles', () => {
    const b = kit.button({ icon: 'check', size: 'icon', ariaLabel: 'x' });
    kit.setActionState(b, true);
    expect(b.dataset['state']).toBe('on');
    expect(b.getAttribute('aria-pressed')).toBe('true');
  });
});
