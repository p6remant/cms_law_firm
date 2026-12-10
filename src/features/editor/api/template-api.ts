import templateAUrl from '../templates/template-a.json?url';
import templateBUrl from '../templates/template-b.json?url';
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

export function listEditorTemplates(): Promise<EditorTemplate[]> {
  return Promise.all([loadTemplate(templateAUrl), loadTemplate(templateBUrl)]);
}
