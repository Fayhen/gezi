import { Icon } from '@/ui/icons/Icon';

import { NumberField } from './NumberField';

type StepperProps = {
  id: string;
  label: string;
  fieldLabel: string;
  decreaseLabel: string;
  increaseLabel: string;
  path: string;
  value: number;
  min: number;
  max: number;
  onValue: (value: number) => void;
};

export function Stepper({
  id,
  label,
  fieldLabel,
  decreaseLabel,
  increaseLabel,
  path,
  value,
  min,
  max,
  onValue,
}: StepperProps) {
  const clamp = (next: number) => Math.min(max, Math.max(min, next));
  return (
    <div class="gz-field">
      <span class="gz-label" id={`${id}-label`}>
        {label}
      </span>
      <fieldset class="gz-stepper" aria-labelledby={`${id}-label`}>
        <button
          type="button"
          class="gz-icon-button gz-stepper-button"
          aria-label={decreaseLabel}
          aria-disabled={value <= min ? 'true' : undefined}
          onClick={() => value > min && onValue(clamp(value - 1))}
        >
          <Icon name="minus" />
        </button>
        <NumberField
          id={id}
          label={fieldLabel}
          labelHidden
          path={path}
          value={value}
          onValue={onValue}
          min={min}
          max={max}
          integer
          class="gz-stepper-field"
        />
        <button
          type="button"
          class="gz-icon-button gz-stepper-button"
          aria-label={increaseLabel}
          aria-disabled={value >= max ? 'true' : undefined}
          onClick={() => value < max && onValue(clamp(value + 1))}
        >
          <Icon name="plus" />
        </button>
      </fieldset>
    </div>
  );
}
