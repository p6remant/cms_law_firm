import templateAUrl from '../templates/template-a.json?url';
import templateBUrl from '../templates/template-b.json?url';
import templateAPreviewUrl from '../templates/template-a.preview.json?url';
import templateBPreviewUrl from '../templates/template-b.preview.json?url';
import type { PuckPageData } from '../types.ts';

export interface EditorTemplate {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  badge: string;
  location: string;
  established: string;
  highlights: string[];
  themeStyles: {
    vars: Record<string, string>;
  };
  puckData: PuckPageData;
}

const FULL_TEMPLATE_URLS = {
  'template-a': templateAUrl,
  'template-b': templateBUrl,
} as const;

type EditorTemplateId = keyof typeof FULL_TEMPLATE_URLS;

const PREVIEW_TEMPLATE_URLS: Record<EditorTemplateId, string> = {
  'template-a': templateAPreviewUrl,
  'template-b': templateBPreviewUrl,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** True for arrays of `{ type, props }` entries, i.e. Puck slot values. */
function isSlotLike(value: unknown): value is unknown[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((entry) => isRecord(entry) && 'type' in entry && 'props' in entry)
  );
}

function isValidTemplateNode(item: unknown): boolean {
  if (!isRecord(item) || typeof item.type !== 'string' || !item.type || !isRecord(item.props)) {
    return false;
  }
  return Object.values(item.props).every(
    (value) => !isSlotLike(value) || value.every(isValidTemplateNode)
  );
}

function isTemplatePuckData(value: unknown): value is PuckPageData {
  return (
    isRecord(value) &&
    isRecord(value.root) &&
    isRecord(value.root.props) &&
    Array.isArray(value.content) &&
    value.content.every(isValidTemplateNode)
  );
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return isRecord(value) && Object.values(value).every((item) => typeof item === 'string');
}

export function isEditorTemplate(value: unknown): value is EditorTemplate {
  if (!isRecord(value) || !isRecord(value.themeStyles)) {
    return false;
  }

  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.subtitle === 'string' &&
    typeof value.description === 'string' &&
    typeof value.badge === 'string' &&
    typeof value.location === 'string' &&
    typeof value.established === 'string' &&
    Array.isArray(value.highlights) &&
    value.highlights.every((item) => typeof item === 'string') &&
    isStringRecord(value.themeStyles.vars) &&
    isTemplatePuckData(value.puckData)
  );
}

export function parseEditorTemplate(raw: unknown): EditorTemplate {
  if (!isEditorTemplate(raw)) {
    throw new Error('Template JSON has an invalid structure.');
  }

  return {
    ...raw,
    puckData: {
      ...raw.puckData,
      root: {
        ...raw.puckData.root,
        props: {
          // Templates are authored against a fixed content column, so they start
          // at `standard` instead of the blank-page `full` default. Authors can
          // still widen them with the page width control.
          contentWidth: 'standard',
          ...raw.puckData.root.props,
          themeVars: {
            ...raw.themeStyles.vars,
            ...(isStringRecord(raw.puckData.root.props?.themeVars)
              ? raw.puckData.root.props.themeVars
              : {}),
          },
        },
      },
    },
  };
}

async function loadTemplate(url: string): Promise<EditorTemplate> {
  const response = await fetch(url, {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Failed to load template (HTTP ${String(response.status)}).`);
  }

  const template: unknown = await response.json();
  return parseEditorTemplate(template);
}

/**
 * Gallery cards use compact preview payloads (first root sections only) so the
 * templates page does not download full Template A/B trees up front.
 */
export function listEditorTemplates(): Promise<EditorTemplate[]> {
  return Promise.all([
    loadTemplate(PREVIEW_TEMPLATE_URLS['template-a']),
    loadTemplate(PREVIEW_TEMPLATE_URLS['template-b']),
  ]);
}

function isEditorTemplateId(id: string): id is EditorTemplateId {
  return Object.prototype.hasOwnProperty.call(FULL_TEMPLATE_URLS, id);
}

/** Loads the full template body for preview modal or website creation. */
export async function getEditorTemplate(id: string): Promise<EditorTemplate> {
  if (!isEditorTemplateId(id)) {
    throw new Error(`Unknown template id: ${id}`);
  }
  return loadTemplate(FULL_TEMPLATE_URLS[id]);
}
