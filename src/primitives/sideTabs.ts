// Side tabs: a side nav on the left, the current item's panel on the right. Panels are drawn the first
// time they open and kept. Where the box is narrow (a phone, a small dialog) the nav folds behind a
// button that names the current section.

import { el } from '../core/dom';
import { cx, resolveContent, uid } from '../core/utils';
import { P, kitString } from '../core/config';
import { kitIcon } from '../core/icons';
import { useStyles } from '../core/registry';
import { sideNav, type SideNavHandle, type SideNavItem, type SideNavLook, type SideNavNode } from './sideNav';
import { sideTabsStyles } from './sideTabs.styles';
import type { Child } from '../core/dom';

export interface SideTabsOptions {
  /** The nav's items; an item's `content` is its panel. */
  items: SideNavNode[];
  value?: string;
  ariaLabel?: string;
  variant?: SideNavLook;
  /** Above the nav, e.g. a title. */
  header?: Child;
  /** The header in the icon rail (a logo mark); without it the header hides there. */
  railHeader?: Child;
  /** Under the nav. */
  footer?: Child;
  /** Adds a button that folds the nav into an icon rail. */
  collapsible?: boolean;
  /** Start folded (with collapsible). */
  collapsed?: boolean;
  /** Shows the section's name above its panel. */
  titles?: boolean;
  className?: string;
  onChange?: (value: string) => void;
}

export interface SideTabsHandle {
  element: HTMLDivElement;
  nav: SideNavHandle;
  value: () => string;
  /** Shows a section. onChange runs only with notify. */
  select: (value: string, notify?: boolean) => void;
  /** The panel of a section, drawing it if needed. */
  panel: (value: string) => HTMLElement | null;
  destroy: () => void;
}

/** A nav column with a panel per item. */
export function sideTabs(options: SideTabsOptions): SideTabsHandle {
  useStyles(sideTabsStyles);
  const base = uid(`${P}-ui-sidetabs`);
  const items = new Map<string, SideNavItem>();
  const walk = (nodes: SideNavNode[]): void => {
    for (const node of nodes) {
      if (node.type === 'separator') continue;
      if (node.type === 'group') walk(node.items);
      else {
        if (node.value !== undefined && node.content !== undefined) items.set(node.value, node);
        if (node.children) walk(node.children);
      }
    }
  };
  walk(options.items);

  const panels = new Map<string, HTMLElement>();
  const stage = el('div', { className: `${P}-ui-sidetabs__panels` });
  const menuLabel = el('span', { className: `${P}-ui-sidetabs__menu-label` });
  const menu = el('button', { type: 'button', className: `${P}-ui-sidetabs__menu` }, [
    kitIcon('menu'),
    menuLabel,
    kitIcon('chevron-down', `${P}-ui-sidetabs__menu-chevron`),
  ]);
  const navBox = el('div', { className: `${P}-ui-sidetabs__nav`, id: `${base}-nav` });
  menu.setAttribute('aria-controls', navBox.id);
  menu.setAttribute('aria-expanded', 'false');
  menu.title = kitString('sections');

  let rail: HTMLButtonElement | null = null;
  if (options.collapsible) {
    rail = el('button', { type: 'button', className: `${P}-ui-sidetabs__rail` }, [kitIcon('panel-left')]);
    rail.addEventListener('click', () => setRail(!nav.isCollapsed()));
  }
  const footer = options.footer || rail ? el('div', { className: `${P}-ui-sidetabs__foot` }, [options.footer ?? null, rail]) : undefined;

  const nav = sideNav({
    items: options.items,
    ...(options.ariaLabel ? { ariaLabel: options.ariaLabel } : {}),
    ...(options.variant ? { variant: options.variant } : {}),
    ...(options.header ? { header: options.header } : {}),
    ...(options.railHeader ? { railHeader: options.railHeader } : {}),
    ...(footer ? { footer } : {}),
    collapsed: !!(options.collapsible && options.collapsed),
    onChange: (value) => show(value, true),
  });
  navBox.append(nav.element);

  // The root is a size container; its body changes layout by the root's width (a container can't restyle itself)
  const body = el('div', { className: `${P}-ui-sidetabs__body` }, [menu, navBox, stage]);
  const root = el('div', { className: cx(`${P}-ui-sidetabs`, options.className) }, [body]);

  function setRail(on: boolean): void {
    nav.setCollapsed(on);
    root.classList.toggle(`${P}-ui-sidetabs--rail`, on);
    if (rail) {
      const name = kitString(on ? 'expand' : 'collapse');
      rail.setAttribute('aria-label', name);
      rail.title = name;
      rail.setAttribute('aria-pressed', String(on));
    }
  }
  setRail(!!(options.collapsible && options.collapsed));

  function setMenu(open: boolean): void {
    root.dataset['menu'] = open ? 'open' : 'closed';
    menu.setAttribute('aria-expanded', String(open));
  }
  setMenu(false);
  menu.addEventListener('click', () => setMenu(root.dataset['menu'] !== 'open'));
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && root.dataset['menu'] === 'open') {
      event.stopPropagation();
      setMenu(false);
      menu.focus();
    }
  });

  function panelOf(value: string): HTMLElement | null {
    const known = panels.get(value);
    if (known) return known;
    const item = items.get(value);
    if (!item?.content) return null;
    const panel = el('section', { className: `${P}-ui-sidetabs__panel`, id: uid(`${base}-p`), hidden: true });
    panel.setAttribute('aria-label', nav.labelOf(value));
    if (options.titles) panel.append(el('h2', { className: `${P}-ui-sidetabs__title`, textContent: nav.labelOf(value) }));
    panel.append(...resolveContent(item.content).filter((c): c is string | Node => !!c));
    panels.set(value, panel);
    stage.append(panel);
    return panel;
  }

  function show(value: string, notify: boolean): void {
    const panel = panelOf(value);
    if (!panel) return;
    for (const [key, node] of panels) node.hidden = key !== value;
    root.dataset['value'] = value;
    menuLabel.textContent = nav.labelOf(value);
    setMenu(false);
    if (notify) options.onChange?.(value);
  }

  const first = options.value !== undefined && items.has(options.value) ? options.value : items.keys().next().value;
  if (first !== undefined) {
    nav.setValue(first);
    show(first, false);
  }

  return {
    element: root,
    nav,
    value: () => root.dataset['value'] ?? '',
    select: (value, notify = false) => {
      nav.setValue(value);
      show(value, notify);
    },
    panel: panelOf,
    destroy: () => nav.destroy(),
  };
}
