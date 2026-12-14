import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { PROGRESS_KEY } from '@/constants/storage';
import { useAuth } from '@/hooks/use-auth';
import { usePremium } from '@/hooks/use-premium';
import { syncProgress } from '@/lib/cloud-sync';
import { EMPTY_PROGRESS, mergeProgress, normalizeProgress, type ProgressData } from '@/lib/progress-data';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

/** Na een wijziging zo lang wachten voor we online opslaan, zodat snel afvinken niet elke tik een netwerkcall wordt. */
const SYNC_DEBOUNCE_MS = 2000;

interface ProgressContextValue {
  loaded: boolean;
  data: ProgressData;
  getStatus: (collectionId: string, itemId: string) => number;
  setStatus: (collectionId: string, itemId: string, status: number) => void;
  syncStatus: SyncStatus;
  lastSyncedAt: Date | null;
  syncNow: () => Promise<void>;
}

const ProgressContext = createContext<ProgressContextValue>({
  loaded: false,
  data: EMPTY_PROGRESS,
  getStatus: () => 0,
  setStatus: () => {},
  syncStatus: 'idle',
  lastSyncedAt: null,
  syncNow: async () => {},
});

/**
 * Houdt alle collectie-voortgang bij: lokaal in AsyncStorage (altijd), en —
 * als je ingelogd bent én Premium hebt — automatisch gesynchroniseerd met Supabase:
 * bij inloggen, bij het openen van de app, en kort na elke wijziging.
 */
export function ProgressProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const { premium } = usePremium();
  // Cloud Save is Premium: zonder Premium wordt er niet gesynchroniseerd (lokaal blijft alles werken).
  const userId = premium ? (session?.user.id ?? null) : null;

  const [data, setData] = useState<ProgressData>(EMPTY_PROGRESS);
  const [loaded, setLoaded] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const dataRef = useRef(data);
  dataRef.current = data;
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncing = useRef(false);
  const syncAgain = useRef(false);

  // 1. Lokale voortgang inladen.
  useEffect(() => {
    AsyncStorage.getItem(PROGRESS_KEY)
      .then((raw) => {
        if (raw) setData((prev) => mergeProgress(normalizeProgress(JSON.parse(raw)), prev));
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  // 2. Elke wijziging lokaal wegschrijven (pas na het inladen, anders overschrijven we bestaande voortgang met leeg).
  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(data)).catch(() => {});
  }, [data, loaded]);

  const runSync = useCallback(async () => {
    if (!userId) return;
    if (syncing.current) {
      syncAgain.current = true;
      return;
    }
    syncing.current = true;
    setSyncStatus('syncing');
    try {
      const merged = await syncProgress(userId, dataRef.current);
      // Wijzigingen die tijdens de netwerkcall gedaan zijn niet kwijtraken.
      setData((prev) => mergeProgress(prev, merged));
      setSyncStatus('synced');
      setLastSyncedAt(new Date());
    } catch {
      setSyncStatus('error');
    } finally {
      syncing.current = false;
      if (syncAgain.current) {
        syncAgain.current = false;
        runSync();
      }
    }
  }, [userId]);

  // 3. Synchroniseren bij inloggen / opstarten met bestaande sessie.
  useEffect(() => {
    if (!loaded || !userId) {
      setSyncStatus('idle');
      return;
    }
    runSync();
  }, [loaded, userId, runSync]);

  // 4. Synchroniseren als de app weer naar de voorgrond komt (bv. na spelen op een ander toestel).
  useEffect(() => {
    if (!userId) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') runSync();
    });
    return () => sub.remove();
  }, [userId, runSync]);

  useEffect(
    () => () => {
      if (syncTimer.current) clearTimeout(syncTimer.current);
    },
    []
  );

  const scheduleSync = useCallback(() => {
    if (!userId) return;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(runSync, SYNC_DEBOUNCE_MS);
  }, [userId, runSync]);

  const getStatus = useCallback(
    (collectionId: string, itemId: string) => data.c[collectionId]?.[itemId]?.s ?? 0,
    [data]
  );

  const setStatus = useCallback(
    (collectionId: string, itemId: string, status: number) => {
      setData((prev) => ({
        v: 1,
        c: { ...prev.c, [collectionId]: { ...prev.c[collectionId], [itemId]: { s: status, t: Date.now() } } },
      }));
      scheduleSync();
    },
    [scheduleSync]
  );

  const value = useMemo(
    () => ({ loaded, data, getStatus, setStatus, syncStatus, lastSyncedAt, syncNow: runSync }),
    [loaded, data, getStatus, setStatus, syncStatus, lastSyncedAt, runSync]
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  return useContext(ProgressContext);
}

/** Aantal items in een collectie met de hoogste ("klaar") status. */
export function countDone(data: ProgressData, collectionId: string, itemIds: string[], doneStatus: number): number {
  const entries = data.c[collectionId] ?? {};
  return itemIds.filter((id) => (entries[id]?.s ?? 0) >= doneStatus).length;
}
