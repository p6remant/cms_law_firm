import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  omitDefaultPropsFromNode,
  omitDefaultPropsFromPageData,
} from '../utils/omit-default-props.ts';
import { parseEditorTemplate } from '../api/template-api.ts';
import type { PuckPageData } from '../types.ts';

const currentDir = dirname(fileURLToPath(import.meta.url));

void describe('omitDefaultPropsFromPageData', () => {
  void it('removes Section defaults that match render-time missing-prop behaviour', () => {
    const omitted = omitDefaultPropsFromNode({
      type: 'SectionBlock',
      props: {
        id: 'Section-1',
        backgroundImage: '',
        overlayColor: '',
        overlayOpacity: 50,
        borderWidth: 0,
        borderRadius: 0,
        boxShadow: 'none',
        overflow: 'visible',
        items: [],
      },
    });

    assert.equal('backgroundImage' in omitted.props, false);
    assert.equal('overlayColor' in omitted.props, false);
    assert.equal('overlayOpacity' in omitted.props, false);
    assert.equal('borderWidth' in omitted.props, false);
    assert.equal('boxShadow' in omitted.props, false);
    assert.equal(omitted.props.id, 'Section-1');
  });

  void it('keeps authored non-default Section borderWidth: 1', () => {
    const omitted = omitDefaultPropsFromNode({
      type: 'SectionBlock',
      props: {
        id: 'Section-2',
        borderWidth: 1,
        borderStyle: 'solid',
        items: [],
      },
    });

    assert.equal(omitted.props.borderWidth, 1);
    assert.equal('borderStyle' in omitted.props, false);
  });

  void it('preserves Template A node count while shrinking redundant defaults', () => {
    const raw: unknown = JSON.parse(
      readFileSync(resolve(currentDir, '../templates/template-a.json'), 'utf8')
    );
    const template = parseEditorTemplate(raw);
    const beforeKeys = countPropKeys(template.puckData);
    const omitted = omitDefaultPropsFromPageData(template.puckData);
    const afterKeys = countPropKeys(omitted);

    assert.equal(countNodes(omitted), countNodes(template.puckData));
    // Fixtures are already omitted; a second pass must be a no-op on size.
    assert.equal(afterKeys, beforeKeys);
  });
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function countNodes(data: PuckPageData): number {
  let total = 0;
  function walk(value: unknown): void {
    if (Array.isArray(value)) {
      for (const item of value) walk(item);
      return;
    }
    if (!isRecord(value)) return;
    if (typeof value.type === 'string' && isRecord(value.props)) {
      total += 1;
      for (const child of Object.values(value.props)) walk(child);
      return;
    }
    for (const child of Object.values(value)) walk(child);
  }
  walk(data.content);
  return total;
}

function countPropKeys(data: PuckPageData): number {
  let total = 0;
  function walk(value: unknown): void {
    if (Array.isArray(value)) {
      for (const item of value) walk(item);
      return;
    }
    if (!isRecord(value)) return;
    if (typeof value.type === 'string' && isRecord(value.props)) {
      total += Object.keys(value.props).length;
      for (const child of Object.values(value.props)) walk(child);
      return;
    }
    for (const child of Object.values(value)) walk(child);
  }
  walk(data.content);
  return total;
}
