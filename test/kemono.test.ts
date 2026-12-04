// With prefix `kdl` the kit must reproduce what kemono-download-button ships today: user themes and
// the restyle layer select by these names. Fixtures were dumped from Kemono's src/ui/kit (styles.ts,
// layers.ts) and the class names its components set.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import * as kit from '../src/index';

const fixture = (name: string) => readFileSync(join(process.cwd(), 'test', 'fixtures', name), 'utf8').replace(/\r\n/g, '\n');
// The one intended difference: px only, never rem (inside a shadow root rem is the page's root size)
const pxOnly = (cssText: string) => cssText.replace("--kdl-radius: 0.5rem;", '--kdl-radius: 8px;');

beforeAll(() => kit.configureKit({ prefix: 'kdl' }));

describe('prefix kdl = the Kemono kit', () => {
  it('kitStyles matches Kemono byte for byte (radius in px)', () => {
    expect(kit.kitStyles('kdl')).toBe(pxOnly(fixture('kemono-kit.css')));
  });

  it('lightDomKitStyles matches, with :is(.kdl-scope, .kdl-scope *) on every kdl-ui rule', () => {
    const light = kit.lightDomKitStyles('kdl');
    expect(light).toBe(pxOnly(fixture('kemono-kit-light.css')));
    expect(light).toContain('.kdl-ui-btn:is(.kdl-scope, .kdl-scope *)');
  });

  it('keeps LAYERS, the host z-index and the root id', () => {
    expect(JSON.parse(fixture('kemono-layers.json'))).toEqual({ LAYERS: kit.LAYERS, HOST_Z_INDEX: kit.HOST_Z_INDEX });
    expect(kit.kitRootId()).toBe('kdl-root');
    expect(kit.getKitRoot().host.id).toBe('kdl-root');
  });

  it('components set only names Kemono knows', () => {
    const known = new Set([
      ...fixture('kemono-ts-names.txt').split('\n').filter(Boolean),
      ...(fixture('kemono-kit.css').match(/kdl-[\w-]*\w/g) ?? []),
      // built from a template in Kemono's button() (`kdl-ui-btn--size-${size}`), no CSS rule of its own
      'kdl-ui-btn--size-default',
    ]);
    const root = document.createElement('div');
    const field = kit.field({ label: 'Name', description: 'd', error: 'e', control: kit.input({ value: 'x' }) });
    const tabs = kit.tabs({ items: [{ value: 'a', label: 'A', content: 'one' }, { value: 'b', label: 'B', content: 'two' }] });
    const d = kit.dialog({ title: 'T', description: 'D', content: 'body', footer: [kit.button({ label: 'OK' })] });
    d.open();
    const s = kit.sheet({ title: 'S', side: 'bottom' });
    s.open();
    const loading = kit.button({ label: 'L', icon: 'download', loading: true });
    root.append(
      kit.button({ label: 'b', variant: 'outline', size: 'sm', iconRight: 'check' }),
      kit.button({ label: 'link', href: '#' }),
      loading,
      field,
      kit.field({ label: 'Switch', control: kit.switchControl(), orientation: 'horizontal' }),
      kit.textarea(),
      kit.select({ options: ['a', 'b'] }),
      kit.checkbox(),
      kit.slider({ showValue: true }),
      kit.card({ title: 't', description: 'd', content: ['c'], footer: ['f'] }),
      kit.badge({ text: 'b', icon: 'check', iconClassName: 'kdl-ui-spin' }),
      kit.separator(),
      tabs,
      kit.progress({ value: 10 }),
      kit.scrollArea({ children: ['x'] }),
      kit.kbd(['Ctrl', 'K']),
      kit.emptyState({ title: 'e', description: 'd', icon: 'info', action: 'a' }),
      kit.skeleton({ pill: true }),
      kit.kitScope([])
    );
    kit.toast({ title: 't', description: 'd', action: { label: 'a', onClick: () => {} }, variant: 'success' });
    const trigger = kit.button({ label: 'p' });
    root.append(trigger);
    kit.popover({ trigger, content: 'x' }).open();
    const used = new Set<string>();
    const collect = (node: ParentNode) =>
      node.querySelectorAll('[class]').forEach((n) => n.getAttribute('class')!.split(/\s+/).forEach((c) => c && used.add(c)));
    collect(root);
    collect(kit.getKitRoot());
    const unknown = [...used].filter((c) => c.startsWith('kdl') && !known.has(c));
    expect(unknown).toEqual([]);
    expect(used.has('kdl-ui-dialog')).toBe(true);
    expect(used.has('kdl-ui-toast')).toBe(true);
    d.close();
    s.close();
  });

  it('uses data-kdl-dismiss-ignore and the kdl style ids', () => {
    kit.toast({ title: 'x' });
    expect(kit.getKitRoot().querySelector('[data-kdl-dismiss-ignore]')).not.toBeNull();
    kit.ensureKit();
    // happy-dom applies <style>, so the light sheet stays a <style> first in <head>
    expect(document.getElementById('kdl-kit-styles')).not.toBeNull();
  });
});
