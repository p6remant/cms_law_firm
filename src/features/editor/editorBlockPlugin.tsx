import type { Plugin } from '@puckeditor/core';
import { Blocks } from 'lucide-react';
import { EditorBlockPanel } from '@/features/editor/components/EditorBlockPanel';

export const editorBlockPlugin: Plugin = {
  name: 'blocks',
  label: 'Block',
  icon: <Blocks />,
  render: () => <EditorBlockPanel />,
};
