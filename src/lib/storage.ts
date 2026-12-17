import { useCallback, useEffect, useRef, useState } from "react";

const PREFIX = "cotw-guide:v1:";

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* Speicher voll oder deaktiviert – App läuft weiter */
  }
}

export function removeKey(key: string) {
  localStorage.removeItem(PREFIX + key);
}

export function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => loadJSON<T>(key, initial));
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    saveJSON(key, value);
  }, [key, value]);

  const reset = useCallback(() => setValue(initial), [initial]);
  return [value, setValue, reset] as const;
}

export const STORAGE_KEYS = {
  settings: "settings",
  progress: "progress",
  pins: "pins",
  favorites: "favorites",
  time: "time",
  visited: "visited",
  challenge: "challenge",
} as const;

export const ALL_STORAGE_KEYS = Object.values(STORAGE_KEYS);
export { PREFIX };
