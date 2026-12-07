import { createContext } from 'react';
import type { WebsiteMediaItem } from './types.ts';

export type MediaPickerRequest = {
  selectedUrl?: string;
  onSelect: (item: WebsiteMediaItem) => void;
};

export type OpenMediaPicker = (request: MediaPickerRequest) => void;

export const MediaPickerContext = createContext<OpenMediaPicker | null>(null);
