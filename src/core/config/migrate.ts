import type { FieldIssue } from './validate';

export const CURRENT_VERSION = 1;

export type MigrationResult = { ok: true; value: unknown } | { ok: false; issues: FieldIssue[] };

function versionOf(input: unknown): unknown {
  return typeof input === 'object' && input !== null ? (input as { v?: unknown }).v : undefined;
}

export function migrate(input: unknown): MigrationResult {
  if (versionOf(input) === CURRENT_VERSION) return { ok: true, value: input };
  return { ok: false, issues: [{ path: 'v', code: 'invalid' }] };
}
