// Na primeira visita, o que carrega antes de o service worker assumir (o modo caligrafia, fatias
// de fonte) não passa por ele (workerStart 0). Pedir de novo, já sob o worker, guarda no cache.
function cacheWhatTheWorkerMissed(scope: string): void {
  const missed = new Set<string>();
  const refetch = () => {
    if (!navigator.serviceWorker.controller) return;
    for (const url of missed) void fetch(url).catch(() => undefined);
    missed.clear();
  };
  const isMissed = (entry: PerformanceResourceTiming) =>
    entry.workerStart === 0 && entry.name.startsWith(scope);
  new PerformanceObserver((list) => {
    const entries = list.getEntries() as PerformanceResourceTiming[];
    for (const entry of entries.filter(isMissed)) missed.add(entry.name);
    refetch();
  }).observe({ type: 'resource', buffered: true });
  navigator.serviceWorker.addEventListener('controllerchange', refetch, { once: true });
}

export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  if (!navigator.serviceWorker.controller) cacheWhatTheWorkerMissed(`${location.origin}${base}`);
  void navigator.serviceWorker.register(`${base}sw.js`, { scope: base });
}
