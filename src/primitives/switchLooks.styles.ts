// Looks shared by the switchers that carry a sliding pill: the segmented control, tabs and the side
// nav. A look is a modifier class on the container (`--accent`, `--soft`, `--outline`, `--underline`);
// the default look stays the classic one. Every move of the pill also squashes it once, springily,
// in the direction it travels (data-pill-move flips on each move, see motion/pill.ts).

import { defineStyles, type StyleDef } from '../core/registry';
import { M } from '../motion/tokens.styles';

export type SwitchLook = 'pill' | 'accent' | 'soft' | 'outline' | 'underline';

interface Target {
  /** The container that draws the pill, for a look class `look`. */
  box: (look: string) => string;
  item: string;
  active: string;
}

const seg: Target = {
  box: (look) => `.__P__-ui-seg--${look}`,
  item: '.__P__-ui-seg__item',
  active: '[aria-checked="true"]',
};
const tab: Target = {
  box: (look) => `.__P__-ui-tabs--${look} > .__P__-ui-tabs__list`,
  item: '.__P__-ui-tabs__trigger',
  active: '[aria-selected="true"]',
};

function looks(t: Target): string {
  const on = (look: string) => `${t.box(look)} ${t.item}${t.active}`;
  const pill = (look: string) => `${t.box(look)}[data-pill]::before`;
  return String.raw`
${on('accent')} { background: var(--__P__-primary); color: var(--__P__-primary-foreground); box-shadow: none; }
${pill('accent')} { background: var(--__P__-primary); box-shadow: 0 2px 10px -3px color-mix(in srgb, var(--__P__-primary) 70%, transparent); }
${t.box('accent')}[data-pill] ${t.item}${t.active} { color: var(--__P__-primary-foreground); }

${t.box('soft')} { background: transparent; }
${on('soft')} { background: color-mix(in srgb, var(--__P__-primary) 16%, transparent); color: var(--__P__-primary); box-shadow: none; }
${pill('soft')} { background: color-mix(in srgb, var(--__P__-primary) 16%, transparent); box-shadow: none; }
${t.box('soft')} ${t.item}:hover:not(${t.active}) { color: var(--__P__-foreground); background: color-mix(in srgb, var(--__P__-foreground) 6%, transparent); }

${t.box('outline')} { background: transparent; box-shadow: inset 0 0 0 1px var(--__P__-border); }
${on('outline')} { background: var(--__P__-muted); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--__P__-foreground) 22%, transparent); }
${pill('outline')} { background: var(--__P__-muted); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--__P__-foreground) 22%, transparent); }

${t.box('underline')} { height: auto; padding: 0; gap: 4px; border-radius: 0; background: transparent; box-shadow: inset 0 -1px 0 var(--__P__-border); }
${t.box('underline')} ${t.item} { min-height: 36px; padding: 0 10px; border-radius: 0; }
${on('underline')} { background: transparent; color: var(--__P__-foreground); box-shadow: inset 0 -2px 0 var(--__P__-primary); }
${pill('underline')} {
  height: 2px;
  translate: var(--__P__-pill-x, 0px) calc(var(--__P__-pill-y, 0px) + var(--__P__-pill-h, 2px) - 2px);
  border-radius: 2px;
  background: var(--__P__-primary);
  box-shadow: 0 0 8px color-mix(in srgb, var(--__P__-primary) 60%, transparent);
}
`;
}

/** Squash keyframes, two copies so flipping the name restarts the animation. */
const squash = (name: string) => String.raw`
@keyframes ${name} {
  0% { scale: 1 1; }
  35% { scale: var(--__P__-pill-sx) var(--__P__-pill-sy); }
  100% { scale: 1 1; }
}`;

export const switchLookStyles: StyleDef = defineStyles(
  'switch-looks',
  325,
  String.raw`
:is(.__P__-ui-seg, .__P__-ui-tabs__list, .__P__-ui-nav__list) {
  --__P__-pill-sx: calc(1 + 0.1 * ${M.k});
  --__P__-pill-sy: calc(1 - 0.12 * ${M.k});
}
:is(.__P__-ui-seg--vertical, .__P__-ui-nav__list) {
  --__P__-pill-sx: calc(1 - 0.05 * ${M.k});
  --__P__-pill-sy: calc(1 + 0.12 * ${M.k});
}
:is(.__P__-ui-seg, .__P__-ui-tabs__list, .__P__-ui-nav__list)[data-pill-move="a"]::before { animation: __P__-ui-pill-squash-a ${M.slow} ${M.out}; }
:is(.__P__-ui-seg, .__P__-ui-tabs__list, .__P__-ui-nav__list)[data-pill-move="b"]::before { animation: __P__-ui-pill-squash-b ${M.slow} ${M.out}; }
${squash('__P__-ui-pill-squash-a')}
${squash('__P__-ui-pill-squash-b')}

.__P__-ui-seg--vertical { flex-direction: column; align-items: stretch; height: auto; }
.__P__-ui-seg--vertical .__P__-ui-seg__item { justify-content: flex-start; min-height: 30px; height: auto; flex: 0 0 auto; }

/* The chosen item's icon pops once when it is picked */
:is(.__P__-ui-seg__item[aria-checked="true"], .__P__-ui-tabs__trigger[aria-selected="true"]) > .__P__-ui-icon { animation: __P__-ui-look-pop ${M.dur} ${M.spring}; }
@keyframes __P__-ui-look-pop { 40% { scale: calc(1 + 0.22 * ${M.k}); } }
.__P__-ui-tabs__trigger { gap: 6px; }
.__P__-ui-tabs__trigger > .__P__-ui-icon { width: 16px; height: 16px; flex-shrink: 0; }
${looks(seg)}
${looks(tab)}
`
);
