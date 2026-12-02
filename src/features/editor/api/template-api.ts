import templateAUrl from '../templates/template-a.json?url';
import type { PuckPageData } from '../types';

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

const templateNodeTypes = new Set([
  'NavHeader',
  'Container',
  'TextNode',
  'LinkNode',
  'ImageNode',
  'OrbitalShowcase',
  'AccordionList',
  'TabbedAccordion',
  'Contact1',
  'Footer2',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTemplatePuckData(value: unknown): value is PuckPageData {
  return (
    isRecord(value) &&
    isRecord(value.root) &&
    isRecord(value.root.props) &&
    Array.isArray(value.content) &&
    value.content.every(
      (item) =>
        isRecord(item) &&
        typeof item.type === 'string' &&
        templateNodeTypes.has(item.type) &&
        isRecord(item.props)
    )
  );
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return isRecord(value) && Object.values(value).every((item) => typeof item === 'string');
}

function isEditorTemplate(value: unknown): value is EditorTemplate {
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

async function loadTemplate(url: string): Promise<EditorTemplate> {
  const response = await fetch(url, {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Failed to load template (HTTP ${String(response.status)}).`);
  }

  const template: unknown = await response.json();
  if (!isEditorTemplate(template)) {
    throw new Error('Template JSON has an invalid structure.');
  }
  return template;
}

export function listEditorTemplates(): Promise<EditorTemplate[]> {
  return Promise.all([loadTemplate(templateAUrl)]);
}
