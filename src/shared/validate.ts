/**
 * Small runtime validators for command arguments sent by clients.
 * Gids are restricted to a safe character set so they can never collide with
 * prototype keys such as `__proto__` when used as record keys.
 */
export type Validator = (value: unknown, path: string) => void;

export class ValidationError extends Error {}

const GID_RE = /^[A-Za-z0-9_-]{1,64}$/;

const fail = (path: string, msg: string): never => {
  throw new ValidationError(`${path}: ${msg}`);
};

export function isGid(value: unknown): value is string {
  return typeof value === 'string' && GID_RE.test(value) && !(value in Object.prototype);
}

export const gid: Validator = (v, p) => {
  if (!isGid(v)) fail(p, 'invalid id');
};

export const str =
  (max = 2000, min = 0): Validator =>
  (v, p) => {
    if (typeof v !== 'string') fail(p, 'expected string');
    const s = v as string;
    if (s.length > max) fail(p, `longer than ${max}`);
    if (s.trim().length < min) fail(p, 'required');
  };

export const bool: Validator = (v, p) => {
  if (typeof v !== 'boolean') fail(p, 'expected boolean');
};

export const int =
  (min = 0, max = 100_000): Validator =>
  (v, p) => {
    if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) fail(p, 'invalid number');
  };

export const date: Validator = (v, p) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) fail(p, 'expected yyyy-MM-dd');
};

export const oneOf =
  (values: readonly string[]): Validator =>
  (v, p) => {
    if (typeof v !== 'string' || !values.includes(v)) fail(p, `expected one of ${values.join(', ')}`);
  };

export const nullable =
  (inner: Validator): Validator =>
  (v, p) => {
    if (v !== null) inner(v, p);
  };

export const optional =
  (inner: Validator): Validator =>
  (v, p) => {
    if (v !== undefined) inner(v, p);
  };

export const arr =
  (inner: Validator, max = 500): Validator =>
  (v, p) => {
    if (!Array.isArray(v)) fail(p, 'expected array');
    const a = v as unknown[];
    if (a.length > max) fail(p, `more than ${max} items`);
    a.forEach((x, i) => inner(x, `${p}[${i}]`));
  };

export const obj =
  (shape: Record<string, Validator>): Validator =>
  (v, p) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) fail(p, 'expected object');
    const o = v as Record<string, unknown>;
    for (const k of Object.keys(o)) if (!(k in shape)) fail(`${p}.${k}`, 'unexpected field');
    for (const [k, inner] of Object.entries(shape)) inner(o[k], `${p}.${k}`);
  };

/** Object whose keys are ids (or `my:` style order keys) and values match `inner`. */
export const record =
  (inner: Validator, keyRe = GID_RE, max = 200): Validator =>
  (v, p) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) fail(p, 'expected object');
    const entries = Object.entries(v as Record<string, unknown>);
    if (entries.length > max) fail(p, `more than ${max} keys`);
    for (const [k, x] of entries) {
      if (!keyRe.test(k) || k in Object.prototype) fail(p, `invalid key ${JSON.stringify(k).slice(0, 40)}`);
      inner(x, `${p}.${k}`);
    }
  };

export function validateArgs(args: unknown, spec: Validator[]): void {
  if (!Array.isArray(args)) fail('args', 'expected array');
  const a = args as unknown[];
  if (a.length > spec.length) fail('args', 'too many arguments');
  spec.forEach((v, i) => v(a[i], `args[${i}]`));
}
