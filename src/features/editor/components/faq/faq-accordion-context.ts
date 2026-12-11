import { createContext, useContext } from 'react';

/**
 * Sentinel stored in `openId` when the reader collapsed the only open answer.
 * An empty id never matches a block, so every row renders closed.
 */
export const FAQ_NO_OPEN_ITEM = '__none__';

export type FaqAccordionContextValue = {
  /** Id of the open row, or `FAQ_NO_OPEN_ITEM` when all rows are closed. */
  openId: string;
  setOpenId: (id: string) => void;
};

/**
 * Single-open coordination for the FAQ presets. The list owns the open row and
 * every `FaqItem` reads it, so opening one answer closes the previous one while
 * each row keeps its own disclosure markup.
 */
export const FaqAccordionContext = createContext<FaqAccordionContextValue | null>(null);

export function useFaqAccordion(): FaqAccordionContextValue | null {
  return useContext(FaqAccordionContext);
}
