export type FieldErrors<T extends string = string> = Partial<Record<T, string>>;

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function requireText(value: string, label: string, min = 1, max = 500): string | null {
  const v = value.trim();
  if (v.length < min) return min > 1 ? `${label} needs at least ${min} characters.` : `${label} is required.`;
  if (v.length > max) return `${label} must be ${max} characters or fewer.`;
  return null;
}

export function requireNumber(
  value: string,
  label: string,
  min: number,
  max: number,
  integer = true,
): string | null {
  if (value.trim() === "") return `${label} is required.`;
  const n = Number(value);
  if (!Number.isFinite(n)) return `${label} must be a number.`;
  if (integer && !Number.isInteger(n)) return `${label} must be a whole number.`;
  if (n < min || n > max) return `${label} must be between ${min.toLocaleString("en-IN")} and ${max.toLocaleString("en-IN")}.`;
  return null;
}

export function hasErrors(errors: Record<string, string | null | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}

export function cleanErrors<T extends Record<string, string | null | undefined>>(errors: T): FieldErrors<keyof T & string> {
  const out: FieldErrors<keyof T & string> = {};
  for (const key of Object.keys(errors) as (keyof T & string)[]) {
    const value = errors[key];
    if (value) out[key] = value;
  }
  return out;
}
