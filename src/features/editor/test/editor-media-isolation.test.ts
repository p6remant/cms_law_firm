import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');

void describe('editor media isolation', () => {
  void it('keeps the plugin and panel free of Puck state and selection APIs', () => {
    const mediaFiles = [
      'src/features/media/editorMediaPlugin.tsx',
      'src/features/media/components/EditorMediaPanel.tsx',
    ];
    const forbiddenApi =
      /\b(?:usePuck|useGetPuck|PuckContext|PuckAction|dispatch|onSelect|onInsert|selectAsset|insertAsset)\b/;

    for (const relativePath of mediaFiles) {
      const source = readFileSync(resolve(cmsRootDir, relativePath), 'utf8');
      assert.doesNotMatch(
        source,
        forbiddenApi,
        `${relativePath} must not access Puck state or expose asset selection/insertion`
      );
    }
  });

  void it('preserves the editor page-data change handler outside the Media plugin', () => {
    const source = readFileSync(
      resolve(cmsRootDir, 'src/features/editor/components/PuckEditor.tsx'),
      'utf8'
    );
    const puckCall = source.match(/<Puck(?=\s|>)[\s\S]*?\/>/)?.[0];

    assert.ok(puckCall, 'Expected the editor to render Puck');
    assert.match(
      source,
      /const\s+EDITOR_PLUGINS\s*=\s*\[[^\]]*editorMediaPlugin[^\]]*\]/,
      'Expected module-scope EDITOR_PLUGINS to include editorMediaPlugin'
    );
    assert.match(puckCall, /onChange=\{handlePuckChange\}/);
    assert.match(puckCall, /plugins=\{EDITOR_PLUGINS\}/);
  });
});
