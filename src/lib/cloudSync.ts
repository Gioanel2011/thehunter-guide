import type { AnimalProgress, MapPin, ReserveId } from "../types";
import { errorMessage, supabase } from "./supabase";

/**
 * Cloud-Spiegel der persönlichen Daten.
 *
 * Lokal bleibt die Quelle der Wahrheit (localStorage, offline nutzbar).
 * Angemeldet wird zusätzlich in Supabase gespeichert und beim Login
 * ohne Datenverlust zusammengeführt: Zähler = Maximum, Häkchen/Felle = Vereinigung.
 */

export interface CloudSnapshot {
  progress: Record<string, AnimalProgress>;
  favorites: string[];
  pins: Record<string, MapPin[]>;
  savedAt?: string;
}

function count(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

function mergeProgress(a?: Partial<AnimalProgress>, b?: Partial<AnimalProgress>): AnimalProgress {
  const fursA = Array.isArray(a?.furs) ? a!.furs! : [];
  const fursB = Array.isArray(b?.furs) ? b!.furs! : [];
  const notesA = typeof a?.notes === "string" ? a.notes : "";
  const notesB = typeof b?.notes === "string" ? b.notes : "";
  return {
    kills: Math.max(count(a?.kills), count(b?.kills)),
    silvers: Math.max(count(a?.silvers), count(b?.silvers)),
    golds: Math.max(count(a?.golds), count(b?.golds)),
    diamonds: Math.max(count(a?.diamonds), count(b?.diamonds)),
    greatOnes: Math.max(count(a?.greatOnes), count(b?.greatOnes)),
    notes: notesA.length >= notesB.length ? notesA : notesB,
    furs: Array.from(new Set([...fursA, ...fursB])),
    silverDone: Boolean(a?.silverDone || b?.silverDone),
    goldDone: Boolean(a?.goldDone || b?.goldDone),
    diamondDone: Boolean(a?.diamondDone || b?.diamondDone),
    greatOneDone: Boolean(a?.greatOneDone || b?.greatOneDone),
  };
}

export function mergeSnapshots(local: CloudSnapshot, remote: CloudSnapshot): CloudSnapshot {
  const progress: Record<string, AnimalProgress> = {};
  const ids = new Set([...Object.keys(local.progress ?? {}), ...Object.keys(remote.progress ?? {})]);
  for (const id of ids) {
    progress[id] = mergeProgress(local.progress?.[id], remote.progress?.[id]);
  }

  const favorites = Array.from(new Set([...(local.favorites ?? []), ...(remote.favorites ?? [])]));

  const pins: Record<string, MapPin[]> = {};
  const reserveIds = new Set([...Object.keys(local.pins ?? {}), ...Object.keys(remote.pins ?? {})]);
  for (const reserveId of reserveIds) {
    const byId = new Map<string, MapPin>();
    for (const pin of [...(local.pins?.[reserveId] ?? []), ...(remote.pins?.[reserveId] ?? [])]) {
      if (pin && typeof pin.id === "string") byId.set(pin.id, pin);
    }
    if (byId.size) pins[reserveId] = [...byId.values()];
  }

  return { progress, favorites, pins };
}

export function snapshotSize(snapshot: CloudSnapshot): number {
  return JSON.stringify(snapshot).length;
}

export async function fetchCloudSnapshot(userId: string): Promise<CloudSnapshot | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("user_data")
    .select("payload, updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(errorMessage(error));
  if (!data) return null;
  const payload = (data.payload ?? {}) as Partial<CloudSnapshot>;
  return {
    progress: (payload.progress ?? {}) as Record<string, AnimalProgress>,
    favorites: Array.isArray(payload.favorites) ? payload.favorites : [],
    pins: (payload.pins ?? {}) as Record<string, MapPin[]>,
    savedAt: data.updated_at as string,
  };
}

export async function pushCloudSnapshot(userId: string, snapshot: CloudSnapshot): Promise<string> {
  if (!supabase) throw new Error("Cloud ist nicht konfiguriert.");
  const updatedAt = new Date().toISOString();
  const { error } = await supabase.from("user_data").upsert(
    {
      user_id: userId,
      payload: {
        progress: snapshot.progress,
        favorites: snapshot.favorites,
        pins: snapshot.pins,
      },
      updated_at: updatedAt,
    },
    { onConflict: "user_id" }
  );
  if (error) throw new Error(errorMessage(error));
  return updatedAt;
}

/** Platzhalter für Reserve-Schlüssel (nur Typ-Hilfe). */
export type CloudPins = Record<ReserveId, MapPin[]>;
