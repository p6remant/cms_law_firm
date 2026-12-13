/**
 * Returns true when a resolveData run should skip migration work because the
 * user edited unrelated fields. Load/insert/force/move always run migrations.
 *
 * @see https://puckeditor.com/docs/editor/data-and-rendering/dynamic-props
 */
export function shouldSkipMigrationResolve(
  trigger: string | undefined,
  changed: Partial<Record<string, boolean | string>> | undefined,
  watchedKeys: readonly string[]
): boolean {
  if (trigger !== 'replace') {
    return false;
  }
  if (!changed) {
    return false;
  }
  return !watchedKeys.some((key) => changed[key] === true);
}
