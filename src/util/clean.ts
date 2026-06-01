/**
 * Recursively drop null/undefined values so zod `.default()` can fill them.
 *
 * Why: the Claude director sometimes returns e.g. `"price": null` for optional
 * fields. zod's `.default()` only applies to `undefined`, not `null`, so a null
 * would fail `z.string().default("")`. Stripping nulls turns them back into
 * "absent" → the schema default kicks in. Safe for our schemas because every
 * nullable field (logoUrl, backgroundImageUrl) defaults to null anyway.
 */
export function stripNulls<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((v) => stripNulls(v)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v === null || v === undefined) continue;
      out[k] = stripNulls(v);
    }
    return out as T;
  }
  return value;
}
