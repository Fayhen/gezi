import type { GridKind, SheetConfig } from '@/core/config/schema';
import type { LineItem, Mm } from '@/core/scene/types';

import { guideLine } from './line';

type GuideStyle = SheetConfig['style']['guide'];
type CellBox = { x: Mm; y: Mm; size: Mm };

function crossGuides({ x, y, size }: CellBox, guide: GuideStyle): LineItem[] {
  const middle = size / 2;
  return [
    guideLine(x, y + middle, x + size, y + middle, guide),
    guideLine(x + middle, y, x + middle, y + size, guide),
  ];
}

function diagonalGuides({ x, y, size }: CellBox, guide: GuideStyle): LineItem[] {
  return [guideLine(x, y, x + size, y + size, guide), guideLine(x + size, y, x, y + size, guide)];
}

function thirdsGuides({ x, y, size }: CellBox, guide: GuideStyle): LineItem[] {
  return [1 / 3, 2 / 3].flatMap((fraction) => [
    guideLine(x, y + size * fraction, x + size, y + size * fraction, guide),
    guideLine(x + size * fraction, y, x + size * fraction, y + size, guide),
  ]);
}

function innerSquareGuides({ x, y, size }: CellBox, ratio: number, guide: GuideStyle): LineItem[] {
  const side = size * ratio;
  const left = x + (size - side) / 2;
  const top = y + (size - side) / 2;
  const right = left + side;
  const bottom = top + side;
  return [
    guideLine(left, top, right, top, guide),
    guideLine(right, top, right, bottom, guide),
    guideLine(right, bottom, left, bottom, guide),
    guideLine(left, bottom, left, top, guide),
  ];
}

export function cellGuides(
  kind: GridKind,
  cell: CellBox,
  innerRatio: number,
  guide: GuideStyle,
): LineItem[] {
  switch (kind) {
    case 'tian':
      return crossGuides(cell, guide);
    case 'mi':
      return [...crossGuides(cell, guide), ...diagonalGuides(cell, guide)];
    case 'jing':
      return thirdsGuides(cell, guide);
    case 'huigong':
      return innerSquareGuides(cell, innerRatio, guide);
    case 'mihuigong':
      return [
        ...crossGuides(cell, guide),
        ...diagonalGuides(cell, guide),
        ...innerSquareGuides(cell, innerRatio, guide),
      ];
    case 'fang':
    case 'none':
      return [];
  }
}
