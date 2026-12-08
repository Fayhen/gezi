import type { z } from 'zod/mini';

import type { Warning } from '@/core/scene/types';

import { type SheetConfig, sheetConfigSchema } from './schema';

export type FieldIssueCode = 'too-small' | 'too-big' | 'invalid';

export type FieldIssue = {
  path: string;
  code: FieldIssueCode;
  params?: Record<string, number>;
};

export type ValidationResult =
  | { ok: true; config: SheetConfig; warnings: Warning[] }
  | { ok: false; issues: FieldIssue[] };

export const MARGIN_SAFE_MIN = 5;

const MARGIN_SIDES = ['top', 'right', 'bottom', 'left'] as const;

function toFieldIssue(issue: z.core.$ZodIssue): FieldIssue {
  const path = issue.path.map(String).join('.');
  if (issue.code === 'too_small') {
    return { path, code: 'too-small', params: { min: Number(issue.minimum) } };
  }
  if (issue.code === 'too_big') {
    return { path, code: 'too-big', params: { max: Number(issue.maximum) } };
  }
  const max =
    issue.code === 'custom' ? (issue.params as { max?: unknown } | undefined)?.max : undefined;
  if (typeof max === 'number') return { path, code: 'too-big', params: { max } };
  return { path, code: 'invalid' };
}

function marginWarnings(config: SheetConfig): Warning[] {
  return MARGIN_SIDES.filter((side) => config.page.margins[side] < MARGIN_SAFE_MIN).map((side) => ({
    code: 'margin-may-clip',
    path: `page.margins.${side}`,
    params: { min: MARGIN_SAFE_MIN },
  }));
}

export function validateConfig(input: unknown): ValidationResult {
  const result = sheetConfigSchema.safeParse(input);
  if (!result.success) {
    return { ok: false, issues: result.error.issues.map(toFieldIssue) };
  }
  return { ok: true, config: result.data, warnings: marginWarnings(result.data) };
}
