import { useState } from 'preact/hooks';
import type { SheetConfig } from '../../../core/config/schema';
import {
  colorsFor,
  LINE_STYLE_IDS,
  LINE_STYLES,
  type LineStyleId,
  matchingStyle,
} from '../../../core/config/styles';
import type { HexColor } from '../../../core/config/types';
import { useEditor, useI18n } from '../../context';
import { NumberField } from '../../controls/NumberField';
import { Segmented } from '../../controls/Segmented';

export const STROKE_MIN = 0.05;
export const STROKE_MAX = 1;

type StyleChoice = LineStyleId | 'custom';

function StyleSwatch({ line, guide }: { line: string; guide: string }) {
  return (
    <svg class="gz-swatch" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <rect
        x="2"
        y="2"
        width="24"
        height="24"
        class="gz-swatch-paper"
        stroke={line}
        stroke-width="1.5"
      />
      <path d="M14 2v24M2 14h24" stroke={guide} stroke-width="1" stroke-dasharray="2 2" />
    </svg>
  );
}

export function LinesSection() {
  const { m } = useI18n();
  const { state } = useEditor();
  const { style } = state.draft.value;
  const matched = matchingStyle(style);
  const [customOpen, setCustomOpen] = useState(false);
  const choice: StyleChoice = customOpen || !matched ? 'custom' : matched;
  const setWidth = (key: 'outline' | 'divider' | 'guide', width: number) =>
    state.edit({ style: { [key]: { width } } });

  return (
    <>
      <Segmented<StyleChoice>
        name="gz-line-style"
        legend={m.lines.style}
        value={choice}
        columns={5}
        compact
        onChange={(next) => {
          if (next === 'custom') {
            setCustomOpen(true);
            return;
          }
          setCustomOpen(false);
          state.edit(colorsFor(LINE_STYLES[next].line, LINE_STYLES[next].guide));
        }}
        options={[
          ...LINE_STYLE_IDS.map((id) => ({
            value: id,
            label: (
              <span class="gz-style-face">
                <StyleSwatch line={LINE_STYLES[id].line} guide={LINE_STYLES[id].guide} />
                <span>{m.lines.styles[id]}</span>
              </span>
            ),
          })),
          {
            value: 'custom' as const,
            label: (
              <span class="gz-style-face">
                <StyleSwatch line={style.outline.color} guide={style.guide.color} />
                <span>{m.lines.styles.custom}</span>
              </span>
            ),
          },
        ]}
      />
      {choice === 'custom' && (
        <div class="gz-field-row gz-field-row-2">
          <label class="gz-field gz-color-field">
            <span class="gz-label">{m.lines.lineColor}</span>
            <input
              type="color"
              value={style.outline.color.toLowerCase()}
              onInput={(event) =>
                state.edit(colorsFor(event.currentTarget.value as HexColor, style.guide.color))
              }
            />
          </label>
          <label class="gz-field gz-color-field">
            <span class="gz-label">{m.lines.guideColor}</span>
            <input
              type="color"
              value={style.guide.color.toLowerCase()}
              onInput={(event) =>
                state.edit(colorsFor(style.outline.color, event.currentTarget.value as HexColor))
              }
            />
          </label>
        </div>
      )}
      <fieldset class="gz-fieldset">
        <legend class="gz-label">{m.lines.thickness}</legend>
        <div class="gz-field-row">
          {(['outline', 'divider', 'guide'] as const).map((key) => (
            <NumberField
              key={key}
              id={`gz-width-${key}`}
              label={m.lines[key]}
              path={`style.${key}.width`}
              value={style[key].width}
              onValue={(width) => setWidth(key, width)}
              min={STROKE_MIN}
              max={STROKE_MAX}
              unit="mm"
              class="gz-field-sublabel"
            />
          ))}
        </div>
      </fieldset>
      <Segmented
        name="gz-guide-pattern"
        legend={m.lines.pattern}
        value={style.guide.pattern}
        onChange={(pattern) => state.edit({ style: { guide: { pattern } } })}
        options={(['dashed', 'dotted', 'solid'] as const).map((pattern) => ({
          value: pattern,
          label: m.lines.patterns[pattern],
        }))}
      />
    </>
  );
}

export function linesSummary(style: SheetConfig['style'], m: ReturnType<typeof useI18n>['m']) {
  const matched = matchingStyle(style);
  return (
    <>
      <StyleSwatch line={style.outline.color} guide={style.guide.color} />
      {`${matched ? m.lines.styles[matched] : m.lines.styles.custom} · ${m.lines.patterns[style.guide.pattern]}`}
    </>
  );
}
