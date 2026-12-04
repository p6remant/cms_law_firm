import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLOCK_CATEGORIES, toggleBlockCategory } from '../components/block-categories.ts';
import { editorBlockPlugin } from '../editorBlockPlugin.tsx';
import { editorOutlinePlugin, editorTemplatePlugin } from '../editorPlugins.tsx';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');

void describe('editor block and template panels', () => {
  void it('groups the requested draggable blocks into their palette categories', () => {
    assert.deepEqual(
      BLOCK_CATEGORIES.map((category) => category.label),
      ['Basic', 'Forms', 'Extra', 'Layout']
    );

    const categoryItems = (id: string) =>
      BLOCK_CATEGORIES.find((category) => category.id === id)?.items.map((item) => item.label);

    assert.deepEqual(categoryItems('basic'), [
      '1 Column',
      '2 Columns',
      '3 Columns',
      '2 Columns 3/7',
      'Section',
      'Divider',
      'Heading',
      'Text',
      'Rich Text',
      'Link',
      'Link Box',
      'Button',
      'Image',
      'Image Box',
      'Video',
      'Map',
      'Icon',
    ]);
    assert.deepEqual(categoryItems('forms'), [
      'Form',
      'Input',
      'Textarea',
      'Select',
      'Button',
      'Label',
      'Checkbox',
      'Radio',
    ]);
    assert.deepEqual(categoryItems('extra'), ['Navbar', 'Accordion', 'Accordion Group']);
    assert.deepEqual(categoryItems('layout'), [
      '1 Column',
      '2 Columns 50/50',
      '2 Columns 25/75',
      '2 Columns 75/25',
      '3 Columns',
      '3 Columns 50/25/25',
      '3 Columns 25/50/25',
      '3 Columns 25/25/50',
      '4 Columns',
      '5 Columns',
    ]);
    const paletteItems = BLOCK_CATEGORIES.flatMap((category) => category.items);
    const basicItems = BLOCK_CATEGORIES.find((category) => category.id === 'basic')?.items ?? [];
    const layoutItems = BLOCK_CATEGORIES.find((category) => category.id === 'layout')?.items ?? [];
    const nonLayoutItems = BLOCK_CATEGORIES.filter((category) => category.id !== 'layout').flatMap(
      (category) => category.items
    );
    const blockIconFiles: Record<string, string> = {
      GridPresetOneColumn: 'column-1.svg',
      GridPresetTwoColumns: 'columns-2-equal.svg',
      GridPresetThreeColumns: 'columns-3-equal.svg',
      GridPresetTwoColumnsThirtySeventy: 'columns-2-30-70.svg',
      SectionBlock: 'section.svg',
      DividerBlock: 'divider.svg',
      Heading: 'heading.svg',
      Text: 'text.svg',
      RichText: 'rich-text.svg',
      LinkBlock: 'link.svg',
      LinkBoxBlock: 'link-box.svg',
      Button: 'button.svg',
      ImageUpload: 'image.svg',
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
      FormCheckboxBlock: 'checkbox.svg',
      FormRadioBlock: 'radio.svg',
      NavbarBlock: 'navbar.svg',
      AccordionBlock: 'accordion.svg',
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
      GridPresetOneColumn: 'layout-1-column.svg',
      GridPresetTwoColumnsFiftyFifty: 'layout-2-columns-50-50.svg',
      GridPresetTwoColumnsTwentyFiveSeventyFive: 'layout-2-columns-25-75.svg',
      GridPresetTwoColumnsSeventyFiveTwentyFive: 'layout-2-columns-75-25.svg',
      GridPresetThreeColumns: 'layout-3-columns.svg',
      GridPresetThreeColumnsFiftyTwentyFiveTwentyFive: 'layout-3-columns-50-25-25.svg',
      GridPresetThreeColumnsTwentyFiveFiftyTwentyFive: 'layout-3-columns-25-50-25.svg',
      GridPresetThreeColumnsTwentyFiveTwentyFiveFifty: 'layout-3-columns-25-25-50.svg',
      GridPresetFourColumns: 'layout-4-columns.svg',
      GridPresetFiveColumns: 'layout-5-columns.svg',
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
    assert.ok(
      !paletteItems.some((item) => ['Grid', 'Flex', 'Space', 'Contact1'].includes(item.name))
    );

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
  });

  void it('allows multiple accordions to remain open independently', () => {
    const basicOpen = toggleBlockCategory(new Set(), 'basic');
    const layoutAlsoOpen = toggleBlockCategory(basicOpen, 'layout');

    assert.deepEqual([...layoutAlsoOpen], ['basic', 'layout']);
    assert.deepEqual([...toggleBlockCategory(layoutAlsoOpen, 'basic')], ['layout']);
  });

  void it('registers the Block, Template, Media, and Outline plugins in that order', () => {
    assert.equal(editorBlockPlugin.name, 'blocks');
    assert.equal(editorBlockPlugin.label, 'Block');
    assert.equal(editorTemplatePlugin.name, 'editor-templates');
    assert.equal(editorTemplatePlugin.label, 'Template');
    assert.equal(editorOutlinePlugin.name, 'outline');

    const source = readFileSync(
      resolve(cmsRootDir, 'src/features/editor/components/PuckEditor.tsx'),
      'utf8'
    );
    const puckCall = source.match(/<Puck(?=\s|>)[\s\S]*?\/>/)?.[0];

    assert.ok(puckCall, 'Expected the editor to render Puck');
    assert.ok(
      /plugins=\{\[\s*editorBlockPlugin,\s*editorTemplatePlugin,\s*editorMediaPlugin,\s*editorOutlinePlugin\s*\]\}/.test(
        puckCall
      )
    );
    assert.ok(/onChange=\{handlePuckChange\}/.test(puckCall));
  });
});
