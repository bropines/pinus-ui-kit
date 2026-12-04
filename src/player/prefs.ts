// The player's remembered settings and the labels it draws. Storage belongs to the project
// (GM storage, localStorage, chrome.storage preloaded into memory): the kit only calls get and set.

import { text, type Label } from '../core/config';

/** Synchronous key-value storage. For an async store, load it into memory first and write through. */
export interface PlayerStore {
  get(key: string): unknown;
  set(key: string, value: unknown): void;
}

export interface PlayerPrefs {
  /** 0..1 */
  volume: number;
  muted: boolean;
  /** Playback speed. */
  rate: number;
  loop: boolean;
  autoplay: boolean;
  /** Seconds per arrow key and double tap. */
  seekStep: number;
  /** Taps, double taps and (in fullscreen) swipes on the video. */
  gestures: boolean;
  /** Resume each video where it was left. */
  rememberPosition: boolean;
  /** Captions on when a video has them. */
  captions: boolean;
}

export const PLAYER_DEFAULTS: Readonly<PlayerPrefs> = {
  volume: 1,
  muted: false,
  rate: 1,
  loop: false,
  autoplay: false,
  seekStep: 10,
  gestures: true,
  rememberPosition: false,
  captions: false,
};

/** Storage keys: `<prefix>player.<name>`; positions are `<prefix>player.pos.<src>`. */
export const playerKey = (name: string, prefix = ''): string => `${prefix}player.${name}`;

const sameType = (value: unknown, fallback: unknown): boolean => typeof value === typeof fallback && (typeof value !== 'number' || Number.isFinite(value));

/** The stored prefs over the defaults (and the project's own defaults); wrong types are ignored. */
export function readPlayerPrefs(store: PlayerStore | null | undefined, defaults: Partial<PlayerPrefs> = {}, prefix = ''): PlayerPrefs {
  const base = { ...PLAYER_DEFAULTS, ...defaults } as PlayerPrefs;
  if (!store) return base;
  const out = { ...base } as Record<keyof PlayerPrefs, unknown>;
  for (const name of Object.keys(base) as Array<keyof PlayerPrefs>) {
    let value: unknown;
    try {
      value = store.get(playerKey(name, prefix));
    } catch {
      value = undefined;
    }
    if (value !== undefined && value !== null && sameType(value, base[name])) out[name] = value;
  }
  return out as unknown as PlayerPrefs;
}

export function writePlayerPref<K extends keyof PlayerPrefs>(store: PlayerStore | null | undefined, name: K, value: PlayerPrefs[K], prefix = ''): void {
  try {
    store?.set(playerKey(name, prefix), value);
  } catch {
    // a full or read-only store: the setting just is not remembered
  }
}

export interface PlayerLabels {
  play: Label;
  pause: Label;
  mute: Label;
  unmute: Label;
  volume: Label;
  seek: Label;
  speed: Label;
  /** The 1x entry of the speed menu. */
  normal: Label;
  loop: Label;
  captions: Label;
  pip: Label;
  fullscreen: Label;
  exitFullscreen: Label;
  playlist: Label;
  /** The player's accessible name when the video has no title. */
  player: Label;
  /** Captions menu entry that turns them off (when a video has several tracks). */
  captionsOff: Label;
  airplay: Label;
  /** Cast to a TV (Chromecast and others, through the browser). */
  cast: Label;
  quality: Label;
  /** The quality menu's automatic entry. */
  auto: Label;
  /** Clicking the time switches between elapsed and remaining. */
  remaining: Label;
  /** Shown over the video when it cannot be played. */
  error: Label;
  /** The link under the error, to the file itself. */
  openFile: Label;
  /** Settings rows (playerSettings). */
  defaultSpeed: Label;
  defaultVolume: Label;
  autoplay: Label;
  gestures: Label;
  gesturesHint: Label;
  seekStep: Label;
  rememberPosition: Label;
  seconds: Label;
}

export const PLAYER_LABELS: Readonly<PlayerLabels> = {
  play: 'Play (k)',
  pause: 'Pause (k)',
  mute: 'Mute (m)',
  unmute: 'Unmute (m)',
  volume: 'Volume',
  seek: 'Seek',
  speed: 'Speed',
  normal: 'Normal',
  loop: 'Loop (l)',
  captions: 'Captions (c)',
  pip: 'Picture in picture',
  fullscreen: 'Fullscreen (f)',
  exitFullscreen: 'Exit fullscreen (f)',
  playlist: 'Playlist',
  player: 'Video player',
  captionsOff: 'Off',
  airplay: 'AirPlay',
  cast: 'Cast',
  quality: 'Quality',
  auto: 'Auto',
  remaining: 'Show remaining time',
  error: 'This video cannot be played here.',
  openFile: 'Open the file',
  defaultSpeed: 'Default speed',
  defaultVolume: 'Default volume',
  autoplay: 'Play automatically',
  gestures: 'Tap and swipe gestures',
  gesturesHint: 'Tap the middle to play, double tap the sides to seek; in fullscreen swipe up and down for volume and brightness.',
  seekStep: 'Seek step',
  rememberPosition: 'Resume where you left off',
  seconds: 's',
};

export type LabelOf = (key: keyof PlayerLabels) => string;

export const labelReader = (labels: Partial<PlayerLabels> | undefined): LabelOf => (key) => text(labels?.[key] ?? PLAYER_LABELS[key]);
