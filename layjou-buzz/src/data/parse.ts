import type { z } from 'zod';

/** Parses a JSON payload and rethrows with the file name so pipeline errors are easy to locate. */
export function parseData<T extends z.ZodType>(file: string, schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success) {
    const details = result.error.issues
      .slice(0, 8)
      .map((i) => `  ${i.path.join('.') || '<root>'}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid data file ${file}:\n${details}`);
  }
  return result.data;
}
