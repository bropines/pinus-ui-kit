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

const flush = async () => {
  for (let i = 0; i < 4; i++) await Promise.resolve();
};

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
  // The picture is decoded (img.decode()) before it is drawn: let that promise settle
  const load = async (lb: kit.LightboxHandle) => {
    lb.image()?.onload?.(new Event('load'));
    await flush();
  };

  it('reports onChange exactly once per change while pictures slide, swipes included', async () => {
    const f = stubFrames();
    const seen: number[] = [];
    const lb = kit.lightbox({ items, counter: true, onChange: (i) => seen.push(i) });
    open = lb;
    lb.open();
    f.advance(32);
    expect(lb.element()?.classList.contains('kdl-ui-lightbox--open')).toBe(true);
    await load(lb);
    f.advance(400);
    key('ArrowRight');
    f.advance(48);
    await load(lb);
    f.advance(400);
    lb.go(0);
    await load(lb);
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
    await load(lb);
    f.advance(400);
    expect(seen).toEqual([0, 1, 0, 1]);
    expect(lb.index()).toBe(1);
  });

  it('with animate: false, or reduced motion, it closes at once and the view jumps', async () => {
    stubFrames();
    const lb = kit.lightbox({ items, animate: false });
    lb.open();
    expect(lb.element()?.classList.contains('kdl-ui-lightbox--static')).toBe(true);
    await load(lb);
    lb.view()!.setView({ zoom: 1, x: 0, y: 0 });
    lb.view()!.zoomTo(2, 0, 0);
    expect(lb.view()!.getView().zoom).toBe(2);
    const node = lb.element()!;
    lb.close();
    expect(node.isConnected).toBe(false);

    reduceMotion();
    const lb2 = kit.lightbox({ items });
    lb2.open();
    await load(lb2);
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

  it('hides the chrome after a while zoomed in, and brings it back on movement', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    stubFrames();
    const lb = kit.lightbox({ items });
    open = lb;
    lb.open();
    await load(lb);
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

// ---- Edges, wheel, turns: the pure parts ------------------------------------------------------

describe('view math: edges, wheel and turns', () => {
  it('the rubber band gives less and less, never more than the dimension', () => {
    expect(kit.rubberBand(0, 500)).toBe(0);
    const a = kit.rubberBand(100, 500);
    const b = kit.rubberBand(200, 500);
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThan(100);
    expect(b - a).toBeLessThan(a);
    expect(kit.rubberBand(1e9, 500)).toBeLessThan(500);
    expect(kit.rubberBand(-100, 500)).toBeCloseTo(-a);
  });

  it('rubberView leaves a view inside its bounds alone and resists outside; clampToBounds brings it back', () => {
    const content = { width: 1000, height: 1000 };
    const viewSize = { width: 500, height: 500 };
    expect(kit.rubberView({ zoom: 1, x: -100, y: -200 }, content, viewSize)).toEqual({ zoom: 1, x: -100, y: -200 });
    const out = kit.rubberView({ zoom: 1, x: 100, y: -700 }, content, viewSize);
    expect(out.x).toBeGreaterThan(0);
    expect(out.x).toBeLessThan(100);
    expect(out.y).toBeLessThan(-500);
    expect(out.y).toBeGreaterThan(-700);
    expect(kit.clampToBounds({ zoom: 1, x: 100, y: -700 }, content, viewSize)).toEqual({ zoom: 1, x: 0, y: -500 });
  });

  it('softZoom resists past the limits', () => {
    expect(kit.softZoom(2, 1, 4)).toBe(2);
    expect(kit.softZoom(0.25, 1, 4)).toBeCloseTo(0.5);
    expect(kit.softZoom(8, 1, 4)).toBeGreaterThan(4);
    expect(kit.softZoom(8, 1, 4)).toBeLessThan(8);
  });

  it('wheelScale: a notch is 15%, small deltas go in proportion, a trackpad pinch follows the fingers', () => {
    expect(kit.wheelScale(100)).toBe(0.85);
    expect(kit.wheelScale(-120)).toBe(1.15);
    expect(kit.wheelScale(3, 1)).toBe(0.85);
    expect(kit.wheelScale(-5)).toBeCloseTo(1.15 ** 0.1);
    expect(kit.wheelScale(-10, 0, true)).toBeCloseTo(Math.exp(0.1));
    expect(kit.wheelScale(0)).toBe(1);
  });

  it('quarter turns swap the size and map points both ways', () => {
    const size = { width: 400, height: 200 };
    expect(kit.turnedSize(size, 1)).toEqual({ width: 200, height: 400 });
    expect(kit.turnedSize(size, 2)).toEqual(size);
    expect(kit.normalizeTurn(-1)).toBe(3);
    expect(kit.turnPoint(size, 1, 0, 0)).toEqual({ x: 200, y: 0 });
    for (const turn of [0, 1, 2, 3]) {
      const p = kit.turnPoint(size, turn, 30, 50);
      expect(kit.unturnPoint(size, turn, p.x, p.y)).toEqual({ x: 30, y: 50 });
    }
  });
});

// ---- The zoom view's gestures, drawing and memory ---------------------------------------------

// A 2D context that records what gets drawn
function fakeContext() {
  const drawn: unknown[] = [];
  const store: Record<string, unknown> = {};
  const ctx = new Proxy(store, {
    get: (t, k: string) => (k === 'drawImage' ? (src: unknown) => drawn.push(src) : k in t ? t[k] : () => undefined),
    set: (t, k: string, v) => {
      t[k] = v;
      return true;
    },
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never);
  return drawn;
}

/** Gives the view a size (happy-dom has no layout) and measures it. */
function sized(z: kit.ZoomCanvasHandle, width = 800, height = 600) {
  Object.defineProperty(z.element, 'clientWidth', { configurable: true, value: width });
  Object.defineProperty(z.element, 'clientHeight', { configurable: true, value: height });
  z.resize();
  return z;
}

// happy-dom's WheelEvent drops the MouseEvent fields of its init: set them on the event
const wheelAt = (target: EventTarget, init: WheelEventInit & { clientX?: number; clientY?: number; ctrlKey?: boolean }) => {
  const event = new WheelEvent('wheel', { ...init, bubbles: true, cancelable: true });
  for (const k of ['clientX', 'clientY', 'ctrlKey'] as const) if (init[k] !== undefined) Object.defineProperty(event, k, { value: init[k] });
  return target.dispatchEvent(event);
};

const touch = (target: EventTarget, type: string, x: number, y: number, id = 1) =>
  pointer(target, type, x, { pointerType: 'touch', pointerId: id, clientY: y });

describe('zoomCanvas gestures and drawing', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
    kit.setKitMotion(null);
  });

  it('draws pointer input once per frame and never measures layout while dragging', () => {
    const f = stubFrames();
    const drawn = fakeContext();
    const z = sized(kit.zoomCanvas());
    z.setSource(picture());
    z.setView({ zoom: 4, x: -100, y: -100 });
    const rect = vi.spyOn(z.canvas, 'getBoundingClientRect');
    pointer(z.canvas, 'pointerdown', 300);
    expect(rect).toHaveBeenCalledTimes(1);
    drawn.length = 0;
    for (let i = 1; i <= 10; i++) pointer(z.canvas, 'pointermove', 300 - i * 3);
    expect(drawn).toHaveLength(0);
    expect(z.getView().x).toBe(-130);
    f.advance(16);
    expect(drawn).toHaveLength(1);
    expect(rect).toHaveBeenCalledTimes(1);
    pointer(z.canvas, 'pointerup', 270);
    z.destroy();
    expect(f.pending()).toBe(0);
  });

  it('a zoomed picture dragged past its edge resists, then springs back', () => {
    const f = stubFrames();
    const z = sized(kit.zoomCanvas());
    z.setSource(picture());
    z.setView({ zoom: 4, x: 0, y: -100 });
    pointer(z.canvas, 'pointerdown', 100);
    pointer(z.canvas, 'pointermove', 300);
    expect(z.getView().x).toBeGreaterThan(0);
    expect(z.getView().x).toBeLessThan(200);
    pointer(z.canvas, 'pointerup', 300);
    expect(z.animating()).toBe(true);
    f.advance(400);
    expect(z.getView().x).toBe(0);
    z.destroy();
  });

  it('a pinch below fit size resists and springs back; pinched well below it, it dismisses', () => {
    const f = stubFrames();
    const z = sized(kit.zoomCanvas());
    z.setSource(picture());
    expect(z.getView()).toEqual({ zoom: 1, x: 200, y: 200 });
    touch(z.canvas, 'pointerdown', 300, 300, 1);
    touch(z.canvas, 'pointerdown', 500, 300, 2);
    touch(z.canvas, 'pointermove', 400, 300, 2);
    expect(z.getView().zoom).toBeGreaterThan(0.5);
    expect(z.getView().zoom).toBeLessThan(1);
    touch(z.canvas, 'pointerup', 400, 300, 2);
    touch(z.canvas, 'pointerup', 300, 300, 1);
    f.advance(400);
    expect(z.getView()).toEqual({ zoom: 1, x: 200, y: 200 });
    z.destroy();

    const dismiss = vi.fn(() => true);
    const z2 = sized(kit.zoomCanvas({ onDismiss: dismiss }));
    z2.setSource(picture());
    touch(z2.canvas, 'pointerdown', 300, 300, 1);
    touch(z2.canvas, 'pointerdown', 500, 300, 2);
    touch(z2.canvas, 'pointermove', 340, 300, 2);
    touch(z2.canvas, 'pointerup', 340, 300, 2);
    touch(z2.canvas, 'pointerup', 300, 300, 1);
    expect(dismiss).toHaveBeenCalledTimes(1);
    z2.destroy();
  });

  it('a vertical drag at fit size reports its progress and dismisses when let go far enough; a short one springs back', () => {
    const f = stubFrames();
    const progress: number[] = [];
    const dismiss = vi.fn(() => true);
    const z = sized(kit.zoomCanvas({ onDismiss: dismiss, onDismissDrag: (p) => progress.push(p) }));
    z.setSource(picture());
    const start = z.getView();
    touch(z.canvas, 'pointerdown', 400, 300);
    touch(z.canvas, 'pointermove', 402, 330);
    touch(z.canvas, 'pointermove', 402, 360);
    f.advance(16);
    expect(z.getView()).toEqual({ ...start, y: start.y + 60 });
    expect(progress.at(-1)).toBeCloseTo(60 / 300);
    touch(z.canvas, 'pointerup', 402, 360);
    expect(dismiss).not.toHaveBeenCalled();
    expect(progress.at(-1)).toBe(0);
    f.advance(400);
    expect(z.getView()).toEqual(start);

    touch(z.canvas, 'pointerdown', 400, 300);
    touch(z.canvas, 'pointermove', 400, 330);
    touch(z.canvas, 'pointermove', 400, 450);
    touch(z.canvas, 'pointerup', 400, 450);
    expect(dismiss).toHaveBeenCalledTimes(1);
    expect(z.animating()).toBe(false);
    z.destroy();
  });

  it('a swipe drags the next picture along, and resists where there is none', () => {
    const f = stubFrames();
    const drawn = fakeContext();
    const next = picture();
    const z = sized(kit.zoomCanvas({ onSwipe: () => true }));
    z.setSource(picture());
    const start = z.getView();
    z.setNeighbours({ next, hasPrev: false, hasNext: true });
    touch(z.canvas, 'pointerdown', 400, 300);
    touch(z.canvas, 'pointermove', 300, 300);
    f.advance(16);
    expect(z.getView().x).toBe(start.x - 100);
    expect(drawn).toContain(next);
    touch(z.canvas, 'pointercancel', 300, 300);
    f.advance(400);
    expect(z.getView()).toEqual(start);
    touch(z.canvas, 'pointerdown', 400, 300);
    touch(z.canvas, 'pointermove', 500, 300);
    const shift = z.getView().x - start.x;
    expect(shift).toBeGreaterThan(0);
    expect(shift).toBeLessThan(100);
    touch(z.canvas, 'pointercancel', 500, 300);
    z.destroy();
  });

  it('the mouse swipes at fit size too', () => {
    stubFrames();
    const swipe = vi.fn(() => true);
    const z = sized(kit.zoomCanvas({ onSwipe: swipe }));
    z.setSource(picture());
    pointer(z.canvas, 'pointerdown', 400);
    pointer(z.canvas, 'pointermove', 300);
    pointer(z.canvas, 'pointerup', 300);
    expect(swipe).toHaveBeenCalledWith(1);
    z.destroy();
  });

  it('a trackpad pinch zooms with the fingers at once; wheel: pan scrolls the picture', () => {
    stubFrames();
    const z = sized(kit.zoomCanvas());
    z.setSource(picture());
    wheelAt(z.element, { deltaY: -10, ctrlKey: true, clientX: 400, clientY: 300 });
    expect(z.animating()).toBe(false);
    expect(z.getView().zoom).toBeCloseTo(Math.exp(0.1));
    z.destroy();

    const z2 = sized(kit.zoomCanvas({ wheel: 'pan' }));
    z2.setSource(picture());
    z2.setView({ zoom: 4, x: -100, y: -100 });
    z2.element.dispatchEvent(new WheelEvent('wheel', { deltaX: 20, deltaY: 50, bubbles: true, cancelable: true }));
    expect(z2.getView()).toEqual({ zoom: 4, x: -120, y: -150 });
    z2.destroy();
  });

  it('wheel zoom never leaves an empty margin beside a picture that covers the view', () => {
    stubFrames();
    const z = sized(kit.zoomCanvas({ animate: false }));
    z.setSource(picture());
    z.setView({ zoom: 4, x: 0, y: -100 });
    wheelAt(z.element, { deltaY: 100, clientX: 800, clientY: 300 });
    expect(z.getView().zoom).toBeCloseTo(3.4);
    expect(z.getView().x).toBe(0);
    z.destroy();
  });

  it('turns by quarter turns: fits the turned size, maps points through the turn, and animates', () => {
    const f = stubFrames();
    const z = sized(kit.zoomCanvas());
    z.setSource(picture());
    z.rotate(1);
    expect(z.turn()).toBe(1);
    expect(z.animating()).toBe(true);
    f.advance(500);
    expect(z.contentSize()).toEqual({ width: 400, height: 200 });
    expect(z.getView()).toEqual({ zoom: 1, x: 300, y: 100 });
    expect(z.toView(0, 0)).toEqual({ x: 500, y: 100 });
    expect(z.toContent(500, 100)).toEqual({ x: 0, y: 0 });
    z.rotate(-1, { animate: false });
    expect(z.turn()).toBe(0);
    z.rotate(2, { animate: false });
    z.setSource(picture());
    expect(z.turn()).toBe(0);
    z.destroy();
  });

  it('an upgrade keeps what is on screen, and waits for a running transition', () => {
    const f = stubFrames();
    const full = document.createElement('canvas');
    full.width = 1600;
    full.height = 800;
    const z = sized(kit.zoomCanvas());
    z.setSource(picture());
    z.setView({ zoom: 2, x: -50, y: -20 });
    z.setSource(full, { upgrade: true });
    expect(z.contentSize()).toEqual({ width: 1600, height: 800 });
    expect(z.getView()).toEqual({ zoom: 0.5, x: -50, y: -20 });
    z.destroy();

    const z2 = sized(kit.zoomCanvas());
    z2.setSource(picture(), { transition: { type: 'appear' } });
    expect(z2.animating()).toBe(true);
    z2.setSource(full, { upgrade: true });
    expect(z2.contentSize()).toEqual({ width: 400, height: 200 });
    f.advance(500);
    expect(z2.contentSize()).toEqual({ width: 1600, height: 800 });
    f.advance(500);
    expect(z2.getView()).toEqual({ zoom: 0.5, x: 0, y: 100 });
    z2.destroy();
  });

  it('taps: a click reports at once with where it landed; a finger waits out the double tap', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    stubFrames();
    const taps = vi.fn();
    const z = sized(kit.zoomCanvas({ onTap: taps }));
    z.setSource(picture());
    pointer(z.canvas, 'pointerdown', 100);
    pointer(z.canvas, 'pointerup', 100);
    expect(taps).toHaveBeenLastCalledWith(100, 100, false, 'mouse');
    touch(z.canvas, 'pointerdown', 400, 300);
    touch(z.canvas, 'pointerup', 400, 300);
    expect(taps).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(300);
    expect(taps).toHaveBeenLastCalledWith(400, 300, true, 'touch');
    // A double tap zooms and is no tap
    touch(z.canvas, 'pointerdown', 400, 300);
    touch(z.canvas, 'pointerup', 400, 300);
    touch(z.canvas, 'pointerdown', 400, 300);
    touch(z.canvas, 'pointerup', 400, 300);
    vi.advanceTimersByTime(400);
    expect(taps).toHaveBeenCalledTimes(2);
    expect(z.animating() || z.getView().zoom > 1).toBe(true);
    z.destroy();
  });

  it('a tap that catches a picture mid-slide sends it home', () => {
    const f = stubFrames();
    const z = sized(kit.zoomCanvas());
    z.setSource(picture());
    z.setSource(picture(), { transition: { type: 'slide', direction: 1 } });
    f.advance(64);
    expect(Math.abs(z.getView().x - 200)).toBeGreaterThan(10);
    touch(z.canvas, 'pointerdown', 400, 300);
    touch(z.canvas, 'pointerup', 400, 300);
    f.advance(500);
    expect(z.getView()).toEqual({ zoom: 1, x: 200, y: 200 });
    z.destroy();
  });

  it('follows setKitMotion: off jumps, subtle glides without overshoot', () => {
    const f = stubFrames();
    kit.setKitMotion('off');
    const z = sized(kit.zoomCanvas());
    z.setSource(picture());
    z.setView({ zoom: 1, x: 0, y: 0 });
    z.zoomTo(3, 0, 0);
    expect(z.getView().zoom).toBe(3);
    expect(z.animating()).toBe(false);
    expect(z.animateOut()).toBe(0);
    z.destroy();

    kit.setKitMotion('subtle');
    const seen: number[] = [];
    const z2 = sized(kit.zoomCanvas({ onViewChange: (v) => seen.push(v.zoom) }));
    z2.setSource(picture());
    z2.setView({ zoom: 1, x: 0, y: 0 });
    z2.zoomTo(3, 0, 0);
    expect(z2.animating()).toBe(true);
    f.advance(400);
    expect(Math.max(...seen)).toBe(3);
    z2.destroy();
  });

  it('a big picture gets a copy scaled down off the main thread, drawn at fit size and freed on destroy', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    stubFrames();
    const drawn = fakeContext();
    const bitmap = { width: 800, height: 600, close: vi.fn() };
    const create = vi.fn(async () => bitmap);
    vi.stubGlobal('createImageBitmap', create);
    const img = new Image();
    Object.defineProperty(img, 'naturalWidth', { value: 8000 });
    Object.defineProperty(img, 'naturalHeight', { value: 6000 });
    const z = sized(kit.zoomCanvas());
    z.setSource(img);
    vi.advanceTimersByTime(200);
    await flush();
    expect(create).toHaveBeenCalledWith(img, { resizeWidth: 800, resizeHeight: 600, resizeQuality: 'high' });
    z.redraw();
    expect(drawn.at(-1)).toBe(bitmap);
    z.zoomTo(1, 400, 300, { animate: false });
    expect(drawn.at(-1)).toBe(img);
    z.destroy();
    expect(bitmap.close).toHaveBeenCalled();
  });
});

// ---- The lightbox: loading, closing gestures, controls -----------------------------------------

/** Records every Image the viewer creates. */
function trackImages() {
  const created: HTMLImageElement[] = [];
  const Base = window.Image;
  vi.stubGlobal(
    'Image',
    class extends Base {
      constructor() {
        super();
        created.push(this);
      }
    }
  );
  const byUrl = (src: string) => created.filter((i) => i.getAttribute('src') === src).at(-1) as HTMLImageElement;
  return { created, byUrl };
}

/** A load as the browser does it: the size is known, then onload, then the decode settles. */
async function loadImage(img: HTMLImageElement | null | undefined, width = 400, height = 200) {
  if (!img) throw new Error('no image');
  Object.defineProperty(img, 'naturalWidth', { configurable: true, value: width });
  Object.defineProperty(img, 'naturalHeight', { configurable: true, value: height });
  img.onload?.(new Event('load'));
  await flush();
}

describe('lightbox: loading, gestures and controls', () => {
  const items = [{ src: 'a.png' }, { src: 'b.png' }, { src: 'c.png' }];
  let open: kit.LightboxHandle | null = null;
  afterEach(() => {
    open?.close();
    open = null;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
    kit.setKitMotion(null);
  });
  const key = (k: string, init: KeyboardEventInit = {}) =>
    document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, composed: true, cancelable: true, ...init }));

  it('loads the neighbours once the picture is in, draws them beside a swipe, shows them at once, and lets go of far ones', async () => {
    const f = stubFrames();
    const drawn = fakeContext();
    const { created, byUrl } = trackImages();
    const loads: string[] = [];
    const five = ['a', 'b', 'c', 'd', 'e'].map((n) => ({ src: `${n}.png` }));
    const lb = kit.lightbox({ items: five, loop: false, onLoad: (img) => loads.push(img.getAttribute('src') ?? '') });
    open = lb;
    lb.open();
    expect(created.map((i) => i.getAttribute('src'))).toEqual(['a.png']);
    await loadImage(byUrl('a.png'));
    expect(created.map((i) => i.getAttribute('src'))).toEqual(['a.png', 'b.png']);
    // (no thumbs in these items, so nothing else is fetched)
    await loadImage(byUrl('b.png'));
    f.advance(500);
    // The next picture follows the finger
    const stage = lb.view()!.canvas;
    touch(stage, 'pointerdown', 300, 100);
    touch(stage, 'pointermove', 200, 100);
    f.advance(16);
    expect(drawn).toContain(byUrl('b.png'));
    touch(stage, 'pointercancel', 200, 100);
    f.advance(500);
    // Decoded ahead: paging shows it at once
    lb.next();
    expect(lb.loaded()).toBe(true);
    expect(loads).toEqual(['a.png', 'b.png']);
    f.advance(500);
    lb.go(4);
    await loadImage(byUrl('e.png'));
    expect(byUrl('d.png')).toBeTruthy();
    // a.png is far away now: its download and pixels are let go
    expect(created[0]!.hasAttribute('src')).toBe(false);
    lb.close();
    open = null;
    expect(byUrl('e.png')).toBeTruthy();
    expect(created.find((i) => i.getAttribute('src') === 'd.png')).toBeUndefined();
  });

  it('shows the thumbnail at once at the original size, then swaps in the original where it stands', async () => {
    const f = stubFrames();
    const { byUrl } = trackImages();
    const lb = kit.lightbox({ items: [{ src: 'a.png', thumb: 'a-small.png', width: 1600, height: 800 }, { src: 'b.png' }] });
    open = lb;
    lb.open();
    const node = lb.element()!;
    await loadImage(byUrl('a-small.png'), 160, 80);
    expect(lb.view()!.contentSize()).toEqual({ width: 1600, height: 800 });
    expect(node.classList.contains('kdl-ui-lightbox--preview')).toBe(true);
    expect(lb.loaded()).toBe(false);
    await loadImage(byUrl('a.png'), 1600, 800);
    expect(lb.loaded()).toBe(true);
    expect(node.classList.contains('kdl-ui-lightbox--preview')).toBe(false);
    f.advance(600);
    expect(lb.view()!.contentSize()).toEqual({ width: 1600, height: 800 });
  });

  it('opening from an <img> draws that thumbnail at once', () => {
    stubFrames();
    const thumb = document.createElement('img');
    Object.defineProperty(thumb, 'naturalWidth', { value: 100 });
    Object.defineProperty(thumb, 'naturalHeight', { value: 50 });
    document.documentElement.append(thumb);
    vi.spyOn(thumb, 'getBoundingClientRect').mockReturnValue({ left: 10, top: 10, width: 100, height: 50, right: 110, bottom: 60, x: 10, y: 10, toJSON: () => ({}) } as DOMRect);
    const lb = kit.lightbox({ items });
    open = lb;
    lb.open(0, { from: thumb });
    expect(lb.view()!.contentSize()).toEqual({ width: 100, height: 50 });
    expect(lb.loaded()).toBe(false);
    lb.close();
    // A function giving the thumbnail's link or button: the <img> inside it is used, for any index
    const link = document.createElement('a');
    link.append(thumb);
    document.documentElement.append(link);
    lb.open(2, { from: () => link });
    expect(lb.view()!.contentSize()).toEqual({ width: 100, height: 50 });
    link.remove();
  });

  it('a picture that fails shows an error with a retry button, and retry loads it again', async () => {
    stubFrames();
    const { created, byUrl } = trackImages();
    const errors = vi.fn();
    const lb = kit.lightbox({ items, onError: errors });
    open = lb;
    lb.open();
    byUrl('a.png').onerror?.(new Event('error'));
    const node = lb.element()!;
    const box = node.querySelector<HTMLElement>('.kdl-ui-lightbox__error')!;
    expect(box.hidden).toBe(false);
    expect(box.getAttribute('role')).toBe('alert');
    expect(box.textContent).toContain('The image did not load');
    expect(node.classList.contains('kdl-ui-lightbox--error')).toBe(true);
    expect(errors).toHaveBeenCalledTimes(1);
    const before = created.length;
    box.querySelector('button')!.click();
    expect(box.hidden).toBe(true);
    expect(created.length).toBeGreaterThan(before);
    await loadImage(byUrl('a.png'));
    expect(lb.loaded()).toBe(true);
  });

  it('dragging the picture down fades the backdrop with the finger and closes; a short drag springs back', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const f = stubFrames();
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
    const lb = kit.lightbox({ items });
    open = lb;
    lb.open();
    await loadImage(lb.image());
    f.advance(500);
    const node = lb.element()!;
    const stage = lb.view()!.canvas;
    const backdrop = node.querySelector<HTMLElement>('.kdl-ui-lightbox__backdrop')!;
    touch(stage, 'pointerdown', 300, 100);
    touch(stage, 'pointermove', 302, 130);
    f.advance(16);
    expect(node.classList.contains('kdl-ui-lightbox--dragging')).toBe(true);
    expect(Number(backdrop.style.opacity)).toBeLessThan(1);
    touch(stage, 'pointerup', 302, 130);
    expect(node.classList.contains('kdl-ui-lightbox--dragging')).toBe(false);
    expect(backdrop.style.opacity).toBe('');
    expect(lb.isOpen()).toBe(true);
    f.advance(500);
    touch(stage, 'pointerdown', 300, 100);
    touch(stage, 'pointermove', 300, 130);
    touch(stage, 'pointermove', 300, 300);
    touch(stage, 'pointerup', 300, 300);
    expect(lb.isOpen()).toBe(false);
  });

  it('a click beside the picture closes; a finger tap shows and hides the chrome', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    stubFrames();
    let now = 10_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const lb = kit.lightbox({ items });
    open = lb;
    lb.open();
    await loadImage(lb.image());
    pointer(lb.view()!.canvas, 'pointerdown', 5);
    pointer(lb.view()!.canvas, 'pointerup', 5);
    expect(lb.isOpen()).toBe(false);

    lb.open();
    await loadImage(lb.image());
    const node = lb.element()!;
    const stage = lb.view()!.canvas;
    touch(stage, 'pointerdown', 5, 5);
    touch(stage, 'pointerup', 5, 5);
    vi.advanceTimersByTime(300);
    expect(lb.isOpen()).toBe(true);
    expect(node.classList.contains('kdl-ui-lightbox--idle')).toBe(true);
    now += 1000;
    touch(stage, 'pointerdown', 5, 5);
    touch(stage, 'pointerup', 5, 5);
    vi.advanceTimersByTime(300);
    expect(node.classList.contains('kdl-ui-lightbox--idle')).toBe(false);
    lb.close();

    const lb2 = kit.lightbox({ items, closeOnBackdrop: false });
    open = lb2;
    lb2.open();
    await loadImage(lb2.image());
    pointer(lb2.view()!.canvas, 'pointerdown', 5);
    pointer(lb2.view()!.canvas, 'pointerup', 5);
    expect(lb2.isOpen()).toBe(true);
    lb2.close();

    // A click beside the picture while a popover from the toolbar is open closes only the popover
    let trigger!: HTMLButtonElement;
    const lb3 = kit.lightbox({ items, actions: () => [(trigger = kit.button({ label: 'Ask' }))] });
    open = lb3;
    lb3.open();
    await loadImage(lb3.image());
    const pop = kit.popover({ trigger, content: 'Question' });
    pop.open();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    pointer(lb3.view()!.canvas, 'pointerdown', 5, { composed: true });
    pointer(lb3.view()!.canvas, 'pointerup', 5, { composed: true });
    expect(pop.isOpen()).toBe(false);
    expect(lb3.isOpen()).toBe(true);
  });

  it("keys: + and − zoom, 0 fits, 1 is 1:1, Home and End; R only with the rotate control; Ctrl and + stay the browser's", async () => {
    stubFrames();
    const site = vi.fn();
    document.addEventListener('keydown', site);
    const lb = kit.lightbox({ items, animate: false });
    open = lb;
    lb.open();
    await loadImage(lb.image(), 4000, 2000);
    const zoom = () => lb.view()!.getView().zoom;
    expect(zoom()).toBe(1);
    key('+');
    expect(zoom()).toBeCloseTo(1.5);
    key('=');
    expect(zoom()).toBeCloseTo(2.25);
    key('0');
    expect(zoom()).toBe(1);
    key('+');
    key('-');
    expect(zoom()).toBe(1);
    key('+');
    key('1');
    expect(zoom()).toBe(1);
    key('End');
    expect(lb.index()).toBe(2);
    key('Home');
    expect(lb.index()).toBe(0);
    expect(site).not.toHaveBeenCalled();
    key('r');
    expect(lb.view()!.turn()).toBe(0);
    expect(site).toHaveBeenCalledTimes(1);
    key('+', { ctrlKey: true });
    expect(site).toHaveBeenCalledTimes(2);
    lb.close();
    document.removeEventListener('keydown', site);

    const lb2 = kit.lightbox({ items, animate: false, controls: ['rotate'] });
    open = lb2;
    lb2.open();
    await loadImage(lb2.image());
    key('r');
    expect(lb2.view()!.turn()).toBe(1);
    key('R', { shiftKey: true });
    expect(lb2.view()!.turn()).toBe(0);
  });

  it('built-in controls: zoom, rotate, slideshow and fullscreen for the page, left again on close', async () => {
    stubFrames();
    let fullscreen: Element | null = null;
    const request = vi.fn(async () => {
      fullscreen = document.documentElement;
    });
    const exit = vi.fn(async () => {
      fullscreen = null;
    });
    Object.defineProperty(document.documentElement, 'requestFullscreen', { configurable: true, value: request });
    Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: exit });
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true });
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => fullscreen });
    try {
      const lb = kit.lightbox({ items, animate: false, controls: ['zoom', 'rotate', 'slideshow', 'fullscreen'] });
      open = lb;
      lb.open();
      await loadImage(lb.image(), 4000, 2000);
      const buttons = [...lb.toolbar()!.querySelectorAll('button')];
      expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['Zoom out', 'Zoom in', 'Rotate', 'Slideshow', 'Fullscreen', 'Close']);
      buttons[1]!.click();
      expect(lb.view()!.getView().zoom).toBeCloseTo(1.5);
      buttons[0]!.click();
      expect(lb.view()!.getView().zoom).toBe(1);
      buttons[2]!.click();
      expect(lb.view()!.turn()).toBe(1);
      buttons[4]!.click();
      await flush();
      expect(request).toHaveBeenCalledTimes(1);
      document.dispatchEvent(new Event('fullscreenchange'));
      expect(buttons[4]!.getAttribute('aria-pressed')).toBe('true');
      lb.close();
      open = null;
      expect(exit).toHaveBeenCalledTimes(1);
    } finally {
      for (const name of ['exitFullscreen', 'fullscreenEnabled', 'fullscreenElement']) delete (document as unknown as Record<string, unknown>)[name];
      delete (document.documentElement as unknown as Record<string, unknown>)['requestFullscreen'];
    }
    // No Fullscreen API (an iPhone): no button
    const lb2 = kit.lightbox({ items, controls: ['fullscreen'] });
    open = lb2;
    lb2.open();
    expect(lb2.toolbar()!.querySelectorAll('button')).toHaveLength(1);
  });

  it('the slideshow pages on a timer with a progress bar, and stops on a press, at the end and on close', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    stubFrames();
    const lb = kit.lightbox({ items, loop: false, controls: ['slideshow'], slideshowInterval: 1000 });
    open = lb;
    lb.open();
    await loadImage(lb.image());
    lb.play();
    expect(lb.playing()).toBe(true);
    const node = lb.element()!;
    expect(node.querySelector('.kdl-ui-lightbox__progress')!.className).toMatch(/__progress--[ab]/);
    expect(lb.toolbar()!.querySelector('[aria-label="Slideshow"]')!.getAttribute('aria-pressed')).toBe('true');
    vi.advanceTimersByTime(1000);
    expect(lb.index()).toBe(1);
    await loadImage(lb.image());
    vi.advanceTimersByTime(1000);
    expect(lb.index()).toBe(2);
    await loadImage(lb.image());
    vi.advanceTimersByTime(1000);
    expect(lb.playing()).toBe(false);
    lb.go(0);
    lb.play();
    pointer(lb.view()!.canvas, 'pointerdown', 10);
    expect(lb.playing()).toBe(false);
    pointer(lb.view()!.canvas, 'pointerup', 10);
    lb.play();
    lb.close();
    open = null;
    expect(lb.playing()).toBe(false);
  });

  it('captions, alt text and a status line for screen readers', () => {
    stubFrames();
    const lb = kit.lightbox({ items: [{ src: 'a.png', caption: 'A cat', alt: 'A grey cat' }, { src: 'b.png' }] });
    open = lb;
    lb.open();
    const node = lb.element()!;
    const caption = node.querySelector<HTMLElement>('.kdl-ui-lightbox__caption')!;
    expect(caption.textContent).toBe('A cat');
    expect(caption.hidden).toBe(false);
    expect(lb.view()!.canvas.getAttribute('role')).toBe('img');
    expect(lb.view()!.canvas.getAttribute('aria-label')).toBe('A grey cat (1 / 2)');
    const status = node.querySelector('.kdl-ui-lightbox__status')!;
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toBe('1 / 2: A grey cat');
    lb.next();
    expect(caption.hidden).toBe(true);
    expect(status.textContent).toBe('2 / 2');
    lb.close();

    const lb2 = kit.lightbox({ items, caption: (item) => kit.el('b', { textContent: item.src }) });
    open = lb2;
    lb2.open();
    expect(lb2.element()!.querySelector('.kdl-ui-lightbox__caption b')!.textContent).toBe('a.png');
  });

  it('a strip of thumbnails pages on click and marks the current picture', () => {
    stubFrames();
    const lb = kit.lightbox({ items: items.map((i) => ({ ...i, thumb: `t-${i.src}` })), thumbnails: true });
    open = lb;
    lb.open();
    const thumbs = [...lb.element()!.querySelectorAll<HTMLButtonElement>('.kdl-ui-lightbox__thumb')];
    expect(thumbs).toHaveLength(3);
    expect(thumbs[0]!.querySelector('img')!.getAttribute('src')).toBe('t-a.png');
    expect(thumbs[0]!.getAttribute('aria-current')).toBe('true');
    thumbs[2]!.click();
    expect(lb.index()).toBe(2);
    expect(thumbs[2]!.getAttribute('aria-current')).toBe('true');
    expect(thumbs[0]!.hasAttribute('aria-current')).toBe(false);
  });

  it('the pointer restarts the idle timer at most every 200 ms', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    stubFrames();
    const lb = kit.lightbox({ items });
    open = lb;
    lb.open();
    await loadImage(lb.image());
    const timers = vi.spyOn(globalThis, 'setTimeout');
    const stage = lb.view()!.canvas;
    for (let i = 0; i < 50; i++) stage.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
    expect(timers.mock.calls.length).toBeLessThanOrEqual(1);
  });

  it('setKitMotion("off") makes the viewer static: it closes at once', () => {
    stubFrames();
    kit.setKitMotion('off');
    const lb = kit.lightbox({ items });
    lb.open();
    const node = lb.element()!;
    expect(node.classList.contains('kdl-ui-lightbox--static')).toBe(true);
    lb.close();
    expect(node.isConnected).toBe(false);
  });

  it('closing stops everything it started', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const f = stubFrames();
    const remove = vi.spyOn(document, 'removeEventListener');
    const lb = kit.lightbox({ items });
    lb.open();
    await loadImage(lb.image());
    lb.view()!.zoomTo(3);
    lb.close();
    vi.advanceTimersByTime(1000);
    f.advance(500);
    expect(f.pending()).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    expect(remove.mock.calls.map((c) => c[0])).toContain('fullscreenchange');
    key('ArrowRight');
    expect(lb.index()).toBe(0);
  });
});

describe('lightbox: decoding', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('draws a picture only once it is decoded, so the first frame never decodes on the main thread', async () => {
    stubFrames();
    let decoded!: () => void;
    vi.spyOn(HTMLImageElement.prototype, 'decode').mockImplementation(() => new Promise<void>((resolve) => (decoded = resolve)));
    const lb = kit.lightbox({ items: [{ src: 'a.png' }, { src: 'b.png' }] });
    lb.open();
    lb.image()!.onload?.(new Event('load'));
    await flush();
    expect(lb.loaded()).toBe(false);
    expect(lb.view()!.contentSize()).toBeNull();
    decoded();
    await flush();
    expect(lb.loaded()).toBe(true);
    lb.close();
  });
});
