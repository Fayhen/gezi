import { useRef, useState } from 'preact/hooks';
import { parseConfigJson, serializeConfig } from '../../../core/config/json';
import { decodeConfig } from '../../../core/config/url';
import { DEFAULT_PRESET_ID } from '../../../core/presets';
import { useEditor, useI18n } from '../../context';
import { FieldMessage } from '../../controls/FieldMessage';
import { downloadBlob } from '../../download';
import { Icon } from '../../icons/Icon';
import type { SavedTemplate } from '../../state/storage';

const SETTINGS_FILE = 'gezi-settings.json';

type Status = { tone: 'help' | 'error'; text: string };

function MyTemplates() {
  const { m, t } = useI18n();
  const { state, storage } = useEditor();
  const [templates, setTemplates] = useState<SavedTemplate[]>(() => storage.templates());
  const [name, setName] = useState('');

  const persist = (next: SavedTemplate[]) => {
    if (storage.saveTemplates(next)) setTemplates(next);
  };
  const save = (event: Event) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || !storage.available) return;
    const others = templates.filter((template) => template.name !== trimmed);
    persist([...others, { name: trimmed, query: state.query.value }]);
    setName('');
  };

  return (
    <div class="gz-control">
      <h3 class="gz-label gz-subheading">{m.advanced.myTemplates}</h3>
      {!storage.available && (
        <FieldMessage
          id="gz-templates-unavailable"
          tone="warn"
          text={m.advanced.storageUnavailable}
        />
      )}
      {storage.available && templates.length === 0 && <p class="gz-help">{m.advanced.empty}</p>}
      {templates.length > 0 && (
        <ul class="gz-templates" aria-label={m.advanced.savedList}>
          {templates.map((template) => (
            <li key={template.name} class="gz-template">
              <button
                type="button"
                class="gz-button gz-button-quiet gz-template-open"
                aria-label={t(m.advanced.load, { name: template.name })}
                onClick={() => {
                  const decoded = decodeConfig(template.query);
                  state.load(decoded.config, decoded.presetId, decoded.warnings);
                }}
              >
                {template.name}
              </button>
              <button
                type="button"
                class="gz-icon-button"
                aria-label={t(m.advanced.remove, { name: template.name })}
                onClick={() => persist(templates.filter((other) => other.name !== template.name))}
              >
                <Icon name="trash" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form class="gz-inline-form" onSubmit={save}>
        <div class="gz-input">
          <input
            type="text"
            class="gz-text-input"
            value={name}
            aria-label={m.advanced.templateName}
            placeholder={m.advanced.templateName}
            onInput={(event) => setName(event.currentTarget.value)}
          />
        </div>
        <button
          type="submit"
          class="gz-button gz-button-secondary"
          aria-disabled={!storage.available || name.trim() === '' ? 'true' : undefined}
        >
          {m.advanced.save}
        </button>
      </form>
    </div>
  );
}

function SettingsFile() {
  const { m, t } = useI18n();
  const { state } = useEditor();
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status | undefined>();

  const onFile = async (event: Event) => {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    const result = parseConfigJson(await file.text());
    (event.currentTarget as HTMLInputElement).value = '';
    if (result.ok) {
      state.load(result.config, DEFAULT_PRESET_ID);
      setStatus({ tone: 'help', text: m.advanced.imported });
      return;
    }
    const field = result.issues[0]?.path;
    setStatus({
      tone: 'error',
      text: field ? t(m.advanced.importFieldFailed, { field }) : m.advanced.importFailed,
    });
  };

  return (
    <div class="gz-control">
      <h3 class="gz-label gz-subheading">{m.advanced.settings}</h3>
      <div class="gz-button-row">
        <button
          type="button"
          class="gz-button gz-button-secondary"
          aria-describedby="gz-settings-help"
          onClick={() =>
            downloadBlob(
              new Blob([serializeConfig(state.config.value)], { type: 'application/json' }),
              SETTINGS_FILE,
            )
          }
        >
          <Icon name="download" />
          {m.advanced.export}
        </button>
        <button
          type="button"
          class="gz-button gz-button-secondary"
          aria-describedby="gz-settings-help"
          onClick={() => input.current?.click()}
        >
          <Icon name="upload" />
          {m.advanced.import}
        </button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          class="gz-visually-hidden"
          tabIndex={-1}
          aria-hidden="true"
          onChange={onFile}
        />
      </div>
      <p id="gz-settings-help" class="gz-help">
        {m.advanced.fileHelp}
      </p>
      <div role="status">
        {status && <FieldMessage id="gz-settings-status" tone={status.tone} text={status.text} />}
      </div>
    </div>
  );
}

export function AdvancedSection() {
  const { m } = useI18n();
  const { state, storage } = useEditor();
  return (
    <>
      <MyTemplates />
      <SettingsFile />
      <button
        type="button"
        class="gz-button gz-button-quiet gz-restore"
        onClick={() => {
          storage.forgetSheet();
          state.loadPreset(DEFAULT_PRESET_ID);
        }}
      >
        <Icon name="restore" />
        {m.advanced.restore}
      </button>
    </>
  );
}
