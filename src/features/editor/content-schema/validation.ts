import { DEFAULT_PAGE_DATA } from '@/features/editor/utils/editor-storage';
import { normalizeWebsiteContent } from '@/features/editor/utils/website-upsert';
import {
  CONTENT_SCHEMA_VERSION,
  SUPPORTED_BLOCK_TYPES,
  type PageValidationResult,
  type PuckPageData,
  type SupportedBlockType,
} from './types.ts';

const SUPPORTED_BLOCK_TYPE_SET = new Set<string>(SUPPORTED_BLOCK_TYPES);
const BLOCK_SLOT_KEYS: Partial<Record<SupportedBlockType, readonly string[]>> = {
  Grid: ['items'],
  Flex: ['items'],
  Container: ['content'],
  TextNode: ['content'],
  LinkNode: ['content'],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Rule 9: Never allow executable functions inside persisted/rendered JSON props.
 */
function stripNonSerializableValues(value: unknown): unknown {
  if (typeof value === 'function' || typeof value === 'symbol') {
    return undefined;
  }
  if (Array.isArray(value)) {
    return value.map(stripNonSerializableValues).filter((item) => item !== undefined);
  }
  if (isRecord(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      const cleaned = stripNonSerializableValues(v);
      if (cleaned !== undefined) {
        out[k] = cleaned;
      }
    }
    return out;
  }
  return value;
}

export function isSupportedBlockType(type: string): type is SupportedBlockType {
  return SUPPORTED_BLOCK_TYPE_SET.has(type);
}

function sanitizeBlockList(
  rawNodes: unknown[],
  unknownSet: Set<string>,
  warnings: string[]
): PuckPageData['content'] {
  const sanitized: PuckPageData['content'] = [];

  rawNodes.forEach((rawNode, index) => {
    if (!isRecord(rawNode) || typeof rawNode.type !== 'string') {
      warnings.push(`Skipped malformed block entry at index ${String(index)}.`);
      return;
    }

    const blockType = rawNode.type;
    if (!isSupportedBlockType(blockType)) {
      unknownSet.add(blockType);
      warnings.push(`Skipped unsupported block type "${blockType}".`);
      return;
    }

    const rawProps = isRecord(rawNode.props) ? rawNode.props : {};
    const cleanedProps = stripNonSerializableValues(rawProps) as Record<string, unknown>;

    if (typeof cleanedProps.id !== 'string' || cleanedProps.id.trim().length === 0) {
      cleanedProps.id = `${blockType}-${String(index)}`;
    }

    const slotKeys = BLOCK_SLOT_KEYS[blockType] ?? [];
    for (const slotKey of slotKeys) {
      if (Array.isArray(cleanedProps[slotKey])) {
        cleanedProps[slotKey] = sanitizeBlockList(
          cleanedProps[slotKey] as unknown[],
          unknownSet,
          warnings
        );
      }
    }

    sanitized.push({
      type: blockType,
      props: cleanedProps,
    } as PuckPageData['content'][number]);
  });

  return sanitized;
}

/**
 * Validates and normalizes incoming Puck page JSON before rendering.
 * - Enforces one page = one Puck JSON document (`{ content, root }`).
 * - Strips unknown block types cleanly so `<Render />` never renders missing-config placeholders.
 * - Strips non-serializable values (functions/symbols) while preserving backward-compatible props.
 */
export function validatePageDocument(input: unknown): PageValidationResult {
  const warnings: string[] = [];
  const unknownSet = new Set<string>();

  if (!isRecord(input) && typeof input !== 'string') {
    return {
      valid: false,
      schemaVersion: CONTENT_SCHEMA_VERSION,
      data: DEFAULT_PAGE_DATA,
      unknownBlockTypes: [],
      warnings: ['Page document is empty or not a valid JSON object.'],
    };
  }

  const normalized = normalizeWebsiteContent(input);
  const rawRecord = isRecord(input) ? input : {};
  const rawVersion =
    typeof rawRecord.schemaVersion === 'number' && Number.isInteger(rawRecord.schemaVersion)
      ? rawRecord.schemaVersion
      : CONTENT_SCHEMA_VERSION;

  const sanitizedContent = sanitizeBlockList(
    Array.isArray(normalized.content) ? normalized.content : [],
    unknownSet,
    warnings
  );

  const rootProps = isRecord(normalized.root.props)
    ? (stripNonSerializableValues(normalized.root.props) as PuckPageData['root']['props'])
    : {};

  return {
    valid: warnings.length === 0,
    schemaVersion: rawVersion,
    data: {
      ...normalized,
      root: {
        ...normalized.root,
        props: rootProps,
      },
      content: sanitizedContent,
    },
    unknownBlockTypes: Array.from(unknownSet),
    warnings,
  };
}
