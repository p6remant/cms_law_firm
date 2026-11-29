import { createContext, useContext } from 'react';

export const BlockWidthAppliedContext = createContext<boolean>(false);

export function useBlockWidthApplied(): boolean {
  return useContext(BlockWidthAppliedContext);
}
