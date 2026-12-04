// The player on real streams: hls.js and dash.js plugged in through the kit's engine adapters.
// Only this page imports the libraries (they are dev dependencies); the kit itself never does.
import Hls from 'hls.js';
import * as dashjs from 'dashjs';
import { button, configureKit, dashEngine, el, ensureKit, hlsEngine, kitScope, videoPlayer, type VideoPlayerHandle } from '../src/index';

const STREAMS = [
  { title: 'HLS: Big Buck Bunny (Mux, 5 levels)', src: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8' },
  { title: 'DASH: Big Buck Bunny (Akamai, 30 fps ladder)', src: 'https://dash.akamaized.net/akamai/bbb_30fps/bbb_30fps.mpd' },
];

configureKit({ prefix: 'uik' });

// The remembered quality height and the other player prefs live here, apart from the main demo's
const store = {
  get: (k: string) => {
    const v = localStorage.getItem(`uik-streams.${k}`);
    return v == null ? undefined : JSON.parse(v);
  },
  set: (k: string, v: unknown) => localStorage.setItem(`uik-streams.${k}`, JSON.stringify(v)),
};

function start(): void {
  ensureKit();
  const slot = el('div', { className: 'streams-slot' });
  const status = el('pre', { className: 'streams-status' });
  let player: VideoPlayerHandle | null = null;

  const report = () => {
    if (!player) return void (status.textContent = 'No player.');
    const q = player.qualities();
    const v = player.video;
    status.textContent = [
      `source:   ${STREAMS[player.index()]?.title ?? '-'}`,
      `levels:   ${q.list.map((l) => `${l.id}=${l.height ?? '?'}p@${Math.round((l.bitrate ?? 0) / 1000)}k`).join('  ') || '-'}`,
      `picked:   ${q.picked}   playing: ${q.playing}   frame: ${v.videoWidth}x${v.videoHeight}`,
      `time:     ${v.currentTime.toFixed(1)} / ${Number.isFinite(v.duration) ? v.duration.toFixed(1) : v.duration}   ${v.paused ? 'paused' : 'playing'}`,
      `remembered height: ${String(store.get('player.qualityHeight') ?? '-')}`,
    ].join('\n');
  };

  const build = (index: number) => {
    player?.destroy();
    player?.element.remove();
    player = videoPlayer({
      playlist: STREAMS,
      index,
      store,
      // A test page: starts muted (the viewer can unmute; the choice is remembered)
      defaults: { muted: true },
      engines: [hlsEngine(Hls), dashEngine(dashjs)],
    });
    for (const type of ['timeupdate', 'resize', 'loadedmetadata', 'emptied']) player.video.addEventListener(type, report);
    slot.replaceChildren(player.element);
    report();
  };

  // The hash keeps the stream over a reload (to see the remembered height applied)
  const show = (index: number) => {
    history.replaceState(null, '', index === 1 ? '#dash' : '#hls');
    if (player) player.select(index);
    else build(index);
  };

  const controls = el('div', { className: 'streams-controls' }, [
    button({ label: 'Load HLS', onClick: () => show(0) }),
    button({ label: 'Load DASH', onClick: () => show(1) }),
    button({ label: 'Rebuild player', variant: 'outline', onClick: () => build(player?.index() ?? 0) }),
    button({
      label: 'Destroy player',
      variant: 'outline',
      onClick: () => {
        player?.destroy();
        player?.element.remove();
        player = null;
        report();
      },
    }),
  ]);
  const wrap = el('div', { className: 'streams-wrap' }, [
    el('h1', { textContent: 'pinus-ui-kit: streams' }),
    el('p', { textContent: 'videoPlayer with engines: [hlsEngine(Hls), dashEngine(dashjs)] on public test streams. The quality menu lists Auto and the levels; the picked height is remembered.' }),
    controls,
    slot,
    status,
  ]);
  // Layout through the CSSOM: the page's CSP forbids style attributes and inline <style>
  wrap.style.setProperty('max-width', '960px');
  wrap.style.setProperty('margin', '0 auto');
  wrap.style.setProperty('padding', '16px');
  wrap.style.setProperty('font-family', 'system-ui, sans-serif');
  controls.style.setProperty('display', 'flex');
  controls.style.setProperty('gap', '8px');
  controls.style.setProperty('margin', '12px 0');
  status.style.setProperty('font-size', '12px');
  document.documentElement.style.setProperty('background', '#0b0b0f');
  document.documentElement.style.setProperty('color', '#e5e5e5');
  document.body.append(kitScope([wrap], { theme: 'dark' }));
  build(location.hash === '#dash' ? 1 : 0);
  // Levels arrive between media events: refresh the readout on a slow clock too
  setInterval(report, 1000);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
