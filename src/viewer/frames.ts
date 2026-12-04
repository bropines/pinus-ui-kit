// Frame loops for the viewer's canvas animations. Internal: the clock and the frames are looked
// up on every call (performance.now, requestAnimationFrame), so tests can stub them.

export interface FrameLoop {
  cancel: () => void;
}

/**
 * Calls `frame(t)` once per animation frame with t going from 0 to 1 over `duration` ms, ending
 * on exactly 1, then `done`. Cancelling stops it where it is and skips `done`.
 */
export function tween(duration: number, frame: (t: number) => void, done?: () => void): FrameLoop {
  const start = performance.now();
  let live = true;
  let id = 0;
  const step = () => {
    if (!live) return;
    const t = duration > 0 ? Math.min(1, (performance.now() - start) / duration) : 1;
    frame(t);
    if (!live) return;
    if (t >= 1) {
      live = false;
      done?.();
      return;
    }
    id = requestAnimationFrame(step);
  };
  id = requestAnimationFrame(step);
  return {
    cancel() {
      live = false;
      cancelAnimationFrame(id);
    },
  };
}

/** Calls `frame(dt)` every animation frame with the ms since the last one, until it returns false. */
export function frameLoop(frame: (dt: number) => boolean, done?: () => void): FrameLoop {
  let last = performance.now();
  let live = true;
  let id = 0;
  const step = () => {
    if (!live) return;
    const now = performance.now();
    // A tab in the background pauses frames: never jump more than a few frames at once
    const dt = Math.min(64, Math.max(0, now - last));
    last = now;
    const more = frame(dt);
    if (!live) return;
    if (!more) {
      live = false;
      done?.();
      return;
    }
    id = requestAnimationFrame(step);
  };
  id = requestAnimationFrame(step);
  return {
    cancel() {
      live = false;
      cancelAnimationFrame(id);
    },
  };
}
