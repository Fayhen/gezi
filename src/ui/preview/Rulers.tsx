import type { PreviewUnit } from '@/ui/state/storage';

import { LABEL_OFFSET_PX, rulerTicks, type Tick } from './ruler-ticks';

const RULER_PX = 20;
const TICK_LENGTH = { minor: 4, mid: 7, major: 10 } as const;

type RulerTickProps = { tick: Tick; position: number; horizontal: boolean };

function RulerTick({ tick, position, horizontal }: RulerTickProps) {
  const start = RULER_PX - TICK_LENGTH[tick.size];
  if (horizontal) {
    return (
      <g>
        <line class="gz-ruler-tick" x1={position} x2={position} y1={start} y2={RULER_PX} />
        {tick.label && (
          <text class="gz-ruler-text" x={position + LABEL_OFFSET_PX} y={9}>
            {tick.label}
          </text>
        )}
      </g>
    );
  }
  return (
    <g>
      <line class="gz-ruler-tick" y1={position} y2={position} x1={start} x2={RULER_PX} />
      {tick.label && (
        <text
          class="gz-ruler-text"
          x={9}
          y={position + LABEL_OFFSET_PX}
          transform={`rotate(-90 9 ${position + LABEL_OFFSET_PX})`}
          text-anchor="end"
        >
          {tick.label}
        </text>
      )}
    </g>
  );
}

type RulerProps = {
  orientation: 'horizontal' | 'vertical';
  lengthMm: number;
  startMarginMm: number;
  endMarginMm: number;
  pxPerMm: number;
  unit: PreviewUnit;
};

export function Ruler({
  orientation,
  lengthMm,
  startMarginMm,
  endMarginMm,
  pxPerMm,
  unit,
}: RulerProps) {
  const length = lengthMm * pxPerMm;
  const horizontal = orientation === 'horizontal';
  const width = horizontal ? length : RULER_PX;
  const height = horizontal ? RULER_PX : length;
  const along = (mm: number) => mm * pxPerMm;
  const band = (from: number, to: number) =>
    horizontal
      ? { x: along(from), y: 0, width: along(to - from), height: RULER_PX }
      : { x: 0, y: along(from), width: RULER_PX, height: along(to - from) };
  const limit = (mm: number) =>
    horizontal
      ? { x1: along(mm), y1: 0, x2: along(mm), y2: RULER_PX }
      : { x1: 0, y1: along(mm), x2: RULER_PX, y2: along(mm) };

  return (
    <svg
      class={`gz-ruler gz-ruler-${orientation}`}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      focusable="false"
    >
      <rect class="gz-ruler-bg" x="0" y="0" width={width} height={height} />
      <rect class="gz-ruler-margin" {...band(0, startMarginMm)} />
      <rect class="gz-ruler-margin" {...band(lengthMm - endMarginMm, lengthMm)} />
      {rulerTicks(lengthMm, pxPerMm, unit).map((tick) => (
        <RulerTick key={tick.at} tick={tick} position={along(tick.at)} horizontal={horizontal} />
      ))}
      <line class="gz-ruler-limit" {...limit(startMarginMm)} />
      <line class="gz-ruler-limit" {...limit(lengthMm - endMarginMm)} />
    </svg>
  );
}
