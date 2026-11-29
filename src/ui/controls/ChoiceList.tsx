import type { ComponentChildren } from 'preact';

export type Choice<T extends string> = { value: T; label: ComponentChildren };

type CheckboxListProps<T extends string> = {
  name: string;
  legend: string;
  options: ReadonlyArray<Choice<T>>;
  values: readonly T[];
  onChange: (values: T[]) => void;
};

export function CheckboxList<T extends string>({
  name,
  legend,
  options,
  values,
  onChange,
}: CheckboxListProps<T>) {
  const toggle = (value: T, checked: boolean) =>
    onChange(
      options
        .map((option) => option.value)
        .filter((option) => (option === value ? checked : values.includes(option))),
    );
  return (
    <fieldset class="gz-fieldset">
      <legend class="gz-label">{legend}</legend>
      <div class="gz-choice-list">
        {options.map((option) => (
          <label key={option.value} class="gz-choice">
            <input
              type="checkbox"
              name={name}
              value={option.value}
              checked={values.includes(option.value)}
              onChange={(event) => toggle(option.value, event.currentTarget.checked)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type RadioListProps<T extends string> = {
  name: string;
  legend: string;
  legendHidden?: boolean;
  options: ReadonlyArray<Choice<T>>;
  value: T;
  onChange: (value: T) => void;
};

export function RadioList<T extends string>({
  name,
  legend,
  legendHidden = false,
  options,
  value,
  onChange,
}: RadioListProps<T>) {
  return (
    <fieldset class="gz-fieldset">
      <legend class={legendHidden ? 'gz-visually-hidden' : 'gz-label'}>{legend}</legend>
      <div class="gz-choice-list">
        {options.map((option) => (
          <label key={option.value} class="gz-choice">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
