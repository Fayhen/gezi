import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

import { parseDecimal } from '@/i18n';
import { type I18n, useEditor, useI18n } from '@/ui/context';
import { readPath } from '@/ui/paths';

import { describedBy, FieldMessage } from './FieldMessage';

export type NumberUnit = 'mm' | 'percent' | 'percent-of-cell';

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

type TextError = 'not-a-number' | 'not-whole';

type Tone = 'error' | 'warn';

type ErrorContext = {
  i18n: I18n;
  textError: TextError | undefined;
  hasIssue: boolean;
  integer: boolean;
  unit: NumberUnit | undefined;
  bounds: { min: string; max: string; last: string };
};

function textErrorFor(parsed: number | undefined, integer: boolean): TextError | undefined {
  if (parsed === undefined) return 'not-a-number';
  if (integer && !Number.isInteger(parsed)) return 'not-whole';
  return undefined;
}

function fieldError({ i18n, textError, hasIssue, integer, unit, bounds }: ErrorContext) {
  const { m, t } = i18n;
  if (textError === 'not-a-number') return t(m.messages.notANumber, { example: bounds.min });
  if (textError === 'not-whole' || (hasIssue && integer)) return t(m.messages.wholeNumber, bounds);
  if (hasIssue) return t(unit === 'mm' ? m.messages.rangeMm : m.messages.range, bounds);
  return undefined;
}

type Feedback = {
  error: string | undefined;
  message: string | undefined;
  tone: Tone | undefined;
};

function fieldFeedback(
  context: ErrorContext,
  warning?: string,
  externalWarningId?: string,
): Feedback {
  const error = fieldError(context);
  if (error) return { error, message: error, tone: 'error' };
  if (warning) return { error, message: warning, tone: 'warn' };
  return { error, message: undefined, tone: externalWarningId ? 'warn' : undefined };
}

type DescriptionSources = {
  id: string;
  unit: NumberUnit | undefined;
  feedback: Feedback;
  externalWarningId: string | undefined;
  help: string | undefined;
  describedById: string | undefined;
};

function inputDescribedBy({
  id,
  unit,
  feedback,
  externalWarningId,
  help,
  describedById,
}: DescriptionSources) {
  return describedBy(
    unit && `${id}-unit`,
    feedback.message && `${id}-message`,
    !feedback.error && externalWarningId,
    help && `${id}-help`,
    describedById,
  );
}

type DraftOptions = {
  path: string;
  value: number;
  onValue: (value: number) => void;
  integer: boolean;
  displayScale: number;
};

function useDraftText({ path, value, onValue, integer, displayScale }: DraftOptions) {
  const { num } = useI18n();
  const { state } = useEditor();
  const shown = (raw: number) => num(raw * displayScale);
  const [text, setText] = useState(shown(value));
  const [textError, setTextError] = useState<TextError | undefined>();
  const focused = useRef(false);
  const issue = state.issues.value.get(path);

  useEffect(() => {
    if (!focused.current) {
      setText(shown(value));
      setTextError(undefined);
      state.setTextError(path, false);
    }
  }, [value, displayScale]);

  const onInput = (event: Event) => {
    const next = (event.currentTarget as HTMLInputElement).value;
    setText(next);
    const parsed = parseDecimal(next);
    const error = textErrorFor(parsed, integer);
    setTextError(error);
    state.setTextError(path, error !== undefined);
    if (parsed !== undefined && !error) onValue(parsed / displayScale);
  };

  const onFocus = () => {
    focused.current = true;
  };

  const onBlur = () => {
    focused.current = false;
    if (!textError && !issue) setText(shown(value));
  };

  return { text, textError, issue, shown, onInput, onFocus, onBlur };
}

function UnitSuffix({ id, unit }: { id: string; unit: NumberUnit }) {
  const { m } = useI18n();
  const isMm = unit === 'mm';
  const spoken = {
    mm: m.units.mmSpoken,
    percent: m.units.percentPlainSpoken,
    'percent-of-cell': m.units.percentSpoken,
  };
  return (
    <span id={id} class="gz-unit">
      <span aria-hidden="true">{isMm ? m.units.mm : m.units.percent}</span>
      <span class="gz-visually-hidden">{spoken[unit]}</span>
    </span>
  );
}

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
  const i18n = useI18n();
  const { num } = i18n;
  const { state } = useEditor();
  const draft = useDraftText({ path, value, onValue, integer, displayScale });

  const last = readPath(state.config.value, path);
  const lastText = typeof last === 'number' ? draft.shown(last) : '';
  const bounds = { min: num(min * displayScale), max: num(max * displayScale), last: lastText };
  const hasIssue = draft.issue !== undefined;
  const context = { i18n, textError: draft.textError, hasIssue, integer, unit, bounds };
  const feedback = fieldFeedback(context, warning, externalWarningId);
  const { error, message, tone } = feedback;
  const labelClass = labelHidden ? 'gz-visually-hidden' : 'gz-label';
  const inputClass = tone ? `gz-input gz-input-${tone}` : 'gz-input';
  const sources = { id, unit, feedback, externalWarningId, help, describedById };

  return (
    <div class={`gz-field ${className ?? ''}`}>
      {!labelledExternally && (
        <label for={id} class={labelClass}>
          {label}
        </label>
      )}
      <div class={inputClass}>
        <input
          id={id}
          type="text"
          inputMode={integer ? 'numeric' : 'decimal'}
          autoComplete="off"
          spellcheck={false}
          value={draft.text}
          onInput={draft.onInput}
          onFocus={draft.onFocus}
          onBlur={draft.onBlur}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={inputDescribedBy(sources)}
        />
        {unit && <UnitSuffix id={`${id}-unit`} unit={unit} />}
        {inlineEnd}
      </div>
      {help && <FieldMessage id={`${id}-help`} tone="help" text={help} />}
      {message && tone && <FieldMessage id={`${id}-message`} tone={tone} text={message} />}
    </div>
  );
}
