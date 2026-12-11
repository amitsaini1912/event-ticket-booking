import { z } from 'zod';
import { AppError } from '../errors/AppError';

/** Parses input against a schema, turning the first issue into a readable 400. */
export function validate<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.join('.');
    throw AppError.badRequest(field ? `${field}: ${issue.message}` : issue.message);
  }
  return result.data;
}
