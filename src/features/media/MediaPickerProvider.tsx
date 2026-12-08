import { useCallback, useState, type ReactNode } from 'react';
import type { WebsiteMediaItem } from './types.ts';
import { MediaPickerDialog } from './components/MediaPickerDialog.tsx';
import {
  MediaPickerContext,
  type MediaPickerRequest,
  type OpenMediaPicker,
} from './mediaPickerContext.ts';

export function MediaPickerProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<MediaPickerRequest | null>(null);

  const openMediaPicker = useCallback<OpenMediaPicker>((nextRequest) => {
    setRequest(nextRequest);
  }, []);

  const closeMediaPicker = useCallback(() => {
    setRequest(null);
  }, []);

  const handleSelect = useCallback(
    (item: WebsiteMediaItem) => {
      if (!request) return;
      const { onSelect } = request;
      setRequest(null);
      onSelect(item);
    },
    [request]
  );

  return (
    <MediaPickerContext.Provider value={openMediaPicker}>
      {children}
      {request && (
        <MediaPickerDialog
          selectedUrl={request.selectedUrl}
          mediaType={request.mediaType}
          onSelect={handleSelect}
          onClose={closeMediaPicker}
        />
      )}
    </MediaPickerContext.Provider>
  );
}
