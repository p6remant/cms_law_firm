import { useEffect, useState } from 'react';
import type { PuckContext } from '@puckeditor/core';
import type { MapProps } from '@/features/editor/types';
import MapRenderer from './MapRenderer.tsx';

export type MapEditorProps = MapProps & {
  puck?: Partial<PuckContext>;
};

export default function MapEditor({ puck, ...props }: MapEditorProps) {
  const isEditing = puck?.isEditing === true;
  const [isEmbedReady, setIsEmbedReady] = useState<boolean>(() => !isEditing);

  useEffect(() => {
    if (!isEditing) {
      return;
    }

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(
        () => {
          setIsEmbedReady(true);
        },
        { timeout: 600 }
      );
      return () => {
        window.cancelIdleCallback(idleId);
      };
    }

    const timerId = setTimeout(() => {
      setIsEmbedReady(true);
    }, 180);
    return () => {
      clearTimeout(timerId);
    };
  }, [isEditing]);

  return (
    <MapRenderer
      {...props}
      disableLiveEmbed={isEditing && !isEmbedReady}
      disableIframePointerEvents={isEditing}
    />
  );
}
