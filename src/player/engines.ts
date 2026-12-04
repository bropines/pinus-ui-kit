// Streaming engines for the player. The kit has no dependencies, so it never imports hls.js, dash.js
// or shaka: the project passes the library it bundled (or loaded) to an adapter here, and the player
// uses whatever engine says it can play the source. Plain files need no engine.

import type { PlayerSource } from './player';

/** A quality the viewer can pick. `id` is the engine's own level id; -1 is "auto". */
export interface PlayerQuality {
  id: number;
  /** Shown in the menu, e.g. "1080p"; the player builds one from height or bitrate when missing. */
  label?: string | undefined;
  height?: number | undefined;
  /** Bits per second. */
  bitrate?: number | undefined;
}

/** What the player gives an engine while it plays a source. */
export interface PlayerEngineContext {
  /** Report the qualities (after the manifest is read) and the id in use (-1: auto). */
  qualities: (list: PlayerQuality[], current: number) => void;
  /** Report a quality switch the engine made by itself (auto mode). */
  switched: (id: number) => void;
  /** A fatal error: the player shows its error screen. */
  fail: (error?: unknown) => void;
}

export interface PlayerEngineSession {
  /** Pick a quality by id; -1 goes back to auto. */
  setQuality?: (id: number) => void;
  /** Detach from the video and free everything. */
  destroy: () => void;
}

export interface PlayerEngine {
  /** Short name, for debugging. */
  name: string;
  /** Whether this engine should play the source. Native playback wins when the browser can play it. */
  canPlay: (source: PlayerSource, video: HTMLVideoElement) => boolean;
  /** Start playing the source on the video. */
  attach: (video: HTMLVideoElement, source: PlayerSource, context: PlayerEngineContext) => PlayerEngineSession;
}

const lower = (s: string) => s.toLowerCase();
const pathOf = (src: string) => lower(src.split(/[?#]/)[0] ?? '');

/** An HLS source: type application/vnd.apple.mpegurl / x-mpegurl, or a .m3u8 URL. */
export const isHls = (source: PlayerSource): boolean =>
  /mpegurl/.test(lower(source.type ?? '')) || pathOf(source.src).endsWith('.m3u8');

/** A DASH source: type application/dash+xml, or a .mpd URL. */
export const isDash = (source: PlayerSource): boolean =>
  lower(source.type ?? '') === 'application/dash+xml' || pathOf(source.src).endsWith('.mpd');

/** The browser plays this type itself (Safari plays HLS natively). */
export function playsNatively(video: HTMLVideoElement, type: string): boolean {
  try {
    return video.canPlayType(type) !== '';
  } catch {
    return false;
  }
}

// ---- hls.js ----

/** The part of hls.js the adapter uses (any 1.x works). */
export interface HlsLike {
  isSupported(): boolean;
  Events: { MANIFEST_PARSED: string; LEVEL_SWITCHED: string; ERROR: string };
  new (config?: Record<string, unknown>): HlsInstanceLike;
}
export interface HlsInstanceLike {
  levels: Array<{ height?: number; bitrate?: number; name?: string }>;
  currentLevel: number;
  autoLevelEnabled?: boolean;
  loadSource(url: string): void;
  attachMedia(media: HTMLMediaElement): void;
  on(event: string, listener: (event: string, data: Record<string, unknown>) => void): void;
  recoverMediaError?(): void;
  startLoad?(): void;
  destroy(): void;
}

/**
 * Safari's own HLS: it keeps AirPlay, the lock screen and iPhone fullscreen, so it beats hls.js there.
 * Chrome (since 2025) plays HLS natively too, but without levels to pick, so hls.js beats it.
 */
const appleHls = (video: HTMLVideoElement): boolean =>
  typeof window !== 'undefined' &&
  typeof (window as Window & { WebKitPlaybackTargetAvailabilityEvent?: unknown }).WebKitPlaybackTargetAvailabilityEvent === 'function' &&
  playsNatively(video, 'application/vnd.apple.mpegurl');

/**
 * HLS through hls.js everywhere but Safari (which plays it natively, with AirPlay):
 * `videoPlayer({ engines: [hlsEngine(Hls)] })` with `import Hls from 'hls.js'`.
 * Network and media errors are retried once before the error screen.
 */
export function hlsEngine(Hls: HlsLike, config: Record<string, unknown> = {}): PlayerEngine {
  return {
    name: 'hls.js',
    canPlay: (source, video) => isHls(source) && !appleHls(video) && Hls.isSupported(),
    attach(video, source, context) {
      const hls = new Hls(config);
      let retried = false;
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        // The playlist's NAME is free text ("720", or "380" on a 288-line level): the height is the
        // truth when there is one, and the menu writes it as "288p" like the other engines
        context.qualities(
          hls.levels.map((level, id) => ({ id, height: level.height, bitrate: level.bitrate, label: level.height ? undefined : level.name })),
          -1
        );
      });
      hls.on(Hls.Events.LEVEL_SWITCHED, (_e, data) => {
        if (typeof data['level'] === 'number') context.switched(data['level']);
      });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (!data['fatal']) return;
        if (!retried) {
          retried = true;
          if (data['type'] === 'mediaError' && hls.recoverMediaError) return hls.recoverMediaError();
          if (data['type'] === 'networkError' && hls.startLoad) return hls.startLoad();
        }
        context.fail(data);
      });
      hls.loadSource(source.src);
      hls.attachMedia(video);
      return {
        setQuality: (id) => {
          hls.currentLevel = id;
        },
        destroy: () => hls.destroy(),
      };
    },
  };
}

// ---- dash.js ----

/** A video representation as dash.js 5 reports it. */
export interface DashRepresentationLike {
  /** Stable for the stream: the player's quality id. */
  absoluteIndex?: number;
  index?: number;
  id?: string;
  height?: number;
  bandwidth?: number;
}

/** The part of dash.js the adapter uses: 5.x (representations) and 4.x (bitrate infos). */
export interface DashLike {
  MediaPlayer: {
    (): { create(): DashPlayerLike };
    events: { STREAM_INITIALIZED: string; QUALITY_CHANGE_RENDERED: string; ERROR: string };
  };
}
export interface DashPlayerLike {
  initialize(view: HTMLMediaElement, url: string, autoPlay: boolean): void;
  // `unknown`: dash.js types every event payload apart (4.x has no catch-all overload), and an event
  // object has no index signature; the adapter reads the payload as a record
  on(event: string, listener: (e: unknown) => void): void;
  updateSettings(settings: Record<string, unknown>): void;
  reset(): void;
  // 4.x
  getBitrateInfoListFor?(type: 'video'): Array<{ qualityIndex: number; height?: number; bitrate?: number }>;
  setQualityFor?(type: 'video', index: number, forceReplace?: boolean): void;
  // 5.x
  getRepresentationsByType?(type: 'video'): DashRepresentationLike[];
  setRepresentationForTypeById?(type: 'video', id: string, forceReplace?: boolean): void;
  setRepresentationForTypeByIndex?(type: 'video', index: number, forceReplace?: boolean): void;
}

/** DASH through dash.js: `videoPlayer({ engines: [dashEngine(dashjs)] })` with `import * as dashjs from 'dashjs'`. */
export function dashEngine(dashjs: DashLike, settings: Record<string, unknown> = {}): PlayerEngine {
  const auto = (on: boolean) => ({ streaming: { abr: { autoSwitchBitrate: { video: on } } } });
  // 5.x: a representation's id for the player. absoluteIndex stays put while the list dash.js
  // returns can shrink (settings filter it), so it is not a position in that list.
  const repId = (r: DashRepresentationLike, i: number) => r.absoluteIndex ?? r.index ?? i;
  return {
    name: 'dash.js',
    canPlay: (source, video) => isDash(source) && !playsNatively(video, 'application/dash+xml') && typeof MediaSource === 'function',
    attach(video, source, context) {
      const events = dashjs.MediaPlayer.events;
      const player = dashjs.MediaPlayer().create();
      const v4 = typeof player.getBitrateInfoListFor === 'function';
      player.updateSettings(settings);
      player.on(events.STREAM_INITIALIZED, () => {
        const list = v4
          ? (player.getBitrateInfoListFor?.('video') ?? []).map((q) => ({ id: q.qualityIndex, height: q.height, bitrate: q.bitrate }))
          : (player.getRepresentationsByType?.('video') ?? []).map((r, i) => ({ id: repId(r, i), height: r.height, bitrate: r.bandwidth }));
        context.qualities(list, -1);
      });
      player.on(events.QUALITY_CHANGE_RENDERED, (event: unknown) => {
        const e = (event ?? {}) as Record<string, unknown>;
        if (e['mediaType'] !== 'video') return;
        // 4.x reports the index, 5.x the representation
        const rep = e['newRepresentation'] as DashRepresentationLike | null | undefined;
        if (typeof e['newQuality'] === 'number') context.switched(e['newQuality']);
        else if (rep && typeof rep === 'object') context.switched(repId(rep, -1));
      });
      player.on(events.ERROR, (e: unknown) => context.fail(e));
      player.initialize(video, source.src, false);
      return {
        setQuality(id) {
          if (id < 0) return player.updateSettings(auto(true));
          player.updateSettings(auto(false));
          if (v4) return player.setQualityFor?.('video', id, true);
          const reps = player.getRepresentationsByType?.('video') ?? [];
          const at = reps.findIndex((r, i) => repId(r, i) === id);
          const rep = reps[at];
          if (!rep) return;
          if (rep.id != null && player.setRepresentationForTypeById) player.setRepresentationForTypeById('video', rep.id, true);
          else player.setRepresentationForTypeByIndex?.('video', at, true);
        },
        destroy: () => player.reset(),
      };
    },
  };
}
