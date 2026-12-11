import type { KeyValueStore } from './state/storage';

const LABS_KEY = 'gezi.labs';
const OFF = 'off';

// Opt-in em tempo de execução para um recurso em teste público: ?labs=<nome> liga e guarda no
// localStorage; ?labs=off esquece. Sem armazenamento, vale só na visita. O modo caligrafia usou
// este opt-in até ser liberado; o módulo fica, sem uso, para os próximos recursos.
export function labEnabled(lab: string, search: string, store: KeyValueStore | undefined): boolean {
  const requested = new URLSearchParams(search).get('labs');
  if (requested === OFF) {
    try {
      store?.removeItem(LABS_KEY);
    } catch {}
    return false;
  }
  try {
    if (requested === lab) store?.setItem(LABS_KEY, lab);
    return requested === lab || store?.getItem(LABS_KEY) === lab;
  } catch {
    return requested === lab;
  }
}
