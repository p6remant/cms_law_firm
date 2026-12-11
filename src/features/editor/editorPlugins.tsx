import { blocksPlugin, outlinePlugin, type Plugin } from '@puckeditor/core';
import { LayoutTemplate } from 'lucide-react';

const puckDesignPlugin = blocksPlugin({
  label: 'Design',
  icon: <LayoutTemplate />,
});

export const editorDesignPlugin: Plugin = {
  ...puckDesignPlugin,
  name: 'editor-templates',
};

export const editorOutlinePlugin = outlinePlugin({ label: 'Outline' });
