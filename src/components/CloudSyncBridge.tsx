import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAuth } from "../store/AuthStore";
import { useApp } from "../store/AppStore";
import {
  fetchCloudSnapshot,
  mergeSnapshots,
  pushCloudSnapshot,
  type CloudSnapshot,
} from "../lib/cloudSync";
import { errorMessage } from "../lib/supabase";

interface CloudSyncValue {
  lastSync: string | null;
  syncing: boolean;
  error: string | null;
  pushNow: () => Promise<void>;
}

const CloudSyncContext = createContext<CloudSyncValue>({
  lastSync: null,
  syncing: false,
  error: null,
  pushNow: async () => {},
});

/**
 * Verbindet den lokalen Tracker mit dem Konto:
 * bei Anmeldung zusammenführen, danach Änderungen automatisch sichern.
 */
export function CloudSyncBridge({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const { progress, favorites, pins, applyCloudSnapshot } = useApp();
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const latest = useRef<CloudSnapshot>({ progress, favorites, pins });
  latest.current = { progress, favorites, pins };

  const hydratedFor = useRef<string | null>(null);
  const hydrating = useRef(false);

  const pushNow = useCallback(async () => {
    if (!user) return;
    setSyncing(true);
    try {
      const savedAt = await pushCloudSnapshot(user.id, latest.current);
      setLastSync(savedAt);
      setError(null);
    } catch (pushError) {
      setError(errorMessage(pushError));
    } finally {
      setSyncing(false);
    }
  }, [user]);

  // Beim Login: Cloud-Stand holen und ohne Datenverlust zusammenführen
  useEffect(() => {
    if (status !== "signed-in" || !user) {
      hydratedFor.current = null;
      return;
    }
    if (hydratedFor.current === user.id) return;
    hydratedFor.current = user.id;

    let cancelled = false;
    (async () => {
      hydrating.current = true;
      setSyncing(true);
      try {
        const remote = await fetchCloudSnapshot(user.id);
        if (cancelled) return;
        if (remote) {
          const merged = mergeSnapshots(latest.current, remote);
          applyCloudSnapshot(merged);
          const savedAt = await pushCloudSnapshot(user.id, merged);
          if (!cancelled) setLastSync(savedAt);
        } else {
          const savedAt = await pushCloudSnapshot(user.id, latest.current);
          if (!cancelled) setLastSync(savedAt);
        }
        setError(null);
      } catch (syncError) {
        if (!cancelled) setError(errorMessage(syncError));
      } finally {
        if (!cancelled) setSyncing(false);
        hydrating.current = false;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [status, user, applyCloudSnapshot]);

  // Änderungen automatisch sichern (leicht entprellt)
  useEffect(() => {
    if (status !== "signed-in" || !user) return;
    if (hydratedFor.current !== user.id || hydrating.current) return;
    const timer = window.setTimeout(() => {
      void pushNow();
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [progress, favorites, pins, status, user, pushNow]);

  const value = useMemo<CloudSyncValue>(
    () => ({ lastSync, syncing, error, pushNow }),
    [lastSync, syncing, error, pushNow]
  );

  return <CloudSyncContext.Provider value={value}>{children}</CloudSyncContext.Provider>;
}

export function useCloudSync(): CloudSyncValue {
  return useContext(CloudSyncContext);
}
