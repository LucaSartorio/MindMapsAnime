/** The part of JSON Schema our documents need: one table is both the check in the code and the published schema. */
export type Shape =
  | { const: string | number | boolean | null; description?: string }
  | { enum: readonly (string | null)[]; description?: string }
  | { type: 'string' | ['string', 'null']; pattern?: string; minLength?: number; maxLength?: number; description?: string }
  | { type: 'integer' | 'number' | ['number', 'null']; minimum?: number; description?: string }
  | { type: 'boolean'; description?: string }
  | { type: 'array'; items: Shape; minItems?: number; description?: string }
  | { type: 'object' | ['object', 'null']; properties: Record<string, Shape>; required: string[]; additionalProperties: false; description?: string }
  | { type: 'object'; additionalProperties: Shape | true; description?: string };

/** An object with exactly these fields. */
export const fields = (properties: Record<string, Shape>, { nullable = false, description }: { nullable?: boolean; description?: string } = {}): Shape =>
  ({ type: nullable ? ['object', 'null'] : 'object', properties, required: Object.keys(properties), additionalProperties: false, ...(description ? { description } : {}) }) as Shape;

const typeOf = (v: unknown) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
export function check(shape: Shape, value: unknown, at = 'document'): string[] {
  if ('const' in shape) return value === shape.const ? [] : [`${at} must be ${JSON.stringify(shape.const)}`];
  if ('enum' in shape) return shape.enum.includes(value as string | null) ? [] : [`${at} must be one of ${shape.enum.join(', ')}`];
  const allowed = [shape.type].flat() as string[];
  const type = typeOf(value);
  if (!allowed.some((t) => t === type || (type === 'number' && (t === 'number' || (t === 'integer' && Number.isInteger(value)))))) return [`${at} must be ${allowed.join(' or ')}`];
  if (value === null) return [];
  if (typeof value === 'string') {
    const s = shape as { pattern?: string; minLength?: number; maxLength?: number };
    return [
      ...(s.pattern && !new RegExp(s.pattern).test(value) ? [`${at} has the wrong form`] : []),
      ...(value.length < (s.minLength ?? 0) ? [`${at} is too short`] : []),
      ...(value.length > (s.maxLength ?? Infinity) ? [`${at} is longer than ${s.maxLength}`] : []),
    ];
  }
  if (typeof value === 'number') return value < ((shape as { minimum?: number }).minimum ?? -Infinity) ? [`${at} is too small`] : [];
  if (Array.isArray(value)) {
    const s = shape as { items: Shape; minItems?: number };
    return [...(value.length < (s.minItems ?? 0) ? [`${at} needs ${s.minItems} or more`] : []), ...value.flatMap((v, i) => check(s.items, v, `${at}[${i}]`))];
  }
  if (type === 'object') {
    const all = value as Record<string, unknown>;
    if (!('properties' in shape)) {
      const extra = (shape as { additionalProperties: Shape | true }).additionalProperties;
      return extra === true ? [] : Object.entries(all).flatMap(([k, v]) => check(extra, v, `${at}.${k}`));
    }
    return [
      ...shape.required.filter((k) => !(k in all)).map((k) => `${at}.${k} is missing`),
      ...Object.keys(all).filter((k) => !(k in shape.properties)).map((k) => `${at}.${k} is not known`),
      ...Object.entries(shape.properties).flatMap(([k, s]) => (k in all ? check(s, all[k], `${at}.${k}`) : [])),
    ];
  }
  return [];
}
