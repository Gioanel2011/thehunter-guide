/**
 * Zentrale Typdefinitionen für den theHunter: Call of the Wild Guide.
 * Alle Spieldaten liegen lokal in src/data – kein Backend, keine Datenbank.
 */

export type ReserveId = string;

/** Aktivität einer Bedürfniszone */
export type ActivityType = "drink" | "feed" | "rest";

export type FurRarity = "common" | "uncommon" | "rare" | "veryRare";

export type MedalRank = "bronze" | "silver" | "gold" | "diamond" | "greatOne";

export interface NeedWindow {
  /** "HH:MM" */
  from: string;
  /** "HH:MM" – "00:00" bedeutet Mitternacht / Tagesende */
  to: string;
  type: ActivityType;
}

export interface FurVariant {
  name: string;
  rarity: FurRarity;
  /** Ungefähre Wahrscheinlichkeit in Prozent (Community-Daten) */
  chance?: number;
}

export interface TrophyScores {
  silver: number;
  gold: number;
  diamond: number;
  greatOne?: number;
}

export interface Animal {
  id: string;
  /** Englischer Name */
  name: string;
  /** Deutscher Name */
  nameDe: string;
  /** Munitionsklasse 1–9 */
  ammoClass: number;
  /** Schwierigkeit laut Spiel (z. B. "Easy", "Average") */
  difficulty: string;
  /** Maximalgewicht in kg */
  maxWeight: number;
  /** Maximalgewicht der Great-One-Variante in kg */
  greatOneWeight?: number;
  /** Maximale Tierstufe (1–9) */
  maxLevel: number;
  levelLabel: string;
  scores: TrophyScores;
  greatOne: boolean;
  greatOneVariants: string[];
  furs: FurVariant[];
  /** Standard-Bedürfniszeiten (fallback) */
  zones: NeedWindow[];
  /** Reservat-spezifische Bedürfniszeiten */
  zonesByReserve: Record<ReserveId, NeedWindow[]>;
  /** Reservate, in denen die Art vorkommt */
  reserves: ReserveId[];
}

export interface Reserve {
  id: ReserveId;
  name: string;
  nameDe: string;
  country: string;
  region: string;
  biomes: string[];
  /** Kurzbeschreibung (Deutsch) */
  description: string;
  release: string;
  kind: "base" | "dlc";
  animalIds: string[];
  tips: string[];
  /** Optionaler Dateiname unter public/maps/ */
  mapFile?: string;
  /** Alternative Namen, z. B. DLC-Titel (Alberta Hunting Preserve) */
  aliases?: string[];
}

/** ---------- Persönliche Daten (localStorage) ---------- */

export interface AnimalProgress {
  kills: number;
  silvers: number;
  golds: number;
  diamonds: number;
  greatOnes: number;
  notes: string;
  /** Gesammelte/gesichtete Fellfarben (Name der Variante) */
  furs: string[];
  /** Silber-Checkbox im Tracker */
  silverDone: boolean;
  /** Gold-Checkbox im Tracker */
  goldDone: boolean;
  /** Diamant-Checkbox im Tracker */
  diamondDone: boolean;
  /** Great-One-Checkbox im Tracker */
  greatOneDone: boolean;
}

export type PinKind = "tent" | "stand" | "hotspot" | "custom";

export interface MapPin {
  id: string;
  x: number;
  y: number;
  label: string;
  kind: PinKind;
}

export interface AppSettings {
  hunterName: string;
  weightUnit: "kg" | "lb";
  /** Zeitschritt des Schiebereglers in Minuten */
  timeStep: number;
  /** Start-Uhrzeit beim Öffnen eines Reservats */
  defaultTime: string;
  /** Zeitraffer im Uhrzeit-Simulator */
  timeLapse: boolean;
  showOnlyActive: boolean;
}

export type SortKey = "name" | "class" | "weight" | "diamond";

export interface FilterState {
  query: string;
  classes: number[];
  activity: ActivityType | "all";
  greatOnly: boolean;
  rarity: FurRarity | "all";
}
