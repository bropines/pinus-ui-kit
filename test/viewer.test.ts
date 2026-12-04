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
    const z2 = kit.zoomCanvas({ onViewChange: changed, animate: false });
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

// Manual frames and clock: animations advance only when a test says so
function stubFrames() {
  let now = 1000;
  let id = 0;
  const queue = new Map<number, FrameRequestCallback>();
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    queue.set(++id, cb);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => queue.delete(handle));
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  return {
    /** Runs frames every `step` ms for `ms` ms. */
    advance(ms: number, step = 16) {
      for (let t = 0; t < ms; t += step) {
        now += step;
        const due = [...queue.values()];
        queue.clear();
        for (const cb of due) cb(now);
      }
    },
    pending: () => queue.size,
  };
}

const reduceMotion = () =>
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({ matches: query.includes('reduce'), media: query }) as MediaQueryList);

const pointer = (target: EventTarget, type: string, x: number, init: PointerEventInit = {}) =>
  target.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: x, clientY: 100, bubbles: true, cancelable: true, ...init }));

const wheel = (target: EventTarget, deltaY: number) =>
  target.dispatchEvent(new WheelEvent('wheel', { deltaY, clientX: 0, clientY: 0, bubbles: true, cancelable: true }));

const picture = () => {
  const pic = document.createElement('canvas');
  pic.width = 400;
  pic.height = 200;
  return pic;
};

describe('motion math', () => {
  it('eases out from 0 to 1, the spring with a small overshoot', () => {
    expect(kit.easeOutCubic(0)).toBe(0);
    expect(kit.easeOutCubic(1)).toBe(1);
    expect(kit.easeOutCubic(0.5)).toBeGreaterThan(0.5);
    for (let t = 0; t < 1; t += 0.05) expect(kit.easeOutCubic(t + 0.05)).toBeGreaterThanOrEqual(kit.easeOutCubic(t));
    expect(kit.easeOutBack(0)).toBeCloseTo(0);
    expect(kit.easeOutBack(1)).toBe(1);
    const peak = Math.max(...Array.from({ length: 101 }, (_, i) => kit.easeOutBack(i / 100)));
    expect(peak).toBeGreaterThan(1);
    expect(peak).toBeLessThan(1.06);
    expect(Math.max(...Array.from({ length: 101 }, (_, i) => kit.easeOutBack(i / 100, 0)))).toBeCloseTo(1);
  });

  it('lerpView hits both ends, zooms geometrically and keeps the shared point still', () => {
    const a = { zoom: 1, x: 0, y: 0 };
    const b = kit.zoomAround(a, 4, 300, 200);
    expect(kit.lerpView(a, b, 0)).toEqual(a);
    expect(kit.lerpView(a, b, 1)).toEqual(b);
    const mid = kit.lerpView(a, b, 0.5);
    expect(mid.zoom).toBeCloseTo(2);
    // The point zoomed around stays under the pointer the whole way, overshoot included
    for (const t of [0.25, 0.5, 0.9, 1.05]) {
      const v = kit.lerpView(a, b, t);
      const p = kit.toView(v, 300, 200);
      expect(p.x).toBeCloseTo(300);
      expect(p.y).toBeCloseTo(200);
    }
    expect(kit.lerpView({ zoom: 2, x: 0, y: 0 }, { zoom: 2, x: 100, y: -50 }, 0.5)).toEqual({ zoom: 2, x: 50, y: -25 });
    expect(kit.lerp(10, 20, 0.25)).toBe(12.5);
  });

  it('estimates velocity from the last 80 ms only, and none for a finger that stopped', () => {
    const samples = [
      { x: 0, y: 0, t: 0 },
      { x: 500, y: 0, t: 100 },
      { x: 520, y: 10, t: 150 },
      { x: 560, y: 30, t: 170 },
    ];
    const v = kit.estimateVelocity(samples, 185);
    expect(v.x).toBeCloseTo(2);
    expect(v.y).toBeCloseTo(1);
    expect(kit.estimateVelocity(samples, 400)).toEqual({ x: 0, y: 0 });
    expect(kit.estimateVelocity([], 0)).toEqual({ x: 0, y: 0 });
  });

  it('a fling decays and stops at the edges', () => {
    const content = { width: 1000, height: 1000 };
    const viewSize = { width: 500, height: 500 };
    let state = { view: { zoom: 1, x: -100, y: -100 }, velocity: { x: -2, y: 0 } };
    let total = 0;
    for (let i = 0; i < 200; i++) {
      const before = state.view.x;
      state = kit.flingStep(state.view, state.velocity, 16, content, viewSize);
      total += before - state.view.x;
    }
    expect(state.view.x).toBeGreaterThanOrEqual(-500);
    expect(state.view.x).toBeLessThan(-100);
    expect(total).toBeLessThanOrEqual(400);
    // Free glide: about velocity × tau
    const free = kit.flingStep({ zoom: 1, x: -250, y: -250 }, { x: 0.5, y: 0 }, 10000, content, viewSize);
    expect(free.view.x).toBeCloseTo(-250 + 0.5 * 325, 0);
    expect(free.velocity.x).toBeCloseTo(0);
    // Hitting the edge stops that axis
    const edge = kit.flingStep({ zoom: 1, x: -10, y: -10 }, { x: 5, y: 0 }, 100, content, viewSize);
    expect(edge.view.x).toBe(0);
    expect(edge.velocity.x).toBe(0);
    expect(kit.panBounds(content, viewSize, 1)).toEqual({ minX: -500, maxX: 0, minY: -500, maxY: 0 });
  });
});

describe('zoomCanvas animations', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('zoomTo and fit glide to the target and land on it exactly', () => {
    const f = stubFrames();
    const changed = vi.fn();
    const z = kit.zoomCanvas({ onViewChange: changed });
    z.setSource(picture());
    z.setView({ zoom: 1, x: 0, y: 0 });
    z.zoomTo(3, 0, 0);
    expect(z.getView().zoom).toBe(1);
    expect(z.animating()).toBe(true);
    f.advance(96);
    const mid = z.getView().zoom;
    expect(mid).toBeGreaterThan(1);
    expect(mid).toBeLessThan(3.2);
    f.advance(400);
    expect(z.getView()).toEqual({ zoom: 3, x: 0, y: 0 });
    expect(changed).toHaveBeenLastCalledWith({ zoom: 3, x: 0, y: 0 });
    expect(z.animating()).toBe(false);
    z.fit();
    f.advance(400);
    expect(z.getView().zoom).toBe(z.fitZoom());
    expect(f.pending()).toBe(0);
    z.destroy();
  });

  it('jumps with animate: false, with { animate: false } per call, and with reduced motion', () => {
    stubFrames();
    const z = kit.zoomCanvas({ animate: false });
    z.setSource(picture());
    z.setView({ zoom: 1, x: 0, y: 0 });
    z.zoomTo(3, 0, 0);
    expect(z.getView()).toEqual({ zoom: 3, x: 0, y: 0 });
    wheel(z.element, -100);
    expect(z.getView().zoom).toBeCloseTo(3.45);
    z.destroy();

    const z2 = kit.zoomCanvas();
    z2.setSource(picture());
    z2.setView({ zoom: 1, x: 0, y: 0 });
    z2.zoomTo(2, 0, 0, { animate: false });
    expect(z2.getView().zoom).toBe(2);
    z2.destroy();

    reduceMotion();
    const z3 = kit.zoomCanvas();
    z3.setSource(picture());
    z3.setView({ zoom: 1, x: 0, y: 0 });
    z3.zoomTo(3, 0, 0);
    expect(z3.getView()).toEqual({ zoom: 3, x: 0, y: 0 });
    expect(z3.animating()).toBe(false);
    expect(z3.animateOut()).toBe(0);
    z3.destroy();
  });

  it('a press stops an animation where it is', () => {
    const f = stubFrames();
    const z = kit.zoomCanvas();
    z.setSource(picture());
    z.setView({ zoom: 1, x: 0, y: 0 });
    z.zoomTo(3, 0, 0);
    f.advance(80);
    const caught = z.getView();
    expect(caught.zoom).toBeGreaterThan(1);
    pointer(z.canvas, 'pointerdown', 10);
    expect(z.animating()).toBe(false);
    f.advance(400);
    expect(z.getView()).toEqual(caught);
    pointer(z.canvas, 'pointerup', 10);
    z.destroy();
  });

  it('wheel notches in a row retarget instead of queueing', () => {
    const f = stubFrames();
    const z = kit.zoomCanvas();
    z.setSource(picture());
    z.setView({ zoom: 1, x: 0, y: 0 });
    wheel(z.element, -100);
    f.advance(32);
    wheel(z.element, -100);
    f.advance(300);
    expect(z.getView().zoom).toBeCloseTo(1.15 * 1.15);
    expect(z.animating()).toBe(false);
    z.destroy();
  });

  it('a zoomed picture let go while moving keeps gliding, inside its bounds', () => {
    const f = stubFrames();
    const z = kit.zoomCanvas();
    z.setSource(picture());
    z.setView({ zoom: 4, x: -100, y: -100 });
    pointer(z.canvas, 'pointerdown', 300);
    for (let i = 1; i <= 4; i++) {
      f.advance(10, 10);
      pointer(z.canvas, 'pointermove', 300 - i * 25);
    }
    expect(z.getView().x).toBe(-200);
    pointer(z.canvas, 'pointerup', 200);
    expect(z.animating()).toBe(true);
    f.advance(2000);
    expect(z.animating()).toBe(false);
    expect(z.getView().x).toBeLessThan(-400);
    expect(z.getView().x).toBeGreaterThanOrEqual(-1600);
    expect(z.getView().y).toBe(-100);
    z.destroy();
  });
});

describe('lightbox animations', () => {
  const items = [{ src: 'a.png' }, { src: 'b.png' }, { src: 'c.png' }];
  let open: kit.LightboxHandle | null = null;
  afterEach(() => {
    open?.close();
    open = null;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });
  const key = (k: string) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, composed: true, cancelable: true }));
  const load = (lb: kit.LightboxHandle) => lb.image()?.onload?.(new Event('load'));

  it('reports onChange exactly once per change while pictures slide, swipes included', () => {
    const f = stubFrames();
    const seen: number[] = [];
    const lb = kit.lightbox({ items, counter: true, onChange: (i) => seen.push(i) });
    open = lb;
    lb.open();
    f.advance(32);
    expect(lb.element()?.classList.contains('kdl-ui-lightbox--open')).toBe(true);
    load(lb);
    f.advance(400);
    key('ArrowRight');
    f.advance(48);
    load(lb);
    f.advance(400);
    lb.go(0);
    load(lb);
    f.advance(400);
    expect(seen).toEqual([0, 1, 0]);
    expect(lb.element()?.querySelector('.kdl-ui-lightbox__counter')?.className).toMatch(/kdl-ui-lightbox__counter--tick-[ab]/);
    // A swipe at fit size pages once
    const stage = lb.view()!.canvas;
    const t0 = Date.now();
    vi.spyOn(Date, 'now').mockImplementation(() => t0);
    pointer(stage, 'pointerdown', 300, { pointerType: 'touch' });
    pointer(stage, 'pointermove', 250, { pointerType: 'touch' });
    pointer(stage, 'pointermove', 180, { pointerType: 'touch' });
    pointer(stage, 'pointerup', 180, { pointerType: 'touch' });
    expect(seen).toEqual([0, 1, 0, 1]);
    load(lb);
    f.advance(400);
    expect(seen).toEqual([0, 1, 0, 1]);
    expect(lb.index()).toBe(1);
  });

  it('with animate: false, or reduced motion, it closes at once and the view jumps', () => {
    stubFrames();
    const lb = kit.lightbox({ items, animate: false });
    lb.open();
    expect(lb.element()?.classList.contains('kdl-ui-lightbox--static')).toBe(true);
    load(lb);
    lb.view()!.setView({ zoom: 1, x: 0, y: 0 });
    lb.view()!.zoomTo(2, 0, 0);
    expect(lb.view()!.getView().zoom).toBe(2);
    const node = lb.element()!;
    lb.close();
    expect(node.isConnected).toBe(false);

    reduceMotion();
    const lb2 = kit.lightbox({ items });
    lb2.open();
    load(lb2);
    const node2 = lb2.element()!;
    lb2.close();
    expect(node2.isConnected).toBe(false);
  });

  it('closes with an animation, then removes itself; opens from a thumbnail', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    stubFrames();
    const thumb = document.createElement('img');
    document.documentElement.append(thumb);
    vi.spyOn(thumb, 'getBoundingClientRect').mockReturnValue({ left: 10, top: 10, width: 50, height: 50, right: 60, bottom: 60, x: 10, y: 10, toJSON: () => ({}) } as DOMRect);
    const lb = kit.lightbox({ items });
    lb.open(0, { from: thumb });
    const node = lb.element()!;
    expect(node.classList.contains('kdl-ui-lightbox--hero')).toBe(true);
    lb.close();
    expect(node.isConnected).toBe(true);
    vi.advanceTimersByTime(400);
    expect(node.isConnected).toBe(false);
    thumb.remove();
  });

  it('hides the chrome after a while zoomed in, and brings it back on movement', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    stubFrames();
    const lb = kit.lightbox({ items });
    open = lb;
    lb.open();
    load(lb);
    const node = lb.element()!;
    node.focus();
    lb.view()!.setView({ zoom: 3, x: 0, y: 0 });
    const stage = lb.view()!.canvas;
    stage.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
    vi.advanceTimersByTime(2600);
    expect(node.classList.contains('kdl-ui-lightbox--idle')).toBe(true);
    stage.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
    expect(node.classList.contains('kdl-ui-lightbox--idle')).toBe(false);
    // Not with focus on a toolbar control
    lb.toolbar()!.querySelector('button')!.focus();
    vi.advanceTimersByTime(2600);
    expect(node.classList.contains('kdl-ui-lightbox--idle')).toBe(false);
    // Back at fit size the chrome stays
    node.focus();
    lb.view()!.fit({ animate: false });
    stage.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
    vi.advanceTimersByTime(2600);
    expect(node.classList.contains('kdl-ui-lightbox--idle')).toBe(false);
  });
});
