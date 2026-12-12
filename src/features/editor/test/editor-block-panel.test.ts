import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLOCK_CATEGORIES, toggleBlockCategory } from '../components/block-categories.ts';
import { editorBlockPlugin } from '../editorBlockPlugin.tsx';
import { editorOutlinePlugin, editorDesignPlugin } from '../editorPlugins.tsx';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');

void describe('editor block panel', () => {
  void it('groups the requested draggable blocks into their palette categories', () => {
    assert.deepEqual(
      BLOCK_CATEGORIES.map((category) => category.label),
      ['Basic', 'Forms', 'Extra', 'Widgets', 'Layout']
    );

    const categoryItems = (id: string) =>
      BLOCK_CATEGORIES.find((category) => category.id === id)?.items.map((item) => item.label);

    assert.deepEqual(categoryItems('basic'), [
      'Section',
      'Divider',
      'Spacer',
      'Text',
      'Link',
      'Nav Links',
      'Button',
      'Image Box',
      'Video Box',
      'Map',
      'Icon',
    ]);
    assert.deepEqual(categoryItems('forms'), [
      'Form',
      'Input',
      'Textarea',
      'Select',
      'Submit button',
      'Label',
    ]);
    assert.deepEqual(categoryItems('extra'), ['Navbar', 'Accordion']);
    assert.deepEqual(categoryItems('widgets'), [
      'Carousel',
      'Tabs',
      'Marquee',
      'Progress Bar',
      'Orbit',
    ]);
    assert.deepEqual(categoryItems('layout'), ['Row & Stack', 'Column']);
    const paletteItems = BLOCK_CATEGORIES.flatMap((category) => category.items);
    const basicItems = BLOCK_CATEGORIES.find((category) => category.id === 'basic')?.items ?? [];
    const layoutItems = BLOCK_CATEGORIES.find((category) => category.id === 'layout')?.items ?? [];
    const nonLayoutItems = BLOCK_CATEGORIES.filter((category) => category.id !== 'layout').flatMap(
      (category) => category.items
    );
    const blockIconFiles: Record<string, string> = {
      SectionBlock: 'section.svg',
      DividerBlock: 'divider.svg',
      Space: 'spacer.svg',
      Text: 'text.svg',
      LinkBlock: 'link.svg',
      Button: 'button.svg',
      ImageBoxBlock: 'image-box.svg',
      VideoUpload: 'video.svg',
      Map: 'map.svg',
      IconBlock: 'icon.svg',
      FormBlock: 'form.svg',
      FormInputBlock: 'input.svg',
      FormTextareaBlock: 'textarea.svg',
      FormSelectBlock: 'select.svg',
      FormButtonBlock: 'button.svg',
      FormLabelBlock: 'label.svg',
      Navbar: 'navbar.svg',
      AccordionGroupBlock: 'accordion-group.svg',
    };
    for (const [componentName, iconFile] of Object.entries(blockIconFiles)) {
      const items = nonLayoutItems.filter((item) => item.name === componentName);
      assert.ok(items.length > 0, `${componentName} should be in the palette`);
      assert.ok(
        items.every((item) => typeof item.icon === 'string' && item.icon.endsWith(iconFile)),
        `${componentName} should use ${iconFile}`
      );
    }
    const layoutIconFiles: Record<string, string> = {
      Flex: 'layout-1-column.svg',
      ColumnGroupBlock: 'column-1.svg',
    };
    for (const [componentName, iconFile] of Object.entries(layoutIconFiles)) {
      const item = layoutItems.find((entry) => entry.name === componentName);
      assert.ok(item, `${componentName} should be in layout`);
      assert.ok(
        typeof item.icon === 'string' && item.icon.endsWith(iconFile),
        `${componentName} should use ${iconFile}`
      );
    }
    assert.ok(basicItems.length > 0);
    assert.ok(
      paletteItems.every((item) => typeof item.icon === 'string' && item.icon.endsWith('.svg'))
    );
    assert.ok(!paletteItems.some((item) => ['Grid', 'GridBlock'].includes(item.name)));

    const paletteSource = readFileSync(
      resolve(cmsRootDir, 'src/features/editor/config/puck-config.tsx'),
      'utf8'
    );
    assert.ok(/\.\.\.blockComponents/.test(paletteSource));
    const configSource = readFileSync(
      resolve(cmsRootDir, 'src/features/editor/config/puck-config.tsx'),
      'utf8'
    );
    assert.ok(/primitiveBlocks:\s*\{\s*visible:\s*false/.test(configSource));
    assert.ok(/Flex:\s*\{/.test(configSource), 'Flex should remain registered in puck-config');

    const blockComponentsSource = readFileSync(
      resolve(cmsRootDir, 'src/features/editor/config/block-components.tsx'),
      'utf8'
    );
    assert.ok(
      /ColumnBlock:\s*\{/.test(blockComponentsSource),
      'ColumnBlock should be registered in block-components'
    );
  });

  void it('allows multiple accordions to remain open independently', () => {
    const basicOpen = toggleBlockCategory(new Set(), 'basic');
    const layoutAlsoOpen = toggleBlockCategory(basicOpen, 'layout');

    assert.deepEqual([...layoutAlsoOpen], ['basic', 'layout']);
    assert.deepEqual([...toggleBlockCategory(layoutAlsoOpen, 'basic')], ['layout']);
  });

  void it('registers the Block, Design, Media, and Outline plugins in that order', () => {
    assert.equal(editorBlockPlugin.name, 'blocks');
    assert.equal(editorBlockPlugin.label, 'Block');
    assert.equal(editorDesignPlugin.name, 'editor-templates');
    assert.equal(editorDesignPlugin.label, 'Design');
    assert.equal(editorOutlinePlugin.name, 'outline');

    const source = readFileSync(
      resolve(cmsRootDir, 'src/features/editor/components/PuckEditor.tsx'),
      'utf8'
    );
    const puckCall = source.match(/<Puck(?=\s|>)[\s\S]*?\/>/)?.[0];

    assert.ok(puckCall, 'Expected the editor to render Puck');
    assert.ok(
      /const\s+EDITOR_PLUGINS\s*=\s*\[\s*editorBlockPlugin,\s*editorDesignPlugin,\s*editorMediaPlugin,\s*editorOutlinePlugin,?\s*\]/.test(
        source
      ),
      'Expected module-scope EDITOR_PLUGINS to list Block, Design, Media, and Outline plugins in order'
    );
    assert.ok(/plugins=\{EDITOR_PLUGINS\}/.test(puckCall));
    assert.ok(/onChange=\{handlePuckChange\}/.test(puckCall));
  });

  void it('conditionally unmounts collapsed categories while preserving accessibility and insert permissions', () => {
    const panelSource = readFileSync(
      resolve(cmsRootDir, 'src/features/editor/components/EditorBlockPanel.tsx'),
      'utf8'
    );

    assert.ok(
      /\{isExpanded\s*&&\s*\(/.test(panelSource),
      'Expected EditorBlockPanel to gate category body rendering with {isExpanded && ('
    );
    assert.equal(
      /hidden=\{!isExpanded\}/.test(panelSource),
      false,
      'Expected zero hidden={!isExpanded} attributes in EditorBlockPanel'
    );
    assert.ok(
      /aria-expanded=\{isExpanded\}/.test(panelSource),
      'Expected aria-expanded={isExpanded} on category toggle button'
    );
    assert.ok(
      /aria-controls=\{contentId\}/.test(panelSource),
      'Expected aria-controls={contentId} on category toggle button'
    );
    assert.ok(
      /<Drawer>[\s\S]*<Drawer\.Item[\s\S]*<\/Drawer>/.test(panelSource),
      'Expected EditorBlockPanel to wrap Drawer.Item elements in Puck <Drawer> void dropzone'
    );
    assert.ok(
      /isDragDisabled=\{!getPermissions\(\{\s*type:\s*item\.name\s*\}\)\.insert\}/.test(
        panelSource
      ),
      'Expected insert permission check on every Drawer.Item'
    );
  });

  void it('mounts 13 of 26 palette items by default and adjusts mounted count when toggling categories', () => {
    const countMountedItems = (expanded: Set<string>) =>
      BLOCK_CATEGORIES.filter((category) => expanded.has(category.id)).reduce(
        (sum, category) => sum + category.items.length,
        0
      );

    const totalItems = BLOCK_CATEGORIES.reduce((sum, category) => sum + category.items.length, 0);
    assert.equal(totalItems, 26);

    const defaultExpanded = new Set(['basic', 'sections', 'layout']);
    assert.equal(countMountedItems(defaultExpanded), 13);

    const formsCount =
      BLOCK_CATEGORIES.find((category) => category.id === 'forms')?.items.length ?? 0;
    const withForms = toggleBlockCategory(defaultExpanded, 'forms');
    assert.equal(countMountedItems(withForms), 13 + formsCount);

    const withoutBasic = toggleBlockCategory(withForms, 'basic');
    const basicCount =
      BLOCK_CATEGORIES.find((category) => category.id === 'basic')?.items.length ?? 0;
    assert.equal(countMountedItems(withoutBasic), 13 + formsCount - basicCount);
  });
});
