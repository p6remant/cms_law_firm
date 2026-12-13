import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  EditorHeaderActionsOverride,
  EditorHeaderActionsProvider,
  type EditorHeaderActionsValue,
} from '@/features/editor/components/EditorHeaderActions';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');
const puckEditorPath = resolve(cmsRootDir, 'src/features/editor/components/PuckEditor.tsx');

function createHeaderActionsValue(
  overrides: Partial<EditorHeaderActionsValue> = {}
): EditorHeaderActionsValue {
  return {
    autoSave: false,
    saveStatus: 'saved',
    websiteStatus: 'DRAFT',
    isUpdatingStatus: false,
    onToggleAutoSave: () => {},
    onStatusChange: () => {},
    onSave: () => {},
    onPreview: () => {},
    ...overrides,
  };
}

void describe('PuckEditor prop stability', () => {
  void it('declares module-scope Puck plugins, overrides, and helpers with zero inline Puck prop literals', () => {
    const source = readFileSync(puckEditorPath, 'utf8');
    const puckEditorStart = source.indexOf('export function PuckEditor(');
    assert.ok(puckEditorStart > 0, 'Expected export function PuckEditor(');

    const moduleScopeSource = source.slice(0, puckEditorStart);
    assert.ok(
      /\bconst\s+EDITOR_PLUGINS\s*=\s*\[/.test(moduleScopeSource),
      'Expected module-scope EDITOR_PLUGINS before PuckEditor'
    );
    assert.ok(
      /\bconst\s+EDITOR_OVERRIDES\s*=\s*\{/.test(moduleScopeSource),
      'Expected module-scope EDITOR_OVERRIDES before PuckEditor'
    );
    assert.ok(
      /\bfunction\s+EditorHeader\s*\(/.test(moduleScopeSource),
      'Expected module-scope EditorHeader before PuckEditor'
    );
    assert.ok(
      /\bfunction\s+EditorCanvasIframe\s*\(/.test(moduleScopeSource),
      'Expected module-scope EditorCanvasIframe before PuckEditor'
    );

    assert.ok(
      /const\s+puckMetadata\s*=\s*useMemo\s*\(/.test(source),
      'Expected puckMetadata to be memoized via useMemo'
    );

    const puckCall = source.match(/<Puck(?=\s|>)[\s\S]*?\/>/)?.[0];
    assert.ok(puckCall, 'Expected Puck component invocation in PuckEditor.tsx');

    assert.ok(/plugins=\{EDITOR_PLUGINS\}/.test(puckCall), 'Expected plugins={EDITOR_PLUGINS}');
    assert.ok(
      /overrides=\{EDITOR_OVERRIDES\}/.test(puckCall),
      'Expected overrides={EDITOR_OVERRIDES}'
    );
    assert.ok(
      /iframe=\{EDITOR_IFRAME_CONFIG\}/.test(puckCall),
      'Expected iframe={EDITOR_IFRAME_CONFIG}'
    );
    assert.ok(/metadata=\{puckMetadata\}/.test(puckCall), 'Expected metadata={puckMetadata}');
    // Root virt is on; Floating Contact FABs stay mounted via canvas chrome.
    assert.equal(
      /^\s*_experimentalVirtualization\s*$/m.test(puckCall),
      true,
      'Expected _experimentalVirtualization for root canvas mount savings'
    );
    assert.match(
      source,
      /FloatingContactCanvasChrome/,
      'Expected FloatingContactCanvasChrome so virt can unmount in-tree FC safely'
    );
    assert.match(
      source,
      /const\s+EDITOR_IFRAME_CONFIG\s*=\s*\{[\s\S]*waitForStyles:\s*false/,
      'Expected EDITOR_IFRAME_CONFIG.waitForStyles false so canvas loader is not gated on style sync'
    );

    assert.equal(
      /=\{\s*\[/.test(puckCall),
      false,
      'Expected zero inline array literals inside Puck props'
    );
    assert.equal(
      /=\{\s*\{/.test(puckCall),
      false,
      'Expected zero inline object literals inside Puck props'
    );
    assert.equal(
      /=>/.test(puckCall),
      false,
      'Expected zero inline arrow functions inside Puck props'
    );
  });

  void it('guards redundant unsaved status updates in handlePuckChange', () => {
    const source = readFileSync(puckEditorPath, 'utf8');
    const handlerMatch = source.match(/const\s+handlePuckChange\s*=\s*useCallback\([\s\S]*?\);/);
    assert.ok(handlerMatch, 'Expected handlePuckChange useCallback in PuckEditor.tsx');

    const handlerSource = handlerMatch[0];
    assert.ok(
      /setSaveStatus\(\s*\(\s*current\s*\)\s*=>\s*\(\s*current\s*===\s*'unsaved'\s*\?\s*current\s*:\s*'unsaved'\s*\)\s*\)/.test(
        handlerSource
      ),
      'Expected handlePuckChange to guard redundant unsaved updates via functional setSaveStatus'
    );
  });

  void it('renders EditorHeaderActionsOverride via context across save, autoSave, and publish states with stable component reference', () => {
    const overrideRef = EditorHeaderActionsOverride;

    const outsideMarkup = renderToStaticMarkup(React.createElement(overrideRef));
    assert.equal(outsideMarkup, '', 'Expected empty markup outside EditorHeaderActionsProvider');

    const savedMarkup = renderToStaticMarkup(
      React.createElement(EditorHeaderActionsProvider, {
        value: createHeaderActionsValue({
          saveStatus: 'saved',
          autoSave: false,
          websiteStatus: 'DRAFT',
        }),
        children: React.createElement(overrideRef),
      })
    );
    assert.equal(overrideRef, EditorHeaderActionsOverride);
    assert.ok(savedMarkup.includes('Saved'), 'Expected Saved badge when saveStatus is saved');
    assert.ok(
      savedMarkup.includes('aria-checked="false"'),
      'Expected autoSave switch aria-checked="false"'
    );
    assert.ok(
      /<option[^>]*value="DRAFT"[^>]*selected=""/.test(savedMarkup),
      'Expected DRAFT option selected when websiteStatus is DRAFT'
    );
    assert.equal(
      /<button[^>]*disabled=""[^>]*>[\s\S]*?<span>Save<\/span>/.test(savedMarkup),
      false,
      'Expected Save button enabled when saveStatus is saved'
    );

    const unsavedMarkup = renderToStaticMarkup(
      React.createElement(EditorHeaderActionsProvider, {
        value: createHeaderActionsValue({
          saveStatus: 'unsaved',
          autoSave: true,
          websiteStatus: 'PUBLISHED',
        }),
        children: React.createElement(overrideRef),
      })
    );
    assert.equal(overrideRef, EditorHeaderActionsOverride);
    assert.ok(
      unsavedMarkup.includes('Unsaved'),
      'Expected Unsaved badge when saveStatus is unsaved'
    );
    assert.ok(
      unsavedMarkup.includes('aria-checked="true"'),
      'Expected autoSave switch aria-checked="true"'
    );
    assert.ok(
      /<option[^>]*value="PUBLISHED"[^>]*selected=""/.test(unsavedMarkup),
      'Expected PUBLISHED option selected when websiteStatus is PUBLISHED'
    );

    const savingMarkup = renderToStaticMarkup(
      React.createElement(EditorHeaderActionsProvider, {
        value: createHeaderActionsValue({
          saveStatus: 'saving',
          autoSave: true,
          websiteStatus: 'DRAFT',
        }),
        children: React.createElement(overrideRef),
      })
    );
    assert.equal(overrideRef, EditorHeaderActionsOverride);
    assert.ok(
      savingMarkup.includes('Saving...'),
      'Expected Saving... badge when saveStatus is saving'
    );
    assert.ok(
      /<button[^>]*disabled=""[^>]*>[\s\S]*?<span>Save<\/span>/.test(savingMarkup),
      'Expected Save button disabled when saveStatus is saving'
    );
  });
});
