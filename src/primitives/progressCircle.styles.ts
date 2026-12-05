// The ring progress (progress({ shape: 'circle' })): a track and an arc drawn with stroke dashes along
// circles of pathLength 100. setProgress() writes the dash patterns into --__P__-ui-arc / -rest.
// Not a classic def: kitStyles('kdl') never contains it.

import { defineStyles, type StyleDef } from '../core/registry';
import { M } from '../motion/tokens.styles';

const s = '.__P__-ui-progress.__P__-ui-progress--circle';

export const progressCircleStyles: StyleDef = defineStyles(
  'progress-circle',
  277,
  String.raw`
${s} { display: inline-block; flex: none; width: var(--__P__-ui-ring-size, 40px); height: var(--__P__-ui-ring-size, 40px); overflow: visible; border-radius: 0; background: none; vertical-align: middle; }
${s} .__P__-ui-progress__ring { display: block; width: 100%; height: 100%; overflow: visible; rotate: -90deg; }
${s} :is(.__P__-ui-progress__track, .__P__-ui-progress__arc, .__P__-ui-progress__wave) { fill: none; stroke-width: 4px; }
${s} .__P__-ui-progress__track { stroke: color-mix(in srgb, var(--__P__-primary) 20%, transparent); }
${s} .__P__-ui-progress__arc { stroke: var(--__P__-primary); stroke-linecap: round; stroke-dasharray: var(--__P__-ui-arc, 0 100); transition: stroke-dasharray ${M.slow} ${M.out}, opacity ${M.fast} ${M.out}; }
${s}[aria-valuenow="0"] .__P__-ui-progress__arc { opacity: 0; }
${s} .__P__-ui-progress__wave { display: none; }
${s}[data-state="indeterminate"] .__P__-ui-progress__ring { animation: __P__-ui-ring-spin 1.4s linear infinite; }
${s}[data-state="indeterminate"] .__P__-ui-progress__arc { transition: none; animation: __P__-ui-ring-dash 1.4s ease-in-out infinite; }
@keyframes __P__-ui-ring-spin { from { rotate: -90deg; } to { rotate: 270deg; } }
@keyframes __P__-ui-ring-dash {
  0% { stroke-dasharray: 1 100; stroke-dashoffset: 0; }
  50% { stroke-dasharray: 65 100; stroke-dashoffset: -12; }
  100% { stroke-dasharray: 1 100; stroke-dashoffset: -99; }
}
`
);
