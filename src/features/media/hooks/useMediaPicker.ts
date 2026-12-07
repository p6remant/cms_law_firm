import { useContext } from 'react';
import { MediaPickerContext, type OpenMediaPicker } from '../mediaPickerContext.ts';

export function useMediaPicker(): OpenMediaPicker {
  const openMediaPicker = useContext(MediaPickerContext);
  if (!openMediaPicker) {
    throw new Error('useMediaPicker must be used inside <MediaPickerProvider>.');
  }
  return openMediaPicker;
}
