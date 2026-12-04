import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as kit from '../src/index';

beforeAll(() => kit.configureKit({ prefix: 'kdl' }));

const memoryStore = (initial: Record<string, unknown> = {}) => {
  const data = new Map(Object.entries(initial));
  return { data, get: (k: string) => data.get(k), set: (k: string, v: unknown) => void data.set(k, v) };
};

describe('media helpers', () => {
  it('formats times, padding minutes for hour-long videos', () => {
    expect(kit.formatTime(0)).toBe('0:00');
    expect(kit.formatTime(75)).toBe('1:15');
    expect(kit.formatTime(3725)).toBe('1:02:05');
    expect(kit.formatTime(65, true)).toBe('0:01:05');
    expect(kit.formatTime(NaN)).toBe('0:00');
  });

  it('splits a box into thirds for taps', () => {
    const rect = { left: 0, right: 300, width: 300 };
    expect(kit.sideOf(rect, 10)).toBe(-1);
    expect(kit.sideOf(rect, 150)).toBe(0);
    expect(kit.sideOf(rect, 290)).toBe(1);
  });

  it('seeks inside the window, including a live stream with a finite seekable range', () => {
    const media = { duration: 100, currentTime: 95, seekable: { length: 0 } } as unknown as HTMLMediaElement;
    kit.seekBy(media, 10);
    expect(media.currentTime).toBe(100);
    kit.seekBy(media, -500);
    expect(media.currentTime).toBe(0);
    const live = { duration: Infinity, currentTime: 50, seekable: { length: 1, start: () => 40, end: () => 60 } } as unknown as HTMLMediaElement;
    kit.seekBy(live, 30);
    expect(live.currentTime).toBe(60);
  });
});

describe('player prefs', () => {
  it('reads stored values over defaults and ignores wrong types', () => {
    const store = memoryStore({ 'player.volume': 0.4, 'player.rate': 'fast', 'player.loop': true });
    const prefs = kit.readPlayerPrefs(store, { seekStep: 5 });
    expect(prefs.volume).toBe(0.4);
    expect(prefs.rate).toBe(1);
    expect(prefs.loop).toBe(true);
    expect(prefs.seekStep).toBe(5);
  });

  it('settings rows write the keys the player reads', () => {
    const store = memoryStore();
    const changed = vi.fn();
    const rows = kit.playerSettings({ store, onChange: changed });
    expect(rows.length).toBe(8);
    const loop = rows[4]?.querySelector<HTMLButtonElement>('[role="switch"]');
    loop?.click();
    expect(store.data.get('player.loop')).toBe(true);
    expect(changed).toHaveBeenLastCalledWith(expect.objectContaining({ loop: true }));
    const rate = rows[0]?.querySelector('select');
    if (rate) {
      rate.value = '1.5';
      rate.dispatchEvent(new Event('change', { bubbles: true }));
      expect(store.data.get('player.rate')).toBe(1.5);
    }
  });
});

describe('videoPlayer', () => {
  let player: kit.VideoPlayerHandle | null = null;
  afterEach(() => {
    player?.destroy();
    player?.element.remove();
    player = null;
  });

  const key = (target: EventTarget, k: string) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, composed: true, cancelable: true }));

  it('builds the box, the controls and the playlist with prefixed classes', () => {
    player = kit.videoPlayer({ playlist: ['a.mp4', { src: 'b.mp4', title: 'Second' }] });
    document.body.append(player.element);
    const { box, element } = player;
    expect(element.className).toContain('kdl-ui-player-wrap');
    expect(element.querySelector('.kdl-ui-player-layout')).not.toBeNull();
    expect(box.className).toContain('kdl-ui-player');
    expect(box.querySelector('video.kdl-ui-player__video')).toBe(player.video);
    expect(box.querySelector('[role="slider"][data-player-seek]')).not.toBeNull();
    const items = element.querySelectorAll('.kdl-ui-player__item');
    expect(items).toHaveLength(2);
    expect(items[1]?.textContent).toContain('Second');
    expect(items[0]?.getAttribute('aria-selected')).toBe('true');
    expect(player.video.getAttribute('src')).toBe('a.mp4');
  });

  it('selects playlist entries and reports them', () => {
    const selected = vi.fn();
    player = kit.videoPlayer({ playlist: ['a.mp4', 'b.mp4'], onSelect: selected });
    (player.element.querySelectorAll<HTMLButtonElement>('.kdl-ui-player__item')[1])?.click();
    expect(player.index()).toBe(1);
    expect(player.video.getAttribute('src')).toBe('b.mp4');
    expect(selected).toHaveBeenCalledWith(1, { src: 'b.mp4' }, player);
  });

  it('keeps the clicked item in the document while its click bubbles', () => {
    player = kit.videoPlayer({ playlist: ['a.mp4', 'b.mp4'] });
    document.body.append(player.element);
    const before = [...player.element.querySelectorAll<HTMLButtonElement>('.kdl-ui-player__item')];
    let connected: boolean | null = null;
    const seen = (e: Event) => (connected = (e.target as Element).isConnected && (e.target as Element).parentNode !== null);
    document.addEventListener('click', seen);
    before[1]?.click();
    document.removeEventListener('click', seen);
    expect(connected).toBe(true);
    const after = [...player.element.querySelectorAll('.kdl-ui-player__item')];
    expect(after).toEqual(before);
    expect(after[1]?.classList.contains('kdl-ui-player__item--active')).toBe(true);
    expect(after[1]?.getAttribute('aria-selected')).toBe('true');
    expect(after[0]?.getAttribute('aria-selected')).toBe('false');
    player.setPlaylist(['c.mp4', 'd.mp4', 'e.mp4']);
    expect(player.element.querySelectorAll('.kdl-ui-player__item')).toHaveLength(3);
  });

  it('remembers rate, loop and volume in the store and starts with them', () => {
    const store = memoryStore();
    player = kit.videoPlayer({ source: 'a.mp4', store });
    player.setRate(1.5);
    player.setLoop(true);
    player.setVolume(0.3);
    expect(store.data.get('player.rate')).toBe(1.5);
    expect(store.data.get('player.loop')).toBe(true);
    expect(store.data.get('player.volume')).toBe(0.3);
    player.destroy();
    player = kit.videoPlayer({ source: 'a.mp4', store });
    expect(player.video.playbackRate).toBe(1.5);
    expect(player.video.loop).toBe(true);
    expect(player.video.volume).toBeCloseTo(0.3);
    expect(player.box.querySelector('.kdl-ui-player__btn--loop')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('answers keys when focused: loop, mute, speed', () => {
    player = kit.videoPlayer({ source: 'a.mp4' });
    document.body.append(player.element);
    key(player.box, 'l');
    expect(player.video.loop).toBe(true);
    key(player.box, 'm');
    expect(player.video.muted).toBe(true);
    key(player.box, '>');
    expect(player.video.playbackRate).toBe(1.25);
    // Not when the key comes from elsewhere on the page
    key(document.body, 'l');
    expect(player.video.loop).toBe(true);
  });

  it('puts the project buttons in the bar and shows only the chosen controls', () => {
    player = kit.videoPlayer({
      source: 'a.mp4',
      controls: ['play', 'fullscreen'],
      actions: () => [kit.button({ label: 'Mine', className: 'mine' })],
    });
    const box = player.box;
    expect(box.querySelector('.mine')).not.toBeNull();
    expect(box.querySelector('.kdl-ui-player__btn--fullscreen')).not.toBeNull();
    expect(box.querySelector('.kdl-ui-player__btn--loop')).toBeNull();
    expect(box.querySelector('.kdl-ui-player__time')).toBeNull();
  });
});

describe('videoPlayer against Plyr', () => {
  const made: kit.VideoPlayerHandle[] = [];
  const make = (opts: kit.VideoPlayerOptions = {}) => {
    const p = kit.videoPlayer({ source: 'a.mp4', ...opts });
    document.body.append(p.element);
    made.push(p);
    return p;
  };
  afterEach(() => {
    for (const p of made.splice(0)) {
      p.destroy();
      p.element.remove();
    }
  });
  const fake = (video: HTMLVideoElement, props: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(props)) Object.defineProperty(video, k, { configurable: true, writable: true, value: v });
  };

  it('finds the length of a WebM that reports seekable [0, Infinity]', () => {
    const p = make();
    let jumpedTo = 0;
    fake(p.video, { duration: Infinity, seekable: { length: 1, start: () => 0, end: () => Infinity } });
    Object.defineProperty(p.video, 'currentTime', { configurable: true, get: () => jumpedTo, set: (t: number) => void (jumpedTo = t) });
    p.video.dispatchEvent(new Event('loadedmetadata'));
    expect(jumpedTo).toBe(1e101);
  });

  it('leaves a live stream with a finite seekable range alone', () => {
    const p = make();
    let jumpedTo = 0;
    fake(p.video, { duration: Infinity, seekable: { length: 1, start: () => 40, end: () => 60 } });
    Object.defineProperty(p.video, 'currentTime', { configurable: true, get: () => jumpedTo, set: (t: number) => void (jumpedTo = t) });
    p.video.dispatchEvent(new Event('loadedmetadata'));
    expect(jumpedTo).toBe(0);
  });

  it('keeps focus in the player after the big play button, so the keys still work', () => {
    const p = make();
    p.box.querySelector<HTMLButtonElement>('.kdl-ui-player__big')?.click();
    expect(document.activeElement).toBe(p.box);
  });

  it('pauses the other players when one starts', () => {
    const a = make();
    const b = make();
    const paused = vi.fn();
    fake(a.video, { paused: false, pause: paused });
    b.video.dispatchEvent(new Event('play'));
    expect(paused).toHaveBeenCalledTimes(1);
  });

  it('with global keys, only the player used last answers', () => {
    const a = make({ keyboard: 'global' });
    const b = make({ keyboard: 'global' });
    b.box.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'l', bubbles: true, cancelable: true }));
    expect(b.video.loop).toBe(true);
    expect(a.video.loop).toBe(false);
  });

  it('with global keys, a key pressed in the player is taken before the page sees it', () => {
    const p = make({ keyboard: 'global' });
    let pageSaw: boolean | null = null;
    const page = (e: KeyboardEvent) => (pageSaw = e.defaultPrevented);
    document.addEventListener('keydown', page);
    p.box.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    document.removeEventListener('keydown', page);
    // Handled on the box: stopped before the document (a site opening the next post never hears it)
    expect(pageSaw).toBe(null);
  });

  it('with global keys, arrows pressed outside the player stay the page\'s', () => {
    const p = make({ keyboard: 'global' });
    p.box.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    const arrow = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    document.body.dispatchEvent(arrow);
    expect(arrow.defaultPrevented).toBe(false);
    const loop = new KeyboardEvent('keydown', { key: 'l', bubbles: true, cancelable: true });
    document.body.dispatchEvent(loop);
    expect(loop.defaultPrevented).toBe(true);
    expect(p.video.loop).toBe(true);
    const all = make({ keyboard: 'global', globalKeys: 'all' });
    all.box.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    const again = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    document.body.dispatchEvent(again);
    expect(again.defaultPrevented).toBe(true);
  });

  it('keeps the system media session\'s playback state in step', () => {
    const session = { metadata: null as unknown, playbackState: 'none', setActionHandler: vi.fn(), setPositionState: vi.fn() };
    const had = Object.getOwnPropertyDescriptor(navigator, 'mediaSession');
    Object.defineProperty(navigator, 'mediaSession', { configurable: true, value: session });
    try {
      const p = make();
      p.video.dispatchEvent(new Event('play'));
      expect(session.playbackState).toBe('playing');
      expect(session.setActionHandler).toHaveBeenCalledWith('play', expect.any(Function));
      p.video.dispatchEvent(new Event('pause'));
      expect(session.playbackState).toBe('paused');
      p.destroy();
      expect(session.playbackState).toBe('none');
    } finally {
      if (had) Object.defineProperty(navigator, 'mediaSession', had);
      else delete (navigator as unknown as Record<string, unknown>)['mediaSession'];
    }
  });

  it('fills the window itself where the Fullscreen API is missing, and Escape leaves', () => {
    const p = make();
    Object.defineProperty(p.box, 'requestFullscreen', { configurable: true, value: undefined });
    p.toggleFullscreen();
    expect(p.box.classList.contains('kdl-ui-player--window-full')).toBe(true);
    expect(p.box.classList.contains('kdl-ui-player--fullscreen')).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(p.box.classList.contains('kdl-ui-player--window-full')).toBe(false);
  });

  it('says when a video cannot be played and links the file', () => {
    const p = make({ source: 'https://example.test/v.mkv' });
    p.video.dispatchEvent(new Event('error'));
    const box = p.box.querySelector<HTMLElement>('.kdl-ui-player__error');
    expect(box?.hidden).toBe(false);
    expect(box?.querySelector('a')?.getAttribute('href')).toBe('https://example.test/v.mkv');
    p.video.dispatchEvent(new Event('loadstart'));
    expect(box?.hidden).toBe(true);
  });

  it('a click on the time switches to the remaining time', () => {
    const p = make();
    fake(p.video, { duration: 100 });
    Object.defineProperty(p.video, 'currentTime', { configurable: true, get: () => 30, set: () => undefined });
    const time = p.box.querySelector<HTMLButtonElement>('.kdl-ui-player__time');
    time?.click();
    expect(time?.textContent).toBe('-1:10 / 1:40');
    time?.click();
    expect(time?.textContent).toBe('0:30 / 1:40');
  });
});

describe('streaming engines, quality and casting', () => {
  const made: kit.VideoPlayerHandle[] = [];
  const make = (opts: kit.VideoPlayerOptions) => {
    const p = kit.videoPlayer(opts);
    document.body.append(p.element);
    made.push(p);
    return p;
  };
  afterEach(() => {
    for (const p of made.splice(0)) {
      p.destroy();
      p.element.remove();
    }
  });

  // A stand-in with the hls.js surface the adapter uses, shaped like hls.js 1.7 on a real stream
  // (test-streams.mux.dev): NAME attributes are bare numbers that need not match the height
  const fakeHls = () => {
    const instances: Array<Record<string, any>> = [];
    class Hls {
      static isSupported = () => true;
      static Events = { MANIFEST_PARSED: 'hlsManifestParsed', LEVEL_SWITCHED: 'hlsLevelSwitched', ERROR: 'hlsError' };
      levels = [{ height: 360, bitrate: 800_000, name: '380' }, { height: 720, bitrate: 2_500_000, name: '720' }, { height: 1080, bitrate: 5_000_000, name: '1080' }];
      currentLevel = -1;
      handlers: Record<string, (e: string, d: Record<string, unknown>) => void> = {};
      loaded = '';
      media: HTMLMediaElement | null = null;
      destroyed = false;
      recovered = 0;
      constructor() {
        instances.push(this as unknown as Record<string, any>);
      }
      on(e: string, fn: (e: string, d: Record<string, unknown>) => void) {
        this.handlers[e] = fn;
      }
      loadSource(url: string) {
        this.loaded = url;
      }
      attachMedia(m: HTMLMediaElement) {
        this.media = m;
      }
      recoverMediaError() {
        this.recovered++;
      }
      emit(e: string, d: Record<string, unknown> = {}) {
        const name = { m: Hls.Events.MANIFEST_PARSED, s: Hls.Events.LEVEL_SWITCHED, e: Hls.Events.ERROR }[e] ?? e;
        this.handlers[name]?.(name, d);
      }
      destroy() {
        this.destroyed = true;
      }
    }
    return { Hls: Hls as unknown as kit.HlsLike, instances };
  };

  it('plays an HLS source through hls.js, with an Auto + levels quality menu', () => {
    const { Hls, instances } = fakeHls();
    const p = make({ playlist: ['https://cdn.test/a/master.m3u8', 'b.mp4'], engines: [kit.hlsEngine(Hls)] });
    const hls = instances[0]!;
    expect(hls['loaded']).toBe('https://cdn.test/a/master.m3u8');
    expect(hls['media']).toBe(p.video);
    const btn = p.box.querySelector<HTMLButtonElement>('.kdl-ui-player__btn--quality')!;
    expect(btn.hidden).toBe(true);
    hls['emit']('m');
    expect(btn.hidden).toBe(false);
    expect(btn.textContent).toBe('Auto');
    expect(p.qualities().list.map((q) => q.height)).toEqual([360, 720, 1080]);
    hls['emit']('s', { level: 1 });
    expect(btn.textContent).toBe('Auto · 720p');
    p.setQuality(2);
    expect(hls['currentLevel']).toBe(2);
    expect(btn.textContent).toBe('1080p');
    // Another playlist entry frees the engine
    p.select(1);
    expect(hls['destroyed']).toBe(true);
    expect(p.video.getAttribute('src')).toBe('b.mp4');
  });

  it('remembers the picked height and uses it for the next stream', () => {
    const { Hls, instances } = fakeHls();
    const store = memoryStore();
    const first = make({ source: 'x.m3u8', store, engines: [kit.hlsEngine(Hls)] });
    instances[0]!['emit']('m');
    first.setQuality(1);
    expect(store.data.get('player.qualityHeight')).toBe(720);
    make({ source: 'y.m3u8', store, engines: [kit.hlsEngine(Hls)] });
    instances[1]!['emit']('m');
    expect(instances[1]!['currentLevel']).toBe(1);
  });

  it('retries a fatal media error once, then shows the error screen', () => {
    const { Hls, instances } = fakeHls();
    const p = make({ source: 'x.m3u8', engines: [kit.hlsEngine(Hls)] });
    const hls = instances[0]!;
    hls['emit']('e', { fatal: true, type: 'mediaError' });
    expect(hls['recovered']).toBe(1);
    expect(p.box.querySelector<HTMLElement>('.kdl-ui-player__error')?.hidden).toBe(true);
    hls['emit']('e', { fatal: true, type: 'mediaError' });
    expect(p.box.querySelector<HTMLElement>('.kdl-ui-player__error')?.hidden).toBe(false);
  });

  it('leaves plain files to the browser even with engines given', () => {
    const { Hls, instances } = fakeHls();
    const p = make({ source: 'a.mp4', engines: [kit.hlsEngine(Hls)] });
    expect(instances).toHaveLength(0);
    expect(p.video.getAttribute('src')).toBe('a.mp4');
  });

  it('plays DASH through dash.js and switches its quality', () => {
    const calls: unknown[] = [];
    const handlers: Record<string, (e: Record<string, unknown>) => void> = {};
    const player = {
      initialize: (v: HTMLMediaElement, url: string) => calls.push(['init', v.localName, url]),
      on: (e: string, fn: (e: Record<string, unknown>) => void) => void (handlers[e] = fn),
      updateSettings: (s: Record<string, unknown>) => calls.push(['settings', JSON.stringify(s)]),
      reset: () => calls.push(['reset']),
      getBitrateInfoListFor: () => [{ qualityIndex: 0, height: 480, bitrate: 1e6 }, { qualityIndex: 1, height: 1080, bitrate: 4e6 }],
      setQualityFor: (_t: string, i: number) => calls.push(['quality', i]),
    };
    const MediaPlayer = Object.assign(() => ({ create: () => player }), { events: { STREAM_INITIALIZED: 'init', QUALITY_CHANGE_RENDERED: 'q', ERROR: 'err' } });
    const hadMS = 'MediaSource' in globalThis;
    if (!hadMS) (globalThis as Record<string, unknown>)['MediaSource'] = function MediaSource() {};
    try {
      const p = make({ source: { src: 'https://cdn.test/v.mpd' }, engines: [kit.dashEngine({ MediaPlayer } as unknown as kit.DashLike)] });
      expect(calls).toContainEqual(['init', 'video', 'https://cdn.test/v.mpd']);
      handlers['init']?.({});
      expect(p.qualities().list.map((q) => q.height)).toEqual([480, 1080]);
      p.setQuality(1);
      expect(calls).toContainEqual(['quality', 1]);
      p.destroy();
      expect(calls).toContainEqual(['reset']);
    } finally {
      if (!hadMS) delete (globalThis as Record<string, unknown>)['MediaSource'];
    }
  });

  it('uses hls.js over Chrome\'s native HLS, but leaves HLS to Safari', () => {
    // Chrome 156 answers "maybe" for HLS and plays it natively, without levels to pick
    const canPlay = vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockImplementation((t: string) => (/mpegurl/i.test(t) ? 'maybe' : ''));
    const w = window as unknown as Record<string, unknown>;
    try {
      const { Hls, instances } = fakeHls();
      make({ source: 'x.m3u8', engines: [kit.hlsEngine(Hls)] });
      expect(instances).toHaveLength(1);
      // Safari (AirPlay around): its own HLS keeps AirPlay and the lock screen
      w['WebKitPlaybackTargetAvailabilityEvent'] = function WebKitPlaybackTargetAvailabilityEvent() {};
      const safari = make({ source: 'y.m3u8', engines: [kit.hlsEngine(Hls)] });
      expect(instances).toHaveLength(1);
      expect(safari.video.getAttribute('src')).toBe('y.m3u8');
    } finally {
      delete w['WebKitPlaybackTargetAvailabilityEvent'];
      canPlay.mockRestore();
    }
  });

  it('names hls.js levels by their height, not by the playlist\'s NAME', () => {
    const { Hls, instances } = fakeHls();
    const p = make({ source: 'x.m3u8', engines: [kit.hlsEngine(Hls)] });
    instances[0]!['emit']('m');
    p.setQuality(0);
    expect(p.box.querySelector('.kdl-ui-player__btn--quality')?.textContent).toBe('360p');
  });

  it('forgets the remembered height when the viewer goes back to Auto', () => {
    const { Hls, instances } = fakeHls();
    const store = memoryStore();
    const first = make({ source: 'x.m3u8', store, engines: [kit.hlsEngine(Hls)] });
    instances[0]!['emit']('m');
    first.setQuality(1);
    first.setQuality(-1);
    make({ source: 'y.m3u8', store, engines: [kit.hlsEngine(Hls)] });
    instances[1]!['emit']('m');
    expect(instances[1]!['currentLevel']).toBe(-1);
  });

  // A dash.js 5 stand-in, shaped like 5.3 on a real ladder (dash.akamaized.net bbb_30fps): the
  // representations carry absoluteIndex, the switch event carries the representation, and two
  // representations can share a height
  const fakeDash5 = (reps: Array<{ absoluteIndex: number; id: string; height: number; bandwidth: number }>, withById = false) => {
    const calls: unknown[] = [];
    const handlers: Record<string, (e: Record<string, unknown>) => void> = {};
    const player: Record<string, unknown> = {
      initialize: () => calls.push(['init']),
      on: (e: string, fn: (e: Record<string, unknown>) => void) => void (handlers[e] = fn),
      updateSettings: (st: Record<string, unknown>) => calls.push(['settings', JSON.stringify(st)]),
      reset: () => calls.push(['reset']),
      getRepresentationsByType: () => reps,
      setRepresentationForTypeByIndex: (_t: string, i: number) => calls.push(['byIndex', i]),
    };
    if (withById) player['setRepresentationForTypeById'] = (_t: string, id: string) => calls.push(['byId', id]);
    const events = { STREAM_INITIALIZED: 'streamInitialized', QUALITY_CHANGE_RENDERED: 'qualityChangeRendered', ERROR: 'error' };
    const MediaPlayer = Object.assign(() => ({ create: () => player }), { events });
    return { calls, handlers, dashjs: { MediaPlayer } as unknown as kit.DashLike };
  };
  const withMediaSource = (run: () => void) => {
    const hadMS = 'MediaSource' in globalThis;
    if (!hadMS) (globalThis as Record<string, unknown>)['MediaSource'] = function MediaSource() {};
    try {
      run();
    } finally {
      if (!hadMS) delete (globalThis as Record<string, unknown>)['MediaSource'];
    }
  };

  it('follows dash.js 5 switching by itself in auto (the event carries the representation)', () => {
    withMediaSource(() => {
      const reps = [{ absoluteIndex: 0, id: 'a', height: 360, bandwidth: 1e6 }, { absoluteIndex: 1, id: 'b', height: 1080, bandwidth: 4e6 }];
      const { handlers, dashjs } = fakeDash5(reps);
      const p = make({ source: 'v.mpd', engines: [kit.dashEngine(dashjs)] });
      handlers['streamInitialized']?.({});
      handlers['qualityChangeRendered']?.({ mediaType: 'video', newRepresentation: reps[1], oldRepresentation: reps[0] });
      expect(p.qualities().playing).toBe(1);
      expect(p.box.querySelector('.kdl-ui-player__btn--quality')?.textContent).toBe('Auto · 1080p');
    });
  });

  it('picks a dash.js 5 representation by its id when the list skips some', () => {
    withMediaSource(() => {
      // Settings filtered absoluteIndex 0 out: absoluteIndex 2 is the second entry of the list
      const reps = [{ absoluteIndex: 1, id: 'b', height: 480, bandwidth: 1e6 }, { absoluteIndex: 2, id: 'c', height: 720, bandwidth: 2e6 }];
      const byIndex = fakeDash5(reps);
      const p = make({ source: 'v.mpd', engines: [kit.dashEngine(byIndex.dashjs)] });
      byIndex.handlers['streamInitialized']?.({});
      p.setQuality(2);
      expect(byIndex.calls).toContainEqual(['byIndex', 1]);
      const byId = fakeDash5(reps, true);
      const q = make({ source: 'w.mpd', engines: [kit.dashEngine(byId.dashjs)] });
      byId.handlers['streamInitialized']?.({});
      q.setQuality(2);
      expect(byId.calls).toContainEqual(['byId', 'c']);
    });
  });

  it('tells two levels of one height apart by their bitrate, the higher first', () => {
    withMediaSource(() => {
      const reps = [
        { absoluteIndex: 0, id: 'a', height: 360, bandwidth: 1_013_000 },
        { absoluteIndex: 1, id: 'b', height: 360, bandwidth: 1_255_000 },
        { absoluteIndex: 2, id: 'c', height: 720, bandwidth: 4_953_000 },
      ];
      const { handlers, dashjs } = fakeDash5(reps);
      const p = make({ source: 'v.mpd', engines: [kit.dashEngine(dashjs)] });
      handlers['streamInitialized']?.({});
      p.box.querySelector<HTMLButtonElement>('.kdl-ui-player__btn--quality')!.click();
      const menu = kit.getKitRoot().querySelector('.kdl-ui-player__popover [role=menu]');
      const items = [...(menu?.querySelectorAll('[role=menuitemradio]') ?? [])].map((n) => n.textContent);
      expect(items).toEqual(['Auto', '720p', '360p · 1255 kbps', '360p · 1013 kbps']);
    });
  });

  it('takes dash.js 4 as typed: one overload per event, payloads without an index signature', () => {
    // The shape of dashjs@4.7 index.d.ts (no cast: `npm run typecheck` checks this call)
    interface QualityChangeRenderedEvent { type: 'qualityChangeRendered'; mediaType: 'video' | 'audio'; newQuality: number }
    interface StreamInitializedEvent { type: 'streamInitialized'; error: Error | null }
    interface MediaPlayerClass {
      initialize(view?: HTMLElement, source?: string, autoPlay?: boolean): void;
      on(type: 'qualityChangeRendered', listener: (e: QualityChangeRenderedEvent) => void, scope?: object): void;
      on(type: 'streamInitialized', listener: (e: StreamInitializedEvent) => void, scope?: object): void;
      updateSettings(settings: object): void;
      reset(): void;
      getBitrateInfoListFor(type: 'video' | 'audio'): Array<{ qualityIndex: number; height: number; bitrate: number }>;
      setQualityFor(type: 'video' | 'audio', value: number, forceReplace?: boolean): void;
    }
    const handlers: Record<string, (e: never) => void> = {};
    const player: MediaPlayerClass = {
      initialize: () => {},
      on: (type: string, listener: (e: never) => void) => void (handlers[type] = listener),
      updateSettings: () => {},
      reset: () => {},
      getBitrateInfoListFor: () => [{ qualityIndex: 0, height: 480, bitrate: 1e6 }, { qualityIndex: 1, height: 1080, bitrate: 4e6 }],
      setQualityFor: () => {},
    };
    const MediaPlayer = Object.assign(() => ({ create: (): MediaPlayerClass => player }), {
      events: { STREAM_INITIALIZED: 'streamInitialized', QUALITY_CHANGE_RENDERED: 'qualityChangeRendered', ERROR: 'error' } as const,
    });
    withMediaSource(() => {
      const p = make({ source: 'v.mpd', engines: [kit.dashEngine({ MediaPlayer })] });
      (handlers['streamInitialized'] as (e: object) => void)({ type: 'streamInitialized', error: null });
      (handlers['qualityChangeRendered'] as (e: object) => void)({ type: 'qualityChangeRendered', mediaType: 'video', newQuality: 1 });
      expect(p.qualities().playing).toBe(1);
    });
  });

  it('switches between files of one video, keeping the time and the play state', () => {
    const store = memoryStore({ 'player.qualityHeight': 720 });
    const p = make({
      store,
      source: { src: 'v', qualities: [{ src: 'v360.mp4', height: 360 }, { src: 'v720.mp4', height: 720 }, { src: 'v1080.mp4', height: 1080 }] },
    });
    expect(p.video.getAttribute('src')).toBe('v720.mp4');
    const btn = p.box.querySelector<HTMLButtonElement>('.kdl-ui-player__btn--quality')!;
    expect(btn.textContent).toBe('720p');
    let at = 42;
    Object.defineProperty(p.video, 'currentTime', { configurable: true, get: () => at, set: (t: number) => void (at = t) });
    Object.defineProperty(p.video, 'duration', { configurable: true, value: 100 });
    p.setQuality(2);
    expect(p.video.getAttribute('src')).toBe('v1080.mp4');
    expect(store.data.get('player.qualityHeight')).toBe(1080);
    at = 0;
    p.video.dispatchEvent(new Event('loadedmetadata'));
    expect(at).toBe(42);
    // Files have no "auto"
    p.setQuality(-1);
    expect(p.qualities().picked).toBe(2);
  });

  it('shows the cast button only while the browser sees a device', async () => {
    let report: ((available: boolean) => void) | null = null;
    const remote = Object.assign(new EventTarget(), {
      state: 'disconnected',
      watchAvailability: (cb: (a: boolean) => void) => {
        report = cb;
        return Promise.resolve(7);
      },
      cancelWatchAvailability: vi.fn(() => Promise.resolve()),
      prompt: vi.fn(() => Promise.resolve()),
    });
    const proto = HTMLMediaElement.prototype as unknown as Record<string, unknown>;
    const had = Object.getOwnPropertyDescriptor(proto, 'remote');
    Object.defineProperty(proto, 'remote', { configurable: true, get: () => remote });
    try {
      const p = make({ source: 'a.mp4' });
      await new Promise((r) => setTimeout(r, 0));
      const btn = p.box.querySelector<HTMLButtonElement>('.kdl-ui-player__btn--cast')!;
      expect(btn.hidden).toBe(true);
      report!(true);
      expect(btn.hidden).toBe(false);
      btn.click();
      expect(remote.prompt).toHaveBeenCalled();
      p.destroy();
      await new Promise((r) => setTimeout(r, 0));
      expect(remote.cancelWatchAvailability).toHaveBeenCalledWith(7);
    } finally {
      if (had) Object.defineProperty(proto, 'remote', had);
      else delete proto['remote'];
    }
  });
});

describe('playerGestures', () => {
  const setup = () => {
    vi.useFakeTimers();
    const host = document.createElement('div');
    document.body.append(host);
    host.getBoundingClientRect = () => ({ left: 0, right: 300, width: 300, top: 0, bottom: 200, height: 200, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    const adapter = { media: () => null, togglePlay: vi.fn(), toggleFullscreen: vi.fn(), seekBy: vi.fn(), showControls: vi.fn(), controlsHidden: () => false };
    const off = kit.playerGestures(host, adapter);
    let t = 1000;
    const tap = (x: number) => {
      t += 10;
      host.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: 100, pointerId: 1, isPrimary: true, bubbles: true, pointerType: 'touch' }));
      host.dispatchEvent(new PointerEvent('pointerup', { clientX: x, clientY: 100, pointerId: 1, isPrimary: true, bubbles: true, pointerType: 'touch' }));
    };
    return { host, adapter, off, tap };
  };
  afterEach(() => vi.useRealTimers());

  it('a single tap in the middle plays after the double-tap window', () => {
    const { adapter, tap, off, host } = setup();
    tap(150);
    expect(adapter.togglePlay).not.toHaveBeenCalled();
    vi.advanceTimersByTime(250);
    expect(adapter.togglePlay).toHaveBeenCalledTimes(1);
    off();
    host.remove();
  });

  it('a double tap on a side seeks, and the streak keeps adding', () => {
    const { adapter, tap, off, host } = setup();
    tap(290);
    tap(290);
    expect(adapter.seekBy).toHaveBeenLastCalledWith(10);
    tap(290);
    expect(adapter.seekBy).toHaveBeenCalledTimes(2);
    expect(host.querySelector('.kdl-ui-gesture-seek__label')?.textContent).toBe('+20 s');
    tap(10);
    tap(10);
    expect(adapter.seekBy).toHaveBeenLastCalledWith(-10);
    off();
    host.remove();
  });

  it('a double tap in the middle toggles fullscreen, not play', () => {
    const { adapter, tap, off, host } = setup();
    tap(150);
    tap(150);
    vi.advanceTimersByTime(300);
    expect(adapter.toggleFullscreen).toHaveBeenCalledTimes(1);
    expect(adapter.togglePlay).not.toHaveBeenCalled();
    off();
    host.remove();
  });
});
