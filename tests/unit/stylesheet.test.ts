import { afterEach, describe, expect, it, vi } from 'vitest';

type FakeLink = {
  rel: string;
  href: string;
  removed: boolean;
  listeners: Map<string, () => void>;
  addEventListener: (type: string, listener: () => void) => void;
  remove: () => void;
};

function fakeDocument() {
  const links: FakeLink[] = [];
  const document = {
    createElement: () => {
      const link: FakeLink = {
        rel: '',
        href: '',
        removed: false,
        listeners: new Map(),
        addEventListener: (type, listener) => link.listeners.set(type, listener),
        remove: () => {
          link.removed = true;
        },
      };
      return link;
    },
    head: { append: (link: FakeLink) => links.push(link) },
  };
  return { document, links };
}

async function freshLoader() {
  vi.resetModules();
  const { loadStylesheet } = await import('@/ui/stylesheet');
  return loadStylesheet;
}

describe('loadStylesheet', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks for each stylesheet once', async () => {
    const { document, links } = fakeDocument();
    vi.stubGlobal('document', document);
    const loadStylesheet = await freshLoader();
    const first = loadStylesheet('/a.css');
    expect(loadStylesheet('/a.css')).toBe(first);
    links[0]?.listeners.get('load')?.();
    await expect(first).resolves.toBeUndefined();
    expect(links).toHaveLength(1);
  });

  it('forgets a failure, so the next call tries again', async () => {
    const { document, links } = fakeDocument();
    vi.stubGlobal('document', document);
    const loadStylesheet = await freshLoader();
    const failed = loadStylesheet('/a.css');
    links[0]?.listeners.get('error')?.();
    await expect(failed).rejects.toThrow('/a.css');
    expect(links[0]?.removed).toBe(true);

    const retry = loadStylesheet('/a.css');
    expect(retry).not.toBe(failed);
    links[1]?.listeners.get('load')?.();
    await expect(retry).resolves.toBeUndefined();
  });
});
