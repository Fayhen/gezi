import { useState } from 'preact/hooks';

import { GRID_KINDS, type GridKind } from '@/core/config/schema';
import { GRID_NAMES } from '@/i18n/grid-names';
import { useEditor, useI18n } from '@/ui/context';
import { NumberField } from '@/ui/controls/NumberField';
import { Segmented } from '@/ui/controls/Segmented';
import { Switch } from '@/ui/controls/Switch';
import { GridIcon } from '@/ui/icons/Icon';
import { warningsFor } from '@/ui/warning-text';

export const CELL_MIN = 6;
export const CELL_MAX = 30;
const CELL_STEP = 0.5;
const QUICK_SIZES = [9, 12, 16, 20] as const;
const GAP_MAX = 50;
const COUNT_MAX = 200;
const INNER_MIN = 0.3;
const INNER_MAX = 0.8;
const PERCENT = 100;

const KINDS_WITH_INNER_SQUARE: readonly GridKind[] = ['huigong', 'mihuigong'];

function GridKindPicker() {
  const i18n = useI18n();
  const { m, t } = i18n;
  const { state } = useEditor();
  const current = state.draft.value.grid.kind;
  const [dismissed, setDismissed] = useState<GridKind | undefined>();
  const currentName = GRID_NAMES[current];
  return (
    <fieldset class="gz-fieldset">
      <legend class="gz-label gz-legend-split">
        <span>{m.grid.type}</span>
        <span class="gz-legend-value">
          <span class="gz-kai">{currentName.compact}</span> · {currentName.pinyin}
        </span>
      </legend>
      <div class="gz-grid-kinds">
        {GRID_KINDS.map((kind) => {
          const name = GRID_NAMES[kind];
          const tipId = `gz-grid-tip-${kind}`;
          return (
            <label
              key={kind}
              class="gz-grid-kind"
              data-tip-hidden={dismissed === kind ? '' : undefined}
              onMouseLeave={() => setDismissed(undefined)}
            >
              <input
                type="radio"
                name="gz-grid-kind"
                value={kind}
                checked={kind === current}
                onChange={() => state.edit({ grid: { kind } })}
                onBlur={() => setDismissed(undefined)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setDismissed(kind);
                }}
                aria-label={t(m.grid.kindLabel, { name: name.name, pinyin: name.pinyin })}
                aria-describedby={tipId}
              />
              <span class="gz-grid-kind-face" aria-hidden="true">
                <GridIcon kind={kind} />
                <span class="gz-kai">{name.glyph}</span>
              </span>
              <span id={tipId} role="tooltip" class="gz-tooltip">
                <span class="gz-kai gz-tooltip-title">{name.name}</span> {name.pinyin}
                <span class="gz-tooltip-text">{m.grid.hints[kind]}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function CellSizeControl() {
  const i18n = useI18n();
  const { m, t, num } = i18n;
  const { state } = useEditor();
  const cell = state.draft.value.grid.cell;
  const setCell = (value: number) => state.edit({ grid: { cell: value } });
  const slider = Math.min(CELL_MAX, Math.max(CELL_MIN, cell));
  const fill = ((slider - CELL_MIN) / (CELL_MAX - CELL_MIN)) * PERCENT;
  const warning = warningsFor(
    i18n,
    state.warnings.value,
    state.config.value,
    (item) => item.code === 'grid-does-not-fit' || item.code === 'trace-small-cell',
  );
  return (
    <div class="gz-control">
      <label class="gz-label" for="gz-cell">
        {m.grid.cell}
      </label>
      <div class="gz-cell-row">
        <input
          class="gz-range"
          type="range"
          min={CELL_MIN}
          max={CELL_MAX}
          step={CELL_STEP}
          value={slider}
          style={{ '--gz-range-fill': `${fill}%` }}
          aria-label={m.grid.cellSlider}
          aria-valuetext={t(m.units.valueWithUnit, { value: num(slider), unit: m.units.mmSpoken })}
          onInput={(event) => setCell(Number(event.currentTarget.value))}
        />
        <NumberField
          id="gz-cell"
          label={m.grid.cell}
          path="grid.cell"
          value={cell}
          onValue={setCell}
          min={CELL_MIN}
          max={CELL_MAX}
          unit="mm"
          warning={warning}
          labelledExternally
          class="gz-cell-field"
        />
      </div>
      <fieldset class="gz-chips" aria-label={m.grid.quickSizes}>
        {QUICK_SIZES.map((size) => (
          <button
            key={size}
            type="button"
            class="gz-chip"
            aria-pressed={cell === size ? 'true' : 'false'}
            onClick={() => setCell(size)}
          >
            {t(m.grid.quickSize, { size: num(size) })}
          </button>
        ))}
      </fieldset>
    </div>
  );
}

type CountFieldProps = { axis: 'cols' | 'rows' };

function CountField({ axis }: CountFieldProps) {
  const i18n = useI18n();
  const { m } = i18n;
  const { state } = useEditor();
  const requested = state.draft.value.grid[axis];
  const laidOut = state.scene.value.summary[axis];
  const isAuto = requested === 'auto';
  const path = `grid.${axis}`;
  const warning = warningsFor(
    i18n,
    state.warnings.value,
    state.config.value,
    (item) => item.path === path,
  );
  return (
    <NumberField
      id={`gz-${axis}`}
      label={axis === 'cols' ? m.grid.cols : m.grid.rows}
      path={path}
      value={isAuto ? laidOut : requested}
      onValue={(value) => state.edit({ grid: { [axis]: value } })}
      min={1}
      max={COUNT_MAX}
      integer
      warning={warning}
      inlineEnd={
        <button
          type="button"
          class="gz-auto"
          aria-pressed={isAuto ? 'true' : 'false'}
          aria-label={axis === 'cols' ? m.grid.colsAuto : m.grid.rowsAuto}
          onClick={() => state.edit({ grid: { [axis]: isAuto ? laidOut || 1 : 'auto' } })}
        >
          <span aria-hidden="true">{m.grid.auto}</span>
        </button>
      }
    />
  );
}

export function GridSection() {
  const i18n = useI18n();
  const { m } = i18n;
  const { state } = useEditor();
  const { grid } = state.draft.value;
  const hasCells = grid.kind !== 'none';
  const rowGapWarning = warningsFor(
    i18n,
    state.warnings.value,
    state.config.value,
    (item) => item.path === 'grid.rowGap',
  );
  return (
    <>
      <GridKindPicker />
      {hasCells && <CellSizeControl />}
      <div class="gz-field-row">
        {hasCells && <CountField axis="cols" />}
        <CountField axis="rows" />
        <NumberField
          id="gz-row-gap"
          label={m.grid.rowGap}
          path="grid.rowGap"
          value={grid.rowGap}
          onValue={(value) => state.edit({ grid: { rowGap: value } })}
          min={0}
          max={GAP_MAX}
          unit="mm"
          warning={rowGapWarning}
        />
      </div>
      {hasCells && (
        <div class="gz-field-row gz-field-row-2">
          <NumberField
            id="gz-col-gap"
            label={m.grid.colGap}
            path="grid.colGap"
            value={grid.colGap}
            onValue={(value) => state.edit({ grid: { colGap: value } })}
            min={0}
            max={GAP_MAX}
            unit="mm"
          />
          {KINDS_WITH_INNER_SQUARE.includes(grid.kind) && (
            <NumberField
              id="gz-inner"
              label={m.grid.inner}
              path="grid.innerRatio"
              value={grid.innerRatio}
              onValue={(value) => state.edit({ grid: { innerRatio: value } })}
              min={INNER_MIN}
              max={INNER_MAX}
              unit="percent-of-cell"
              displayScale={PERCENT}
            />
          )}
        </div>
      )}
      {hasCells && (
        <Switch
          id="gz-fit"
          label={m.grid.fit}
          help={m.grid.fitHelp}
          checked={grid.fit === 'fill-width'}
          onChange={(checked) => state.edit({ grid: { fit: checked ? 'fill-width' : 'exact' } })}
        />
      )}
      <Segmented
        name="gz-valign"
        legend={m.grid.vAlign}
        value={grid.vAlign}
        onChange={(vAlign) => state.edit({ grid: { vAlign } })}
        options={[
          { value: 'top', label: m.grid.vAlignTop },
          { value: 'center', label: m.grid.vAlignCenter },
        ]}
      />
    </>
  );
}
