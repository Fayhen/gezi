import type { KeyValueStore } from './state/storage';

const LABS_KEY = 'gezi.labs';
const CALLIGRAPHY = 'calligraphy';
const OFF = 'off';
const TRACE_FRAGMENT = /^#?(.*&)?t=/;

export function hasTraceFragment(hash: string): boolean {
  return TRACE_FRAGMENT.test(hash);
}

// Até a v1.1, o modo caligrafia só aparece por opt-in: ?labs=calligraphy (guardado; ?labs=off
// desliga) ou um link que já traga o texto no fragmento. Sem armazenamento, vale só na visita.
export function calligraphyEnabled(
  search: string,
  hash: string,
  store: KeyValueStore | undefined,
): boolean {
  const requested = new URLSearchParams(search).get('labs');
  if (requested === OFF) {
    try {
      store?.removeItem(LABS_KEY);
    } catch {}
    return false;
  }
  try {
    if (requested === CALLIGRAPHY) store?.setItem(LABS_KEY, CALLIGRAPHY);
    return (
      requested === CALLIGRAPHY ||
      store?.getItem(LABS_KEY) === CALLIGRAPHY ||
      hasTraceFragment(hash)
    );
  } catch {
    return requested === CALLIGRAPHY || hasTraceFragment(hash);
  }
}
