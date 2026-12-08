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

/**
 * Blocks where `anchorId` is a link **destination** rather than an id the block
 * renders: `resolveButtonDestination` turns it into `href="#id"`.
 *
 * Such a block never claims the id, and several buttons pointing at one section
 * is the normal, correct setup — counting them would flag working pages as
 * duplicates. This is a deny-list on purpose: a block that later gains an
 * `anchorId` prop is treated as an id owner by default, which fails safe.
 */
export const ANCHOR_DESTINATION_ONLY_BLOCK_TYPES: ReadonlySet<string> = new Set([
  'Button',
  'FormButtonBlock',
]);

export type CollectAnchorIdCountsOptions = {
  /** Component whose own anchor should be ignored, so it cannot clash with itself. */
  excludeComponentId?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Counts how many blocks claim each anchor id on a page.
 *
 * An id must be unique, while a link to it may repeat freely, so only blocks
 * that render an `id` are counted (see
 * {@link ANCHOR_DESTINATION_ONLY_BLOCK_TYPES}). Nested slot content is covered
 * whether it is stored in `data.zones` or inline in a prop array, and repeated
 * visits of the same node object are skipped.
 */
export function collectAnchorIdCounts(
  data: unknown,
  options: CollectAnchorIdCountsOptions = {}
): Map<string, number> {
  const counts = new Map<string, number>();
  const visited = new WeakSet();

  const visitNode = (node: unknown) => {
    if (!isRecord(node)) return;
    if (visited.has(node)) return;
    visited.add(node);

    const type = typeof node.type === 'string' ? node.type : '';
    const props = isRecord(node.props) ? node.props : {};
    const rawAnchorId = props.anchorId;
    const anchorId = sanitizeAnchorId(typeof rawAnchorId === 'string' ? rawAnchorId : '');
    const nodeId = typeof props.id === 'string' ? props.id : '';

    if (
      anchorId &&
      !ANCHOR_DESTINATION_ONLY_BLOCK_TYPES.has(type) &&
      nodeId !== options.excludeComponentId
    ) {
      counts.set(anchorId, (counts.get(anchorId) ?? 0) + 1);
    }

    for (const value of Object.values(props)) {
      if (Array.isArray(value)) {
        for (const child of value) {
          visitNode(child);
        }
      }
    }
  };

  const visitContent = (content: unknown) => {
    if (!Array.isArray(content)) return;
    for (const node of content) {
      visitNode(node);
    }
  };

  if (!isRecord(data)) return counts;

  visitContent(data.content);

  if (isRecord(data.zones)) {
    for (const zone of Object.values(data.zones)) {
      visitContent(zone);
    }
  }

  return counts;
}
