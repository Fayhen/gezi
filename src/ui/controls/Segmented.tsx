import type { ComponentChildren } from 'preact';

export type SegmentedOption<T extends string> = {
  value: T;
  label: ComponentChildren;
  accessibleLabel?: string;
};

type SegmentedProps<T extends string> = {
  name: string;
  legend: string;
  legendHidden?: boolean;
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  columns?: number;
  compact?: boolean;
  disabled?: boolean;
};

// Escolha exclusiva como rádios nativos: as setas trocam a opção e o leitor de tela anuncia "1 de 3".
export function Segmented<T extends string>({
  name,
  legend,
  legendHidden = false,
  options,
  value,
  onChange,
  columns,
  compact = false,
  disabled = false,
}: SegmentedProps<T>) {
  return (
    <fieldset class="gz-fieldset" disabled={disabled}>
      <legend class={legendHidden ? 'gz-visually-hidden' : 'gz-label'}>{legend}</legend>
      <div
        class={`gz-segmented${compact ? ' gz-segmented-compact' : ''}`}
        style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}
      >
        {options.map((option) => (
          <label key={option.value} class="gz-segment">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              aria-label={option.accessibleLabel}
            />
            <span class="gz-segment-face">{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
