import { errorMessage, supabase } from "./supabase";
import type { Profile } from "../store/AuthStore";
import type { ReserveId } from "../types";
import type {
  ChallengeMode,
  ChallengeState,
  FurBonusRarity,
  HarvestEntry,
  Medal,
} from "./challenge";

/**
 * Online-Lobbys fürs Challenge-Duell.
 *
 * Der Host ist Spielleiter: Er erzeugt Runden, Zielkarten und entscheidet über
 * Rundenende/Revanche (Spalte `lobbies.state`). Alle Spieler tragen ihre eigenen
 * Erlegungen in `lobby_entries` ein; daraus setzt jeder Client denselben
 * Spielstand zusammen (applyLobbyEntries). Dadurch gibt es keine Konflikte.
 */

export type LobbyStatus = "lobby" | "running" | "finished";

export interface LobbySetup {
  mode: ChallengeMode;
  targetPoints: number;
  bestOf: number;
  reserveMode: "random" | "fixed";
  fixedReserveId?: ReserveId;
  includeObjectives: boolean;
}

export interface LobbyState {
  setup?: LobbySetup;
  challenge?: ChallengeState;
}

export interface Lobby {
  id: string;
  code: string;
  host: string;
  title: string;
  mode: ChallengeMode;
  reserve_id: string | null;
  is_public: boolean;
  status: LobbyStatus;
  state: LobbyState | null;
  created_at: string;
  updated_at: string;
}

export interface LobbyPlayer {
  lobby_id: string;
  user_id: string;
  display_name: string;
  color: string;
  joined_at: string;
}

export interface LobbyEntry {
  id: string;
  lobby_id: string;
  user_id: string;
  round_id: string;
  animal_id: string;
  medal: Medal;
  fur_name: string | null;
  fur_rarity: string | null;
  trophy_score: number | null;
  time_minutes: number;
  created_at: string;
}

export interface LobbyBundle {
  lobby: Lobby;
  players: LobbyPlayer[];
  entries: LobbyEntry[];
}

export const MAX_LOBBY_PLAYERS = 4;

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function defaultSetup(): LobbySetup {
  return {
    mode: "points",
    targetPoints: 200,
    bestOf: 3,
    reserveMode: "random",
    includeObjectives: true,
  };
}

export function normalizeCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);
}

function makeCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

function client() {
  if (!supabase) throw new Error("Cloud nicht konfiguriert.");
  return supabase;
}

export async function createLobby(
  profile: Pick<Profile, "id" | "display_name" | "color">,
  input: { title: string; isPublic: boolean; setup?: LobbySetup }
): Promise<Lobby> {
  const db = client();
  const setup = input.setup ?? defaultSetup();
  const state: LobbyState = { setup };
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 6; attempt++) {
    const code = makeCode();
    const { data, error } = await db
      .from("lobbies")
      .insert({
        code,
        host: profile.id,
        title: input.title.trim().slice(0, 48) || "Challenge-Lobby",
        mode: setup.mode,
        reserve_id: setup.reserveMode === "fixed" ? (setup.fixedReserveId ?? null) : null,
        is_public: input.isPublic,
        status: "lobby",
        state,
      })
      .select("*")
      .single();
    if (!error) {
      const lobby = data as Lobby;
      const { error: playerError } = await db.from("lobby_players").insert({
        lobby_id: lobby.id,
        user_id: profile.id,
        display_name: profile.display_name,
        color: profile.color,
      });
      if (playerError) throw new Error(errorMessage(playerError));
      return lobby;
    }
    lastError = error;
    if ((error as { code?: string }).code !== "23505") break;
  }
  throw new Error(errorMessage(lastError));
}

export async function joinLobbyByCode(code: string, displayName: string): Promise<Lobby> {
  const clean = normalizeCode(code);
  if (clean.length < 4) throw new Error("Bitte einen gültigen Lobby-Code eingeben.");
  const { data, error } = await client().rpc("join_lobby", {
    p_code: clean,
    p_display_name: displayName.slice(0, 32) || "Spieler",
  });
  if (error) throw new Error(errorMessage(error));
  const row = (Array.isArray(data) ? data[0] : data) as Lobby | null;
  if (!row?.id) throw new Error("Lobby konnte nicht geladen werden.");
  return row;
}

export async function fetchLobbyBundleByCode(code: string): Promise<LobbyBundle | null> {
  const db = client();
  const { data, error } = await db
    .from("lobbies")
    .select("*")
    .eq("code", normalizeCode(code))
    .maybeSingle();
  if (error) throw new Error(errorMessage(error));
  if (!data) return null;
  return fetchLobbyBundle((data as Lobby).id);
}

export async function fetchLobbyBundle(lobbyId: string): Promise<LobbyBundle | null> {
  const db = client();
  const [lobbyRes, playersRes, entriesRes] = await Promise.all([
    db.from("lobbies").select("*").eq("id", lobbyId).maybeSingle(),
    db.from("lobby_players").select("*").eq("lobby_id", lobbyId).order("joined_at", { ascending: true }),
    db
      .from("lobby_entries")
      .select("*")
      .eq("lobby_id", lobbyId)
      .order("created_at", { ascending: true }),
  ]);
  if (lobbyRes.error) throw new Error(errorMessage(lobbyRes.error));
  if (!lobbyRes.data) return null;
  if (playersRes.error) throw new Error(errorMessage(playersRes.error));
  if (entriesRes.error) throw new Error(errorMessage(entriesRes.error));
  return {
    lobby: lobbyRes.data as Lobby,
    players: (playersRes.data ?? []) as LobbyPlayer[],
    entries: (entriesRes.data ?? []) as LobbyEntry[],
  };
}

export interface PublicLobby {
  lobby: Lobby;
  players: LobbyPlayer[];
}

export async function listPublicLobbies(): Promise<PublicLobby[]> {
  const db = client();
  const { data, error } = await db
    .from("lobbies")
    .select("*")
    .eq("is_public", true)
    .in("status", ["lobby", "running"])
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw new Error(errorMessage(error));
  const lobbies = (data ?? []) as Lobby[];
  if (!lobbies.length) return [];
  const { data: playerRows, error: playerError } = await db
    .from("lobby_players")
    .select("*")
    .in(
      "lobby_id",
      lobbies.map((l) => l.id)
    );
  if (playerError) throw new Error(errorMessage(playerError));
  const players = (playerRows ?? []) as LobbyPlayer[];
  return lobbies.map((lobby) => ({
    lobby,
    players: players.filter((p) => p.lobby_id === lobby.id),
  }));
}

export async function updateLobby(
  lobbyId: string,
  patch: Partial<Pick<Lobby, "title" | "is_public" | "status" | "mode" | "reserve_id" | "state">>
): Promise<void> {
  const { error } = await client()
    .from("lobbies")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", lobbyId);
  if (error) throw new Error(errorMessage(error));
}

export async function leaveLobby(lobby: Pick<Lobby, "id" | "host">, userId: string): Promise<void> {
  const db = client();
  if (lobby.host === userId) {
    const { error } = await db.from("lobbies").delete().eq("id", lobby.id);
    if (error) throw new Error(errorMessage(error));
    return;
  }
  const { error } = await db
    .from("lobby_players")
    .delete()
    .eq("lobby_id", lobby.id)
    .eq("user_id", userId);
  if (error) throw new Error(errorMessage(error));
}

export function lobbyEntryToHarvest(row: LobbyEntry): HarvestEntry {
  return {
    id: row.id,
    playerId: row.user_id,
    animalId: row.animal_id,
    medal: row.medal,
    furName: row.fur_name ?? undefined,
    furRarity: (row.fur_rarity as FurBonusRarity | null) ?? undefined,
    trophyScore: row.trophy_score != null ? Number(row.trophy_score) : undefined,
    timeMinutes: row.time_minutes,
  };
}

/** Baut aus dem Host-Spielstand + allen Datenbank-Einträgen den gemeinsamen Stand. */
export function applyLobbyEntries(state: ChallengeState, rows: LobbyEntry[]): ChallengeState {
  const byRound = new Map<string, HarvestEntry[]>();
  for (const row of rows) {
    const list = byRound.get(row.round_id) ?? [];
    list.push(lobbyEntryToHarvest(row));
    byRound.set(row.round_id, list);
  }
  return {
    ...state,
    rounds: state.rounds.map((round) => ({
      ...round,
      entries: byRound.get(round.id) ?? [],
    })),
  };
}

/** Einträge werden über lobby_entries synchronisiert – im State bleiben sie leer. */
export function stripEntries(state: ChallengeState): ChallengeState {
  return {
    ...state,
    rounds: state.rounds.map((round) => ({ ...round, entries: [] })),
  };
}

export async function addLobbyEntry(input: {
  id: string;
  lobby_id: string;
  user_id: string;
  round_id: string;
  animal_id: string;
  medal: Medal;
  fur_name?: string | null;
  fur_rarity?: string | null;
  trophy_score?: number | null;
  time_minutes: number;
}): Promise<LobbyEntry> {
  const { data, error } = await client()
    .from("lobby_entries")
    .insert({
      id: input.id,
      lobby_id: input.lobby_id,
      user_id: input.user_id,
      round_id: input.round_id,
      animal_id: input.animal_id,
      medal: input.medal,
      fur_name: input.fur_name ?? null,
      fur_rarity: input.fur_rarity ?? null,
      trophy_score: input.trophy_score ?? null,
      time_minutes: input.time_minutes,
    })
    .select("*")
    .single();
  if (error) throw new Error(errorMessage(error));
  return data as LobbyEntry;
}

export async function deleteLobbyEntry(entryId: string, userId: string): Promise<void> {
  const { error } = await client()
    .from("lobby_entries")
    .delete()
    .eq("id", entryId)
    .eq("user_id", userId);
  if (error) throw new Error(errorMessage(error));
}

/** Live-Aktualisierung für eine Lobby (Spieler, Einstellungen, Einträge). */
export function subscribeLobby(lobbyId: string, onChange: () => void): () => void {
  const db = supabase;
  if (!db) return () => {};

  const channel = db
    .channel(`lobby-room:${lobbyId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "lobbies", filter: `id=eq.${lobbyId}` },
      () => onChange()
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "lobby_players", filter: `lobby_id=eq.${lobbyId}` },
      () => onChange()
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "lobby_entries", filter: `lobby_id=eq.${lobbyId}` },
      () => onChange()
    )
    .subscribe();

  return () => {
    void db.removeChannel(channel);
  };
}
