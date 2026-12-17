import type { Animal, FurRarity, Reserve } from "../types";
import { ANIMALS, ANIMALS_BY_ID } from "../data/animals";
import { RESERVES, RESERVES_BY_ID } from "../data/reserves";

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

const numberFormat = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });

export function fmt(value: number): string {
  return numberFormat.format(value);
}

export function fmtWeight(kg: number, unit: "kg" | "lb" = "kg"): string {
  if (!kg) return "–";
  if (unit === "lb") return `${fmt(kg * 2.20462)} lb`;
  return `${fmt(kg)} kg`;
}

export function fmtScore(score?: number): string {
  if (!score) return "–";
  return fmt(score);
}

export function classTone(cls: number): { color: string; bg: string; border: string } {
  const palette: Record<number, string> = {
    1: "#9dc7a9",
    2: "#84bfae",
    3: "#7bb6c9",
    4: "#79a7d6",
    5: "#c3b06b",
    6: "#d9ad62",
    7: "#dd9a5e",
    8: "#d47d5b",
    9: "#cf6453",
  };
  const color = palette[cls] ?? "#a8b3ad";
  return {
    color,
    bg: `color-mix(in srgb, ${color} 14%, transparent)`,
    border: `color-mix(in srgb, ${color} 38%, transparent)`,
  };
}

export const RARITY_META: Record<FurRarity | "greatOne", { label: string; short: string; color: string }> = {
  common: { label: "Häufig", short: "Common", color: "#a6b2ab" },
  uncommon: { label: "Ungewöhnlich", short: "Uncommon", color: "#6fc6b8" },
  rare: { label: "Selten", short: "Rare", color: "#d9ad62" },
  veryRare: { label: "Sehr selten", short: "Very Rare", color: "#e489d8" },
  greatOne: { label: "Great One", short: "Fabled", color: "#f4d894" },
};

export function animalById(id: string): Animal | undefined {
  return ANIMALS_BY_ID[id];
}

export function reserveById(id: string): Reserve | undefined {
  return RESERVES_BY_ID[id];
}

export function animalsOfReserve(reserve: Reserve | string): Animal[] {
  const r = typeof reserve === "string" ? RESERVES_BY_ID[reserve] : reserve;
  if (!r) return [];
  return r.animalIds.map((id) => ANIMALS_BY_ID[id]).filter(Boolean);
}

export function reserveAnimalCount(reserve: Reserve): number {
  return reserve.animalIds.length;
}

export function greatOnesOfReserve(reserve: Reserve | string): Animal[] {
  return animalsOfReserve(reserve).filter((a) => a.greatOne);
}

export function reserveClasses(reserve: Reserve | string): number[] {
  const classes = new Set(animalsOfReserve(reserve).map((a) => a.ammoClass));
  return [...classes].sort((a, b) => a - b);
}

/** "1–2 · 4 · 7–9" */
export function compactClasses(classes: number[]): string {
  if (!classes.length) return "–";
  const sorted = [...classes].sort((a, b) => a - b);
  const groups: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i <= sorted.length; i++) {
    const current = sorted[i];
    if (current === prev + 1) {
      prev = current;
      continue;
    }
    groups.push(start === prev ? `${start}` : `${start}–${prev}`);
    start = current;
    prev = current;
  }
  return groups.join(" · ");
}

export function furCounts(animal: Animal) {
  return {
    common: animal.furs.filter((f) => f.rarity === "common").length,
    uncommon: animal.furs.filter((f) => f.rarity === "uncommon").length,
    rare: animal.furs.filter((f) => f.rarity === "rare").length,
    veryRare: animal.furs.filter((f) => f.rarity === "veryRare").length,
  };
}

export function hasRareFur(animal: Animal): boolean {
  return animal.furs.some((f) => f.rarity === "rare" || f.rarity === "veryRare");
}

export function reserveNameList(ids: string[], limit = 99): string {
  return ids
    .map((id) => RESERVES_BY_ID[id]?.name)
    .filter(Boolean)
    .slice(0, limit)
    .join(" · ");
}

export const CLASS_LIST = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function totalGreatOnes(): number {
  return ANIMALS.filter((a) => a.greatOne).length;
}

export function rarityRank(r: FurRarity): number {
  return { common: 0, uncommon: 1, rare: 2, veryRare: 3 }[r];
}

export type SearchResult =
  | { kind: "reserve"; id: string; title: string; subtitle: string; href: string }
  | { kind: "animal"; id: string; title: string; subtitle: string; href: string }
  | { kind: "class"; id: number; title: string; subtitle: string; href: string }
  | { kind: "page"; id: string; title: string; subtitle: string; href: string };

const PAGES: SearchResult[] = [
  { kind: "page", id: "reserves", title: "Reservate", subtitle: "Alle 20 Karten im Überblick", href: "/reservate" },
  { kind: "page", id: "animals", title: "Tier-Lexikon", subtitle: "Alle Arten reservatübergreifend", href: "/tiere" },
  { kind: "page", id: "weapons", title: "Waffen & Munition", subtitle: "Klassen 1–9 mit Empfehlungen", href: "/waffen" },
  {
    kind: "page",
    id: "assistant",
    title: "Jagd-Assistent",
    subtitle: "KI-Chat: Waffe, Zeiten, Trophäen & Reservate",
    href: "/assistent",
  },
  {
    kind: "page",
    id: "challenge",
    title: "Challenge-Duell",
    subtitle: "1 gegen 1: Punktejagd, Runden mit Zielkarten",
    href: "/challenge",
  },
  {
    kind: "page",
    id: "controls",
    title: "Tastenkürzel",
    subtitle: "Spiel-Steuerung, Keybinds & App-Shortcuts",
    href: "/tastenkuerzel",
  },
  { kind: "page", id: "tracker", title: "Trophäen-Tracker", subtitle: "Diamanten, Great Ones & Fellfarben", href: "/tracker" },
  { kind: "page", id: "settings", title: "Einstellungen", subtitle: "Daten, Backup & Darstellung", href: "/einstellungen" },
];

export function searchAll(query: string, limit = 12): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const results: SearchResult[] = [];

  for (const r of RESERVES) {
    const haystack = `${r.name} ${r.nameDe} ${r.country} ${r.region} ${r.biomes.join(" ")} ${(r.aliases ?? []).join(" ")}`.toLowerCase();
    if (haystack.includes(q)) {
      results.push({
        kind: "reserve",
        id: r.id,
        title: r.name,
        subtitle: r.aliases?.length ? `${r.aliases[0]} · ${r.region}` : `${r.region} · ${r.animalIds.length} Arten`,
        href: `/reservate/${r.id}`,
      });
    }
  }

  for (const a of ANIMALS) {
    const haystack = `${a.name} ${a.nameDe} ${a.ammoClass} ${a.furs.map((f) => f.name).join(" ")}`.toLowerCase();
    if (haystack.includes(q)) {
      results.push({
        kind: "animal",
        id: a.id,
        title: a.nameDe,
        subtitle: `${a.name} · Klasse ${a.ammoClass}${a.greatOne ? " · Great One" : ""}`,
        href: `/tiere?tier=${a.id}`,
      });
    }
  }

  if (/^klasse\s*[1-9]$/.test(q)) {
    const cls = parseInt(q.replace(/\D/g, ""), 10);
    results.push({
      kind: "class",
      id: cls,
      title: `Klasse ${cls}`,
      subtitle: "Waffenklasse im Lexikon öffnen",
      href: `/waffen#klasse-${cls}`,
    });
  }

  for (const p of PAGES) {
    if (`${p.title} ${p.subtitle}`.toLowerCase().includes(q)) results.push(p);
  }

  const distinct = results.filter(
    (r, i, arr) => arr.findIndex((x) => x.kind === r.kind && x.id === r.id) === i
  );
  return distinct.slice(0, limit);
}
