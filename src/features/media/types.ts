export type MediaKind = 'image' | 'video';

export interface WebsiteMediaItem {
  id: string;
  is_deleted: boolean;
  deleted_at?: string | null;
  name: string;
  file: string;
  created_at: string;
  updated_at: string;
  firm: string;
}

export interface MediaPage {
  count: number;
  next: string | null;
  previous: string | null;
  results: WebsiteMediaItem[];
}
