import templatesCatalogUrl from '../templates/templates-catalog.json?url';
import templateAUrl from '../templates/template-a.json?url';
import templateAPuckUrl from '../templates/template-a.puck.json?url';
import templateBUrl from '../templates/template-b.json?url';
import templateBPuckUrl from '../templates/template-b.puck.json?url';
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
  isCatalogPreview?: boolean;
}

interface CatalogTemplateEntry {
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
  previewPuckData: PuckPageData;
}

export const TEMPLATE_NODE_TYPES = new Set([
  'NavHeader',
  'Container',
  'TextNode',
  'LinkNode',
  'ImageNode',
  'OrbitalShowcase',
  'AccordionList',
  'TabbedAccordion',
  'HeroSlider',
  'VideoFeatureCard',
  'ReviewVideoBanner',
  'ConsultationForm',
  'TeamGrid',
  'SkillBars',
  'CaseStudiesCarousel',
  'TestimonialCarousel',
  'MapEmbed',
  'NewsletterForm',
  'ArticleList',
  'Contact1',
  'Footer2',
]);

const TEMPLATE_PUCK_URLS: Record<string, string> = {
  'template-a': templateAPuckUrl,
  'template-b': templateBPuckUrl,
};

const fullPuckDataCache = new Map<string, PuckPageData>();
const fullPuckDataPromiseCache = new Map<string, Promise<PuckPageData>>();
let catalogCache: EditorTemplate[] | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidTemplateNode(item: unknown): boolean {
  if (!isRecord(item) || typeof item.type !== 'string' || !TEMPLATE_NODE_TYPES.has(item.type)) {
    return false;
  }
  if (!isRecord(item.props)) {
    return false;
  }
  if ('content' in item.props && item.props.content !== undefined) {
    if (!Array.isArray(item.props.content)) {
      return false;
    }
    return item.props.content.every(isValidTemplateNode);
  }
  return true;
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

function isCatalogTemplateEntry(value: unknown): value is CatalogTemplateEntry {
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
    isTemplatePuckData(value.previewPuckData)
  );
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

function withNormalizedThemeVars(
  puckData: PuckPageData,
  themeVars: Record<string, string>
): PuckPageData {
  return {
    ...puckData,
    root: {
      ...puckData.root,
      props: {
        ...puckData.root.props,
        themeVars: {
          ...themeVars,
          ...(isStringRecord(puckData.root.props?.themeVars) ? puckData.root.props.themeVars : {}),
        },
      },
    },
  };
}

export function parseEditorTemplate(raw: unknown): EditorTemplate {
  if (!isEditorTemplate(raw)) {
    throw new Error('Template JSON has an invalid structure.');
  }

  return {
    ...raw,
    puckData: withNormalizedThemeVars(raw.puckData, raw.themeStyles.vars),
    isCatalogPreview: false,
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
  const parsed = parseEditorTemplate(template);
  fullPuckDataCache.set(parsed.id, parsed.puckData);
  return parsed;
}

export function listEditorTemplates(): Promise<EditorTemplate[]> {
  return Promise.all([loadTemplate(templateAUrl), loadTemplate(templateBUrl)]);
}

async function fetchTemplatePuckData(
  templateId: string,
  themeVars: Record<string, string>
): Promise<PuckPageData> {
  const cached = fullPuckDataCache.get(templateId);
  if (cached) {
    return cached;
  }

  const existingPromise = fullPuckDataPromiseCache.get(templateId);
  if (existingPromise) {
    return existingPromise;
  }

  const puckUrl = TEMPLATE_PUCK_URLS[templateId];
  if (!puckUrl) {
    throw new Error(`Unknown template ID "${templateId}".`);
  }

  const request = (async () => {
    const response = await fetch(puckUrl, {
      headers: { accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`Failed to load template content (HTTP ${String(response.status)}).`);
    }
    const raw: unknown = await response.json();
    if (!isTemplatePuckData(raw)) {
      throw new Error('Template Puck JSON has an invalid structure.');
    }
    const normalized = withNormalizedThemeVars(raw, themeVars);
    fullPuckDataCache.set(templateId, normalized);
    return normalized;
  })().finally(() => {
    fullPuckDataPromiseCache.delete(templateId);
  });

  fullPuckDataPromiseCache.set(templateId, request);
  return request;
}

/**
 * Loads the lightweight decoupled template catalog (~29 kB instead of 505 kB)
 * so `/templates` renders cards immediately without downloading full page trees.
 */
export async function listEditorTemplateCatalog(): Promise<EditorTemplate[]> {
  if (catalogCache) {
    return catalogCache.map((entry) => {
      const cachedFull = fullPuckDataCache.get(entry.id);
      return cachedFull ? { ...entry, puckData: cachedFull, isCatalogPreview: false } : entry;
    });
  }

  const response = await fetch(templatesCatalogUrl, {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Failed to load template catalog (HTTP ${String(response.status)}).`);
  }

  const rawCatalog: unknown = await response.json();
  if (!Array.isArray(rawCatalog) || !rawCatalog.every(isCatalogTemplateEntry)) {
    throw new Error('Template catalog JSON has an invalid structure.');
  }

  catalogCache = rawCatalog.map((entry) => {
    const cachedFull = fullPuckDataCache.get(entry.id);
    const previewPuckData = withNormalizedThemeVars(entry.previewPuckData, entry.themeStyles.vars);
    return {
      id: entry.id,
      name: entry.name,
      subtitle: entry.subtitle,
      description: entry.description,
      badge: entry.badge,
      location: entry.location,
      established: entry.established,
      highlights: entry.highlights,
      themeStyles: entry.themeStyles,
      puckData: cachedFull ?? previewPuckData,
      isCatalogPreview: !cachedFull,
    };
  });

  return catalogCache;
}

/**
 * Resolves the full decoupled Puck page document for a template (returning in 0ms
 * when already prefetched in memory).
 */
export async function ensureFullEditorTemplate(template: EditorTemplate): Promise<EditorTemplate> {
  if (!template.isCatalogPreview) {
    return template;
  }

  const fullPuckData = await fetchTemplatePuckData(template.id, template.themeStyles.vars);
  return {
    ...template,
    puckData: fullPuckData,
    isCatalogPreview: false,
  };
}

/**
 * Warms the decoupled template Puck JSON cache during idle browser time.
 */
export function prefetchFullEditorTemplates(templates: EditorTemplate[]): void {
  for (const template of templates) {
    if (template.isCatalogPreview && TEMPLATE_PUCK_URLS[template.id]) {
      void fetchTemplatePuckData(template.id, template.themeStyles.vars).catch(() => undefined);
    }
  }
}
