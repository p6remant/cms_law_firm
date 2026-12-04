import { blocksPlugin, outlinePlugin, type Plugin } from '@puckeditor/core';
import { LayoutTemplate } from 'lucide-react';

const puckTemplatePlugin = blocksPlugin({
  label: 'Template',
  icon: <LayoutTemplate />,
});

export const editorTemplatePlugin: Plugin = {
  ...puckTemplatePlugin,
  name: 'editor-templates',
};

export const editorOutlinePlugin = outlinePlugin({ label: 'Outline' });
