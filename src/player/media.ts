// Small, DOM-light helpers around an HTMLMediaElement, shared by the player and the standalone gestures.

/** The seekable window: [0, duration], or for a live stream with an infinite duration, its last seekable range. */
export function seekWindow(media: HTMLMediaElement): { start: number; end: number } | null {
  let start = 0;
  let end = media.duration;
  if (!Number.isFinite(end)) {
    const ranges = media.seekable;
    if (!ranges?.length) return null;
    start = ranges.start(ranges.length - 1);
    end = ranges.end(ranges.length - 1);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return { start, end };
}

/** Moves to `time`, kept inside the seekable window. A browser that refuses (no metadata yet) is ignored. */
export function seekTo(media: HTMLMediaElement, time: number): void {
  const range = seekWindow(media);
  if (!range || !Number.isFinite(time)) return;
  try {
    media.currentTime = Math.max(range.start, Math.min(range.end, time));
  } catch {
    // seeking before metadata is ready
  }
}

/** Moves by `seconds` (negative goes back). */
export function seekBy(media: HTMLMediaElement, seconds: number): void {
  if (Number.isFinite(media.currentTime)) seekTo(media, media.currentTime + seconds);
}

/** 75 → "1:15", 3725 → "1:02:05"; with `pad`, minutes are padded to match an hour-long duration. */
export function formatTime(seconds: number, pad = false): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const s = Math.floor(seconds % 60);
  const m = Math.floor((seconds / 60) % 60);
  const h = Math.floor(seconds / 3600);
  const mm = h || pad ? String(m).padStart(2, '0') : String(m);
  return `${h || pad ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}

/** How far ahead the media is buffered from the current time, as the end of the range holding it. */
export function bufferedEnd(media: HTMLMediaElement): number {
  const ranges = media.buffered;
  const now = media.currentTime;
  for (let i = 0; i < (ranges?.length ?? 0); i++) {
    if (ranges.start(i) <= now + 0.5 && ranges.end(i) >= now) return ranges.end(i);
  }
  return 0;
}

export type TapSide = -1 | 0 | 1;

/** Which third of a box a point is in: left (-1), middle (0) or right (1); the side zones take `share` each. */
export function sideOf(rect: { left: number; right: number; width: number }, x: number, share = 0.35): TapSide {
  if (x < rect.left + rect.width * share) return -1;
  if (x > rect.right - rect.width * share) return 1;
  return 0;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export { clamp01 };

/** Fullscreen with the prefixed fallbacks (Safari) and the iOS video-only one. */
export function fullscreenElement(): Element | null {
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

export function toggleFullscreen(container: HTMLElement, video?: HTMLVideoElement | null): void {
  const doc = document as Document & { webkitExitFullscreen?: () => void };
  if (fullscreenElement()) {
    if (document.exitFullscreen) void document.exitFullscreen().catch(() => undefined);
    else doc.webkitExitFullscreen?.();
    return;
  }
  const box = container as HTMLElement & { webkitRequestFullscreen?: () => void };
  if (box.requestFullscreen) void box.requestFullscreen().catch(() => undefined);
  else if (box.webkitRequestFullscreen) box.webkitRequestFullscreen();
  // iPhone Safari: only the video itself can go fullscreen
  else (video as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null | undefined)?.webkitEnterFullscreen?.();
}
