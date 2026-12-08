import { MAX_TRACE_CHARACTERS } from '@/core/config/limits';
import type { SheetConfig, TraceConfig } from '@/core/config/schema';
import type { FieldIssue } from '@/core/config/validate';
import { isPinyinOnly } from '@/core/layout/grid';
import type { Polyphone } from '@/pinyin/pinyin-readings';
import type { I18n } from '@/ui/context';

export type TextLimit = 'under' | 'at-limit' | 'too-many-characters' | 'too-long';

export type ReadingChoice = Polyphone & { selected: string; position: number | undefined };

export function charactersUnavailable(config: SheetConfig): boolean {
  return isPinyinOnly(config);
}

// Conta o que entrou na folha (sem repetidos, sem glifo ou cortados), como o campo Páginas.
export function charactersSummary(
  config: SheetConfig,
  onSheet: string | undefined,
  { m, plural }: I18n,
): string {
  if (charactersUnavailable(config)) return m.panel.summaries.unavailable;
  if (!config.trace) return m.panel.summaries.off;
  return plural(m.calligraphy.characters, [...(onSheet ?? '')].length);
}

export function textLimit(count: number, issue: FieldIssue | undefined): TextLimit {
  if (issue?.code === 'too-big') {
    return issue.params?.max === MAX_TRACE_CHARACTERS ? 'too-many-characters' : 'too-long';
  }
  return count === MAX_TRACE_CHARACTERS ? 'at-limit' : 'under';
}

function firstOccurrences(polyphones: readonly Polyphone[]): Polyphone[] {
  const seen = new Set<string>();
  return polyphones.filter(({ char }) => {
    if (seen.has(char)) return false;
    seen.add(char);
    return true;
  });
}

function repeatedCharacters(polyphones: readonly Polyphone[]): Set<string> {
  const counts = new Map<string, number>();
  for (const { char } of polyphones) counts.set(char, (counts.get(char) ?? 0) + 1);
  return new Set([...counts].filter(([, count]) => count > 1).map(([char]) => char));
}

// A leitura do contexto vem primeiro na lista do pinyin-pro. Com dedupe, só a 1ª ocorrência entra
// na folha; sem ele, um caractere repetido mostra a posição para distinguir os grupos.
export function readingChoices(
  polyphones: readonly Polyphone[],
  trace: TraceConfig,
): ReadingChoice[] {
  const shown = trace.dedupe ? firstOccurrences(polyphones) : [...polyphones];
  const repeated = repeatedCharacters(shown);
  return shown.map((polyphone) => ({
    ...polyphone,
    selected: trace.pinyinOverrides[String(polyphone.index)] ?? polyphone.readings[0] ?? '',
    position: repeated.has(polyphone.char) ? polyphone.index + 1 : undefined,
  }));
}

// Voltar à leitura do contexto apaga a correção: o link fica mais curto.
export function withReading(trace: TraceConfig, choice: Polyphone, reading: string): TraceConfig {
  const { [String(choice.index)]: _previous, ...others } = trace.pinyinOverrides;
  const pinyinOverrides =
    reading === choice.readings[0] ? others : { ...others, [choice.index]: reading };
  return { ...trace, pinyinOverrides };
}
