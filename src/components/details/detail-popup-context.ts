import { createContext, useContext } from 'react';
import type { PastorItem } from '@/pages/PastorPage';

export type PastorPreview = Pick<PastorItem, 'name'> & Partial<PastorItem>;
export const DetailPopupContext = createContext<{
  openChurch: (churchId: number) => void;
  openPastor: (pastor: PastorPreview) => void;
} | null>(null);

export function useDetailPopups() {
  const context = useContext(DetailPopupContext);
  if (!context) throw new Error('DetailPopupProvider is required');
  return context;
}
