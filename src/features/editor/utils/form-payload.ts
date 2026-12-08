const RESERVED_FIELD_NAMES = new Set(['email', 'name', 'message']);

export type FormPayload = {
  email: string;
  name: string;
  message: string;
};

/**
 * Turns a label into a stable form field name: lower-case, hyphen separated,
 * and never starting with a digit.
 */
export function slugifyFieldName(value: string, fallback = 'field'): string {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!slug) return fallback;
  return /^[0-9]/.test(slug) ? `${fallback}-${slug}` : slug;
}

/**
 * Resolves the input name attribute. An explicit field name wins; otherwise the
 * label is slugified, which keeps older saved forms submitting meaningful keys.
 */
export function resolveFieldName(name: unknown, label: unknown, fallback = 'field'): string {
  const explicit = typeof name === 'string' ? name.trim() : '';
  if (explicit) return slugifyFieldName(explicit, fallback);
  return slugifyFieldName(typeof label === 'string' ? label : '', fallback);
}

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Maps the form's fields onto the contact API payload. The three known keys are
 * read directly; every other field is appended to the message as `Name: value`
 * so custom fields are not lost.
 */
export function collectFormPayload(formData: FormData): FormPayload {
  const extras: string[] = [];

  for (const [key, value] of formData.entries()) {
    if (RESERVED_FIELD_NAMES.has(key)) continue;
    const text = typeof value === 'string' ? value.trim() : '';
    if (!text) continue;
    extras.push(`${key}: ${text}`);
  }

  return {
    email: readString(formData, 'email'),
    name: readString(formData, 'name'),
    message: [readString(formData, 'message'), ...extras].filter(Boolean).join('\n'),
  };
}
