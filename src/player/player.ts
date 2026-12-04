import { el, type Child } from '../core/dom';
import { P } from '../core/config';
import { cx, uid } from '../core/utils';
import { useStyles } from '../core/registry';
import { button } from '../primitives/button';
import { tooltip, setTooltip } from '../primitives/tooltip';
import { popover, type PopoverHandle } from '../primitives/popover';
import { lockPageScroll } from '../behaviors/modal';
import { playerIcon } from './icons';
import { playerStyles } from './player.styles';
import { playerGestures, type PlayerGesturesOptions } from './gestures';
import { bufferedEnd, clamp01, formatTime, fullscreenElement, seekBy as seekMediaBy, seekTo, seekWindow, toggleFullscreen } from './media';
import { labelReader, readPlayerPrefs, writePlayerPref, playerKey, type PlayerLabels, type PlayerPrefs, type PlayerStore } from './prefs';
import type { PlayerEngine, PlayerEngineSession, PlayerQuality } from './engines';

export interface PlayerTrack {
  src: string;
  srclang?: string;
  label?: string;
  kind?: 'subtitles' | 'captions';
  default?: boolean;
}

export interface PlayerSource {
  src: string;
  /** MIME type, e.g. "video/mp4" (optional: the browser sniffs it). */
  type?: string;
  title?: string;
  poster?: string;
  tracks?: PlayerTrack[];
  /**
   * The same video as files in several sizes: the quality menu switches between them, keeping the time.
   * `src` above is still the identity (remembered positions); the file played is picked from these.
   */
  qualities?: PlayerFileQuality[];
}

export interface PlayerFileQuality {
  src: string;
  type?: string;
  /** Picture height in px, e.g. 1080: sorts the menu and is remembered as the preference. */
  height?: number;
  /** Menu text (default "<height>p"). */
  label?: string;
}

export type PlayerControl = 'play' | 'volume' | 'time' | 'speed' | 'quality' | 'loop' | 'captions' | 'cast' | 'airplay' | 'pip' | 'fullscreen' | 'playlist';

export interface VideoPlayerOptions {
  /** One video, or start a playlist at `index`. */
  source?: string | PlayerSource;
  playlist?: ReadonlyArray<string | PlayerSource>;
  index?: number;
  /** Where volume, speed, loop and the rest are remembered. Without it they last for the page. */
  store?: PlayerStore;
  /** Key prefix in the store (default: none; keys are `player.volume`…). */
  storePrefix?: string;
  /** The project's defaults under what the user stored. */
  defaults?: Partial<PlayerPrefs>;
  labels?: Partial<PlayerLabels>;
  /** Speed menu entries (default 0.5–2). */
  rates?: number[];
  /** The buttons to show, in order (default: all that apply). */
  controls?: PlayerControl[];
  /** Your buttons in the bar, before speed / loop / fullscreen. */
  actions?: (player: VideoPlayerHandle) => Child[];
  /**
   * Keys: when the player has focus (default), on the whole page ('global'), or off. With several
   * global players on a page, only the one used last answers.
   */
  keyboard?: 'focused' | 'global' | false;
  /**
   * With keyboard: 'global', which keys work from outside the player. 'safe' (default): all but the arrows,
   * Home and End, which stay the page's (scrolling, galleries, next post). 'all': those too.
   */
  globalKeys?: 'safe' | 'all';
  /** Pause the page's other kit players when this one starts (default true). */
  autopause?: boolean;
  /** Start with the remaining time instead of the elapsed (a click on the time switches). */
  remainingTime?: boolean;
  /**
   * Where the Fullscreen API is missing (iPhone), the player fills the window itself and keeps its controls,
   * gestures and captions (default). true: hand the bare <video> to the system player instead.
   */
  nativeFullscreen?: boolean;
  /** Title, play/pause, seek and next/previous on the system media controls and lock screen (default true). */
  mediaSession?: boolean;
  /**
   * Streaming engines, tried in order for sources the browser cannot play itself:
   * `[hlsEngine(Hls), dashEngine(dashjs)]` with the libraries your project bundles.
   */
  engines?: PlayerEngine[];
  /** Gesture options (the `gestures` pref turns them on or off). */
  gestures?: Omit<PlayerGesturesOptions, 'seekStep'>;
  /** Hide the controls after this many ms without movement while playing (default 2500). */
  idleMs?: number;
  /** Let the playlist start collapsed (default: open when there is more than one video). */
  playlistOpen?: boolean;
  /** Plays the next video of the playlist at the end, unless looping (default true). */
  advance?: boolean;
  onSelect?: (index: number, source: PlayerSource, player: VideoPlayerHandle) => void;
  onEnded?: (player: VideoPlayerHandle) => void;
  className?: string;
}

export interface VideoPlayerHandle {
  /** The whole thing: a wrapper around the playlist (when any) and the player box. */
  element: HTMLDivElement;
  /** The player box (what goes fullscreen; keyboard focus lives here). */
  box: HTMLDivElement;
  video: HTMLVideoElement;
  play: () => Promise<void>;
  pause: () => void;
  togglePlay: () => void;
  seek: (time: number) => void;
  seekBy: (seconds: number) => void;
  /** Shows a playlist entry, or replaces the source (keeps the playlist). */
  select: (index: number) => void;
  setSource: (source: string | PlayerSource) => void;
  setPlaylist: (playlist: ReadonlyArray<string | PlayerSource>, index?: number) => void;
  index: () => number;
  setVolume: (volume: number) => void;
  setMuted: (muted: boolean) => void;
  setRate: (rate: number) => void;
  setLoop: (loop: boolean) => void;
  setCaptions: (on: boolean) => void;
  /** Pick a quality by id (-1: auto, for streams). The choice's height is remembered. */
  setQuality: (id: number) => void;
  /** The qualities of the current video, and which one is picked (-1: auto) and which plays. */
  qualities: () => { list: PlayerQuality[]; picked: number; playing: number };
  toggleFullscreen: () => void;
  togglePip: () => void;
  /** Show or hide the controls now (they hide again by themselves while playing). */
  showControls: (show: boolean) => void;
  prefs: () => PlayerPrefs;
  /** Re-reads the labels (after a locale change). */
  relabel: () => void;
  /** Stops playback, removes listeners. The element stays where you put it. */
  destroy: () => void;
}

const asSource = (s: string | PlayerSource): PlayerSource => (typeof s === 'string' ? { src: s } : s);
const titleOf = (s: PlayerSource, i: number) => s.title || decodeURIComponent(s.src.split('/').pop()?.split('?')[0] || '') || `#${i + 1}`;
const DEFAULT_RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const ALL_CONTROLS: PlayerControl[] = ['play', 'volume', 'time', 'speed', 'quality', 'loop', 'captions', 'cast', 'airplay', 'pip', 'fullscreen', 'playlist'];

// Every live kit player on the page: autopause, the global keys' owner and the media session's owner
const livePlayers = new Set<HTMLVideoElement>();
let lastUsed: HTMLVideoElement | null = null;
let sessionOwner: HTMLVideoElement | null = null;
// Keys that belong to the page when pressed outside the player
const PAGE_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']);

type WebKitVideo = HTMLVideoElement & {
  webkitShowPlaybackTargetPicker?: () => void;
  requestPictureInPicture?: () => Promise<unknown>;
};

// A key typed into a field (or a slider's arrows) belongs to that control
function typing(event: KeyboardEvent): boolean {
  const first = event.composedPath()[0] as Element | undefined;
  if (!first || first.nodeType !== 1) return false;
  return !!first.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="slider"]:not([data-player-seek])');
}

/**
 * A video player drawn with the kit: play, a seek bar with the buffered part and a time preview,
 * volume, speed, loop, captions, picture in picture, fullscreen, an optional playlist, keyboard
 * shortcuts and tap/double-tap/swipe gestures. Settings are remembered through the project's store.
 * No dependencies: no Plyr, no @require.
 */
export function videoPlayer(options: VideoPlayerOptions = {}): VideoPlayerHandle {
  useStyles(playerStyles);
  const L = labelReader(options.labels);
  const store = options.store;
  const prefix = options.storePrefix ?? '';
  const prefs = readPlayerPrefs(store, options.defaults, prefix);
  const rates = options.rates ?? DEFAULT_RATES;
  const wanted = new Set(options.controls ?? ALL_CONTROLS);
  let playlist = (options.playlist ?? (options.source ? [options.source] : [])).map(asSource);
  let index = Math.min(Math.max(0, options.index ?? 0), Math.max(0, playlist.length - 1));
  let started = false;
  let destroyed = false;
  const cleanup: Array<() => void> = [];
  const on = <K extends keyof HTMLMediaElementEventMap>(type: K, fn: (e: HTMLMediaElementEventMap[K]) => void) => {
    video.addEventListener(type, fn);
    cleanup.push(() => video.removeEventListener(type, fn));
  };

  // ---- elements ----
  const video = el('video', { className: `${P}-ui-player__video`, preload: 'metadata', playsInline: true });
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');

  const ctl = (icon: string, label: string, onClick: () => void, cls: string) =>
    tooltip(button({ icon: playerIcon(icon), variant: 'ghost', size: 'icon', ariaLabel: label, className: `${P}-ui-player__btn ${P}-ui-player__btn--${cls}`, onClick }), { text: label, side: 'top' });

  const playBtn = ctl('play', L('play'), () => handle.togglePlay(), 'play');
  const muteBtn = ctl('volume-2', L('mute'), () => handle.setMuted(!(video.muted || video.volume === 0)), 'mute');
  const volume = el('input', { type: 'range', className: `${P}-ui-player__volume`, min: '0', max: '1', step: '0.05' });
  volume.setAttribute('aria-label', L('volume'));
  const volumeGroup = el('div', { className: `${P}-ui-player__volume-group` }, [muteBtn, volume]);
  const time = el('button', { type: 'button', className: `${P}-ui-player__time`, textContent: '0:00 / 0:00' });
  let showRemaining = !!options.remainingTime;
  time.title = L('remaining');
  time.setAttribute('aria-pressed', String(showRemaining));
  time.addEventListener('click', () => {
    showRemaining = !showRemaining;
    time.setAttribute('aria-pressed', String(showRemaining));
    shownTime = '';
    syncTime();
  });
  const speedBtn = button({ label: '1×', variant: 'ghost', size: 'sm', ariaLabel: L('speed'), className: `${P}-ui-player__btn ${P}-ui-player__btn--speed` });
  tooltip(speedBtn, { text: L('speed'), side: 'top' });
  const loopBtn = ctl('repeat', L('loop'), () => handle.setLoop(!video.loop), 'loop');
  // One caption track: the button toggles it. Several: it opens the language menu (the popover's own click)
  const ccBtn = ctl('captions', L('captions'), () => {
    if (!captionMenu) handle.setCaptions(!captionsOn);
  }, 'captions');
  const airplayBtn = ctl('airplay', L('airplay'), () => (video as WebKitVideo).webkitShowPlaybackTargetPicker?.(), 'airplay');
  airplayBtn.hidden = true;
  // Casting through the browser's Remote Playback API (Chromecast and others), no Cast SDK
  const castBtn = ctl('cast', L('cast'), () => void video.remote?.prompt().catch(() => undefined), 'cast');
  castBtn.hidden = true;
  const qualityBtn = button({ label: L('auto'), variant: 'ghost', size: 'sm', ariaLabel: L('quality'), className: `${P}-ui-player__btn ${P}-ui-player__btn--quality` });
  tooltip(qualityBtn, { text: L('quality'), side: 'top' });
  qualityBtn.hidden = true;
  const pipBtn = ctl('picture-in-picture-2', L('pip'), () => handle.togglePip(), 'pip');
  const fsBtn = ctl('maximize', L('fullscreen'), () => handle.toggleFullscreen(), 'fullscreen');
  const listBtn = ctl('list-video', L('playlist'), () => setListOpen(listPanel.hidden === true), 'playlist');

  // The seek bar: a slider the pointer can drag, with the buffered part and a hover time
  const buffered = el('div', { className: `${P}-ui-player__seek-buffered` });
  const played = el('div', { className: `${P}-ui-player__seek-played` });
  const thumb = el('div', { className: `${P}-ui-player__seek-thumb` });
  const hoverTip = el('div', { className: `${P}-ui-player__seek-tip` });
  const seek = el('div', { className: `${P}-ui-player__seek`, tabIndex: 0 }, [
    el('div', { className: `${P}-ui-player__seek-track` }, [buffered, played]),
    thumb,
    hoverTip,
  ]);
  seek.setAttribute('role', 'slider');
  seek.setAttribute('data-player-seek', '');
  seek.setAttribute('aria-label', L('seek'));
  seek.setAttribute('aria-valuemin', '0');

  const spinner = el('div', { className: `${P}-ui-player__spinner` });
  spinner.setAttribute('aria-hidden', 'true');
  const big = el('button', { type: 'button', className: `${P}-ui-player__big` }, [playerIcon('play')]);
  big.setAttribute('aria-label', L('play'));
  big.addEventListener('click', () => {
    // The button hides once playing; keep focus in the player so its keys keep working
    box.focus({ preventScroll: true });
    void handle.play();
  });

  const left = el('div', { className: `${P}-ui-player__group` }, [
    wanted.has('play') ? playBtn : null,
    wanted.has('volume') ? volumeGroup : null,
    wanted.has('time') ? time : null,
  ]);
  const right = el('div', { className: `${P}-ui-player__group` });
  const bar = el('div', { className: `${P}-ui-player__bar` }, [left, right]);
  const controls = el('div', { className: `${P}-ui-player__controls` }, [seek, bar]);
  const captionBox = el('div', { className: `${P}-ui-player__captions`, hidden: true });
  // A source the browser cannot play (codec, 404): say so and link the file, instead of a black box
  const errorText = el('p', { className: `${P}-ui-player__error-text` });
  const errorLink = el('a', { className: `${P}-ui-player__error-link`, target: '_blank', rel: 'noopener noreferrer' });
  const errorBox = el('div', { className: `${P}-ui-player__error`, hidden: true }, [playerIcon('circle-alert'), errorText, errorLink]);
  errorBox.setAttribute('role', 'alert');
  const box = el('div', { className: `${P}-ui-player`, tabIndex: 0 }, [video, captionBox, spinner, big, errorBox, controls]);
  box.setAttribute('role', 'region');

  const listPanel = el('div', { className: `${P}-ui-player__list` });
  listPanel.setAttribute('role', 'listbox');
  const layout = el('div', { className: `${P}-ui-player-layout` }, [listPanel, box]);
  // The wrapper is the size container the layout reads its width from
  const element = el('div', { className: cx(`${P}-ui-player-wrap`, options.className) }, [layout]);

  // ---- state shown in the controls ----
  // Rebuilds an icon only when it changes: sync runs on every volume step and fullscreen change
  const iconShown = new WeakMap<HTMLElement, string>();
  const setIcon = (btn: HTMLElement, name: string, label: string) => {
    const key = `${name}\n${label}`;
    if (iconShown.get(btn) === key) return;
    iconShown.set(btn, key);
    btn.replaceChildren(playerIcon(name));
    btn.setAttribute('aria-label', label);
    setTooltip(btn, label);
  };

  const syncPlay = () => {
    const paused = video.paused;
    setIcon(playBtn, paused ? 'play' : 'pause', L(paused ? 'play' : 'pause'));
    box.classList.toggle(`${P}-ui-player--paused`, paused);
    box.classList.toggle(`${P}-ui-player--started`, started);
    if (paused) showControls(true);
    else bumpIdle();
  };

  const syncVolume = () => {
    const silent = video.muted || video.volume === 0;
    setIcon(muteBtn, silent ? 'volume-x' : video.volume < 0.5 ? 'volume-1' : 'volume-2', L(silent ? 'unmute' : 'mute'));
    volume.value = String(silent ? 0 : video.volume);
    volume.style.setProperty(`--${P}-ui-fill`, `${(silent ? 0 : video.volume) * 100}%`);
  };

  // Runs on every timeupdate and progress event: write only what changed, and only compositor-friendly
  // transforms for the bar (no layout)
  let shownTime = '';
  let shownShare = -1;
  let shownBuffered = -1;
  let shownNow = -1;
  let shownMax = -1;
  const syncTime = () => {
    const range = seekWindow(video);
    const duration = range ? range.end : 0;
    const now = video.currentTime || 0;
    const long = duration >= 3600;
    const left = showRemaining && duration ? `-${formatTime(duration - now, long)}` : formatTime(now, long);
    const text = `${left} / ${formatTime(duration, long)}`;
    if (text !== shownTime) {
      shownTime = text;
      time.textContent = text;
    }
    const share = duration ? clamp01(now / duration) : 0;
    if (share !== shownShare) {
      shownShare = share;
      played.style.setProperty('transform', `scaleX(${share})`);
      thumb.style.setProperty(`--${P}-ui-x`, `${share * seekWidth()}px`);
    }
    const ahead = duration ? clamp01(bufferedEnd(video) / duration) : 0;
    if (ahead !== shownBuffered) {
      shownBuffered = ahead;
      buffered.style.setProperty('transform', `scaleX(${ahead})`);
    }
    const max = Math.round(duration);
    const at = Math.round(now);
    if (max !== shownMax || at !== shownNow) {
      shownMax = max;
      shownNow = at;
      seek.setAttribute('aria-valuemax', String(max));
      seek.setAttribute('aria-valuenow', String(at));
      seek.setAttribute('aria-valuetext', `${formatTime(now)} / ${formatTime(duration)}`);
    }
  };
  // The seek bar's width, measured once per resize (the thumb moves by transform, not by left)
  let seekWidthPx = -1;
  const observesSize = typeof ResizeObserver === 'function';
  const seekWidth = () => {
    if (seekWidthPx >= 0) return seekWidthPx;
    const width = seek.clientWidth;
    if (observesSize) seekWidthPx = width;
    return width;
  };
  if (observesSize) {
    const sizes = new ResizeObserver(() => {
      seekWidthPx = -1;
      seekRect = null;
      shownShare = -1;
      syncTime();
    });
    sizes.observe(seek);
    cleanup.push(() => sizes.disconnect());
  }

  const syncToggles = () => {
    speedBtn.textContent = `${video.playbackRate}×`;
    if (speedShown !== video.playbackRate) {
      speedShown = video.playbackRate;
      speedList.replaceChildren(...speedItems());
    }
    loopBtn.dataset['state'] = video.loop ? 'on' : 'off';
    loopBtn.setAttribute('aria-pressed', String(video.loop));
    ccBtn.dataset['state'] = captionsOn ? 'on' : 'off';
    ccBtn.setAttribute('aria-pressed', String(captionsOn));
    ccBtn.hidden = !captionTracks().length;
    const fs = isFullscreen();
    box.classList.toggle(`${P}-ui-player--fullscreen`, fs);
    setIcon(fsBtn, fs ? 'minimize' : 'maximize', L(fs ? 'exitFullscreen' : 'fullscreen'));
    pipBtn.hidden = !(document as Document & { pictureInPictureEnabled?: boolean }).pictureInPictureEnabled || video.disablePictureInPicture;
    listBtn.hidden = playlist.length < 2;
  };

  // ---- controls auto-hide ----
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  const idleMs = options.idleMs ?? 2500;
  const controlsHidden = () => box.classList.contains(`${P}-ui-player--idle`);
  function showControls(show: boolean): void {
    clearTimeout(idleTimer);
    box.classList.toggle(`${P}-ui-player--idle`, !show && !video.paused);
    if (show) bumpIdle();
  }
  function bumpIdle(): void {
    clearTimeout(idleTimer);
    box.classList.remove(`${P}-ui-player--idle`);
    if (video.paused || destroyed) return;
    idleTimer = setTimeout(() => {
      // Never while the pointer is on the controls or a menu is open
      if (!video.paused && !controls.matches(':hover') && !menuOpen()) box.classList.add(`${P}-ui-player--idle`);
    }, idleMs);
  }
  const menuOpen = () => !!speedMenu?.isOpen() || !!captionMenu?.isOpen() || !!qualityMenu?.isOpen();
  // A mouse moves hundreds of times a second: restart the hide timer at most every 200 ms
  let lastBump = -Infinity;
  box.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (e.timeStamp - lastBump < 200 && !controlsHidden()) return;
    lastBump = e.timeStamp;
    bumpIdle();
  });
  // The pointer left the player while it plays: hide the controls now, as Plyr does
  box.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse' || video.paused || dragging || menuOpen() || box.contains(document.activeElement)) return;
    clearTimeout(idleTimer);
    box.classList.add(`${P}-ui-player--idle`);
  });
  box.addEventListener('focusin', () => bumpIdle());
  // The global keys answer the player used last
  const markUsed = () => {
    lastUsed = video;
  };
  box.addEventListener('pointerdown', markUsed);
  box.addEventListener('focusin', markUsed);

  // ---- seek bar dragging ----
  // Measured once per hover or drag, not on every pointer move (a read after the tip's write forces layout)
  let seekRect: DOMRect | null = null;
  const shareAt = (clientX: number) => {
    seekRect ??= seek.getBoundingClientRect();
    return seekRect.width ? clamp01((clientX - seekRect.left) / seekRect.width) : 0;
  };
  seek.addEventListener('pointerenter', () => {
    seekRect = null;
  });
  let dragging = false;
  let resumeAfterDrag = false;
  seek.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const range = seekWindow(video);
    if (!range) return;
    seekRect = null;
    dragging = true;
    resumeAfterDrag = !video.paused;
    video.pause();
    seek.classList.add(`${P}-ui-player__seek--drag`);
    try {
      seek.setPointerCapture(e.pointerId);
    } catch {
      // not capturable
    }
    seekTo(video, range.start + shareAt(e.clientX) * (range.end - range.start));
    syncTime();
  });
  seek.addEventListener('pointermove', (e) => {
    const range = seekWindow(video);
    const share = shareAt(e.clientX);
    if (range) {
      hoverTip.textContent = formatTime(range.start + share * (range.end - range.start));
      hoverTip.style.setProperty(`--${P}-ui-x`, `${share * (seekRect?.width ?? 0)}px`);
    }
    if (!dragging || !range) return;
    seekTo(video, range.start + share * (range.end - range.start));
    syncTime();
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    seek.classList.remove(`${P}-ui-player__seek--drag`);
    if (resumeAfterDrag) void video.play().catch(() => undefined);
  };
  seek.addEventListener('pointerup', endDrag);
  seek.addEventListener('pointercancel', endDrag);
  seek.addEventListener('lostpointercapture', endDrag);

  volume.addEventListener('input', () => handle.setVolume(Number(volume.value)));
  // The wheel over the volume changes it, a step per notch
  const onWheel = (e: WheelEvent) => {
    if (!e.deltaY) return;
    e.preventDefault();
    handle.setVolume((video.muted ? 0 : video.volume) + (e.deltaY < 0 ? 0.05 : -0.05));
  };
  volumeGroup.addEventListener('wheel', onWheel, { passive: false });

  // ---- speed menu ----
  let speedMenu: PopoverHandle | null = null;
  let speedShown = NaN;
  const speedItems = () =>
    rates.map((rate) => {
      const item = el('button', { type: 'button', className: `${P}-ui-player__menu-item`, textContent: rate === 1 ? `${L('normal')} (1×)` : `${rate}×` }, [rate === video.playbackRate ? playerIcon('check', `${P}-ui-player__menu-check`) : null]);
      item.setAttribute('role', 'menuitemradio');
      item.setAttribute('aria-checked', String(rate === video.playbackRate));
      item.addEventListener('click', () => {
        handle.setRate(rate);
        speedMenu?.close();
      });
      return item;
    });
  const speedList = el('div', { className: `${P}-ui-player__menu` });
  speedList.setAttribute('role', 'menu');
  speedMenu = popover({
    trigger: speedBtn,
    side: 'top',
    ariaLabel: L('speed'),
    className: `${P}-ui-player__popover`,
    content: () => [speedList],
    // The list is kept current (syncToggles), so it is measured at its real size when placed
    onOpenChange: () => bumpIdle(),
  });

  // ---- captions ----
  let captionsOn = prefs.captions;
  const captionTracks = () => Array.from(video.textTracks ?? []).filter((t) => t.kind === 'subtitles' || t.kind === 'captions');
  // The language picked in the menu is remembered apart from the on/off pref
  const langKey = playerKey('captionsLang', prefix);
  let captionLang = (() => {
    try {
      const stored = store?.get(langKey);
      return typeof stored === 'string' ? stored : '';
    } catch {
      return '';
    }
  })();
  // The picked language, else the track marked default, else the page's language, else the first
  const pickTrack = (tracks: TextTrack[]): TextTrack | undefined => {
    const marked = Array.from(video.querySelectorAll('track')).find((t) => t.default)?.track;
    const page = (document.documentElement.lang || navigator.language || '').slice(0, 2).toLowerCase();
    return (
      (captionLang && tracks.find((t) => t.language === captionLang)) ||
      (marked && tracks.includes(marked) ? marked : undefined) ||
      (page && tracks.find((t) => t.language.slice(0, 2).toLowerCase() === page)) ||
      tracks[0]
    );
  };
  const captionList = el('div', { className: `${P}-ui-player__menu` });
  captionList.setAttribute('role', 'menu');
  const captionItems = () => {
    const tracks = captionTracks();
    const entry = (text: string, checked: boolean, pick: () => void) => {
      const item = el('button', { type: 'button', className: `${P}-ui-player__menu-item`, textContent: text }, [checked ? playerIcon('check', `${P}-ui-player__menu-check`) : null]);
      item.setAttribute('role', 'menuitemradio');
      item.setAttribute('aria-checked', String(checked));
      item.addEventListener('click', () => {
        pick();
        captionMenu?.close();
      });
      return item;
    };
    return [
      entry(L('captionsOff'), !captionsOn, () => handle.setCaptions(false)),
      ...tracks.map((track, i) =>
        entry(track.label || track.language || `#${i + 1}`, captionsOn && track === captionTrack, () => {
          captionLang = track.language;
          try {
            store?.set(langKey, captionLang);
          } catch {
            // not remembered
          }
          handle.setCaptions(true);
        })
      ),
    ];
  };
  // Built only when a video has several tracks; the list is redrawn when it opens
  let captionMenu: PopoverHandle | null = null;
  const ensureCaptionMenu = () => {
    if (captionMenu || captionTracks().length < 2) return;
    captionMenu = popover({
      trigger: ccBtn,
      side: 'top',
      ariaLabel: L('captions'),
      className: `${P}-ui-player__popover`,
      content: () => [captionList],
      // The list is kept current (applyCaptions), so it is measured at its real size when placed
      onOpenChange: () => bumpIdle(),
    });
  };
  // The player draws the cues itself (the track stays 'hidden'), so they sit above the controls. When only the
  // <video> is fullscreen (iPhone), the player's layer is not on screen and the browser draws them.
  let captionTrack: TextTrack | null = null;
  let nativeCaptions = false;
  let shownCaptions = '';
  const cueText = (cue: TextTrackCue): string => {
    const vtt = cue as TextTrackCue & { getCueAsHTML?: () => DocumentFragment; text?: string };
    try {
      if (vtt.getCueAsHTML) return vtt.getCueAsHTML().textContent ?? '';
    } catch {
      // fall back to the raw text
    }
    return (vtt.text ?? '').replace(/<[^>]*>/g, '');
  };
  const drawCaptions = () => {
    const cues = captionTrack && captionsOn && !nativeCaptions ? Array.from(captionTrack.activeCues ?? []) : [];
    const lines = cues.map(cueText).filter((text) => text.trim());
    const joined = lines.join('\n');
    if (joined === shownCaptions) return;
    shownCaptions = joined;
    captionBox.replaceChildren(...lines.map((text) => el('span', { className: `${P}-ui-player__caption`, textContent: text })));
    captionBox.hidden = !lines.length;
  };
  const applyCaptions = () => {
    captionTrack?.removeEventListener('cuechange', drawCaptions);
    const tracks = captionTracks();
    captionTrack = captionsOn ? pickTrack(tracks) ?? null : null;
    for (const track of tracks) track.mode = track === captionTrack ? (nativeCaptions ? 'showing' : 'hidden') : 'disabled';
    captionTrack?.addEventListener('cuechange', drawCaptions);
    drawCaptions();
    ensureCaptionMenu();
    if (captionMenu) captionList.replaceChildren(...captionItems());
    syncToggles();
  };
  video.addEventListener('webkitbeginfullscreen', () => {
    nativeCaptions = true;
    applyCaptions();
  });
  video.addEventListener('webkitendfullscreen', () => {
    nativeCaptions = false;
    applyCaptions();
  });

  // ---- playlist ----
  let listOpen = options.playlistOpen ?? playlist.length > 1;
  function setListOpen(open: boolean): void {
    listOpen = open;
    listPanel.hidden = !open || playlist.length < 2;
    layout.classList.toggle(`${P}-ui-player-layout--list`, !listPanel.hidden);
    listBtn.dataset['state'] = open ? 'on' : 'off';
    listBtn.setAttribute('aria-expanded', String(open));
  }
  const listId = uid(`${P}-ui-player-list`);
  // The items are rebuilt only for a new playlist. Selecting one updates them in place: the clicked
  // button must stay in the document while its click still bubbles to the page's own handlers.
  let drawnFor: typeof playlist | null = null;
  function drawList(): void {
    if (drawnFor === playlist && listPanel.children.length === playlist.length) {
      [...listPanel.children].forEach((item, i) => {
        item.classList.toggle(`${P}-ui-player__item--active`, i === index);
        item.setAttribute('aria-selected', String(i === index));
      });
      setListOpen(listOpen);
      return;
    }
    drawnFor = playlist;
    listPanel.replaceChildren(
      ...playlist.map((source, i) => {
        const item = el('button', { type: 'button', className: cx(`${P}-ui-player__item`, i === index && `${P}-ui-player__item--active`), id: `${listId}-${i}` }, [
          el('span', { className: `${P}-ui-player__item-n`, textContent: String(i + 1) }),
          el('span', { className: `${P}-ui-player__item-title`, textContent: titleOf(source, i) }),
        ]);
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', String(i === index));
        item.title = titleOf(source, i);
        item.addEventListener('click', () => handle.select(i));
        return item;
      })
    );
    setListOpen(listOpen);
  }

  // ---- quality: stream levels from an engine, or the source's files in several sizes ----
  let engineSession: PlayerEngineSession | null = null;
  let qualities: PlayerQuality[] = [];
  let qualityPicked = -1; // what the viewer chose (-1: auto)
  let qualityPlaying = -1; // what plays now (engines switch by themselves in auto)
  let fileQualities = false;
  let resumeAt = -1; // a file quality switch: the time to go back to
  let resumePlaying = false;
  const heightKey = playerKey('qualityHeight', prefix);
  const preferredHeight = (): number => {
    try {
      const h = Number(store?.get(heightKey));
      return Number.isFinite(h) && h > 0 ? h : 0;
    } catch {
      return 0;
    }
  };
  const qualityLabel = (q: PlayerQuality | undefined) =>
    !q ? L('auto') : q.label || (q.height ? `${q.height}p` : q.bitrate ? `${Math.round(q.bitrate / 1000)} kbps` : `#${q.id + 1}`);
  // Streams often carry two levels of one height (DASH ladders do): the bitrate tells them apart
  const nameOf = (q: PlayerQuality | undefined) => {
    const text = qualityLabel(q);
    const twin = !!q?.bitrate && qualities.some((o) => o !== q && qualityLabel(o) === text);
    return twin && q?.bitrate ? `${text} · ${Math.round(q.bitrate / 1000)} kbps` : text;
  };
  const byHeight = () =>
    [...qualities].sort((a, b) => (b.height ?? b.bitrate ?? 0) - (a.height ?? a.bitrate ?? 0) || (b.bitrate ?? 0) - (a.bitrate ?? 0));
  const qualityList = el('div', { className: `${P}-ui-player__menu` });
  qualityList.setAttribute('role', 'menu');
  let qualityMenu: PopoverHandle | null = null;
  function drawQualities(): void {
    qualityBtn.hidden = qualities.length < 2;
    const playing = qualities.find((q) => q.id === qualityPlaying);
    qualityBtn.textContent = qualityPicked < 0 && !fileQualities ? (playing?.height ? `${L('auto')} · ${qualityLabel(playing)}` : L('auto')) : qualityLabel(qualities.find((q) => q.id === qualityPicked));
    if (qualities.length < 2) return;
    const entry = (text: string, id: number) => {
      const checked = id === qualityPicked;
      const item = el('button', { type: 'button', className: `${P}-ui-player__menu-item`, textContent: text }, [checked ? playerIcon('check', `${P}-ui-player__menu-check`) : null]);
      item.setAttribute('role', 'menuitemradio');
      item.setAttribute('aria-checked', String(checked));
      item.addEventListener('click', () => {
        handle.setQuality(id);
        qualityMenu?.close();
      });
      return item;
    };
    qualityList.replaceChildren(...(fileQualities ? [] : [entry(L('auto'), -1)]), ...byHeight().map((q) => entry(nameOf(q), q.id)));
    qualityMenu ??= popover({
      trigger: qualityBtn,
      side: 'top',
      ariaLabel: L('quality'),
      className: `${P}-ui-player__popover`,
      content: () => [qualityList],
      onOpenChange: () => bumpIdle(),
    });
  }
  // For files: the remembered height, else the largest that fits the screen, else the smallest
  function pickFileQuality(list: PlayerFileQuality[]): number {
    const want = preferredHeight();
    const exact = list.findIndex((q) => q.height === want);
    if (want && exact >= 0) return exact;
    const screenPx = (typeof screen !== 'undefined' ? screen.height : 1080) * (window.devicePixelRatio || 1);
    let best = -1;
    list.forEach((q, i) => {
      const h = q.height ?? 0;
      if (h <= screenPx && (best < 0 || h > (list[best]?.height ?? 0))) best = i;
    });
    if (best >= 0) return best;
    let low = 0;
    list.forEach((q, i) => {
      if ((q.height ?? 0) < (list[low]?.height ?? 0)) low = i;
    });
    return low;
  }
  function setFile(src: string, type: string | undefined): void {
    video.querySelectorAll('source').forEach((s) => s.remove());
    video.removeAttribute('src');
    if (type) {
      // With a <source> child the failure is reported on it, not on the video
      const child = el('source', { src, type });
      child.addEventListener('error', showError);
      video.prepend(child);
    } else video.src = src;
  }
  function stopEngine(): void {
    engineSession?.destroy();
    engineSession = null;
  }

  // ---- loading a source ----
  let restoreAt = 0;
  let lastSaved = 0;
  const posKey = () => playerKey(`pos.${playlist[index]?.src ?? ''}`, prefix);
  function load(autoplay: boolean): void {
    const source = playlist[index];
    stopEngine();
    video.pause();
    video.replaceChildren();
    video.removeAttribute('src');
    started = false;
    qualities = [];
    qualityPicked = -1;
    qualityPlaying = -1;
    fileQualities = false;
    resumeAt = -1;
    if (!source) {
      video.load();
      drawQualities();
      syncAll();
      return;
    }
    if (source.poster) video.poster = source.poster;
    else video.removeAttribute('poster');
    const engine = options.engines?.find((e) => {
      try {
        return e.canPlay(source, video);
      } catch {
        return false;
      }
    });
    if (engine) {
      // The engine owns the media (MediaSource); the player still draws everything
      try {
        engineSession = engine.attach(video, source, {
          qualities: (list, current) => {
            if (destroyed || playlist[index] !== source) return;
            qualities = list;
            qualityPlaying = current;
            const want = preferredHeight();
            const match = want ? list.find((q) => q.height === want) : undefined;
            if (match) {
              qualityPicked = match.id;
              engineSession?.setQuality?.(match.id);
            }
            drawQualities();
          },
          switched: (id) => {
            if (destroyed || playlist[index] !== source) return;
            qualityPlaying = id;
            drawQualities();
          },
          fail: () => {
            if (!destroyed && playlist[index] === source) showError();
          },
        });
      } catch {
        engineSession = null;
        showError();
      }
    } else if (source.qualities?.length) {
      fileQualities = true;
      qualities = source.qualities.map((q, id) => ({ id, height: q.height, label: q.label }));
      qualityPicked = qualityPlaying = pickFileQuality(source.qualities);
      const file = source.qualities[qualityPicked] ?? source;
      setFile(file.src, file.type ?? source.type);
    } else setFile(source.src, source.type);
    drawQualities();
    for (const t of source.tracks ?? []) {
      const track = el('track', { src: t.src, kind: t.kind ?? 'subtitles', default: !!t.default });
      if (t.srclang) track.srclang = t.srclang;
      if (t.label) track.label = t.label;
      video.append(track);
    }
    applyCaptions();
    box.setAttribute('aria-label', source.title || L('player'));
    restoreAt = 0;
    if (prefs.rememberPosition && store) {
      const at = Number(store.get(posKey()));
      if (Number.isFinite(at) && at > 5) restoreAt = at;
    }
    if (!engineSession) video.load();
    // A new source resets the rate in some browsers
    video.playbackRate = prefs.rate;
    video.loop = prefs.loop;
    if (autoplay) void handle.play();
    drawList();
    syncCast();
    syncAll();
  }

  function syncAll(): void {
    syncPlay();
    syncVolume();
    syncTime();
    syncToggles();
  }

  on('play', () => {
    started = true;
    lastUsed = video;
    if (options.autopause !== false) for (const other of livePlayers) if (other !== video && !other.paused) other.pause();
    claimMediaSession();
    setPlaybackState('playing');
    syncPlay();
  });
  on('ratechange', () => updatePositionState());
  on('seeked', () => updatePositionState());

  // ---- system media controls (lock screen, headset keys, the browser's media hub) ----
  const mediaSession = options.mediaSession !== false && typeof navigator !== 'undefined' ? navigator.mediaSession : undefined;
  const sessionActions: Array<[MediaSessionAction, MediaSessionActionHandler]> = [
    ['play', () => void handle.play()],
    ['pause', () => video.pause()],
    ['seekbackward', (d) => handle.seekBy(-(d.seekOffset || prefs.seekStep))],
    ['seekforward', (d) => handle.seekBy(d.seekOffset || prefs.seekStep)],
    ['seekto', (d) => d.seekTime != null && handle.seek(d.seekTime)],
    ['previoustrack', () => index > 0 && handle.select(index - 1)],
    ['nexttrack', () => index < playlist.length - 1 && handle.select(index + 1)],
  ];
  function claimMediaSession(): void {
    if (!mediaSession) return;
    sessionOwner = video;
    const source = playlist[index];
    try {
      if (typeof MediaMetadata === 'function' && source) {
        mediaSession.metadata = new MediaMetadata({ title: titleOf(source, index), artwork: source.poster ? [{ src: source.poster }] : [] });
      }
    } catch {
      // metadata refused
    }
    for (const [action, fn] of sessionActions) {
      const enabled = (action !== 'previoustrack' || index > 0) && (action !== 'nexttrack' || index < playlist.length - 1);
      try {
        mediaSession.setActionHandler(action, enabled ? fn : null);
      } catch {
        // an action this browser does not know
      }
    }
    updatePositionState();
  }
  // The lock screen's play/pause button follows this, not the media element
  function setPlaybackState(state: MediaSessionPlaybackState): void {
    if (!mediaSession || sessionOwner !== video) return;
    try {
      mediaSession.playbackState = state;
    } catch {
      // read-only in an old browser
    }
  }
  function updatePositionState(): void {
    if (!mediaSession || sessionOwner !== video) return;
    const range = seekWindow(video);
    try {
      if (range && range.start === 0) mediaSession.setPositionState?.({ duration: range.end, position: Math.min(video.currentTime, range.end), playbackRate: video.playbackRate || 1 });
    } catch {
      // a position the browser rejects
    }
  }
  cleanup.push(() => {
    if (!mediaSession || sessionOwner !== video) return;
    sessionOwner = null;
    for (const [action] of sessionActions) {
      try {
        mediaSession.setActionHandler(action, null);
      } catch {
        // unknown action
      }
    }
    try {
      mediaSession.metadata = null;
      mediaSession.playbackState = 'none';
    } catch {
      // ignore
    }
  });

  // ---- a source that cannot be played ----
  const showError = () => {
    const source = playlist[index];
    if (!source) return;
    errorText.textContent = L('error');
    errorLink.textContent = L('openFile');
    errorLink.href = source.src;
    errorBox.hidden = false;
    captionBox.hidden = true;
    shownCaptions = '';
    box.classList.add(`${P}-ui-player--error`);
    box.classList.remove(`${P}-ui-player--waiting`);
  };
  const hideError = () => {
    errorBox.hidden = true;
    box.classList.remove(`${P}-ui-player--error`);
  };
  on('error', showError);
  on('loadstart', hideError);

  // ---- casting (Remote Playback API) ----
  // The button shows only while a device is around. Safari's Remote Playback is AirPlay, which has its own
  // button; a stream played through an engine (MediaSource) cannot be handed to a device by URL.
  const hasAirPlay = typeof (window as Window & { WebKitPlaybackTargetAvailabilityEvent?: unknown }).WebKitPlaybackTargetAvailabilityEvent === 'function';
  let castAvailable = false;
  const syncCast = () => {
    castBtn.hidden = !castAvailable || !!engineSession;
    const state = video.remote?.state;
    castBtn.dataset['state'] = state === 'connected' || state === 'connecting' ? 'on' : 'off';
    castBtn.setAttribute('aria-pressed', String(state === 'connected'));
  };
  const remote = video.remote;
  if (remote && !hasAirPlay && typeof remote.watchAvailability === 'function') {
    let watchId: number | null = null;
    // Some engines return nothing or throw instead of a promise: wrap every call
    const cancel = (id: number) => void Promise.resolve().then(() => remote.cancelWatchAvailability(id)).catch(() => undefined);
    Promise.resolve()
      .then(() =>
        remote.watchAvailability((available) => {
          castAvailable = available;
          syncCast();
        })
      )
      .then(
        (id) => {
          if (typeof id !== 'number') return;
          if (destroyed) cancel(id);
          else watchId = id;
        },
        () => undefined // not offered here (desktop without devices, or remote playback disabled)
      );
    for (const type of ['connecting', 'connect', 'disconnect'] as const) remote.addEventListener(type, syncCast);
    cleanup.push(() => {
      for (const type of ['connecting', 'connect', 'disconnect'] as const) remote.removeEventListener(type, syncCast);
      if (watchId !== null) cancel(watchId);
    });
  }

  // ---- AirPlay (Safari) ----
  if (hasAirPlay) {
    const onTargets = (e: Event) => {
      airplayBtn.hidden = (e as Event & { availability?: string }).availability !== 'available';
    };
    video.addEventListener('webkitplaybacktargetavailabilitychanged', onTargets);
    cleanup.push(() => video.removeEventListener('webkitplaybacktargetavailabilitychanged', onTargets));
  }
  on('pause', () => {
    setPlaybackState('paused');
    syncPlay();
    savePosition(true);
  });
  on('playing', () => setPlaybackState('playing'));
  on('timeupdate', () => {
    if (!dragging) syncTime();
    savePosition(false);
  });
  on('progress', syncTime);
  on('durationchange', () => {
    syncTime();
    updatePositionState();
  });
  // A WebM written by MediaRecorder carries no duration (Infinity) until the browser has read to its end:
  // jump far ahead once so it finds out, then come back. Chromium reports its seekable range as [0, Infinity];
  // a live stream has a finite seekable range and is left alone.
  let probing = false;
  const unknownLength = () => {
    const ranges = video.seekable;
    return video.duration === Infinity && (!ranges?.length || !Number.isFinite(ranges.end(ranges.length - 1)));
  };
  on('durationchange', () => {
    if (!probing || !Number.isFinite(video.duration)) return;
    probing = false;
    video.currentTime = (resumeAt >= 0 ? resumeAt : restoreAt) || 0;
    resumeAt = -1;
    syncTime();
  });
  on('loadedmetadata', () => {
    if (unknownLength()) {
      probing = true;
      try {
        video.currentTime = 1e101;
      } catch {
        probing = false;
      }
    }
    if (video.videoWidth && video.videoHeight) box.style.setProperty('aspect-ratio', `${video.videoWidth} / ${video.videoHeight}`);
    if (resumeAt >= 0) {
      // Back from a quality switch: same time, same play state
      if (!probing) {
        seekTo(video, resumeAt);
        resumeAt = -1;
      }
      if (resumePlaying) void handle.play();
    } else if (restoreAt && seekWindow(video) && restoreAt < (seekWindow(video)?.end ?? 0) - 5) seekTo(video, restoreAt);
    video.playbackRate = prefs.rate;
    applyCaptions();
    syncAll();
  });
  on('volumechange', syncVolume);
  on('ratechange', syncToggles);
  on('waiting', () => box.classList.add(`${P}-ui-player--waiting`));
  on('playing', () => box.classList.remove(`${P}-ui-player--waiting`));
  on('canplay', () => box.classList.remove(`${P}-ui-player--waiting`));
  on('ended', () => {
    // A video watched to the end starts from the beginning next time
    if (prefs.rememberPosition) {
      try {
        store?.set(posKey(), 0);
      } catch {
        // not remembered
      }
    }
    options.onEnded?.(handle);
    if (!video.loop && options.advance !== false && index < playlist.length - 1) handle.select(index + 1);
  });

  function savePosition(force: boolean): void {
    if (!prefs.rememberPosition || !store || !started) return;
    const now = Date.now();
    if (!force && now - lastSaved < 5000) return;
    lastSaved = now;
    try {
      store.set(posKey(), Math.floor(video.currentTime));
    } catch {
      // not remembered
    }
  }

  // ---- fullscreen ----
  // Where the Fullscreen API is missing (iPhone), the player fills the window itself
  let windowFull = false;
  const hasFullscreenApi = () => !!(box.requestFullscreen || (box as HTMLElement & { webkitRequestFullscreen?: unknown }).webkitRequestFullscreen);
  function isFullscreen(): boolean {
    if (windowFull) return true;
    const fs = fullscreenElement();
    return !!fs && (fs === box || fs.contains(box));
  }
  const onWindowKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && windowFull) {
      e.preventDefault();
      setWindowFull(false);
    }
  };
  function setWindowFull(on: boolean): void {
    if (on === windowFull) return;
    windowFull = on;
    box.classList.toggle(`${P}-ui-player--window-full`, on);
    lockPageScroll(on);
    if (on) document.addEventListener('keydown', onWindowKey, true);
    else document.removeEventListener('keydown', onWindowKey, true);
    seekWidthPx = -1;
    shownShare = -1;
    syncToggles();
    syncTime();
  }
  cleanup.push(() => setWindowFull(false));
  // A landscape video turns the phone sideways in fullscreen (where the browser allows it)
  const orientation = (screen as Screen & { orientation?: ScreenOrientation & { lock?: (o: string) => Promise<void> } }).orientation;
  let lockedOrientation = false;
  const onFullscreen = () => {
    const fs = isFullscreen();
    if (fs && !lockedOrientation && orientation?.lock && video.videoWidth > video.videoHeight && matchMedia('(pointer: coarse)').matches) {
      orientation.lock('landscape').then(() => (lockedOrientation = true), () => undefined);
    } else if (!fs && lockedOrientation) {
      lockedOrientation = false;
      try {
        orientation?.unlock();
      } catch {
        // not locked
      }
    }
    seekWidthPx = -1;
    shownShare = -1;
    syncToggles();
  };
  document.addEventListener('fullscreenchange', onFullscreen);
  document.addEventListener('webkitfullscreenchange', onFullscreen);
  cleanup.push(() => {
    document.removeEventListener('fullscreenchange', onFullscreen);
    document.removeEventListener('webkitfullscreenchange', onFullscreen);
  });

  // ---- keyboard ----
  const onKey = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || typing(event)) return;
    const inside = event.composedPath().includes(box);
    if (options.keyboard !== 'global' && !inside) return;
    const key = event.key;
    // Global keys from outside the player: the player used last, else the first one still on the page.
    // Arrows, Home and End stay the page's there (scrolling, its gallery, next post) unless globalKeys: 'all'.
    if (!inside) {
      if (options.globalKeys !== 'all' && PAGE_KEYS.has(key)) return;
      const owner = lastUsed && livePlayers.has(lastUsed) && lastUsed.isConnected ? lastUsed : [...livePlayers].find((v) => v.isConnected);
      if (owner !== video) return;
    }
    const step = prefs.seekStep;
    let handled = true;
    if (key === ' ' || key === 'k' || key === 'K') {
      // Space on a focused button presses it; elsewhere it plays
      const first = event.composedPath()[0] as Element | undefined;
      if (key === ' ' && first?.nodeType === 1 && first.closest('button')) handled = false;
      else handle.togglePlay();
    } else if (key === 'ArrowLeft' || key === 'j' || key === 'J') handle.seekBy(-step);
    else if (key === 'ArrowRight') handle.seekBy(step);
    else if (key === 'ArrowUp') handle.setVolume(Math.min(1, (video.muted ? 0 : video.volume) + 0.05));
    else if (key === 'ArrowDown') handle.setVolume(Math.max(0, (video.muted ? 0 : video.volume) - 0.05));
    else if (key === 'm' || key === 'M') handle.setMuted(!video.muted);
    else if (key === 'f' || key === 'F') handle.toggleFullscreen();
    else if (key === 'l' || key === 'L') handle.setLoop(!video.loop);
    else if (key === 'c' || key === 'C') handle.setCaptions(!captionsOn);
    else if (key === '>' || key === '<') {
      const i = rates.indexOf(video.playbackRate);
      const next = rates[Math.min(rates.length - 1, Math.max(0, (i < 0 ? rates.indexOf(1) : i) + (key === '>' ? 1 : -1)))];
      if (next) handle.setRate(next);
    } else if (/^[0-9]$/.test(key)) {
      const range = seekWindow(video);
      if (range) seekTo(video, range.start + (Number(key) / 10) * (range.end - range.start));
    } else if (key === 'Home') handle.seek(0);
    else if (key === 'End') {
      const range = seekWindow(video);
      if (range) seekTo(video, range.end);
    } else handled = false;
    if (!handled) return;
    event.preventDefault();
    event.stopPropagation();
    bumpIdle();
  };
  if (options.keyboard !== false) {
    // Keys pressed in the player are taken on the box, before the page's own document listeners see them
    // (a site that opens the next post on ArrowRight). Global mode adds a window listener for the rest.
    box.addEventListener('keydown', onKey);
    cleanup.push(() => box.removeEventListener('keydown', onKey));
    if (options.keyboard === 'global') {
      const onPageKey = (event: KeyboardEvent) => {
        if (!event.composedPath().includes(box)) onKey(event);
      };
      window.addEventListener('keydown', onPageKey);
      cleanup.push(() => window.removeEventListener('keydown', onPageKey));
    }
  }

  // ---- gestures ----
  if (prefs.gestures) {
    cleanup.push(
      playerGestures(
        box,
        {
          media: () => video,
          togglePlay: () => handle.togglePlay(),
          showControls: (show) => showControls(show),
          controlsHidden,
          toggleFullscreen: () => handle.toggleFullscreen(),
          isFullscreen,
          seekBy: (s) => handle.seekBy(s),
          setVolume: (v) => handle.setVolume(v),
        },
        { ...options.gestures, seekStep: prefs.seekStep, ignore: options.gestures?.ignore ?? `.${P}-ui-player__controls, .${P}-ui-player__big, [data-${P}-gesture-ignore]` }
      )
    );
  } else {
    // Without gestures a click on the picture plays and pauses, a double click goes fullscreen
    video.addEventListener('click', () => handle.togglePlay());
    video.addEventListener('dblclick', () => handle.toggleFullscreen());
  }

  const handle: VideoPlayerHandle = {
    element,
    box,
    video,
    async play() {
      try {
        await video.play();
      } catch {
        // Autoplay with sound refused: try muted, as browsers allow that
        if (!video.muted) {
          video.muted = true;
          try {
            await video.play();
          } catch {
            // left paused
          }
        }
      }
    },
    pause: () => video.pause(),
    togglePlay() {
      if (video.paused || video.ended) void handle.play();
      else video.pause();
    },
    seek: (t) => seekTo(video, t),
    seekBy: (s) => seekMediaBy(video, s),
    select(i) {
      if (!playlist.length) return;
      index = Math.min(Math.max(0, i), playlist.length - 1);
      const wasPlaying = started && !video.paused;
      load(wasPlaying || prefs.autoplay || started);
      const source = playlist[index];
      if (source) options.onSelect?.(index, source, handle);
    },
    setSource(source) {
      playlist = [asSource(source)];
      index = 0;
      load(prefs.autoplay);
    },
    setPlaylist(next, at = 0) {
      playlist = next.map(asSource);
      index = Math.min(Math.max(0, at), Math.max(0, playlist.length - 1));
      load(prefs.autoplay);
    },
    index: () => index,
    setVolume(v) {
      const value = clamp01(v);
      video.volume = value;
      video.muted = value === 0;
      prefs.volume = value;
      prefs.muted = value === 0;
      writePlayerPref(store, 'volume', value, prefix);
      writePlayerPref(store, 'muted', prefs.muted, prefix);
    },
    setMuted(muted) {
      video.muted = muted;
      if (!muted && video.volume === 0) video.volume = prefs.volume || 0.5;
      prefs.muted = muted;
      writePlayerPref(store, 'muted', muted, prefix);
    },
    setRate(rate) {
      video.playbackRate = rate;
      prefs.rate = rate;
      writePlayerPref(store, 'rate', rate, prefix);
      syncToggles();
    },
    setLoop(loop) {
      video.loop = loop;
      prefs.loop = loop;
      writePlayerPref(store, 'loop', loop, prefix);
      syncToggles();
    },
    setCaptions(value) {
      captionsOn = value;
      prefs.captions = value;
      writePlayerPref(store, 'captions', value, prefix);
      applyCaptions();
    },
    setQuality(id) {
      const q = qualities.find((x) => x.id === id);
      if (id >= 0 && !q) return;
      if (id < 0 && fileQualities) return;
      qualityPicked = id;
      // Auto is a choice too: 0 forgets the height, so the next stream starts in auto
      if (q?.height || id < 0) {
        try {
          store?.set(heightKey, q?.height ?? 0);
        } catch {
          // not remembered
        }
      }
      if (engineSession) {
        engineSession.setQuality?.(id);
        if (id >= 0) qualityPlaying = id;
      } else if (fileQualities) {
        const file = playlist[index]?.qualities?.[id];
        if (file && id !== qualityPlaying) {
          // Same video in another size: carry the time and the play state over
          resumeAt = video.currentTime || 0;
          resumePlaying = !video.paused;
          qualityPlaying = id;
          setFile(file.src, file.type ?? playlist[index]?.type);
          video.load();
          video.playbackRate = prefs.rate;
        }
      }
      drawQualities();
    },
    qualities: () => ({ list: qualities.map((q) => ({ ...q })), picked: qualityPicked, playing: qualityPlaying }),
    toggleFullscreen() {
      if (windowFull || (!hasFullscreenApi() && !options.nativeFullscreen)) setWindowFull(!windowFull);
      else toggleFullscreen(box, video);
    },
    togglePip() {
      const doc = document as Document & { pictureInPictureElement?: Element | null; exitPictureInPicture?: () => Promise<void> };
      const v = video as HTMLVideoElement & { requestPictureInPicture?: () => Promise<unknown> };
      if (doc.pictureInPictureElement) void doc.exitPictureInPicture?.().catch(() => undefined);
      else void v.requestPictureInPicture?.().catch(() => undefined);
    },
    showControls,
    prefs: () => ({ ...prefs }),
    relabel() {
      volume.setAttribute('aria-label', L('volume'));
      seek.setAttribute('aria-label', L('seek'));
      big.setAttribute('aria-label', L('play'));
      speedBtn.setAttribute('aria-label', L('speed'));
      setTooltip(speedBtn, L('speed'));
      setIcon(loopBtn, 'repeat', L('loop'));
      setIcon(ccBtn, 'captions', L('captions'));
      setIcon(pipBtn, 'picture-in-picture-2', L('pip'));
      setIcon(airplayBtn, 'airplay', L('airplay'));
      setIcon(listBtn, 'list-video', L('playlist'));
      time.title = L('remaining');
      if (captionMenu) captionList.replaceChildren(...captionItems());
      if (!errorBox.hidden) showError();
      speedShown = NaN;
      syncAll();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      savePosition(true);
      clearTimeout(idleTimer);
      speedMenu?.close();
      captionMenu?.close();
      qualityMenu?.close();
      stopEngine();
      cleanup.forEach((fn) => fn());
      video.pause();
      video.removeAttribute('src');
      video.replaceChildren();
      try {
        video.load();
      } catch {
        // already gone
      }
    },
  };

  // The right-hand group, with the project's buttons first
  right.append(
    ...(options.actions?.(handle) ?? []).filter((c): c is Node | string => c != null && c !== false),
    ...([
      wanted.has('captions') ? ccBtn : null,
      wanted.has('speed') ? speedBtn : null,
      wanted.has('quality') ? qualityBtn : null,
      wanted.has('loop') ? loopBtn : null,
      wanted.has('playlist') ? listBtn : null,
      wanted.has('cast') ? castBtn : null,
      wanted.has('airplay') ? airplayBtn : null,
      wanted.has('pip') ? pipBtn : null,
      wanted.has('fullscreen') ? fsBtn : null,
    ].filter(Boolean) as HTMLElement[])
  );

  video.volume = prefs.volume;
  video.muted = prefs.muted;
  livePlayers.add(video);
  cleanup.push(() => {
    livePlayers.delete(video);
    if (lastUsed === video) lastUsed = null;
  });
  load(prefs.autoplay);
  return handle;
}
