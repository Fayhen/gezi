import { roundMm } from '../scene/round';
import type { Item, Mm, Page } from '../scene/types';
import { DEFAULT_DASH_TARGET, symmetricDash } from './dash';

export type TianCellPageOptions = { cell: Mm; margin: Mm; dashTarget?: Mm };

export function layoutTianCellPage({
  cell,
  margin,
  dashTarget = DEFAULT_DASH_TARGET,
}: TianCellPageOptions): Page {
  const left = roundMm(margin);
  const top = roundMm(margin);
  const right = roundMm(margin + cell);
  const bottom = roundMm(margin + cell);
  const centerX = roundMm(margin + cell / 2);
  const centerY = roundMm(margin + cell / 2);
  const { dash } = symmetricDash(cell, dashTarget);

  const guides: Item[] = [
    {
      t: 'line',
      x1: left,
      y1: centerY,
      x2: right,
      y2: centerY,
      style: 'guide',
      dash: [dash, dash],
    },
    {
      t: 'line',
      x1: centerX,
      y1: top,
      x2: centerX,
      y2: bottom,
      style: 'guide',
      dash: [dash, dash],
    },
  ];
  const outline: Item = {
    t: 'rect',
    x: left,
    y: top,
    w: roundMm(cell),
    h: roundMm(cell),
    style: 'outline',
  };

  const size = roundMm(cell + 2 * margin);
  return { width: size, height: size, items: [...guides, outline] };
}
