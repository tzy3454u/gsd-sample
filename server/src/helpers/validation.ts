import type { ZodError } from 'zod';
import type { $ZodError } from 'zod/v4/core';

/**
 * Zodのエラーをフィールド別に整理してAPIレスポンス用のdetailsオブジェクトを返す。
 * Zod v3 の ZodError と Zod v4 の $ZodError の両方に対応する。
 */
export function buildValidationError(error: ZodError | $ZodError<unknown>): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const field = issue.path[0]?.toString() ?? '_';
    if (!details[field]) {
      details[field] = [];
    }
    details[field].push(issue.message);
  }
  return details;
}
