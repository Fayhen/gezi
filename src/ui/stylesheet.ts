const requested = new Map<string, Promise<void>>();

// O Astro junta o CSS de qualquer import() da ilha no <head> da página; com ?url + <link> o
// arquivo só baixa quando é pedido.
export function loadStylesheet(href: string): Promise<void> {
  const known = requested.get(href);
  if (known) return known;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  const loaded = new Promise<void>((resolve, reject) => {
    link.addEventListener('load', () => resolve());
    link.addEventListener('error', () => reject(new Error(`stylesheet ${href}`)));
  });
  requested.set(href, loaded);
  document.head.append(link);
  return loaded;
}
