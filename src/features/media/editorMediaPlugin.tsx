import type { Plugin } from '@puckeditor/core';
import { Image } from 'lucide-react';
import { EditorMediaPanel } from '@/features/media/components/EditorMediaPanel';

export const editorMediaPlugin: Plugin = {
  name: 'editor-media',
  label: 'Media',
  icon: <Image />,
  render: () => <EditorMediaPanel />,
};
