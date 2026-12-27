import { beforeEach, describe, expect, it, vi } from 'vitest';
import { alert, button, chip, configureKit, el, svgEl } from '../src/index';

beforeEach(() => {
  configureKit({ prefix: 'uik', strings: {}, icons: null });
  document.documentElement.replaceChildren();
});

describe('alert', () => {
  it('renders default variant with status role, info icon, title and description', () => {
    const node = alert({ title: 'Notice', description: 'Something happened.' });
    expect(node.tagName).toBe('DIV');
    expect(node.classList.contains('uik-ui-alert')).toBe(true);
    expect(node.classList.contains('uik-ui-alert--default')).toBe(true);
    expect(node.getAttribute('role')).toBe('status');
    expect(node.querySelector('.uik-ui-alert__icon')).not.toBeNull();
    expect(node.querySelector('.uik-ui-alert__title')?.textContent).toBe('Notice');
    expect(node.querySelector('.uik-ui-alert__description')?.textContent).toBe('Something happened.');
  });

  it('uses role="alert" for destructive and warning, role="status" for default and success', () => {
    expect(alert({ title: 'a', variant: 'default' }).getAttribute('role')).toBe('status');
    expect(alert({ title: 'a', variant: 'success' }).getAttribute('role')).toBe('status');
    expect(alert({ title: 'a', variant: 'warning' }).getAttribute('role')).toBe('alert');
    expect(alert({ title: 'a', variant: 'destructive' }).getAttribute('role')).toBe('alert');
  });

  it('supports Label factories and rich Content descriptions', () => {
    const rich = el('strong', { textContent: 'Bold detail' });
    const node = alert({
      title: () => 'Dynamic title',
      description: () => ['Prefix ', rich],
      className: 'custom-alert',
    });
    expect(node.classList.contains('custom-alert')).toBe(true);
    expect(node.querySelector('.uik-ui-alert__title')?.textContent).toBe('Dynamic title');
    expect(node.querySelector('.uik-ui-alert__description')?.textContent).toBe('Prefix Bold detail');
    expect(node.querySelector('.uik-ui-alert__description strong')).toBe(rich);
  });

  it('omits icon when icon is false, and accepts icon name or custom SVGElement', () => {
    const noIcon = alert({ title: 'Plain', icon: false });
    expect(noIcon.querySelector('.uik-ui-alert__icon')).toBeNull();

    const namedIcon = alert({ title: 'Search', icon: 'search' });
    expect(namedIcon.querySelector('svg.uik-ui-alert__icon')).not.toBeNull();

    const customSvg = svgEl('svg', { viewBox: '0 0 16 16' });
    const withCustom = alert({ title: 'Custom', icon: customSvg });
    expect(withCustom.querySelector('svg')).toBe(customSvg);
    expect(customSvg.classList.contains('uik-ui-alert__icon')).toBe(true);
    expect(customSvg.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders action element and dismissible close button that removes node and calls onDismiss', () => {
    const onDismiss = vi.fn();
    const retry = button({ label: 'Retry', size: 'sm' });
    const host = el('div');
    const node = alert({
      title: 'Failed',
      variant: 'destructive',
      action: retry,
      dismissible: true,
      onDismiss,
    });
    host.append(node);
    expect(node.querySelector('.uik-ui-alert__action')?.firstChild).toBe(retry);

    const closeBtn = node.querySelector<HTMLButtonElement>('.uik-ui-alert__close');
    expect(closeBtn).not.toBeNull();
    expect(closeBtn?.getAttribute('aria-label')).toBe('Dismiss');

    closeBtn!.click();
    expect(node.isConnected).toBe(false);
    expect(host.children.length).toBe(0);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

describe('chip', () => {
  it('renders default variant with label, optional prefix, title and className', () => {
    const node = chip({
      prefix: 'female:',
      label: 'glasses',
      title: 'Tag: female:glasses',
      className: 'my-chip',
    });
    expect(node.tagName).toBe('SPAN');
    expect(node.classList.contains('uik-ui-chip')).toBe(true);
    expect(node.classList.contains('uik-ui-chip--default')).toBe(true);
    expect(node.classList.contains('my-chip')).toBe(true);
    expect(node.title).toBe('Tag: female:glasses');
    expect(node.querySelector('.uik-ui-chip__prefix')?.textContent).toBe('female:');
    expect(node.querySelector('.uik-ui-chip__label')?.textContent).toBe('glasses');
    expect(node.querySelector('button')).toBeNull();
  });

  it('supports all variants and Label factories', () => {
    const variants = ['default', 'secondary', 'outline', 'destructive', 'success', 'warning'] as const;
    for (const variant of variants) {
      const node = chip({ label: () => variant, variant });
      expect(node.classList.contains(`uik-ui-chip--${variant}`)).toBe(true);
      expect(node.querySelector('.uik-ui-chip__label')?.textContent).toBe(variant);
    }
  });

  it('renders custom icon name or SVGElement', () => {
    const withName = chip({ label: 'OK', icon: 'check' });
    expect(withName.querySelector('svg.uik-ui-icon')).not.toBeNull();

    const customSvg = svgEl('svg', { viewBox: '0 0 16 16' });
    const withSvg = chip({ label: 'Custom', icon: customSvg });
    expect(withSvg.querySelector('svg')).toBe(customSvg);
    expect(customSvg.classList.contains('uik-ui-icon')).toBe(true);
  });

  it('handles onClick and active state with accessible button and aria-pressed', () => {
    const onClick = vi.fn();
    const node = chip({ label: 'Filter', variant: 'outline', active: true, onClick });
    expect(node.classList.contains('uik-ui-chip--clickable')).toBe(true);
    expect(node.classList.contains('uik-ui-chip--active')).toBe(true);
    expect(node.dataset['state']).toBe('active');

    const mainBtn = node.querySelector<HTMLButtonElement>('button.uik-ui-chip__body');
    expect(mainBtn).not.toBeNull();
    expect(mainBtn?.getAttribute('aria-pressed')).toBe('true');

    mainBtn!.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('handles onRemove independently and stops propagation so onClick does not fire', () => {
    const onClick = vi.fn();
    const onRemove = vi.fn();
    const node = chip({
      prefix: 'artist:',
      label: 'kuro',
      variant: 'secondary',
      onClick,
      onRemove,
      removeLabel: 'Remove artist:kuro',
    });
    expect(node.classList.contains('uik-ui-chip--removable')).toBe(true);
    const removeBtn = node.querySelector<HTMLButtonElement>('.uik-ui-chip__remove');
    expect(removeBtn).not.toBeNull();
    expect(removeBtn?.getAttribute('aria-label')).toBe('Remove artist:kuro');

    removeBtn!.click();
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();

    node.querySelector<HTMLButtonElement>('.uik-ui-chip__body')!.click();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});
