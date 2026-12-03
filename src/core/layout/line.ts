import type { SheetConfig } from '@/core/config/schema';
import { roundMm } from '@/core/scene/round';
import type { DashPattern, LineItem, Mm, StyleKey } from '@/core/scene/types';

import { symmetricDash, symmetricDots } from './dash';

type GuideStyle = SheetConfig['style']['guide'];

export function line(
  x1: Mm,
  y1: Mm,
  x2: Mm,
  y2: Mm,
  style: StyleKey,
  dash?: DashPattern,
): LineItem {
  const item: LineItem = {
    t: 'line',
    x1: roundMm(x1),
    y1: roundMm(y1),
    x2: roundMm(x2),
    y2: roundMm(y2),
    style,
  };
  return dash ? { ...item, dash } : item;
}

export function guideDash(length: Mm, guide: GuideStyle): DashPattern | undefined {
  if (guide.pattern === 'solid') return undefined;
  if (guide.pattern === 'dotted') {
    const { gap } = symmetricDots(length, guide.dashTarget);
    return [0, gap];
  }
  const { dash } = symmetricDash(length, guide.dashTarget);
  return [dash, dash];
}

export function guideLine(x1: Mm, y1: Mm, x2: Mm, y2: Mm, guide: GuideStyle): LineItem {
  const length = Math.hypot(x2 - x1, y2 - y1);
  return line(x1, y1, x2, y2, 'guide', guideDash(length, guide));
}
