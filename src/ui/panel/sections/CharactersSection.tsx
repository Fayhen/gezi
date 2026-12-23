import { batch } from '@preact/signals';
import { useRef } from 'preact/hooks';

import { DEFAULT_TRACE } from '@/core/config/defaults';
import {
  countTraceCharacters,
  MAX_TRACE_CHARACTERS,
  MAX_TRACE_TEXT_LENGTH,
  type TraceConfig,
} from '@/core/config/schema';
import { STROKE_FRAME_MIN } from '@/core/layout/stroke-order';
import { fillPage, fillsPage, maxTraceCopies } from '@/core/layout/trace';
import type { Warning, WarningCode } from '@/core/scene/types';
import { withText } from '@/core/trace/overrides';
import { GRID_NAMES } from '@/i18n/grid-names';
import { setTrace } from '@/ui/calligraphy/calligraphy-runtime';
import { charactersUnavailable, textLimit } from '@/ui/calligraphy/characters-panel';
import { ReadingPicker } from '@/ui/calligraphy/ReadingPicker';
import { retryStrokes } from '@/ui/calligraphy/trace-sources';
import { useEditor, useI18n } from '@/ui/context';
import { describedBy, FieldMessage } from '@/ui/controls/FieldMessage';
import { NumberField } from '@/ui/controls/NumberField';
import { Stepper } from '@/ui/controls/Stepper';
import { Switch } from '@/ui/controls/Switch';
import { Icon } from '@/ui/icons/Icon';
import type { EditorState } from '@/ui/state/editor-state';
import { warningsFor, warningText } from '@/ui/warning-text';

const PERCENT = 100;
const OPACITY_MIN = 0.15;
const OPACITY_MAX = 0.4;
const UNAVAILABLE_ID = 'gz-trace-unavailable';
const BAND_MESSAGE_ID = 'gz-trace-pinyin-message';
const FILL_PAGE_HELP_ID = 'gz-trace-fill-page-help';
const STROKE_MESSAGE_ID = 'gz-trace-strokes-message';

type TraceControlProps = { trace: TraceConfig; update: (trace: TraceConfig) => void };

type MessageTone = 'info' | 'warn' | 'error';

type ActionMessageProps = {
  id: string;
  tone: MessageTone;
  text: string;
  action: string;
  onAction: () => void;
};

function InfoIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.25" />
      <path d="M12 11v5.5M12 7.8v.2" />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.25" />
      <path d="M12 7.5v5.5M12 15.8v.2" />
    </svg>
  );
}

const TONE_ICONS = {
  info: InfoIcon,
  warn: () => <Icon name="warning" size={18} />,
  error: ErrorIcon,
} as const;

function ActionMessage({ id, tone, text, action, onAction }: ActionMessageProps) {
  const ToneIcon = TONE_ICONS[tone];
  return (
    <div id={id} class={`gz-action-message gz-action-message-${tone}`}>
      <p>
        <ToneIcon />
        <span>{text}</span>
      </p>
      <button type="button" class="gz-link-button" onClick={onAction}>
        {action}
      </button>
    </div>
  );
}

function withBand(state: EditorState, trace: TraceConfig): void {
  batch(() => {
    setTrace(state, trace);
    if (trace.pinyin === 'auto') state.edit({ pinyin: { enabled: true } });
  });
}

// Leva à seção Grade: abre a aba no celular e o grupo no desktop, e foca o controle pedido.
function revealGrid(focus = 'input[name="gz-grid-kind"]:checked'): void {
  document.getElementById('gz-tab-grid')?.click();
  const heading = document.getElementById('gz-heading-grid');
  if (heading?.getAttribute('aria-expanded') === 'false') heading.click();
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>(focus)?.focus();
  });
}

function FillSwitch({
  trace,
  unavailable,
}: {
  trace: TraceConfig | undefined;
  unavailable: boolean;
}) {
  const { m } = useI18n();
  const { state } = useEditor();
  const toggle = (on: boolean) => {
    if (on) {
      withBand(state, state.switchedOffTrace.value ?? DEFAULT_TRACE);
      return;
    }
    batch(() => {
      setTrace(state, undefined);
      state.switchedOffTrace.value = trace;
    });
  };
  return (
    <Switch
      id="gz-trace"
      label={m.calligraphy.fill}
      help={unavailable ? m.calligraphy.unavailableHelp : m.calligraphy.fillHelp}
      checked={trace !== undefined}
      // Um link pode trazer texto para uma grade sem células: desligar continua possível.
      disabled={unavailable && !trace}
      describedById={unavailable ? UNAVAILABLE_ID : undefined}
      onChange={toggle}
    />
  );
}

function textError(trace: TraceConfig, state: EditorState, i18n: ReturnType<typeof useI18n>) {
  const { m, t, num } = i18n;
  const issue = state.issues.value.get('trace.text');
  const limit = textLimit(countTraceCharacters(trace.text), issue);
  if (limit === 'too-many-characters') {
    return {
      tone: 'error',
      text: t(m.calligraphy.tooManyCharacters, { max: num(MAX_TRACE_CHARACTERS) }),
    } as const;
  }
  if (limit === 'too-long') {
    return {
      tone: 'error',
      text: t(m.calligraphy.textTooLong, { max: num(MAX_TRACE_TEXT_LENGTH) }),
    } as const;
  }
  if (limit === 'at-limit') {
    return {
      tone: 'help',
      text: t(m.calligraphy.atLimit, { max: num(MAX_TRACE_CHARACTERS) }),
    } as const;
  }
  return undefined;
}

function TextField({ trace, update }: TraceControlProps) {
  const i18n = useI18n();
  const { m, t, num } = i18n;
  const { state } = useEditor();
  const count = { count: num(countTraceCharacters(trace.text)), max: num(MAX_TRACE_CHARACTERS) };
  const limit = textError(trace, state, i18n);
  const warning = warningsFor(
    i18n,
    state.warnings.value,
    state.config.value,
    (item) => item.path === 'trace.text',
  );
  const composing = useRef(false);
  const commit = (event: Event) => {
    const text = (event.currentTarget as HTMLTextAreaElement).value;
    if (text !== trace.text) update(withText(trace, text));
  };
  const onInput = (event: Event) => {
    if (!composing.current) commit(event);
  };
  const onCompositionEnd = (event: Event) => {
    composing.current = false;
    commit(event);
  };
  return (
    <div class="gz-field">
      <div class="gz-label-row">
        <label for="gz-trace-text" class="gz-label">
          {m.calligraphy.text}
        </label>
        <span id="gz-trace-count" class="gz-count">
          <span aria-hidden="true">{t(m.calligraphy.count, count)}</span>
          <span class="gz-visually-hidden">{t(m.calligraphy.countLabel, count)}</span>
        </span>
      </div>
      <textarea
        id="gz-trace-text"
        class={`gz-textarea gz-kai${limit?.tone === 'error' ? ' gz-textarea-error' : ''}`}
        rows={2}
        maxLength={MAX_TRACE_TEXT_LENGTH}
        lang="zh-Hans"
        spellcheck={false}
        autoComplete="off"
        // O Preact reescreve o value que difere da prop; no meio de uma composição isso apaga o
        // pinyin que a pessoa está digitando e pode cancelar o IME.
        value={composing.current ? undefined : trace.text}
        aria-invalid={limit?.tone === 'error' ? 'true' : undefined}
        aria-describedby={describedBy(
          'gz-trace-count',
          'gz-trace-text-help',
          limit && 'gz-trace-text-limit',
          warning && 'gz-trace-text-warning',
        )}
        onInput={onInput}
        onCompositionStart={() => {
          composing.current = true;
        }}
        onCompositionEnd={onCompositionEnd}
      />
      <FieldMessage id="gz-trace-text-help" tone="help" text={m.calligraphy.textHelp} />
      {limit && <FieldMessage id="gz-trace-text-limit" tone={limit.tone} text={limit.text} />}
      {warning && <FieldMessage id="gz-trace-text-warning" tone="warn" text={warning} />}
    </div>
  );
}

function RowSteppers({ trace, update }: TraceControlProps) {
  const i18n = useI18n();
  const { m, t, plural } = i18n;
  const { state } = useEditor();
  const { cols, rows } = state.scene.value.summary;
  const rowsMax = Math.max(1, rows);
  const copiesMax = maxTraceCopies(cols);
  const warningFor = (...codes: WarningCode[]) =>
    warningsFor(i18n, state.warnings.value, state.config.value, (item) =>
      codes.includes(item.code),
    );
  const rowsAboveMax = trace.rowsPerChar > rowsMax;
  const copiesAboveMax = copiesMax > 0 && trace.traceCopies > copiesMax;
  return (
    <>
      <Stepper
        id="gz-trace-rows"
        label={m.calligraphy.rowsPerChar}
        fieldLabel={m.calligraphy.rowsPerCharField}
        decreaseLabel={
          rowsAboveMax
            ? t(m.calligraphy.rowsToMax, { rows: plural(m.calligraphy.rows, rowsMax) })
            : m.calligraphy.fewerRows
        }
        increaseLabel={m.calligraphy.moreRows}
        path="trace.rowsPerChar"
        value={trace.rowsPerChar}
        min={1}
        max={rowsMax}
        warning={warningFor('trace-rows-per-char-reduced')}
        onValue={(rowsPerChar) => update({ ...trace, rowsPerChar })}
      />
      <Stepper
        id="gz-trace-copies"
        label={m.calligraphy.copies}
        fieldLabel={m.calligraphy.copiesField}
        decreaseLabel={
          copiesAboveMax
            ? t(m.calligraphy.copiesToMax, { copies: plural(m.calligraphy.copyCount, copiesMax) })
            : m.calligraphy.fewerCopies
        }
        increaseLabel={m.calligraphy.moreCopies}
        path="trace.traceCopies"
        value={trace.traceCopies}
        min={0}
        max={copiesMax}
        help={m.calligraphy.copiesHelp}
        warning={warningFor('trace-copies-reduced', 'trace-no-room-for-copies')}
        onValue={(traceCopies) => update({ ...trace, traceCopies })}
      />
    </>
  );
}

function FillPageButton({ trace, update }: TraceControlProps) {
  const { m } = useI18n();
  const { state } = useEditor();
  const { summary } = state.scene.value;
  const filled = state.validation.value.ok && fillsPage(trace, summary);
  return (
    <div class="gz-field">
      <button
        type="button"
        class="gz-button gz-button-secondary"
        aria-disabled={filled ? 'true' : undefined}
        aria-describedby={FILL_PAGE_HELP_ID}
        onClick={() => !filled && update(fillPage(trace, summary))}
      >
        {m.calligraphy.fillPage}
      </button>
      <FieldMessage id={FILL_PAGE_HELP_ID} tone="help" text={m.calligraphy.fillPageHelp} />
    </div>
  );
}

function IntensityControl({ trace, update }: TraceControlProps) {
  const { m, t, num } = useI18n();
  const percent = Math.round(trace.traceOpacity * PERCENT);
  const slider = Math.min(OPACITY_MAX * PERCENT, Math.max(OPACITY_MIN * PERCENT, percent));
  const fill =
    ((slider - OPACITY_MIN * PERCENT) / ((OPACITY_MAX - OPACITY_MIN) * PERCENT)) * PERCENT;
  const setOpacity = (traceOpacity: number) => update({ ...trace, traceOpacity });
  return (
    <div class="gz-control">
      <label class="gz-label" for="gz-trace-opacity">
        {m.calligraphy.intensity}
      </label>
      <div class="gz-cell-row">
        <input
          class="gz-range"
          type="range"
          min={OPACITY_MIN * PERCENT}
          max={OPACITY_MAX * PERCENT}
          step={1}
          value={slider}
          style={{ '--gz-range-fill': `${fill}%` }}
          aria-label={m.calligraphy.intensitySlider}
          aria-valuetext={t(m.units.valueWithUnit, {
            value: num(slider),
            unit: m.units.percentPlainSpoken,
          })}
          onInput={(event) => setOpacity(Number(event.currentTarget.value) / PERCENT)}
        />
        <NumberField
          id="gz-trace-opacity"
          label={m.calligraphy.intensity}
          path="trace.traceOpacity"
          value={trace.traceOpacity}
          onValue={setOpacity}
          min={OPACITY_MIN}
          max={OPACITY_MAX}
          unit="percent"
          displayScale={PERCENT}
          labelledExternally
          class="gz-cell-field"
        />
      </div>
    </div>
  );
}

function PinyinSwitches({ trace, update }: TraceControlProps) {
  const i18n = useI18n();
  const { m, t } = i18n;
  const { state } = useEditor();
  const needsBand = state.warnings.value.some((item) => item.code === 'trace-pinyin-needs-band');
  // Com a ordem dos traços ligada, a faixa desligada vale para os dois: uma mensagem só, que
  // diz isso, no lugar de duas iguais com a mesma ação.
  const bandWarning = trace.strokeOrder
    ? m.calligraphy.bandOffPinyinAndStrokes
    : warningsFor(
        i18n,
        state.warnings.value,
        state.config.value,
        (item) => item.code === 'trace-pinyin-needs-band',
      );
  return (
    <>
      <Switch
        id="gz-trace-pinyin"
        label={m.calligraphy.autoPinyin}
        help={t(m.calligraphy.autoPinyinHelp, { band: GRID_NAMES.none.name })}
        checked={trace.pinyin === 'auto'}
        describedById={needsBand ? BAND_MESSAGE_ID : undefined}
        onChange={(on) => withBand(state, { ...trace, pinyin: on ? 'auto' : 'off' })}
      />
      {needsBand && bandWarning && (
        <ActionMessage
          id={BAND_MESSAGE_ID}
          tone="warn"
          text={bandWarning}
          action={m.calligraphy.turnOnBand}
          onAction={() => state.edit({ pinyin: { enabled: true } })}
        />
      )}
      <StrokeOrderControls trace={trace} update={update} />
      <Switch
        id="gz-trace-dedupe"
        label={m.calligraphy.dedupe}
        help={m.calligraphy.dedupeHelp}
        checked={trace.dedupe}
        onChange={(dedupe) => update({ ...trace, dedupe })}
      />
    </>
  );
}

type StrokeMessage = {
  tone: MessageTone;
  code: WarningCode;
  action?: { label: string; run: () => void } | undefined;
};

function strokeMessage(
  warning: Warning,
  state: EditorState,
  i18n: ReturnType<typeof useI18n>,
  update: (trace: TraceConfig) => void,
  trace: TraceConfig,
): StrokeMessage {
  const { m, t, plural, num } = i18n;
  const rowsNeeded = Number(warning.params?.rowsNeeded);
  switch (warning.code) {
    case 'trace-stroke-order-needs-band':
      return {
        tone: 'warn',
        code: warning.code,
        action: {
          label: m.calligraphy.turnOnBand,
          run: () => state.edit({ pinyin: { enabled: true } }),
        },
      };
    case 'trace-strokes-unavailable':
      return {
        tone: 'error',
        code: warning.code,
        action: { label: m.calligraphy.retry, run: retryStrokes },
      };
    case 'trace-stroke-order-no-room':
      return {
        tone: 'info',
        code: warning.code,
        action: { label: m.calligraphy.adjustColumns, run: () => revealGrid('#gz-cols') },
      };
    case 'trace-stroke-order-small-frame':
      return {
        tone: 'info',
        code: warning.code,
        action: {
          label: t(m.calligraphy.useBand, { size: num(STROKE_FRAME_MIN) }),
          run: () => state.edit({ pinyin: { height: STROKE_FRAME_MIN } }),
        },
      };
    case 'trace-stroke-order-sampled':
      return {
        tone: 'info',
        code: warning.code,
        action: Number.isFinite(rowsNeeded)
          ? {
              label: t(m.calligraphy.useRows, { rows: plural(m.calligraphy.rows, rowsNeeded) }),
              run: () => update({ ...trace, rowsPerChar: rowsNeeded }),
            }
          : undefined,
      };
    default:
      return { tone: 'info', code: warning.code };
  }
}

// Uma mensagem por vez, a mais urgente primeiro: sem faixa ou sem colunas, os outros avisos não
// se aplicam; offline vem antes de caracteres sem dados e da sequência resumida.
const STROKE_WARNING_ORDER: readonly WarningCode[] = [
  'trace-stroke-order-needs-band',
  'trace-stroke-order-no-room',
  'trace-strokes-unavailable',
  'trace-stroke-order-small-frame',
  'trace-stroke-order-sampled',
  'trace-missing-strokes',
];

function StrokeSample() {
  return (
    <span class="gz-stroke-sample" aria-hidden="true">
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
        <path class="gz-stroke-sample-done" d="M10 12h16M7 20h22" />
        <path class="gz-stroke-sample-new" d="M18 12v17" />
      </svg>
    </span>
  );
}

function StrokeOrderControls({ trace, update }: TraceControlProps) {
  const i18n = useI18n();
  const { m } = i18n;
  const { state } = useEditor();
  const on = trace.strokeOrder === true;
  const { cols } = state.scene.value.summary;
  // Desligado, o layout não avisa: a grade de uma coluna explica aqui por que o switch está
  // desabilitado (design, tela 19).
  const noRoomWhileOff: Warning[] =
    !on && cols < 2
      ? [{ code: 'trace-stroke-order-no-room', path: 'trace.strokeOrder', params: { cols } }]
      : [];
  const warnings = [...state.warnings.value, ...noRoomWhileOff].filter(
    (item) => item.path === 'trace.strokeOrder',
  );
  const first = STROKE_WARNING_ORDER.map((code) =>
    warnings.find((item) => item.code === code),
  ).find((item) => item !== undefined);
  const noRoom = first?.code === 'trace-stroke-order-no-room';
  const sharedBandMessage =
    first?.code === 'trace-stroke-order-needs-band' && trace.pinyin === 'auto';
  const shown = sharedBandMessage ? undefined : first;
  const message = shown && strokeMessage(shown, state, i18n, update, trace);
  const describedById = sharedBandMessage ? BAND_MESSAGE_ID : message && STROKE_MESSAGE_ID;
  const text = shown && warningText(i18n, shown, state.config.value);
  return (
    <>
      <div class="gz-stroke-order-row">
        <Switch
          id="gz-trace-strokes"
          label={m.calligraphy.strokeOrder}
          help={m.calligraphy.strokeOrderHelp}
          checked={on}
          disabled={noRoom && !on}
          describedById={describedById}
          onChange={(strokeOrder) => update({ ...trace, strokeOrder })}
        />
        <StrokeSample />
      </div>
      {message?.action && text && (
        <ActionMessage
          id={STROKE_MESSAGE_ID}
          tone={message.tone}
          text={text}
          action={message.action.label}
          onAction={message.action.run}
        />
      )}
      {message && !message.action && text && (
        <p id={STROKE_MESSAGE_ID} class="gz-stroke-note">
          <InfoIcon />
          <span>{text}</span>
        </p>
      )}
    </>
  );
}

function UnavailableMessage() {
  const i18n = useI18n();
  const { m } = i18n;
  const { state } = useEditor();
  const text = warningsFor(
    i18n,
    [{ code: 'trace-needs-cells', path: 'grid.kind' }],
    state.config.value,
    () => true,
  );
  return (
    <ActionMessage
      id={UNAVAILABLE_ID}
      tone="info"
      text={text ?? ''}
      action={m.calligraphy.pickGrid}
      onAction={() => revealGrid()}
    />
  );
}

export function CharactersSection() {
  const { m } = useI18n();
  const { state } = useEditor();
  const config = state.draft.value;
  const { trace } = config;
  const unavailable = charactersUnavailable(config);
  const update = (next: TraceConfig) => setTrace(state, next);
  return (
    <>
      {unavailable && <UnavailableMessage />}
      <FillSwitch trace={trace} unavailable={unavailable} />
      <div role="status" class="gz-trace-status">
        {state.modelFontLoading.value && (
          <p class="gz-help gz-loading">{m.calligraphy.loadingFont}</p>
        )}
      </div>
      {trace && (
        <fieldset class="gz-trace-controls" disabled={unavailable}>
          <legend class="gz-visually-hidden">{m.panel.sections.characters}</legend>
          <TextField trace={trace} update={update} />
          <RowSteppers trace={trace} update={update} />
          <FillPageButton trace={trace} update={update} />
          <IntensityControl trace={trace} update={update} />
          <PinyinSwitches trace={trace} update={update} />
          <ReadingPicker trace={trace} onChange={update} />
        </fieldset>
      )}
    </>
  );
}
