import type { ZodError } from 'zod';

/**
 * Zodのエラーをフィールド別に整理してAPIレスポンス用のdetailsオブジェクトを返す。
 */
export function buildValidationError(error: ZodError): Record<string, string[]> {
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
