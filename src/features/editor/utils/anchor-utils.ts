/**
 * Normalizes a user-supplied anchor id into a safe `id` attribute value.
 * Strips leading `#`, lowercases, converts whitespace runs to single dashes and
 * drops every character that is not `a-z`, `0-9`, `_` or `-`.
 */
export function sanitizeAnchorId(value?: string | null): string {
  if (!value) return '';
  return value
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9_-]/g, '');
}

/**
 * Returns true when an anchor id survives sanitization, which is the condition
 * for rendering an `id` attribute and for enabling the anchor form's save.
 */
export function isValidAnchorId(value?: string | null): boolean {
  return sanitizeAnchorId(value).length > 0;
}
