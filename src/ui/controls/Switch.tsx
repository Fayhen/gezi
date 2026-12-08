import { describedBy, FieldMessage } from './FieldMessage';

type SwitchProps = {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  help?: string | undefined;
  warning?: string | undefined;
  tag?: string | undefined;
  disabled?: boolean | undefined;
  describedById?: string | undefined;
};

export function Switch({
  id,
  label,
  checked,
  onChange,
  help,
  warning,
  tag,
  disabled,
  describedById,
}: SwitchProps) {
  const labelId = `${id}-label`;
  const helpId = `${id}-help`;
  const warningId = `${id}-warning`;
  return (
    <div class="gz-switch-row">
      <div class="gz-switch-text">
        <span id={labelId} class="gz-label">
          {label}
          {tag && <span class="gz-kai gz-tag">{tag}</span>}
        </span>
        {help && <FieldMessage id={helpId} tone="help" text={help} />}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        class="gz-switch"
        aria-checked={checked ? 'true' : 'false'}
        aria-labelledby={labelId}
        aria-describedby={describedBy(help && helpId, warning && warningId, describedById)}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span class="gz-switch-track" aria-hidden="true">
          <span class="gz-switch-knob" />
        </span>
      </button>
      {warning && <FieldMessage id={warningId} tone="warn" text={warning} />}
    </div>
  );
}
