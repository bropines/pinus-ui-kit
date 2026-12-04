// A side navigation: a column of buttons with a pill that slides to the current one. Items can be
// plain buttons (an action, not a place), places with an icon and a badge, groups under a heading,
// and branches of a tree that open and close. It folds into an icon rail. Arrows walk the visible
// items, Left / Right close and open branches, Home / End jump.

import { el } from '../core/dom';
import { cx, uid, type Content } from '../core/utils';
import { P, text, type Label } from '../core/config';
import { kitIcon, type IconName } from '../core/icons';
import { useStyles } from '../core/registry';
import { motionTokenStyles } from '../motion/tokens.styles';
import { pillTracker } from '../motion/pill';
import { switchLookStyles } from './switchLooks.styles';
import { sideNavStyles } from './sideNav.styles';
import type { Child } from '../core/dom';

export interface SideNavItem {
  type?: 'item';
  /** What onChange reports. A branch without a value only opens and closes. */
  value?: string;
  label: Label;
  icon?: IconName;
  /** A count or a short word at the end of the row; setBadge() changes it. */
  badge?: string | number | null;
  disabled?: boolean;
  /** A button, not a place: runs this and leaves the current item alone. */
  action?: () => void;
  /** Child items: this item becomes a branch of a tree. */
  children?: SideNavNode[];
  /** Whether a branch starts open (default false; a branch holding the current item opens anyway). */
  open?: boolean;
  /** The panel sideTabs() shows for this item; sideNav() ignores it. */
  content?: Content;
}

export interface SideNavGroup {
  type: 'group';
  /** A small heading above the group. */
  label?: Label;
  items: SideNavNode[];
}

export interface SideNavSeparator {
  type: 'separator';
}

export type SideNavNode = SideNavItem | SideNavGroup | SideNavSeparator;

/** 'pill' a raised muted pill (default), 'soft' an accent tint, 'accent' filled, 'line' a bar on the left edge. */
export type SideNavLook = 'pill' | 'soft' | 'accent' | 'line';

export interface SideNavOptions {
  items: SideNavNode[];
  value?: string;
  ariaLabel?: string;
  variant?: SideNavLook;
  /** Start as an icon rail (labels show as tooltips). */
  collapsed?: boolean;
  /** Above the list, e.g. a title or a search field. */
  header?: Child;
  /** What the header becomes in the icon rail (a logo mark); without it the header hides there. */
  railHeader?: Child;
  /** Pinned under the list. */
  footer?: Child;
  className?: string;
  onChange?: (value: string) => void;
  onToggle?: (key: string, open: boolean) => void;
}

export interface SideNavHandle {
  element: HTMLElement;
  /** The current value ('' when none). */
  value: () => string;
  /** Makes an item current, opening the branches above it. onChange runs only with notify. */
  setValue: (value: string, notify?: boolean) => void;
  /** Opens or closes a branch, by its value or, without one, its label. */
  setOpen: (key: string, open: boolean) => void;
  setCollapsed: (collapsed: boolean) => void;
  isCollapsed: () => boolean;
  setBadge: (key: string, badge: string | number | null) => void;
  /** The label of an item, for a heading that follows the current one. */
  labelOf: (value: string) => string;
  destroy: () => void;
}

interface Entry {
  key: string;
  item: SideNavItem;
  label: string;
  depth: number;
  parent: Entry | null;
  button: HTMLButtonElement;
  badge: HTMLSpanElement | null;
  list: HTMLUListElement | null;
  open: boolean;
}

/** A side navigation with a sliding pill, groups, a tree and an icon rail. */
export function sideNav(options: SideNavOptions): SideNavHandle {
  useStyles(motionTokenStyles, switchLookStyles, sideNavStyles);
  const base = uid(`${P}-ui-nav`);
  const entries: Entry[] = [];
  const byKey = new Map<string, Entry>();
  let current = '';

  const list = el('ul', { className: `${P}-ui-nav__list` });
  list.setAttribute('role', 'list');
  const root = el('nav', {
    className: cx(`${P}-ui-nav`, options.variant && options.variant !== 'pill' && `${P}-ui-nav--${options.variant}`, options.className),
  });
  if (options.ariaLabel) root.setAttribute('aria-label', options.ariaLabel);
  if (options.header || options.railHeader) {
    root.append(
      el('div', { className: `${P}-ui-nav__header` }, [
        options.header ? el('div', { className: `${P}-ui-nav__header-full` }, [options.header]) : null,
        options.railHeader ? el('div', { className: `${P}-ui-nav__header-rail` }, [options.railHeader]) : null,
      ])
    );
  }
  root.append(list);
  if (options.footer) root.append(el('div', { className: `${P}-ui-nav__footer` }, [options.footer]));

  function build(nodes: SideNavNode[], into: HTMLUListElement, depth: number, parent: Entry | null): void {
    for (const node of nodes) {
      if (node.type === 'separator') {
        const li = el('li', { className: `${P}-ui-nav__separator` });
        li.setAttribute('role', 'separator');
        into.append(li);
        continue;
      }
      if (node.type === 'group') {
        const heading = node.label === undefined ? null : el('div', { className: `${P}-ui-nav__heading`, id: uid(`${base}-g`), textContent: text(node.label) });
        const sub = el('ul', { className: `${P}-ui-nav__group-list` });
        sub.setAttribute('role', 'list');
        if (heading) sub.setAttribute('aria-labelledby', heading.id);
        into.append(el('li', { className: `${P}-ui-nav__group` }, [heading, sub]));
        build(node.items, sub, depth, parent);
        continue;
      }
      into.append(entry(node, depth, parent));
    }
  }

  function entry(item: SideNavItem, depth: number, parent: Entry | null): HTMLLIElement {
    const label = text(item.label);
    const branch = !!item.children?.length;
    const button = el('button', { type: 'button', className: `${P}-ui-nav__item`, disabled: !!item.disabled, tabIndex: -1 }, [
      item.icon ? kitIcon(item.icon, `${P}-ui-nav__icon`) : null,
      el('span', { className: `${P}-ui-nav__label`, textContent: label }),
    ]);
    button.style.setProperty(`--${P}-nav-depth`, String(depth));
    const badge = el('span', { className: `${P}-ui-nav__badge` });
    if (item.badge === null || item.badge === undefined || item.badge === '') badge.hidden = true;
    else badge.textContent = String(item.badge);
    button.append(badge);
    if (branch) button.append(el('span', { className: `${P}-ui-nav__chevron` }, [kitIcon('chevron-right')]));
    const li = el('li', { className: `${P}-ui-nav__node` }, [button]);
    const key = item.value ?? label;
    const node: Entry = { key, item, label, depth, parent, button, badge, list: null, open: !!item.open };
    if (item.value !== undefined) button.dataset['value'] = item.value;
    if (item.action) button.dataset['action'] = '';
    entries.push(node);
    if (!byKey.has(key)) byKey.set(key, node);
    if (branch && item.children) {
      const sub = el('ul', { className: `${P}-ui-nav__children`, id: uid(`${base}-c`) });
      sub.setAttribute('role', 'list');
      sub.style.setProperty(`--${P}-nav-depth`, String(depth));
      node.list = sub;
      button.setAttribute('aria-controls', sub.id);
      li.append(sub);
      build(item.children, sub, depth + 1, node);
    }
    button.addEventListener('click', (event) => {
      // The chevron always opens and closes, even on a branch that is also a place
      const target = event.target as Element | null;
      if (node.list && !collapsed() && target?.closest?.(`.${P}-ui-nav__chevron`)) setOpen(node, !node.open);
      else activate(node);
    });
    return li;
  }

  build(options.items, list, 0, null);

  const collapsed = () => root.classList.contains(`${P}-ui-nav--collapsed`);
  // Shown: every branch above is open, and in the rail only the top level shows
  const shown = (node: Entry): boolean => {
    if (collapsed() && node.depth > 0) return false;
    for (let up = node.parent; up; up = up.parent) if (!up.open) return false;
    return true;
  };
  const currentEntry = () => (current ? entries.find((e) => e.item.value === current) : undefined);
  // Where the pill sits: the current item, or the nearest shown branch above it
  const trail = (): Entry | undefined => {
    let node = currentEntry();
    while (node && !shown(node)) node = node.parent ?? undefined;
    return node;
  };
  const movePill = pillTracker(list, () => trail()?.button, entries.map((e) => e.button));

  function sync(): void {
    const at = trail();
    const focusable = at && !at.item.disabled ? at : entries.find((e) => shown(e) && !e.item.disabled);
    for (const node of entries) {
      const isCurrent = node.item.value !== undefined && node.item.value === current;
      if (isCurrent) node.button.setAttribute('aria-current', 'page');
      else node.button.removeAttribute('aria-current');
      if (node === at && !isCurrent) node.button.dataset['trail'] = '';
      else delete node.button.dataset['trail'];
      node.button.tabIndex = node === focusable ? 0 : -1;
      if (node.list) {
        node.list.hidden = !node.open;
        node.button.setAttribute('aria-expanded', String(node.open));
      }
      // In the rail the label is hidden: name the button and show it on hover
      if (collapsed()) node.button.title = node.label;
      else node.button.removeAttribute('title');
      if (collapsed()) node.button.setAttribute('aria-label', node.label);
      else node.button.removeAttribute('aria-label');
    }
    movePill();
  }

  function setOpen(node: Entry, open: boolean): void {
    if (!node.list || node.open === open) return;
    node.open = open;
    sync();
    options.onToggle?.(node.key, open);
  }

  function select(value: string, notify: boolean): void {
    const node = entries.find((e) => e.item.value === value && !e.item.action);
    if (!node) return;
    const changed = current !== value;
    current = value;
    for (let up = node.parent; up; up = up.parent) {
      if (!up.open) {
        up.open = true;
        options.onToggle?.(up.key, true);
      }
    }
    sync();
    if (notify && changed) options.onChange?.(value);
  }

  function activate(node: Entry): void {
    if (node.item.disabled) return;
    if (node.item.action) {
      node.item.action();
      return;
    }
    if (node.list) {
      // In the rail a branch can't open: pick its first place instead
      if (collapsed()) {
        const first = node.item.value ?? firstPlace(node);
        if (first) select(first, true);
        return;
      }
      const isNew = node.item.value !== undefined && node.item.value !== current;
      if (isNew) {
        if (!node.open) setOpen(node, true);
        select(node.item.value as string, true);
      } else setOpen(node, !node.open);
      return;
    }
    if (node.item.value !== undefined) select(node.item.value, true);
  }

  const firstPlace = (node: Entry): string | undefined =>
    entries.find((e) => e.item.value !== undefined && !e.item.action && !e.item.disabled && isBelow(e, node))?.item.value;
  const isBelow = (node: Entry, branch: Entry): boolean => {
    for (let up = node.parent; up; up = up.parent) if (up === branch) return true;
    return false;
  };

  root.addEventListener('keydown', (event) => {
    const at = entries.find((e) => e.button === event.target);
    if (!at) return;
    const visible = entries.filter((e) => shown(e) && !e.item.disabled);
    const index = visible.indexOf(at);
    let target: Entry | undefined;
    switch (event.key) {
      case 'ArrowDown':
        target = visible[index + 1] ?? visible[0];
        break;
      case 'ArrowUp':
        target = visible[index - 1] ?? visible[visible.length - 1];
        break;
      case 'Home':
        target = visible[0];
        break;
      case 'End':
        target = visible[visible.length - 1];
        break;
      case 'ArrowRight':
        if (at.list && !collapsed()) {
          if (!at.open) setOpen(at, true);
          else target = visible.find((e) => e.parent === at && !e.item.disabled);
        }
        break;
      case 'ArrowLeft':
        if (at.list && at.open && !collapsed()) setOpen(at, false);
        else if (at.parent) target = at.parent;
        break;
      default:
        return;
    }
    event.preventDefault();
    if (!target) return;
    for (const node of entries) node.button.tabIndex = node === target ? 0 : -1;
    target.button.focus();
  });

  if (options.collapsed) root.classList.add(`${P}-ui-nav--collapsed`);
  if (options.value !== undefined) select(options.value, false);
  else sync();

  return {
    element: root,
    value: () => current,
    setValue: (value, notify = false) => select(value, notify),
    setOpen: (key, open) => {
      const node = byKey.get(key);
      if (node) setOpen(node, open);
    },
    setCollapsed: (on) => {
      root.classList.toggle(`${P}-ui-nav--collapsed`, on);
      sync();
    },
    isCollapsed: collapsed,
    setBadge: (key, badge) => {
      const node = byKey.get(key);
      if (!node?.badge) return;
      const empty = badge === null || badge === '';
      node.badge.hidden = empty;
      node.badge.textContent = empty ? '' : String(badge);
    },
    labelOf: (value) => entries.find((e) => e.item.value === value)?.label ?? '',
    destroy: () => movePill.disconnect(),
  };
}
