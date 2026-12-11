import type { PreviewUnit } from '@/ui/state/storage';

const MM_PER_INCH = 25.4;

export const MIN_TICK_GAP_PX = 4;
export const LABEL_OFFSET_PX = 2;
const LABEL_DIGIT_PX = 5.5;
const LABEL_CLEARANCE_PX = 6;
const STEP_TOLERANCE = 1e-6;

export type TickSize = 'minor' | 'mid' | 'major';

export type Tick = { at: number; size: TickSize; label?: string | undefined };

export type RulerSteps = { tick: number; mid: number | undefined; label: number };

type UnitScale = { mmPerUnit: number; ladder: readonly number[]; smallestLabelStep: number };

const UNIT_SCALES: Record<PreviewUnit, UnitScale> = {
  mm: { mmPerUnit: 1, ladder: [2.5, 5, 10, 20, 50, 100], smallestLabelStep: 10 },
  in: { mmPerUnit: MM_PER_INCH, ladder: [1 / 8, 1 / 4, 1 / 2, 1, 2, 5], smallestLabelStep: 1 },
};

function isMultiple(value: number, step: number): boolean {
  const ratio = value / step;
  return Math.abs(ratio - Math.round(ratio)) < STEP_TOLERANCE;
}

function firstFitting(steps: readonly number[], fits: (step: number) => boolean): number {
  return steps.find(fits) ?? (steps.at(-1) as number);
}

export function labelWidthPx(label: string): number {
  return label.length * LABEL_DIGIT_PX;
}

function labelText(value: number): string {
  return String(Math.round(value));
}

function labelSpacingPx(length: number, step: number): number {
  const widestLabel = labelText(Math.floor(length / step) * step);
  return labelWidthPx(widestLabel) + LABEL_OFFSET_PX + LABEL_CLEARANCE_PX;
}

export function rulerSteps(lengthMm: number, pxPerMm: number, unit: PreviewUnit): RulerSteps {
  const { mmPerUnit, ladder, smallestLabelStep } = UNIT_SCALES[unit];
  const pxPerUnit = pxPerMm * mmPerUnit;
  const length = lengthMm / mmPerUnit;
  const label = firstFitting(
    ladder.filter((step) => step >= smallestLabelStep),
    (step) => step * pxPerUnit >= labelSpacingPx(length, step),
  );
  const dividers = ladder.filter((step) => step <= label && isMultiple(label, step));
  const tick = firstFitting(dividers, (step) => step * pxPerUnit >= MIN_TICK_GAP_PX);
  const mid = dividers
    .filter((step) => step > tick && step < label && isMultiple(step, tick))
    .at(-1);
  return { tick, mid, label };
}

function tickSize(value: number, { mid, label }: RulerSteps): TickSize {
  if (isMultiple(value, label)) return 'major';
  return mid !== undefined && isMultiple(value, mid) ? 'mid' : 'minor';
}

export function rulerTicks(lengthMm: number, pxPerMm: number, unit: PreviewUnit): Tick[] {
  const { mmPerUnit } = UNIT_SCALES[unit];
  const steps = rulerSteps(lengthMm, pxPerMm, unit);
  const lengthPx = lengthMm * pxPerMm;
  const count = Math.floor(lengthMm / mmPerUnit / steps.tick + STEP_TOLERANCE);
  return Array.from({ length: count + 1 }, (_, index) => {
    const value = index * steps.tick;
    const at = value * mmPerUnit;
    const size = tickSize(value, steps);
    const text = labelText(value);
    const fitsBeforeEnd = at * pxPerMm + LABEL_OFFSET_PX + labelWidthPx(text) <= lengthPx;
    const labelled = size === 'major' && index > 0 && fitsBeforeEnd;
    return { at, size, label: labelled ? text : undefined };
  });
}
