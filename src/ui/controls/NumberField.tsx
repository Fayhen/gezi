import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

import { parseDecimal } from '@/i18n';
import { useEditor, useI18n } from '@/ui/context';
import { readPath } from '@/ui/paths';

import { describedBy, FieldMessage } from './FieldMessage';

export type NumberUnit = 'mm' | 'percent';

type NumberFieldProps = {
  id: string;
  label: string;
  labelHidden?: boolean | undefined;
  labelledExternally?: boolean | undefined;
  path: string;
  value: number;
  onValue: (value: number) => void;
  min: number;
  max: number;
  unit?: NumberUnit | undefined;
  integer?: boolean | undefined;
  displayScale?: number | undefined;
  warning?: string | undefined;
  externalWarningId?: string | undefined;
  help?: string | undefined;
  describedById?: string | undefined;
  inlineEnd?: ComponentChildren | undefined;
  class?: string | undefined;
};

export function NumberField({
  id,
  label,
  labelHidden = false,
  labelledExternally = false,
  path,
  value,
  onValue,
  min,
  max,
  unit,
  integer = false,
  displayScale = 1,
  warning,
  externalWarningId,
  help,
  describedById,
  inlineEnd,
  class: className,
}: NumberFieldProps) {
  const { m, t, num } = useI18n();
  const { state } = useEditor();
  const shown = (raw: number) => num(raw * displayScale);
  const [text, setText] = useState(shown(value));
  const [textError, setTextError] = useState<'not-a-number' | 'not-whole' | undefined>();
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) {
      setText(shown(value));
      setTextError(undefined);
    }
  }, [value, displayScale]);

  const issue = state.issues.value.get(path);
  const last = readPath(state.config.value, path);
  const lastText = typeof last === 'number' ? shown(last) : '';
  const bounds = { min: num(min * displayScale), max: num(max * displayScale), last: lastText };
  let error: string | undefined;
  if (textError === 'not-a-number') {
    error = t(m.messages.notANumber, { example: num(min * displayScale) });
  } else if (textError === 'not-whole' || (issue && integer)) {
    error = t(m.messages.wholeNumber, bounds);
  } else if (issue) error = t(unit === 'mm' ? m.messages.rangeMm : m.messages.range, bounds);

  const unitId = `${id}-unit`;
  const messageId = `${id}-message`;
  const helpId = `${id}-help`;
  const tone = error ? 'error' : warning || externalWarningId ? 'warn' : undefined;
  const ownMessage = Boolean(error || warning);

  const onInput = (event: Event) => {
    const next = (event.currentTarget as HTMLInputElement).value;
    setText(next);
    const parsed = parseDecimal(next);
    const error =
      parsed === undefined
        ? 'not-a-number'
        : integer && !Number.isInteger(parsed)
          ? 'not-whole'
          : undefined;
    setTextError(error);
    state.setTextError(path, error !== undefined);
    if (parsed !== undefined && !error) onValue(parsed / displayScale);
  };

  return (
    <div class={`gz-field ${className ?? ''}`}>
      {!labelledExternally && (
        <label for={id} class={labelHidden ? 'gz-visually-hidden' : 'gz-label'}>
          {label}
        </label>
      )}
      <div class={`gz-input${tone ? ` gz-input-${tone}` : ''}`}>
        <input
          id={id}
          type="text"
          inputMode={integer ? 'numeric' : 'decimal'}
          autoComplete="off"
          spellcheck={false}
          value={text}
          onInput={onInput}
          onFocus={() => {
            focused.current = true;
          }}
          onBlur={() => {
            focused.current = false;
            if (!textError && !issue) setText(shown(value));
          }}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy(
            unit && unitId,
            ownMessage && messageId,
            !error && externalWarningId,
            help && helpId,
            describedById,
          )}
        />
        {unit && (
          <span id={unitId} class="gz-unit">
            <span aria-hidden="true">{unit === 'mm' ? m.units.mm : m.units.percent}</span>
            <span class="gz-visually-hidden">
              {unit === 'mm' ? m.units.mmSpoken : m.units.percentSpoken}
            </span>
          </span>
        )}
        {inlineEnd}
      </div>
      {help && <FieldMessage id={helpId} tone="help" text={help} />}
      {ownMessage && tone && (
        <FieldMessage id={messageId} tone={tone} text={error ?? warning ?? ''} />
      )}
    </div>
  );
}
