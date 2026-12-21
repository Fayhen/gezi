import { effect, type ReadonlySignal, type Signal } from '@preact/signals';

export function clampedPage(selected: number, pageCount: number): number {
  return Math.max(0, Math.min(selected, pageCount - 1));
}

// Guarda o índice já limitado: uma folha que encolhe e volta a crescer fica na página que mostrava.
export function keepPageInRange(
  selected: Signal<number>,
  pageCount: ReadonlySignal<number>,
): () => void {
  return effect(() => {
    const inRange = clampedPage(selected.peek(), pageCount.value);
    if (inRange !== selected.peek()) selected.value = inRange;
  });
}
