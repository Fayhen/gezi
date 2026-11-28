import { migrate } from './migrate';
import type { SheetConfig } from './schema';
import { type ValidationResult, validateConfig } from './validate';

export function serializeConfig(config: SheetConfig): string {
  return JSON.stringify(config, null, 2);
}

export function parseConfigJson(text: string): ValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, issues: [{ path: '', code: 'invalid' }] };
  }
  const migrated = migrate(parsed);
  return migrated.ok ? validateConfig(migrated.value) : migrated;
}
