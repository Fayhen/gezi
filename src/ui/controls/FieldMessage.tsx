import { Icon } from '@/ui/icons/Icon';

export type MessageTone = 'help' | 'warn' | 'error';

type FieldMessageProps = { id: string; tone: MessageTone; text: string };

const ICONS = { warn: 'warning', error: 'error' } as const;

export function FieldMessage({ id, tone, text }: FieldMessageProps) {
  if (tone === 'help') {
    return (
      <p id={id} class="gz-help">
        {text}
      </p>
    );
  }
  return (
    <p id={id} class={`gz-message gz-message-${tone}`}>
      <Icon name={ICONS[tone]} size={18} />
      <span>{text}</span>
    </p>
  );
}

export function describedBy(...ids: Array<string | false | undefined>): string | undefined {
  const present = ids.filter(Boolean);
  return present.length > 0 ? present.join(' ') : undefined;
}
