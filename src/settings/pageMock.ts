// A miniature site page (sidebar, header, cards or a post or a profile) for theme pickers: the
// project passes the theme's colours, corner radius, gaps and font, and a variant draws a stylised
// version of what a structural preset does. Pure markup and CSS: cheap enough for a list of themes.

import { P, text, type Label } from '../core/config';
import { el } from '../core/dom';
import { useStyles } from '../core/registry';
import { cx } from '../core/utils';
import { pageMockStyles } from './pageMock.styles';

export type PageMockPage = 'grid' | 'post' | 'profile';

/**
 * A stylised structural change:
 *   'dense'           more, smaller cards
 *   'rail'            the sidebar folds into an icon rail, banners and footer go
 *   'compact-header'  a thin, translucent header
 *   'reader'          a narrow reading column, comments faded
 *   'compact-profile' a slim profile header with pill tabs
 *   'dim'             some cards greyed out as already seen
 */
export type PageMockVariant = 'dense' | 'rail' | 'compact-header' | 'reader' | 'compact-profile' | 'dim';

/** Any CSS colour. Missing ones come from the kit theme. */
export interface PageMockColors {
  bg?: string | null | undefined;
  surface?: string | null | undefined;
  text?: string | null | undefined;
  muted?: string | null | undefined;
  accent?: string | null | undefined;
}

export interface PageMockOptions {
  /** Which page to draw (default 'grid'). */
  page?: PageMockPage | undefined;
  variant?: PageMockVariant | null | undefined;
  colors?: PageMockColors | undefined;
  /** The site's corner radius at full size ("12px", "0.5rem" or a number of px); drawn scaled down. */
  radius?: string | number | null | undefined;
  /** The site's grid gap at full size; drawn scaled down. */
  gap?: string | number | null | undefined;
  /** A font-family for the mock. */
  font?: string | null | undefined;
  /** A line under the mock, e.g. what the preset does. */
  caption?: Label | undefined;
  /** Accessible name; without one the mock is hidden from assistive tech. */
  ariaLabel?: Label | undefined;
  className?: string | undefined;
}

/**
 * A length from the full-size site, scaled down to the mock and capped: `mockLength('12px', 0.4, 6)`
 * is "4.8px". Accepts px, rem and em (16px) or a bare number; anything else gives null.
 */
export function mockLength(value: string | number | null | undefined, factor: number, max: number): string | null {
  if (value === null || value === undefined) return null;
  const match = String(value).trim().match(/^(\d+(?:\.\d+)?)(px|rem|em)?$/);
  if (!match) return null;
  const px = Number(match[1]) * (match[2] === 'rem' || match[2] === 'em' ? 16 : 1);
  return `${Math.min(max, Math.max(0, px * factor)).toFixed(1)}px`;
}

const part = (name: string, extra = '') => el('i', { className: cx(`${P}-ui-pm__${name}`, extra && `${P}-ui-pm__${extra}`) });

function cards(count: number, dim: boolean): HTMLElement[] {
  return Array.from({ length: count }, (_, i) => {
    const seen = dim && (i % 3 === 1 || i === 4);
    return el('span', { className: cx(`${P}-ui-pm__card`, seen && `${P}-ui-pm__card--seen`) }, [part('thumb'), part('line')]);
  });
}

function body(page: PageMockPage, variant: PageMockVariant | null): HTMLElement {
  const dim = variant === 'dim';
  if (page === 'post') {
    return el('span', { className: `${P}-ui-pm__post` }, [
      part('title'),
      part('image'),
      part('text'),
      part('text', 'text--short'),
      part('text'),
      el('span', { className: `${P}-ui-pm__comments` }, [part('comment'), part('comment'), part('comment')]),
    ]);
  }
  if (page === 'profile') {
    return el('span', { className: `${P}-ui-pm__profile` }, [
      el('span', { className: `${P}-ui-pm__banner` }, [part('cover'), part('avatar'), part('name')]),
      el('span', { className: `${P}-ui-pm__tabs` }, [part('tab', 'tab--active'), part('tab'), part('tab')]),
      el('span', { className: `${P}-ui-pm__grid` }, cards(4, dim)),
    ]);
  }
  return el('span', { className: `${P}-ui-pm__grid` }, cards(variant === 'dense' ? 15 : 8, dim));
}

/** A miniature page in a theme's look (152 × 96 px, 120 × 76 on narrow screens). */
export function pageMock(options: PageMockOptions = {}): HTMLElement {
  useStyles(pageMockStyles);
  const page = options.page ?? 'grid';
  const variant = options.variant ?? null;
  const frame = el('span', { className: `${P}-ui-pm`, dataset: { page, variant: variant ?? 'none' } }, [
    el('span', { className: `${P}-ui-pm__side` }, [part('logo'), part('nav'), part('nav'), part('nav'), part('nav', 'nav--promo')]),
    el('span', { className: `${P}-ui-pm__main` }, [
      el('span', { className: `${P}-ui-pm__head` }, [part('crumb'), part('button')]),
      part('notice'),
      body(page, variant),
      part('foot'),
    ]),
  ]);
  const set = (name: string, value: string | null | undefined) => {
    if (value) frame.style.setProperty(`--${P}-pm-${name}`, value);
  };
  const c = options.colors ?? {};
  set('bg', c.bg);
  set('surface', c.surface);
  set('text', c.text);
  set('muted', c.muted ?? c.text);
  set('accent', c.accent);
  set('radius', mockLength(options.radius, 0.4, 6));
  set('gap', mockLength(options.gap, 0.35, 6));
  if (options.font) frame.style.setProperty('font-family', options.font);

  const figure = el('span', { className: cx(`${P}-ui-pm-figure`, options.className) }, [frame]);
  if (options.ariaLabel !== undefined) {
    frame.setAttribute('role', 'img');
    frame.setAttribute('aria-label', text(options.ariaLabel));
  } else frame.setAttribute('aria-hidden', 'true');
  if (options.caption !== undefined) figure.append(el('span', { className: `${P}-ui-pm-figure__caption`, textContent: text(options.caption) }));
  return figure;
}
