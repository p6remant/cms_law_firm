import { createContext } from 'react';
import type { WebsiteMediaItem } from './types.ts';

export type MediaPickerKind = 'image' | 'video';

export type MediaPickerRequest = {
  selectedUrl?: string;
  /** Restricts the picker to one media kind. Defaults to images. */
  mediaType?: MediaPickerKind;
  onSelect: (item: WebsiteMediaItem) => void;
};

export type OpenMediaPicker = (request: MediaPickerRequest) => void;

export const MediaPickerContext = createContext<OpenMediaPicker | null>(null);
