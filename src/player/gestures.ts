// Clicks, taps and swipes on a video, the same on a computer and a phone (from Kemono's player):
//
//   zone            single click / tap                  double click / tap              vertical swipe (touch)
//   middle third    play / pause (an icon flashes)      fullscreen                      —
//   outer thirds    show / hide the controls            seek back / forward (animated)  left: brightness, right: volume
//
// A single action waits `doubleMs` to know it is not the first half of a double one. Right after a seek, more taps
// on the same side keep seeking (+10, +20, +30... like a phone video app) without needing pairs.
// The gestures know nothing about the player behind them: they talk to an adapter, so they work on the kit's
// own player, on Plyr, or on a bare <video>.

import { el } from '../core/dom';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { playerIcon } from './icons';
import { gestureStyles } from './player.styles';
import { clamp01, fullscreenElement, seekBy, sideOf, type TapSide } from './media';

/** What the gestures need from a player. Everything but `media` is optional. */
export interface GestureAdapter {
  /** The current media element (a player may swap it on a source change, so it is asked each time). */
  media: () => HTMLMediaElement | null | undefined;
  togglePlay?: () => void;
  /** Show (true) or hide (false) the controls. */
  showControls?: (show: boolean) => void;
  /** Whether the controls are hidden right now. */
  controlsHidden?: () => boolean;
  toggleFullscreen?: () => void;
  /** Whether the host counts as fullscreen (a player's own full-window mode included); default: the Fullscreen API. */
  isFullscreen?: () => boolean;
  /** Seek by seconds; default moves `media().currentTime` inside the seekable window. */
  seekBy?: (seconds: number) => void;
  /** Volume 0..1; default sets `media().volume` (and unmutes). */
  setVolume?: (volume: number) => void;
  /** Brightness 0.2..1.6 (1 is normal); default draws a CSS filter on the media element. */
  setBrightness?: (brightness: number) => void;
  getBrightness?: () => number;
}

export interface PlayerGesturesOptions {
  /** Seconds per double tap (default 10). */
  seekStep?: number;
  /** Where the feedback (ripples, flashes, the level pill) is drawn; default: the host. Needs position: relative. */
  feedback?: HTMLElement;
  /** Presses on these keep their own behaviour (default: controls, menus and form fields). */
  ignore?: string;
  /**
   * Vertical swipes for volume and brightness, by touch. 'fullscreen' (default): only while the host is
   * in fullscreen, where there is no page to scroll; true: always (the host then needs touch-action: none,
   * or the page scrolls first); false: never.
   */
  swipes?: boolean | 'fullscreen';
  /** "+10 s" text; gets the signed total, e.g. "−20" (default `${n} s`). */
  formatSeek?: (signed: string) => string;
  /** Double-tap window in ms (default 230). */
  doubleMs?: number;
}

const STREAK_MS = 650;
const MAX_TAP_MS = 400;
const MAX_MOVEMENT_PX = 24;

function overlay(container: HTMLElement, key: string, className: string): HTMLElement {
  let node = container.querySelector<HTMLElement>(`:scope > [data-${P}-gesture="${key}"]`);
  if (!node) {
    node = el('div', { className });
    node.setAttribute(`data-${P}-gesture`, key);
    node.setAttribute('aria-hidden', 'true');
    container.appendChild(node);
  }
  return node;
}

// Restart a CSS animation on every call
function pulse(node: HTMLElement, cls: string): void {
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
}

const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();
function later(node: HTMLElement, ms: number, fn: () => void): void {
  clearTimeout(timers.get(node));
  timers.set(node, setTimeout(fn, ms));
}

/**
 * Tap, double tap and swipe gestures on a video host. Returns the cleanup.
 * Bind to a stable element: a player may replace its <video> on a source change.
 */
export function playerGestures(host: HTMLElement, adapter: GestureAdapter, options: PlayerGesturesOptions = {}): () => void {
  useStyles(gestureStyles);
  const step = options.seekStep ?? 10;
  const doubleMs = options.doubleMs ?? 230;
  const feedback = options.feedback ?? host;
  const ignore = options.ignore ?? `button, a, input, select, textarea, [role="button"], [role="slider"], [role="menu"], [data-${P}-gesture-ignore]`;
  const formatSeek = options.formatSeek ?? ((n: string) => `${n} s`);

  const onSurface = (target: EventTarget | null): boolean => {
    const element = target as Element | null;
    return !!element?.closest && !element.closest(ignore) && host.contains(element);
  };

  const doSeek = (seconds: number) => {
    if (adapter.seekBy) adapter.seekBy(seconds);
    else {
      const media = adapter.media();
      if (media) seekBy(media, seconds);
    }
  };

  const showSeek = (side: -1 | 1, total: number) => {
    const name = side < 0 ? 'back' : 'forward';
    const node = overlay(feedback, `seek-${name}`, `${P}-ui-gesture-seek ${P}-ui-gesture-seek--${name}`);
    node.replaceChildren(
      el('div', { className: `${P}-ui-gesture-seek__arrows` }, [0, 1, 2].map(() => el('span', { className: `${P}-ui-gesture-seek__arrow` }))),
      el('div', { className: `${P}-ui-gesture-seek__label`, textContent: formatSeek((side < 0 ? '−' : '+') + total) })
    );
    pulse(node, `${P}-ui-gesture--on`);
    later(node, STREAK_MS + 150, () => node.classList.remove(`${P}-ui-gesture--on`));
  };

  const flashPlay = (playing: boolean) => {
    const node = overlay(feedback, 'play', `${P}-ui-gesture-flash`);
    node.replaceChildren(playerIcon(playing ? 'play' : 'pause', `${P}-ui-gesture-flash__icon`));
    pulse(node, `${P}-ui-gesture--on`);
  };

  const showLevel = (kind: 'volume' | 'brightness', value: number) => {
    const node = overlay(feedback, 'level', `${P}-ui-gesture-level`);
    const icon = kind === 'brightness' ? 'sun' : value === 0 ? 'volume-x' : value < 0.5 ? 'volume-1' : 'volume-2';
    const bar = el('div', { className: `${P}-ui-gesture-level__bar` }, [el('div', { className: `${P}-ui-gesture-level__fill` })]);
    const fill = bar.firstElementChild as HTMLElement;
    fill.style.setProperty('transform', `scaleX(${kind === 'brightness' ? (value - 0.2) / 1.4 : value})`);
    node.replaceChildren(playerIcon(icon, `${P}-ui-gesture-level__icon`), bar);
    node.classList.add(`${P}-ui-gesture--on`);
    later(node, 700, () => node.classList.remove(`${P}-ui-gesture--on`));
  };

  // Brightness without an adapter: a filter on the media element, remembered per host
  let brightness = 1;
  const getBrightness = () => adapter.getBrightness?.() ?? brightness;
  const setBrightness = (value: number) => {
    brightness = Math.min(1.6, Math.max(0.2, value));
    if (adapter.setBrightness) adapter.setBrightness(brightness);
    else {
      const media = adapter.media() as HTMLElement | null | undefined;
      if (brightness === 1) media?.style.removeProperty('filter');
      else media?.style.setProperty('filter', `brightness(${brightness})`);
    }
    showLevel('brightness', brightness);
  };
  const setVolume = (value: number) => {
    const v = clamp01(value);
    if (adapter.setVolume) adapter.setVolume(v);
    else {
      const media = adapter.media();
      if (media) {
        media.volume = v;
        media.muted = v === 0;
      }
    }
    showLevel('volume', v);
  };

  // hidden: whether the controls were hidden when the press began. A player may show them on touchstart or
  // mousemove, before a tap is known to be single; reading them later would hide what it had just shown
  let press: { id: number; x: number; y: number; time: number; valid: boolean; hidden: boolean; side: TapSide; swipe: null | { kind: 'volume' | 'brightness'; start: number; startY: number } } | null = null;
  let pending: { side: TapSide; time: number; x: number; y: number; hidden: boolean; timer: ReturnType<typeof setTimeout> } | null = null;
  let streak: { side: -1 | 1; until: number; total: number } | null = null;
  let hoverRevealAt = -Infinity;
  const HOVER_REVEAL_MS = 1500;
  const controlsHidden = () => !!adapter.controlsHidden?.();

  const cancelPending = () => {
    if (pending) clearTimeout(pending.timer);
    pending = null;
  };

  const single = (side: TapSide, hiddenBefore: boolean) => {
    if (side === 0) {
      const wasPaused = !!adapter.media()?.paused;
      if (adapter.togglePlay) adapter.togglePlay();
      else {
        const media = adapter.media();
        if (media?.paused) void media.play().catch(() => undefined);
        else media?.pause();
      }
      flashPlay(wasPaused);
    } else adapter.showControls?.(hiddenBefore);
  };

  const seekSide = (side: -1 | 1, time: number) => {
    streak = streak && streak.side === side && time <= streak.until
      ? { side, until: time + STREAK_MS, total: streak.total + step }
      : { side, until: time + STREAK_MS, total: step };
    doSeek(side * step);
    showSeek(side, streak.total);
  };

  const double = (side: TapSide, time: number, hiddenBefore: boolean) => {
    if (side === 0) adapter.toggleFullscreen?.();
    else {
      seekSide(side, time);
      // Seeking leaves the controls as they were
      if (hiddenBefore) adapter.showControls?.(false);
    }
  };

  const tap = (x: number, y: number, time: number, hidden: boolean) => {
    const side = sideOf(host.getBoundingClientRect(), x);
    if (side !== 0 && streak && streak.side === side && time <= streak.until) {
      cancelPending();
      seekSide(side, time);
      if (hidden) adapter.showControls?.(false);
      return;
    }
    if (pending && pending.side === side && time - pending.time <= doubleMs + 60 && Math.hypot(x - pending.x, y - pending.y) <= MAX_MOVEMENT_PX * 3) {
      const before = pending.hidden;
      cancelPending();
      double(side, time, before);
      return;
    }
    cancelPending();
    streak = null;
    const timer = setTimeout(() => {
      pending = null;
      single(side, hidden);
    }, doubleMs);
    pending = { side, time, x, y, hidden, timer };
  };

  const down = (event: PointerEvent) => {
    if (event.button > 0 || !event.isPrimary) {
      press = null;
      return;
    }
    const revealedByHover = event.pointerType === 'mouse' && event.timeStamp - hoverRevealAt < HOVER_REVEAL_MS;
    hoverRevealAt = -Infinity;
    const valid = onSurface(event.target);
    press = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
      valid,
      hidden: controlsHidden() || revealedByHover,
      side: sideOf(host.getBoundingClientRect(), event.clientX),
      swipe: null,
    };
  };

  const move = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && !press && controlsHidden()) hoverRevealAt = event.timeStamp;
    const p = press;
    if (!p || p.id !== event.pointerId) return;
    const dx = event.clientX - p.x;
    const dy = event.clientY - p.y;
    if (p.swipe) {
      // A full host height moves the level from bottom to top
      const height = host.getBoundingClientRect().height || 1;
      const delta = (p.swipe.startY - event.clientY) / height;
      if (p.swipe.kind === 'volume') setVolume(p.swipe.start + delta);
      else setBrightness(p.swipe.start + delta * 1.4);
      event.preventDefault();
      return;
    }
    if (Math.hypot(dx, dy) <= MAX_MOVEMENT_PX) return;
    p.valid = false;
    // A mostly vertical drag on a side, by touch, adjusts a level
    const fs = fullscreenElement();
    const inFullscreen = adapter.isFullscreen ? adapter.isFullscreen() : !!fs && (fs === host || fs.contains(host));
    const swipes = options.swipes === true || (options.swipes !== false && inFullscreen);
    if (swipes && event.pointerType !== 'mouse' && p.side !== 0 && onSurface(event.target) && Math.abs(dy) > Math.abs(dx) * 1.5) {
      const media = adapter.media();
      p.swipe = p.side > 0
        ? { kind: 'volume', start: media ? (media.muted ? 0 : media.volume) : 1, startY: event.clientY }
        : { kind: 'brightness', start: getBrightness(), startY: event.clientY };
      try {
        host.setPointerCapture(event.pointerId);
      } catch {
        // not capturable
      }
    }
  };

  const up = (event: PointerEvent) => {
    const p = press;
    press = null;
    if (!p || p.id !== event.pointerId || p.swipe || !p.valid || event.type !== 'pointerup') return;
    if (event.timeStamp - p.time > MAX_TAP_MS || Math.hypot(event.clientX - p.x, event.clientY - p.y) > MAX_MOVEMENT_PX) return;
    if (!onSurface(event.target)) return;
    tap(event.clientX, event.clientY, event.timeStamp, p.hidden);
  };

  // A player's own click-to-play and double-click fullscreen are ours now: capture runs first
  const swallow = (event: MouseEvent) => {
    if (!onSurface(event.target)) return;
    event.stopPropagation();
    if (event.type === 'dblclick') event.preventDefault();
  };

  // Swipes must not scroll the page: the host takes vertical pans only while a swipe runs
  const touchMove = (event: TouchEvent) => {
    if (press?.swipe) event.preventDefault();
  };

  host.addEventListener('pointerdown', down, { passive: true });
  host.addEventListener('pointermove', move);
  host.addEventListener('pointerup', up, { passive: true });
  host.addEventListener('pointercancel', up, { passive: true });
  host.addEventListener('dblclick', swallow, true);
  host.addEventListener('click', swallow, true);
  host.addEventListener('touchmove', touchMove, { passive: false });
  return () => {
    host.removeEventListener('pointerdown', down);
    host.removeEventListener('pointermove', move);
    host.removeEventListener('pointerup', up);
    host.removeEventListener('pointercancel', up);
    host.removeEventListener('dblclick', swallow, true);
    host.removeEventListener('click', swallow, true);
    host.removeEventListener('touchmove', touchMove);
    cancelPending();
    press = null;
    streak = null;
  };
}
