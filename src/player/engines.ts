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
 * HLS through hls.js where the browser lacks it (everything but Safari):
 * `videoPlayer({ engines: [hlsEngine(Hls)] })` with `import Hls from 'hls.js'`.
 * Network and media errors are retried once before the error screen.
 */
export function hlsEngine(Hls: HlsLike, config: Record<string, unknown> = {}): PlayerEngine {
  return {
    name: 'hls.js',
    canPlay: (source, video) => isHls(source) && !playsNatively(video, 'application/vnd.apple.mpegurl') && Hls.isSupported(),
    attach(video, source, context) {
      const hls = new Hls(config);
      let retried = false;
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        context.qualities(
          hls.levels.map((level, id) => ({ id, height: level.height, bitrate: level.bitrate, label: level.name })),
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

/** The part of dash.js the adapter uses (4.x; 5.x through its compatible calls). */
export interface DashLike {
  MediaPlayer: {
    (): { create(): DashPlayerLike };
    events: { STREAM_INITIALIZED: string; QUALITY_CHANGE_RENDERED: string; ERROR: string };
  };
}
export interface DashPlayerLike {
  initialize(view: HTMLMediaElement, url: string, autoPlay: boolean): void;
  on(event: string, listener: (e: Record<string, unknown>) => void): void;
  updateSettings(settings: Record<string, unknown>): void;
  reset(): void;
  getBitrateInfoListFor?(type: 'video'): Array<{ qualityIndex: number; height?: number; bitrate?: number }>;
  setQualityFor?(type: 'video', index: number, forceReplace?: boolean): void;
  getRepresentationsByType?(type: 'video'): Array<{ index?: number; absoluteIndex?: number; height?: number; bandwidth?: number }>;
  setRepresentationForTypeByIndex?(type: 'video', index: number, forceReplace?: boolean): void;
}

/** DASH through dash.js: `videoPlayer({ engines: [dashEngine(dashjs)] })` with `import * as dashjs from 'dashjs'`. */
export function dashEngine(dashjs: DashLike, settings: Record<string, unknown> = {}): PlayerEngine {
  const auto = (on: boolean) => ({ streaming: { abr: { autoSwitchBitrate: { video: on } } } });
  return {
    name: 'dash.js',
    canPlay: (source, video) => isDash(source) && !playsNatively(video, 'application/dash+xml') && typeof MediaSource === 'function',
    attach(video, source, context) {
      const events = dashjs.MediaPlayer.events;
      const player = dashjs.MediaPlayer().create();
      player.updateSettings(settings);
      player.on(events.STREAM_INITIALIZED, () => {
        const v4 = player.getBitrateInfoListFor?.('video');
        const v5 = v4 ? undefined : player.getRepresentationsByType?.('video');
        const list = v4
          ? v4.map((q) => ({ id: q.qualityIndex, height: q.height, bitrate: q.bitrate }))
          : (v5 ?? []).map((r, i) => ({ id: r.absoluteIndex ?? r.index ?? i, height: r.height, bitrate: r.bandwidth }));
        context.qualities(list, -1);
      });
      player.on(events.QUALITY_CHANGE_RENDERED, (e) => {
        if (e['mediaType'] === 'video' && typeof e['newQuality'] === 'number') context.switched(e['newQuality']);
      });
      player.on(events.ERROR, (e) => context.fail(e));
      player.initialize(video, source.src, false);
      return {
        setQuality(id) {
          if (id < 0) return player.updateSettings(auto(true));
          player.updateSettings(auto(false));
          if (player.setQualityFor) player.setQualityFor('video', id, true);
          else player.setRepresentationForTypeByIndex?.('video', id, true);
        },
        destroy: () => player.reset(),
      };
    },
  };
}
