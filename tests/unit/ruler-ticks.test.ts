import { describe, expect, it } from 'vitest';

import {
  LABEL_OFFSET_PX,
  labelWidthPx,
  MIN_TICK_GAP_PX,
  rulerSteps,
  rulerTicks,
} from '@/ui/preview/ruler-ticks';

const A4_WIDTH = 210;
const A4_HEIGHT = 297;
const PHONE_PX_PER_MM = 0.93;
const SMALL_DRAWER_PX_PER_MM = 0.59;
const DESKTOP_PX_PER_MM = 2.6;

function labelledPositions(lengthMm: number, pxPerMm: number, unit: 'mm' | 'in') {
  return rulerTicks(lengthMm, pxPerMm, unit)
    .filter((tick) => tick.label)
    .map((tick) => ({ start: tick.at * pxPerMm + LABEL_OFFSET_PX, label: tick.label as string }));
}

describe('preview ruler ticks', () => {
  it.each([
    ['phone', PHONE_PX_PER_MM],
    ['small drawer', SMALL_DRAWER_PX_PER_MM],
    ['desktop', DESKTOP_PX_PER_MM],
  ])('keeps labels apart and inside the ruler on %s', (_, pxPerMm) => {
    for (const unit of ['mm', 'in'] as const) {
      for (const length of [A4_WIDTH, A4_HEIGHT]) {
        const labels = labelledPositions(length, pxPerMm, unit);
        expect(labels.length).toBeGreaterThan(0);
        labels.forEach(({ start, label }, index) => {
          const end = start + labelWidthPx(label);
          expect(end).toBeLessThanOrEqual(length * pxPerMm);
          const next = labels[index + 1];
          if (next) expect(next.start).toBeGreaterThan(end);
        });
      }
    }
  });

  it.each([PHONE_PX_PER_MM, SMALL_DRAWER_PX_PER_MM, DESKTOP_PX_PER_MM])(
    'never draws ticks closer than the minimum gap at %s px/mm',
    (pxPerMm) => {
      const ticks = rulerTicks(A4_HEIGHT, pxPerMm, 'mm');
      const gaps = ticks
        .slice(1)
        .map((tick, index) => (tick.at - (ticks[index]?.at ?? 0)) * pxPerMm);
      expect(Math.min(...gaps)).toBeGreaterThanOrEqual(MIN_TICK_GAP_PX);
    },
  );

  it('thins out as the preview shrinks', () => {
    expect(rulerSteps(A4_WIDTH, DESKTOP_PX_PER_MM, 'mm')).toEqual({ tick: 2.5, mid: 5, label: 10 });
    expect(rulerSteps(A4_WIDTH, PHONE_PX_PER_MM, 'mm')).toEqual({ tick: 5, mid: 10, label: 50 });
    expect(rulerSteps(A4_WIDTH, SMALL_DRAWER_PX_PER_MM, 'mm')).toEqual({
      tick: 10,
      mid: undefined,
      label: 50,
    });
  });

  it('labels whole inches and marks the half inch', () => {
    expect(rulerSteps(A4_WIDTH, DESKTOP_PX_PER_MM, 'in')).toEqual({
      tick: 0.125,
      mid: 0.5,
      label: 1,
    });
    const labels = labelledPositions(A4_WIDTH, DESKTOP_PX_PER_MM, 'in').map(({ label }) => label);
    expect(labels).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
  });
});
