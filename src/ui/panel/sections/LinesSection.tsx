import { useState } from 'preact/hooks';
import type { SheetConfig } from '../../../core/config/schema';
import type { HexColor } from '../../../core/config/types';
import { useEditor, useI18n } from '../../context';
import { NumberField } from '../../controls/NumberField';
import { Segmented } from '../../controls/Segmented';

export const STROKE_MIN = 0.05;
export const STROKE_MAX = 1;

// SPEC-06: os quatro estilos de cor, com os valores de docs/design/tokens.css (--gz-style-*).
export const LINE_STYLES = {
  red: { line: '#D23F31', guide: '#E89A92' },
  green: { line: '#2E7D4F', guide: '#9CC7AC' },
  black: { line: '#2B2B2B', guide: '#A6A6A6' },
  blue: { line: '#2F5FA7', guide: '#9DB5DC' },
} as const satisfies Record<string, { line: HexColor; guide: HexColor }>;

export type LineStyleId = keyof typeof LINE_STYLES;
type StyleChoice = LineStyleId | 'custom';

const STYLE_IDS = Object.keys(LINE_STYLES) as LineStyleId[];

export function matchingStyle(style: SheetConfig['style']): LineStyleId | undefined {
  const same = (a: string, b: string) => a.toUpperCase() === b.toUpperCase();
  return STYLE_IDS.find(
    (id) =>
      same(style.outline.color, LINE_STYLES[id].line) &&
      same(style.divider.color, LINE_STYLES[id].line) &&
      same(style.guide.color, LINE_STYLES[id].guide),
  );
}

function colorsFor(line: HexColor, guide: HexColor) {
  return {
    style: {
      outline: { color: line },
      divider: { color: line },
      pinyinLine: { color: line },
      guide: { color: guide },
    },
  };
}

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
          ...STYLE_IDS.map((id) => ({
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
