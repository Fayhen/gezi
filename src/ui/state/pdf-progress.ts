export const PROGRESS_DELAY_MS = 300;

export type Timers = {
  setTimeout: (callback: () => void, ms: number) => unknown;
  clearTimeout: (handle: unknown) => void;
};

export type DelayedFlag = { start: () => void; stop: () => void };

// SPEC-04: o botão só mostra progresso quando a geração passa de 300 ms.
export function delayedFlag(
  onChange: (visible: boolean) => void,
  delay = PROGRESS_DELAY_MS,
  timers: Timers = globalThis as unknown as Timers,
): DelayedFlag {
  let handle: unknown;
  let visible = false;
  return {
    start() {
      timers.clearTimeout(handle);
      handle = timers.setTimeout(() => {
        visible = true;
        onChange(true);
      }, delay);
    },
    stop() {
      timers.clearTimeout(handle);
      handle = undefined;
      if (visible) {
        visible = false;
        onChange(false);
      }
    },
  };
}
