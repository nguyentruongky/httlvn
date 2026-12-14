import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ChurchDetailPopup } from '@/pages/ChurchesPage';
import { PastorDetailPopup } from '@/pages/PastorPage';
import { DetailPopupContext, type PastorPreview } from './detail-popup-context';

type Entry = { key: number } & (
  | { type: 'church'; churchId: number }
  | { type: 'pastor'; pastor: PastorPreview }
);

export function DetailPopupProvider({ children }: { children: React.ReactNode }) {
  const [stack, setStack] = useState<Entry[]>([]);
  const nextKey = useRef(0);
  const push = useCallback((entry: Entry) => {
    setStack(previous => [...previous, entry].slice(-2));
  }, []);
  const openChurch = useCallback((churchId: number) => {
    push({ key: ++nextKey.current, type: 'church', churchId });
  }, [push]);
  const openPastor = useCallback((pastor: PastorPreview) => {
    push({ key: ++nextKey.current, type: 'pastor', pastor });
  }, [push]);
  const value = useMemo(() => ({ openChurch, openPastor }), [openChurch, openPastor]);
  const renderEntry = (index: number): React.ReactNode => {
    const entry = stack[index];
    if (!entry) return null;
    const props = {
      nested: index > 0,
      onClose: () => setStack(previous => {
        const position = previous.findIndex(item => item.key === entry.key);
        return position < 0 ? previous : previous.slice(0, position);
      }),
      children: renderEntry(index + 1),
    };
    return entry.type === 'church'
      ? <ChurchDetailPopup key={entry.key} churchId={entry.churchId} {...props} />
      : <PastorDetailPopup key={entry.key} pastor={entry.pastor} {...props} />;
  };
  return <DetailPopupContext.Provider value={value}>{children}{renderEntry(0)}</DetailPopupContext.Provider>;
}
