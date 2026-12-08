import type { TraceConfig } from '@/core/config/schema';
import { useI18n } from '@/ui/context';

import { type ReadingChoice, readingChoices, withReading } from './characters-panel';
import { textPolyphones } from './trace-sources';

type ReadingPickerProps = { trace: TraceConfig; onChange: (trace: TraceConfig) => void };

type ReadingRowProps = {
  choice: ReadingChoice;
  stale: boolean;
  onPick: (reading: string) => void;
};

function ReadingRow({ choice, stale, onPick }: ReadingRowProps) {
  const { m, t, num } = useI18n();
  const labelId = `gz-reading-${choice.index}-label`;
  const label =
    choice.position === undefined
      ? t(m.calligraphy.readingOf, { char: choice.char })
      : t(m.calligraphy.readingOfAt, { char: choice.char, position: num(choice.position) });
  return (
    <div class="gz-reading">
      <span id={labelId} class="gz-reading-char">
        <span class="gz-visually-hidden">{label}</span>
        <span class="gz-kai" aria-hidden="true">
          {choice.char}
        </span>
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        class="gz-segmented gz-reading-options"
        style={{ gridTemplateColumns: `repeat(${choice.readings.length}, minmax(0, 1fr))` }}
      >
        {choice.readings.map((reading) => (
          <label key={reading} class="gz-segment">
            <input
              type="radio"
              name={`gz-reading-${choice.index}`}
              value={reading}
              checked={reading === choice.selected}
              disabled={stale}
              onChange={() => onPick(reading)}
            />
            <span class="gz-segment-face">{reading}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

// Uma linha por caractere com mais de uma leitura; a correção vale para aquela posição do texto.
export function ReadingPicker({ trace, onChange }: ReadingPickerProps) {
  const { m } = useI18n();
  const { text, polyphones } = textPolyphones.value;
  const choices = trace.pinyin === 'auto' ? readingChoices(polyphones, trace) : [];
  if (choices.length === 0) return null;
  // A lista do texto anterior fica à mostra (sem salto no painel), mas não grava correções.
  const stale = text !== trace.text;
  return (
    <div class="gz-field gz-readings" aria-busy={stale ? 'true' : undefined}>
      <div>
        <span class="gz-label">{m.calligraphy.readings}</span>
        <p class="gz-help">{m.calligraphy.readingsHelp}</p>
      </div>
      {choices.map((choice) => (
        <ReadingRow
          key={choice.index}
          choice={choice}
          stale={stale}
          onPick={(reading) => onChange(withReading(trace, choice, reading))}
        />
      ))}
    </div>
  );
}
