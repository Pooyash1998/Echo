import type { z } from "zod";

/** Parse a JSON string from SQLite and validate it; never trust a raw cast. */
export function parseJson<T extends z.ZodTypeAny>(schema: T, raw: string | null | undefined): z.infer<T> | null {
  if (raw == null) return null;
  try {
    const r = schema.safeParse(JSON.parse(raw));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

export function parseJsonOrThrow<T extends z.ZodTypeAny>(schema: T, raw: string): z.infer<T> {
  return schema.parse(JSON.parse(raw));
}

export const toJson = (v: unknown) => JSON.stringify(v);
