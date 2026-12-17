import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import type { AnimalProgress, AppSettings, MapPin, ReserveId } from "../types";
import { loadJSON, removeKey, saveJSON, STORAGE_KEYS, useStoredState, PREFIX } from "../lib/storage";
import { parseTime } from "../lib/time";
import type { ChallengeState } from "../lib/challenge";

export const DEFAULT_SETTINGS: AppSettings = {
  hunterName: "",
  weightUnit: "kg",
  timeStep: 15,
  defaultTime: "08:30",
  timeLapse: false,
  showOnlyActive: false,
};

const EMPTY_PROGRESS: AnimalProgress = {
  kills: 0,
  silvers: 0,
  golds: 0,
  diamonds: 0,
  greatOnes: 0,
  notes: "",
  furs: [],
  silverDone: false,
  goldDone: false,
  diamondDone: false,
  greatOneDone: false,
};

export interface AppStats {
  kills: number;
  silvers: number;
  golds: number;
  diamonds: number;
  greatOnes: number;
  furs: number;
  tracked: number;
  silverSpecies: number;
  goldSpecies: number;
  diamondSpecies: number;
  greatOneSpecies: number;
}

interface AppContextValue {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  progress: Record<string, AnimalProgress>;
  getProgress: (animalId: string) => AnimalProgress;
  updateProgress: (animalId: string, patch: Partial<AnimalProgress>) => void;
  toggleFur: (animalId: string, furName: string) => void;
  toggleDiamondDone: (animalId: string) => void;
  toggleGreatOneDone: (animalId: string) => void;
  favorites: string[];
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => void;
  pins: Record<ReserveId, MapPin[]>;
  addPin: (reserveId: ReserveId, pin: MapPin) => void;
  updatePin: (reserveId: ReserveId, pinId: string, patch: Partial<MapPin>) => void;
  removePin: (reserveId: ReserveId, pinId: string) => void;
  clearPins: (reserveId: ReserveId) => void;
  time: number;
  setTime: (minute: number) => void;
  challenge: ChallengeState | null;
  setChallenge: (state: ChallengeState | null) => void;
  stats: AppStats;
  resetAll: () => void;
  exportData: () => string;
  importData: (raw: string) => { ok: boolean; message: string };
  /** Cloud-Stand übernehmen (bereits zusammengeführt). */
  applyCloudSnapshot: (snapshot: {
    progress: Record<string, AnimalProgress>;
    favorites: string[];
    pins: Record<string, MapPin[]>;
  }) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [settingsRaw, setSettings, resetSettings] = useStoredState<AppSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
  const [progress, setProgress, resetProgress] = useStoredState<Record<string, AnimalProgress>>(
    STORAGE_KEYS.progress,
    {}
  );
  const [favorites, setFavorites, resetFavorites] = useStoredState<string[]>(STORAGE_KEYS.favorites, []);
  const [pins, setPins, resetPins] = useStoredState<Record<ReserveId, MapPin[]>>(STORAGE_KEYS.pins, {});
  const initialTime = useMemo(() => {
    const stored = loadJSON<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
    return parseTime({ ...DEFAULT_SETTINGS, ...stored }.defaultTime);
  }, []);
  const [time, setTimeRaw] = useStoredState<number>(STORAGE_KEYS.time, initialTime);
  const [challenge, setChallengeRaw, resetChallenge] = useStoredState<ChallengeState | null>(STORAGE_KEYS.challenge, null);

  // Ältere Backups / fehlende Felder absichern
  const settings = useMemo<AppSettings>(() => ({ ...DEFAULT_SETTINGS, ...settingsRaw }), [settingsRaw]);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => setSettings((prev) => ({ ...DEFAULT_SETTINGS, ...prev, ...patch })),
    [setSettings]
  );

  const getProgress = useCallback(
    (animalId: string): AnimalProgress => ({ ...EMPTY_PROGRESS, ...(progress[animalId] ?? {}) }),
    [progress]
  );

  const updateProgress = useCallback(
    (animalId: string, patch: Partial<AnimalProgress>) => {
      setProgress((prev) => ({
        ...prev,
        [animalId]: { ...EMPTY_PROGRESS, ...(prev[animalId] ?? {}), ...patch },
      }));
    },
    [setProgress]
  );

  const toggleFur = useCallback(
    (animalId: string, furName: string) => {
      setProgress((prev) => {
        const current = { ...EMPTY_PROGRESS, ...(prev[animalId] ?? {}) };
        const has = current.furs.includes(furName);
        return {
          ...prev,
          [animalId]: {
            ...current,
            furs: has ? current.furs.filter((f) => f !== furName) : [...current.furs, furName],
          },
        };
      });
    },
    [setProgress]
  );

  const toggleDiamondDone = useCallback(
    (animalId: string) => {
      setProgress((prev) => {
        const current = { ...EMPTY_PROGRESS, ...(prev[animalId] ?? {}) };
        return { ...prev, [animalId]: { ...current, diamondDone: !current.diamondDone } };
      });
    },
    [setProgress]
  );

  const toggleGreatOneDone = useCallback(
    (animalId: string) => {
      setProgress((prev) => {
        const current = { ...EMPTY_PROGRESS, ...(prev[animalId] ?? {}) };
        return { ...prev, [animalId]: { ...current, greatOneDone: !current.greatOneDone } };
      });
    },
    [setProgress]
  );

  const isFavorite = useCallback((id: string) => favorites.includes(id), [favorites]);

  const toggleFavorite = useCallback(
    (id: string) => {
      setFavorites((prev) => (prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]));
    },
    [setFavorites]
  );

  const addPin = useCallback(
    (reserveId: ReserveId, pin: MapPin) => {
      setPins((prev) => ({ ...prev, [reserveId]: [...(prev[reserveId] ?? []), pin] }));
    },
    [setPins]
  );

  const updatePin = useCallback(
    (reserveId: ReserveId, pinId: string, patch: Partial<MapPin>) => {
      setPins((prev) => ({
        ...prev,
        [reserveId]: (prev[reserveId] ?? []).map((p) => (p.id === pinId ? { ...p, ...patch } : p)),
      }));
    },
    [setPins]
  );

  const removePin = useCallback(
    (reserveId: ReserveId, pinId: string) => {
      setPins((prev) => ({
        ...prev,
        [reserveId]: (prev[reserveId] ?? []).filter((p) => p.id !== pinId),
      }));
    },
    [setPins]
  );

  const clearPins = useCallback(
    (reserveId: ReserveId) => {
      setPins((prev) => ({ ...prev, [reserveId]: [] }));
    },
    [setPins]
  );

  const setTime = useCallback(
    (minute: number) => {
      const normalized = ((Math.round(minute) % 1440) + 1440) % 1440;
      setTimeRaw(normalized);
    },
    [setTimeRaw]
  );

  // Zeitraffer: ca. 20 Spielminuten pro Sekunde, immer im Raster der Schrittweite
  useEffect(() => {
    if (!settings.timeLapse) return;
    const step = Math.max(1, settings.timeStep || 15);
    const intervalMs = Math.max(200, Math.round((step / 20) * 1000));
    const id = window.setInterval(() => {
      setTimeRaw((prev) => (prev + step) % 1440);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [settings.timeLapse, settings.timeStep, setTimeRaw]);

  const stats = useMemo<AppStats>(() => {
    let kills = 0;
    let silvers = 0;
    let golds = 0;
    let diamonds = 0;
    let greatOnes = 0;
    let furs = 0;
    let tracked = 0;
    let silverSpecies = 0;
    let goldSpecies = 0;
    let diamondSpecies = 0;
    let greatOneSpecies = 0;
    for (const p of Object.values(progress)) {
      kills += p.kills || 0;
      silvers += p.silvers || 0;
      golds += p.golds || 0;
      diamonds += p.diamonds || 0;
      greatOnes += p.greatOnes || 0;
      furs += p.furs?.length || 0;
      if (p.kills || p.silvers || p.golds || p.diamonds || p.greatOnes || p.notes || p.furs?.length || p.silverDone || p.goldDone || p.diamondDone || p.greatOneDone) tracked++;
      if (p.silverDone) silverSpecies++;
      if (p.goldDone) goldSpecies++;
      if (p.diamondDone) diamondSpecies++;
      if (p.greatOneDone) greatOneSpecies++;
    }
    return { kills, silvers, golds, diamonds, greatOnes, furs, tracked, silverSpecies, goldSpecies, diamondSpecies, greatOneSpecies };
  }, [progress]);

  const exportData = useCallback(() => {
    return JSON.stringify(
      {
        app: "thehunter-field-guide",
        version: 1,
        exportedAt: new Date().toISOString(),
        settings,
        progress,
        favorites,
        pins,
        time,
        challenge,
      },
      null,
      2
    );
  }, [settings, progress, favorites, pins, time, challenge]);

  const importData = useCallback(
    (raw: string) => {
      try {
        const data = JSON.parse(raw) as Record<string, unknown>;
        if (!data || typeof data !== "object") return { ok: false, message: "Ungültige Datei." };
        if (data.settings && typeof data.settings === "object") {
          setSettings({ ...DEFAULT_SETTINGS, ...(data.settings as AppSettings) });
        }
        if (data.progress && typeof data.progress === "object") {
          setProgress(data.progress as Record<string, AnimalProgress>);
        }
        if (Array.isArray(data.favorites)) setFavorites(data.favorites.filter((f) => typeof f === "string"));
        if (data.pins && typeof data.pins === "object") setPins(data.pins as Record<string, MapPin[]>);
        if (typeof data.time === "number") setTimeRaw(data.time);
        if ("challenge" in data) {
          const ch = data.challenge as ChallengeState | null;
          if (ch === null || (ch && typeof ch === "object" && Array.isArray(ch.players) && Array.isArray(ch.rounds))) {
            setChallengeRaw(ch);
          }
        }
        return { ok: true, message: "Backup erfolgreich importiert." };
      } catch {
        return { ok: false, message: "Die Datei ist kein gültiges JSON-Backup." };
      }
    },
    [setSettings, setProgress, setFavorites, setPins, setTimeRaw, setChallengeRaw]
  );

  const resetAll = useCallback(() => {
    resetSettings();
    resetProgress();
    resetFavorites();
    resetPins();
    resetChallenge();
    setTimeRaw(8 * 60 + 30);
    for (const key of Object.values(STORAGE_KEYS)) removeKey(key);
  }, [resetSettings, resetProgress, resetFavorites, resetPins, resetChallenge, setTimeRaw]);

  const applyCloudSnapshot = useCallback(
    (snapshot: {
      progress: Record<string, AnimalProgress>;
      favorites: string[];
      pins: Record<string, MapPin[]>;
    }) => {
      setProgress(snapshot.progress);
      setFavorites(snapshot.favorites);
      setPins(snapshot.pins as Record<ReserveId, MapPin[]>);
    },
    [setProgress, setFavorites, setPins]
  );

  // einmalige Migration: Backup-Schlüssel aufräumen (falls vorhanden)
  useMemo(() => {
    const legacy = loadJSON<unknown>("data", null);
    if (legacy) {
      saveJSON("legacy-import", legacy);
      removeKey("data");
    }
    return null;
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      settings,
      updateSettings,
      progress,
      getProgress,
      updateProgress,
      toggleFur,
      toggleDiamondDone,
      toggleGreatOneDone,
      favorites,
      isFavorite,
      toggleFavorite,
      pins,
      addPin,
      updatePin,
      removePin,
      clearPins,
      time,
      setTime,
      challenge,
      setChallenge: setChallengeRaw,
      stats,
      resetAll,
      exportData,
      importData,
      applyCloudSnapshot,
    }),
    [
      settings,
      updateSettings,
      progress,
      getProgress,
      updateProgress,
      toggleFur,
      toggleDiamondDone,
      toggleGreatOneDone,
      favorites,
      isFavorite,
      toggleFavorite,
      pins,
      addPin,
      updatePin,
      removePin,
      clearPins,
      time,
      setTime,
      challenge,
      setChallengeRaw,
      stats,
      resetAll,
      exportData,
      importData,
      applyCloudSnapshot,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

export { PREFIX };
