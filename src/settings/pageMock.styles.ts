// CSS of the page mock-up for theme pickers and of the hold-to-peek button. The mock reads its look
// from --__P__-pm-* variables the component sets, falling back to the kit theme. Kit tokens only, px only.

import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { LAYERS } from '../layers';
import { M } from '../motion/tokens.styles';

const pm = '.__P__-ui-pm';
const v = (name: string) => `${pm}[data-variant="${name}"]`;

export const pageMockStyles: StyleDef = defineStyles(
  'page-mock',
  452,
  String.raw`
.__P__-ui-pm-figure { display: inline-flex; flex-direction: column; gap: 4px; flex-shrink: 0; width: 152px; }
.__P__-ui-pm-figure__caption { font: 400 11px/1.3 var(--__P__-font); color: var(--__P__-muted-foreground); }
${pm} {
  --__P__-pm-bg: var(--__P__-background);
  --__P__-pm-surface: var(--__P__-card);
  --__P__-pm-text: var(--__P__-foreground);
  --__P__-pm-muted: var(--__P__-muted-foreground);
  --__P__-pm-accent: var(--__P__-primary);
  --__P__-pm-radius: 2px;
  --__P__-pm-gap: 3px;
  position: relative;
  display: flex;
  box-sizing: border-box;
  width: 152px;
  height: 96px;
  overflow: hidden;
  border: 1px solid var(--__P__-border);
  border-radius: calc(var(--__P__-radius) - 2px);
  background: var(--__P__-pm-bg);
  color: var(--__P__-pm-text);
}
${pm} i { display: block; font-style: normal; }
${pm}__side { flex: 0 0 30px; display: flex; flex-direction: column; gap: 4px; box-sizing: border-box; padding: 5px 4px; background: var(--__P__-pm-surface); }
${pm}__logo { height: 6px; width: 70%; border-radius: 2px; background: var(--__P__-pm-accent); }
${pm}__nav { height: 3px; border-radius: 2px; background: var(--__P__-pm-muted); opacity: 0.55; }
${pm}__nav--promo { margin-top: auto; height: 10px; opacity: 0.3; }
${pm}__main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
${pm}__head { flex: 0 0 10px; display: flex; align-items: center; justify-content: space-between; padding: 0 5px; background: var(--__P__-pm-surface); }
${pm}__crumb { width: 30px; height: 3px; border-radius: 2px; background: var(--__P__-pm-muted); opacity: 0.6; }
${pm}__button { width: 14px; height: 5px; border-radius: 2px; background: var(--__P__-pm-accent); }
${pm}__notice { flex: 0 0 6px; margin: 3px 5px 0; border-radius: 2px; background: color-mix(in srgb, var(--__P__-pm-accent) 35%, transparent); }
${pm}__foot { flex: 0 0 6px; margin-top: auto; background: var(--__P__-pm-surface); opacity: 0.8; }
${pm}__grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--__P__-pm-gap); align-content: start; padding: 4px 5px; overflow: hidden; }
${pm}__card { position: relative; display: flex; flex-direction: column; min-height: 0; overflow: hidden; border-radius: var(--__P__-pm-radius); background: var(--__P__-pm-surface); }
${pm}__thumb { height: 17px; background: linear-gradient(135deg, color-mix(in srgb, var(--__P__-pm-accent) 45%, var(--__P__-pm-surface)), color-mix(in srgb, var(--__P__-pm-text) 18%, var(--__P__-pm-surface))); }
${pm}__line { height: 2px; margin: 2px 3px 3px; border-radius: 2px; background: var(--__P__-pm-text); opacity: 0.6; }

${pm}__post { display: flex; flex-direction: column; gap: 3px; padding: 4px 6px; overflow: hidden; }
${pm}__title { height: 5px; width: 60%; border-radius: 2px; background: var(--__P__-pm-text); }
${pm}__image { height: 24px; border-radius: var(--__P__-pm-radius); background: linear-gradient(135deg, color-mix(in srgb, var(--__P__-pm-accent) 45%, var(--__P__-pm-surface)), var(--__P__-pm-surface)); }
${pm}__text { height: 2px; border-radius: 2px; background: var(--__P__-pm-text); opacity: 0.5; }
${pm}__text--short { width: 70%; }
${pm}__comments { display: flex; flex-direction: column; gap: 2px; padding: 3px; border-radius: var(--__P__-pm-radius); background: var(--__P__-pm-surface); }
${pm}__comment { height: 2px; border-radius: 2px; background: var(--__P__-pm-muted); opacity: 0.6; }

${pm}__profile { display: flex; flex-direction: column; gap: 3px; padding: 4px 5px; overflow: hidden; }
${pm}__banner { position: relative; height: 22px; overflow: hidden; border-radius: var(--__P__-pm-radius); background: var(--__P__-pm-surface); }
${pm}__cover { position: absolute; inset: 0; background: linear-gradient(120deg, color-mix(in srgb, var(--__P__-pm-accent) 55%, var(--__P__-pm-surface)), var(--__P__-pm-surface)); }
${pm}__avatar { position: absolute; left: 4px; top: 4px; width: 14px; height: 14px; border-radius: 3px; background: var(--__P__-pm-muted); }
${pm}__name { position: absolute; left: 22px; top: 8px; width: 34px; height: 4px; border-radius: 2px; background: var(--__P__-pm-text); }
${pm}__tabs { display: flex; gap: 4px; }
${pm}__tab { width: 18px; height: 4px; border-bottom: 1px solid transparent; }
${pm}__tab::before { content: ''; display: block; height: 2px; border-radius: 2px; background: var(--__P__-pm-muted); opacity: 0.7; }
${pm}__tab--active { border-bottom-color: var(--__P__-pm-accent); }
${pm}__profile ${pm}__grid { padding: 0; }

${v('dense')} ${pm}__grid { grid-template-columns: repeat(5, 1fr); gap: 1px; padding: 3px 4px; }
${v('dense')} ${pm}__thumb { height: 11px; }
${v('dense')} ${pm}__line { height: 1px; margin: 1px 2px 2px; }
${v('rail')} ${pm}__side { flex-basis: 10px; padding: 5px 2px; }
${v('rail')} ${pm}__nav { width: 6px; height: 6px; border-radius: 2px; }
${v('rail')} ${pm}__logo { width: 6px; }
${v('rail')} :is(${pm}__nav--promo, ${pm}__notice, ${pm}__foot) { display: none; }
${v('rail')} ${pm}__grid { grid-template-columns: repeat(5, 1fr); }
${v('compact-header')} ${pm}__head {
  position: relative;
  z-index: 1;
  flex-basis: 5px;
  background: color-mix(in srgb, var(--__P__-pm-surface) 70%, transparent);
  box-shadow: 0 1px 0 color-mix(in srgb, var(--__P__-pm-text) 25%, transparent), 0 2px 4px rgba(0, 0, 0, 0.3);
}
${v('compact-header')} ${pm}__button { width: 10px; height: 3px; }
${v('compact-header')} ${pm}__crumb { height: 2px; }
${v('reader')} ${pm}__post { width: 62%; margin: 0 auto; padding-top: 6px; gap: 4px; }
${v('reader')} ${pm}__title { height: 6px; width: 85%; }
${v('reader')} ${pm}__text { height: 3px; opacity: 0.7; }
${v('reader')} ${pm}__image { height: 18px; }
${v('reader')} ${pm}__notice { display: none; }
${v('reader')} ${pm}__comments { background: none; -webkit-mask-image: linear-gradient(#000, transparent); mask-image: linear-gradient(#000, transparent); }
${v('compact-profile')} ${pm}__banner { height: 14px; border-radius: 4px; }
${v('compact-profile')} ${pm}__cover { display: none; }
${v('compact-profile')} ${pm}__avatar { left: 3px; top: 2px; width: 10px; height: 10px; border-radius: 50%; }
${v('compact-profile')} ${pm}__name { left: 17px; top: 5px; }
${v('compact-profile')} ${pm}__tab { height: 5px; border: 0; border-radius: 9999px; background: var(--__P__-pm-surface); }
${v('compact-profile')} ${pm}__tab::before { display: none; }
${v('compact-profile')} ${pm}__tab--active { background: var(--__P__-pm-accent); }
${v('dim')} ${pm}__card--seen { opacity: 0.3; filter: grayscale(1); }
${v('dim')} ${pm}__card--seen::after { content: ''; position: absolute; left: 2px; bottom: 2px; width: 9px; height: 3px; border-radius: 1px; background: rgba(255, 255, 255, 0.85); }

@media (max-width: 640px) {
  .__P__-ui-pm-figure, ${pm} { width: 120px; }
  ${pm} { height: 76px; }
  .__P__-ui-pm-figure__caption { display: none; }
}
`
);

export const peekStyles: StyleDef = defineStyles(
  'peek',
  454,
  css({
    // While a peek is held the kit's own panels step aside so the page shows
    ':is(.__P__-ui-dialog, .__P__-ui-overlay, .__P__-ui-sheet, .__P__-ui-popover, .__P__-peek-hide)': {
      transition: `opacity ${M.fast} ${M.out}`,
    },
    ':host([data-peek]) :is(.__P__-ui-dialog, .__P__-ui-overlay, .__P__-ui-sheet, .__P__-ui-popover, .__P__-peek-hide)': {
      opacity: 0,
      pointerEvents: 'none',
    },
    '.__P__-ui-peek': { touchAction: 'none', WebkitUserSelect: 'none', userSelect: 'none' },
    '.__P__-ui-peek[aria-pressed="true"]': { background: 'var(--__P__-accent)', color: 'var(--__P__-accent-foreground)' },
    '.__P__-ui-peek-hint': {
      position: 'fixed',
      left: '50%',
      bottom: 'max(24px, env(safe-area-inset-bottom))',
      zIndex: LAYERS.tooltip,
      // One line where it fits; on a phone it wraps inside the screen instead of running off both sides.
      // max-content: with left 50% the box would otherwise shrink to half the screen
      boxSizing: 'border-box',
      width: 'max-content',
      maxWidth: 'calc(100vw - 24px)',
      padding: '6px 14px',
      border: '1px solid var(--__P__-border)',
      borderRadius: '16px',
      background: 'var(--__P__-popover)',
      color: 'var(--__P__-popover-foreground)',
      font: '500 13px/20px var(--__P__-font)',
      textAlign: 'center',
      overflowWrap: 'anywhere',
      boxShadow: 'var(--__P__-shadow)',
      pointerEvents: 'none',
      transform: 'translateX(-50%)',
      animation: `__P__-ui-peek-in ${M.dur} ${M.spring}`,
    },
    '@keyframes __P__-ui-peek-in': {
      from: { opacity: 0, transform: `translate(-50%, calc(8px * ${M.k}))` },
    },
  })
);
