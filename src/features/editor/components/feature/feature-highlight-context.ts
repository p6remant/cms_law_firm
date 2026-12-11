import { createContext, useContext } from 'react';

export type FeatureHighlightVariant = 'framed' | 'inline';

/**
 * Row style supplied by the list. Rows are separate blocks, so the list cannot
 * pass props down; a context keeps `framed` (Features Split) and `inline` (CTA
 * checklist) rows consistent, including rows added later from the inspector.
 */
export const FeatureHighlightVariantContext = createContext<FeatureHighlightVariant>('framed');

export function useFeatureHighlightVariant(): FeatureHighlightVariant {
  return useContext(FeatureHighlightVariantContext);
}
