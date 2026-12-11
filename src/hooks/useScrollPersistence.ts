import React, { useEffect, useRef } from "react";
import { useListRef } from "react-window";

const STORAGE_KEY = "mapListScroll";
const DEBOUNCE_MS = 150;

type ScrollRecord = { id: string; offset: number; mapId?: string };

function readScrollRecord(): ScrollRecord | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
  } catch {
    return null;
  }
}

function writeScrollRecord(record: ScrollRecord) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(record satisfies ScrollRecord)
    );
  } catch {
    // Silently ignore storage errors (private browsing, quota exceeded)
  }
}

// Opens this territory's list on the map next time, in place of the saved
// position, once.
export function saveListFocus(id: string, mapId: string) {
  writeScrollRecord({ id, offset: 0, mapId });
}

function useScrollPersistence(id: string, indexOf: (mapId: string) => number) {
  const listRef = useListRef(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const stored = readScrollRecord();
    const record = stored?.id === id ? stored : null;
    const offset = record?.offset ?? 0;
    const focusIndex = record?.mapId ? indexOf(record.mapId) : -1;
    if (record?.mapId) writeScrollRecord({ id, offset });
    // RAF needed: react-window's DOM element resolves in a second render cycle
    const rafId =
      focusIndex >= 0 || offset > 0
        ? requestAnimationFrame(() => {
            if (focusIndex >= 0) {
              listRef.current?.scrollToRow({
                index: focusIndex,
                align: "start"
              });
            } else if (listRef.current?.element) {
              listRef.current.element.scrollTop = offset;
            }
          })
        : 0;
    return () => {
      cancelAnimationFrame(rafId);
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line @eslint-react/exhaustive-deps
  }, []);

  const onScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const scrollTop = (event.target as HTMLDivElement).scrollTop;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      writeScrollRecord({ id, offset: scrollTop });
    }, DEBOUNCE_MS);
  };

  return { listRef, onScroll };
}

export default useScrollPersistence;
