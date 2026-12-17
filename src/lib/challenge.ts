/**
 * Challenge-Duell-Engine (lokal, offline).
 * 2–4 Spieler jagen im selben Reservat und tragen ihre Erlegungen ein.
 * Wertung: Medaille + Klassenbonus + Fellbonus + Zielkarten + Artenvielfalt.
 * Die Medaille kann automatisch aus dem im Spiel angezeigten Trophäen-Score
 * über die Schwellen der Art bestimmt werden.
 */
import { ANIMALS_BY_ID } from "../data/animals";
import { RESERVES, RESERVES_BY_ID } from "../data/reserves";
import type { Animal, FurRarity, Reserve, ReserveId } from "../types";
import { animalsOfReserve } from "./helpers";
import { minutesToTime, primaryDrinkWindow, windowContains, windowsFor } from "./time";

export type Medal = "none" | "silver" | "gold" | "diamond" | "greatOne";
export type ChallengeMode = "points" | "rounds";
export type FurBonusRarity = FurRarity | "greatOne";

export interface ChallengePlayer {
  id: string;
  name: string;
  color: string;
}

export interface HarvestEntry {
  id: string;
  playerId: string;
  animalId: string;
  medal: Medal;
  furName?: string;
  furRarity?: FurBonusRarity;
  trophyScore?: number;
  /** Uhrzeit (Minuten seit Mitternacht), zu der das Tier erlegt wurde */
  timeMinutes: number;
}

export type ObjectiveKind =
  | "anyDiamond"
  | "animalGold"
  | "furRare"
  | "drinkWindow"
  | "diversity"
  | "greatOne"
  | "classSpecific";

export interface Objective {
  id: string;
  kind: ObjectiveKind;
  label: string;
  points: number;
  animalId?: string;
  classNum?: number;
  targetCount?: number;
}

export interface ChallengeRound {
  id: string;
  reserveId: ReserveId;
  objectives: Objective[];
  entries: HarvestEntry[];
  finished: boolean;
  winnerId?: string | null;
}

export interface ChallengeState {
  version: 1;
  mode: ChallengeMode;
  targetPoints: number | null;
  winsNeeded: number;
  reserveMode: "random" | "fixed";
  fixedReserveId?: ReserveId;
  includeObjectives: boolean;
  usedReserveIds: ReserveId[];
  players: ChallengePlayer[];
  rounds: ChallengeRound[];
  status: "playing" | "finished";
  championId?: string;
}

export interface CreateChallengeConfig {
  players: { name: string }[];
  mode: ChallengeMode;
  targetPoints: number;
  bestOf: number;
  reserveMode: "random" | "fixed";
  fixedReserveId?: ReserveId;
  includeObjectives: boolean;
}

export const PLAYER_COLORS = ["#d9ad62", "#7fb7d9", "#6fae83", "#e489d8"] as const;
export const MEDAL_POINTS: Record<Medal, number> = {
  none: 1,
  silver: 3,
  gold: 8,
  diamond: 20,
  greatOne: 60,
};
export const MEDAL_LABEL: Record<Medal, string> = {
  none: "–",
  silver: "Silber",
  gold: "Gold",
  diamond: "Diamant",
  greatOne: "Great One",
};
export const FUR_POINTS: Record<FurBonusRarity, number> = {
  common: 0,
  uncommon: 2,
  rare: 6,
  veryRare: 15,
  greatOne: 0,
};
export const OBJECTIVE_POINTS = 10;
export const DIVERSITY_STEP = 2;
export const DIVERSITY_CAP = 10;

const MEDAL_ORDER: Record<Medal, number> = { none: 0, silver: 1, gold: 2, diamond: 3, greatOne: 4 };

export function uid(prefix = ""): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}${Date.now().toString(36)}-${rand}`;
}

export function medalFromScore(animal: Animal, score: number): Medal {
  if (!score || score <= 0) return "none";
  const s = animal.scores;
  if (s.greatOne && score >= s.greatOne) return "greatOne";
  if (s.diamond && score >= s.diamond) return "diamond";
  if (s.gold && score >= s.gold) return "gold";
  if (s.silver && score >= s.silver) return "silver";
  return "none";
}

export interface EntryBreakdown {
  medalPoints: number;
  classBonus: number;
  furBonus: number;
  total: number;
}

export function entryPoints(entry: HarvestEntry, animal: Animal): EntryBreakdown {
  const medalPoints = MEDAL_POINTS[entry.medal] ?? 1;
  const classBonus = animal.ammoClass;
  const furBonus = entry.furRarity ? FUR_POINTS[entry.furRarity] ?? 0 : 0;
  return { medalPoints, classBonus, furBonus, total: medalPoints + classBonus + furBonus };
}

export function diversityBonus(entries: HarvestEntry[]): number {
  const species = new Set(entries.map((e) => e.animalId)).size;
  return Math.min(DIVERSITY_CAP, Math.max(0, species - 1) * DIVERSITY_STEP);
}

function medalAtLeast(medal: Medal, min: Medal): boolean {
  return MEDAL_ORDER[medal] >= MEDAL_ORDER[min];
}

export function isObjectiveMet(objective: Objective, entries: HarvestEntry[], reserveId: ReserveId): boolean {
  switch (objective.kind) {
    case "anyDiamond":
      return entries.some((e) => medalAtLeast(e.medal, "diamond"));
    case "animalGold":
      return entries.some((e) => e.animalId === objective.animalId && medalAtLeast(e.medal, "gold"));
    case "furRare":
      return entries.some(
        (e) => e.animalId === objective.animalId && (e.furRarity === "rare" || e.furRarity === "veryRare")
      );
    case "drinkWindow": {
      if (!objective.animalId) return false;
      const animal = ANIMALS_BY_ID[objective.animalId];
      if (!animal) return false;
      const windows = windowsFor(animal, reserveId).filter((w) => w.type === "drink");
      return entries.some(
        (e) => e.animalId === objective.animalId && windows.some((w) => windowContains(w, e.timeMinutes))
      );
    }
    case "diversity":
      return new Set(entries.map((e) => e.animalId)).size >= (objective.targetCount ?? 3);
    case "greatOne":
      return entries.some((e) => e.medal === "greatOne");
    case "classSpecific":
      return entries.some((e) => ANIMALS_BY_ID[e.animalId]?.ammoClass === objective.classNum);
    default:
      return false;
  }
}

export interface RoundPlayerResult {
  playerId: string;
  entryPointsTotal: number;
  diversityBonus: number;
  objectiveBonus: number;
  metObjectiveIds: string[];
  total: number;
  entriesCount: number;
  diamonds: number;
}

export function roundPlayerResult(round: ChallengeRound, playerId: string): RoundPlayerResult {
  const entries = round.entries.filter((e) => e.playerId === playerId);
  let entryPointsTotal = 0;
  let diamonds = 0;
  for (const entry of entries) {
    const animal = ANIMALS_BY_ID[entry.animalId];
    if (animal) entryPointsTotal += entryPoints(entry, animal).total;
    if (entry.medal === "diamond" || entry.medal === "greatOne") diamonds++;
  }
  const met = round.objectives.filter((o) => isObjectiveMet(o, entries, round.reserveId));
  const objectiveBonus = met.length * OBJECTIVE_POINTS;
  const div = diversityBonus(entries);
  return {
    playerId,
    entryPointsTotal,
    diversityBonus: div,
    objectiveBonus,
    metObjectiveIds: met.map((o) => o.id),
    total: entryPointsTotal + div + objectiveBonus,
    entriesCount: entries.length,
    diamonds,
  };
}

export interface MatchTotal {
  playerId: string;
  total: number;
  roundWins: number;
  entriesCount: number;
  diamonds: number;
}

export function matchTotals(state: ChallengeState): MatchTotal[] {
  const totals = new Map<string, MatchTotal>();
  for (const p of state.players) {
    totals.set(p.id, { playerId: p.id, total: 0, roundWins: 0, entriesCount: 0, diamonds: 0 });
  }
  for (const round of state.rounds) {
    for (const p of state.players) {
      const result = roundPlayerResult(round, p.id);
      const t = totals.get(p.id)!;
      t.total += result.total;
      t.entriesCount += result.entriesCount;
      t.diamonds += result.diamonds;
      if (round.finished && round.winnerId === p.id) t.roundWins++;
    }
  }
  return [...totals.values()].sort(
    (a, b) => b.total - a.total || b.diamonds - a.diamonds || b.entriesCount - a.entriesCount
  );
}

function pick<T>(list: T[], rng: () => number): T | undefined {
  if (!list.length) return undefined;
  return list[Math.floor(rng() * list.length) % list.length];
}

function dedupeAnimals(list: Animal[]): Animal[] {
  return list.filter((a, i, arr) => arr.findIndex((x) => x.nameDe === a.nameDe) === i);
}

export function generateObjectives(reserve: Reserve, rng: () => number = Math.random, count = 3): Objective[] {
  const animals = dedupeAnimals(animalsOfReserve(reserve));
  interface Candidate {
    kind: ObjectiveKind;
    weight: number;
    objective: Objective;
  }
  const candidates: Candidate[] = [];

  candidates.push({
    kind: "anyDiamond",
    weight: 1.4,
    objective: {
      id: uid("obj-"),
      kind: "anyDiamond",
      label: "Erlege einen Diamanten (beliebige Art in diesem Reservat)",
      points: OBJECTIVE_POINTS,
    },
  });
  candidates.push({
    kind: "diversity",
    weight: 1.1,
    objective: {
      id: uid("obj-"),
      kind: "diversity",
      label: "3 verschiedene Arten erlegen",
      points: OBJECTIVE_POINTS,
      targetCount: 3,
    },
  });

  const goldPool = animals.filter((a) => a.ammoClass >= 3);
  const goldAnimal = pick(goldPool.length ? goldPool : animals, rng);
  if (goldAnimal) {
    candidates.push({
      kind: "animalGold",
      weight: 1.3,
      objective: {
        id: uid("obj-"),
        kind: "animalGold",
        label: `Erlege einen ${goldAnimal.nameDe} mit Gold oder besser (Silber reicht nicht)`,
        points: OBJECTIVE_POINTS,
        animalId: goldAnimal.id,
      },
    });
  }

  const furAnimals = animals.filter((a) => a.furs.some((f) => f.rarity === "rare" || f.rarity === "veryRare"));
  const furAnimal = pick(furAnimals, rng);
  if (furAnimal) {
    const example = furAnimal.furs.find((f) => f.rarity === "veryRare") ?? furAnimal.furs.find((f) => f.rarity === "rare");
    candidates.push({
      kind: "furRare",
      weight: 1.2,
      objective: {
        id: uid("obj-"),
        kind: "furRare",
        label: `Finde eine seltene Fellfarbe beim ${furAnimal.nameDe}${example ? ` (z. B. ${example.name})` : ""}`,
        points: OBJECTIVE_POINTS,
        animalId: furAnimal.id,
      },
    });
  }

  const drinkAnimals = animals.filter((a) => primaryDrinkWindow(a, reserve.id));
  const drinkAnimal = pick(drinkAnimals, rng);
  if (drinkAnimal) {
    const win = primaryDrinkWindow(drinkAnimal, reserve.id);
    candidates.push({
      kind: "drinkWindow",
      weight: 1.0,
      objective: {
        id: uid("obj-"),
        kind: "drinkWindow",
        label: `Erlege einen ${drinkAnimal.nameDe} in seiner Trinkzeit${win ? ` (${win.from}–${win.to} Uhr)` : ""}`,
        points: OBJECTIVE_POINTS,
        animalId: drinkAnimal.id,
      },
    });
  }

  const classCounts = new Map<number, number>();
  for (const a of animals) classCounts.set(a.ammoClass, (classCounts.get(a.ammoClass) ?? 0) + 1);
  const classOptions = [...classCounts.entries()].filter(([, n]) => n >= 2).map(([c]) => c);
  const classNum = pick(classOptions, rng);
  if (classNum) {
    candidates.push({
      kind: "classSpecific",
      weight: 0.9,
      objective: {
        id: uid("obj-"),
        kind: "classSpecific",
        label: `Erlege ein Tier der Klasse ${classNum}`,
        points: OBJECTIVE_POINTS,
        classNum,
      },
    });
  }

  if (animals.some((a) => a.greatOne)) {
    candidates.push({
      kind: "greatOne",
      weight: 0.25,
      objective: {
        id: uid("obj-"),
        kind: "greatOne",
        label: "JACKPOT: Erlege einen Great One (Fabeltier) in diesem Reservat",
        points: OBJECTIVE_POINTS,
      },
    });
  }

  const chosen: Objective[] = [];
  const pool = [...candidates];
  while (chosen.length < count && pool.length) {
    const totalWeight = pool.reduce((sum, c) => sum + c.weight, 0);
    let roll = rng() * totalWeight;
    let idx = 0;
    for (let i = 0; i < pool.length; i++) {
      roll -= pool[i].weight;
      if (roll <= 0) {
        idx = i;
        break;
      }
      idx = i;
    }
    chosen.push(pool.splice(idx, 1)[0].objective);
  }
  return chosen;
}

function drawReserve(state: Pick<ChallengeState, "usedReserveIds">, rng: () => number): ReserveId {
  let pool = RESERVES.map((r) => r.id).filter((id) => !state.usedReserveIds.includes(id));
  if (!pool.length) pool = RESERVES.map((r) => r.id);
  return pick(pool, rng) ?? RESERVES[0].id;
}

function makeRound(
  reserveId: ReserveId,
  includeObjectives: boolean,
  rng: () => number
): ChallengeRound {
  const reserve = RESERVES_BY_ID[reserveId];
  return {
    id: uid("round-"),
    reserveId,
    objectives: includeObjectives && reserve ? generateObjectives(reserve, rng, 3) : [],
    entries: [],
    finished: false,
  };
}

export function createChallenge(config: CreateChallengeConfig, rng: () => number = Math.random): ChallengeState {
  const players: ChallengePlayer[] = config.players.slice(0, 4).map((p, i) => ({
    id: uid("player-"),
    name: p.name.trim() || `Spieler ${i + 1}`,
    color: PLAYER_COLORS[i % PLAYER_COLORS.length],
  }));
  const winsNeeded = config.mode === "rounds" ? Math.max(1, Math.ceil(config.bestOf / 2)) : 0;
  const base: Pick<ChallengeState, "usedReserveIds"> = { usedReserveIds: [] };
  const firstReserve: ReserveId =
    config.reserveMode === "fixed" && config.fixedReserveId
      ? config.fixedReserveId
      : drawReserve(base, rng);
  const includeObjectives = config.mode === "rounds" ? true : config.includeObjectives;
  const round = makeRound(firstReserve, includeObjectives, rng);
  return {
    version: 1,
    mode: config.mode,
    targetPoints: config.mode === "points" ? config.targetPoints : null,
    winsNeeded,
    reserveMode: config.reserveMode,
    fixedReserveId: config.reserveMode === "fixed" ? config.fixedReserveId : undefined,
    includeObjectives,
    usedReserveIds: [firstReserve],
    players,
    rounds: [round],
    status: "playing",
  };
}

export function currentRound(state: ChallengeState): ChallengeRound | undefined {
  return state.rounds[state.rounds.length - 1];
}

function leaderOf(state: ChallengeState): string | undefined {
  const totals = matchTotals(state);
  return totals[0]?.playerId;
}

export function addEntry(state: ChallengeState, entry: HarvestEntry): ChallengeState {
  if (state.status !== "playing") return state;
  const round = currentRound(state);
  if (!round || round.finished) return state;
  const rounds = state.rounds.map((r) => (r.id === round.id ? { ...r, entries: [...r.entries, entry] } : r));
  let next: ChallengeState = { ...state, rounds };
  if (state.mode === "points" && state.targetPoints) {
    const totals = matchTotals(next);
    if (totals[0] && totals[0].total >= state.targetPoints) {
      next = { ...next, status: "finished", championId: totals[0].playerId };
    }
  }
  return next;
}

export function removeEntry(state: ChallengeState, entryId: string): ChallengeState {
  const round = currentRound(state);
  if (!round || round.finished || state.status !== "playing") return state;
  return {
    ...state,
    rounds: state.rounds.map((r) =>
      r.id === round.id ? { ...r, entries: r.entries.filter((e) => e.id !== entryId) } : r
    ),
  };
}

export function finishCurrentRound(state: ChallengeState): ChallengeState {
  const round = currentRound(state);
  if (!round || round.finished || state.status !== "playing") return state;

  let winnerId: string | null = null;
  let best = -Infinity;
  for (const p of state.players) {
    const total = roundPlayerResult(round, p.id).total;
    if (total > best) {
      best = total;
      winnerId = p.id;
    } else if (total === best) {
      winnerId = null;
    }
  }

  const rounds = state.rounds.map((r) => (r.id === round.id ? { ...r, finished: true, winnerId } : r));
  const finished: ChallengeState = { ...state, rounds };

  if (state.mode === "rounds") {
    const totals = matchTotals(finished);
    const champion = totals.find((t) => t.roundWins >= state.winsNeeded);
    if (champion) return { ...finished, status: "finished", championId: champion.playerId };
    return finished;
  }

  // Punktejagd: manuelles Beenden -> Führender gewinnt
  const championId = leaderOf(finished);
  return { ...finished, status: "finished", championId };
}

export function nextRound(state: ChallengeState, rng: () => number = Math.random): ChallengeState {
  if (state.status !== "playing") return state;
  const last = currentRound(state);
  if (!last || !last.finished) return state;

  let reserveId: ReserveId;
  let usedReserveIds = [...state.usedReserveIds];
  if (state.reserveMode === "fixed" && state.fixedReserveId) {
    reserveId = state.fixedReserveId;
  } else {
    reserveId = drawReserve({ usedReserveIds }, rng);
    if (usedReserveIds.includes(reserveId) && RESERVES.length > 1) {
      // Pool war erschöpft und wurde neu gemischt
      usedReserveIds = [];
    }
    if (!usedReserveIds.includes(reserveId)) usedReserveIds.push(reserveId);
  }

  const round = makeRound(reserveId, state.includeObjectives, rng);
  return { ...state, rounds: [...state.rounds, round], usedReserveIds };
}

export function formatTimeOfDay(minutes: number): string {
  return minutesToTime(minutes);
}

/**
 * LAN-Abgleich: Der Server ist für die laufende Runde die kanonische
 * Eintragsliste (fremde Einträge + eigene Löschungen), ältere Runden
 * bleiben unverändert. Struktur (Reservate, Ziele, Fertig-Status)
 * kontrolliert immer der Host.
 */
export function mergeRemoteEntries(local: ChallengeState, remote: ChallengeState): ChallengeState {
  if (local.version !== remote.version) return local;
  let changed = false;
  const rounds = local.rounds.map((lr, i) => {
    const rr = remote.rounds[i];
    if (!rr || rr.id !== lr.id) return lr;
    const isCurrent = i === local.rounds.length - 1;
    if (!isCurrent) return lr;
    const localIds = lr.entries.map((e) => e.id).join(",");
    const remoteIds = rr.entries.map((e) => e.id).join(",");
    if (localIds === remoteIds) return lr;
    changed = true;
    return { ...lr, entries: rr.entries };
  });
  return changed ? { ...local, rounds } : local;
}

export function reserveOfRound(round: ChallengeRound): Reserve | undefined {
  return RESERVES_BY_ID[round.reserveId];
}
