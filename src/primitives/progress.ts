import { el, svgEl } from '../core/dom';
import { cx } from '../core/utils';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { progressStyles } from './progress.styles';
import { progressCircleStyles } from './progressCircle.styles';
import { motionTokenStyles } from '../motion/tokens.styles';
import { progressMotionStyles } from '../motion/progress.styles';

export interface ProgressOptions {
  /** 0..max; omit or null for an indeterminate bar. */
  value?: number | null;
  max?: number;
  /** 'bar' (default) or 'circle': a ring that fills clockwise from the top. */
  shape?: 'bar' | 'circle';
  /** Ring size in px (circle only). Default 40, or 48 in the Material skin. */
  size?: number;
  ariaLabel?: string;
  className?: string;
}

// The ring: a 48 viewBox, radius 20, stroke 4. Lengths along it are in hundredths (pathLength=100).
const RING_R = 20;
// The gap between the arc and the track (Material skin): 4px plus the two round caps, in hundredths
const RING_GAP = ((4 + 4) / (2 * Math.PI * RING_R)) * 100;

/**
 * The ring as a wavy line (Material skin): M3's circular wavy indicator, 15px waves of 1.6px around
 * the circle, starting at 3 o'clock (the svg is turned so it starts at the top).
 */
function wavyRingPath(): string {
  const waves = Math.round((2 * Math.PI * RING_R) / 15);
  const points: string[] = [];
  for (let deg = 0; deg <= 360; deg += 2) {
    const a = (deg * Math.PI) / 180;
    const r = RING_R + 1.6 * Math.sin(waves * a);
    points.push(`${(24 + r * Math.cos(a)).toFixed(2)} ${(24 + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${points.join('L')}`;
}

function ring(): SVGSVGElement {
  const circle = (part: string) => svgEl('circle', { class: `${P}-ui-progress__${part}`, cx: 24, cy: 24, r: RING_R, pathLength: 100 });
  return svgEl('svg', { class: `${P}-ui-progress__ring`, viewBox: '0 0 48 48', 'aria-hidden': 'true', focusable: 'false' }, [
    circle('track'),
    svgEl('path', { class: `${P}-ui-progress__wave`, d: wavyRingPath(), pathLength: 100 }),
    circle('arc'),
  ]);
}

export function progress(options: ProgressOptions = {}): HTMLDivElement {
  const circle = options.shape === 'circle';
  useStyles(progressStyles, motionTokenStyles, progressMotionStyles);
  if (circle) useStyles(progressCircleStyles);
  const node = el('div', { className: cx(`${P}-ui-progress`, circle && `${P}-ui-progress--circle`, options.className) }, [
    circle ? ring() : el('div', { className: `${P}-ui-progress__indicator` }),
  ]);
  node.setAttribute('role', 'progressbar');
  node.setAttribute('aria-valuemin', '0');
  node.setAttribute('aria-valuemax', String(options.max ?? 100));
  if (options.ariaLabel) node.setAttribute('aria-label', options.ariaLabel);
  if (circle && options.size) node.style.setProperty(`--${P}-ui-ring-size`, `${options.size}px`);
  setProgress(node, options.value ?? null);
  return node;
}

/** Updates a bar or a ring; null switches to indeterminate. */
export function setProgress(node: HTMLElement, value: number | null): void {
  const max = Number(node.getAttribute('aria-valuemax')) || 100;
  const indicator = node.firstElementChild as HTMLElement | null;
  const circle = node.classList.contains(`${P}-ui-progress--circle`);
  if (value === null) {
    node.removeAttribute('aria-valuenow');
    node.dataset['state'] = 'indeterminate';
    delete node.dataset['edge'];
    if (indicator && !circle) indicator.style.transform = '';
    return;
  }
  const clamped = Math.max(0, Math.min(max, value));
  node.setAttribute('aria-valuenow', String(clamped));
  node.dataset['state'] = clamped >= max ? 'complete' : 'loading';
  // Near either end (as M3's wavy bar flattens there): 'start' up to 10%, 'end' from 95%
  const share = clamped / max;
  if (share <= 0.1) node.dataset['edge'] = 'start';
  else if (share >= 0.95) node.dataset['edge'] = 'end';
  else delete node.dataset['edge'];
  if (circle) {
    // Dash patterns along the ring: the arc, and the track after it with a gap at both ends
    const arc = share * 100;
    const rest = Math.max(0, 100 - arc - 2 * RING_GAP);
    node.style.setProperty(`--${P}-ui-arc`, `${arc.toFixed(2)} 100`);
    node.style.setProperty(`--${P}-ui-rest`, `${rest.toFixed(2)} 100`);
    node.style.setProperty(`--${P}-ui-rest-offset`, `${(-(arc + RING_GAP)).toFixed(2)}`);
  } else if (indicator) indicator.style.transform = `translateX(-${100 - share * 100}%)`;
}
