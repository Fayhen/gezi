// O Astro junta o CSS de qualquer import() da ilha no <head> da página; com ?url + <link> o
// arquivo só baixa quando é pedido.
export function loadStylesheet(href: string): void {
  if (document.querySelector(`link[href="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.append(link);
}
