/**
 * Great-One-Vorkommen und Hinweise aus den lokalen Bedürfniszeiten.
 * Wichtig: „Wo/wann“ ist die normale Art – ein Great One kann prinzipiell an
 * denselben Zonen und Zeiten erscheinen. Die Zeitfenster der Gruppe sind
 * daher die beste lokaldatenbasierte Orientierung.
 */
import { ANIMALS } from "../data/animals";
import type { Animal, Reserve, ReserveId } from "../types";
import { activeTypesFor, parseTime, primaryDrinkWindow, windowsFor } from "./time";

export interface GreatOneOccurrence {
  animal: Animal;
  reserve: Reserve;
  drinkWindow?: string;
  feedWindows: string[];
  restWindows: string[];
}

export interface ZoneRow {
  type: "drink" | "feed" | "rest";
  from: string;
  to: string;
  durationMinutes: number;
  activeNow: boolean;
  isPrimaryDrink: boolean;
}

export const GREAT_ONES: Animal[] = ANIMALS.filter((a) => a.greatOne);

export function uniqueGreatOneVariants(animal: Animal): string[] {
  return [...new Set(animal.greatOneVariants)];
}

export function zoneRowsFor(animal: Animal, reserveId?: ReserveId, atTime?: number): ZoneRow[] {
  const zones = windowsFor(animal, reserveId);
  const primary = primaryDrinkWindow(animal, reserveId);
  return zones.map((z) => {
    const start = parseTime(z.from);
    const endRaw = parseTime(z.to);
    const end = endRaw === 0 && start !== 0 ? 24 * 60 : endRaw;
    const duration = end > start ? end - start : 24 * 60 - start + end;
    return {
      type: z.type as ZoneRow["type"],
      from: z.from,
      to: z.to,
      durationMinutes: duration,
      activeNow: atTime === undefined ? false : windowActive(z.from, z.to, atTime),
      isPrimaryDrink: z.type === "drink" && primary?.from === z.from && primary?.to === z.to,
    };
  });
}

function windowActive(from: string, to: string, minute: number): boolean {
  const start = parseTime(from);
  const endRaw = parseTime(to);
  const end = endRaw === 0 && start !== 0 ? 24 * 60 : endRaw;
  if (end > start) return minute >= start && minute < end;
  return minute >= start || minute < end;
}

export interface GreatOneOccurrenceDetailed extends GreatOneOccurrence {
  zones: ZoneRow[];
  activeTypes: string[];
}

export function occurrencesForGreatOne(
  animal: Animal,
  reserves: Reserve[],
  atTime?: number
): GreatOneOccurrenceDetailed[] {
  return reserves
    .filter((reserve) => animal.reserves.includes(reserve.id))
    .map((reserve) => {
      const zones = zoneRowsFor(animal, reserve.id, atTime);
      const primary = primaryDrinkWindow(animal, reserve.id);
      return {
        animal,
        reserve,
        drinkWindow: primary ? `${primary.from}–${primary.to}` : undefined,
        feedWindows: zones.filter((z) => z.type === "feed").map((z) => `${z.from}–${z.to}`),
        restWindows: zones.filter((z) => z.type === "rest").map((z) => `${z.from}–${z.to}`),
        zones,
        activeTypes: atTime === undefined ? [] : activeTypesFor(animal, reserve.id, atTime),
      };
    });
}

export function occurrencesInReserve(reserve: Reserve, atTime?: number): GreatOneOccurrenceDetailed[] {
  const occurrences = GREAT_ONES.flatMap((animal) => occurrencesForGreatOne(animal, [reserve], atTime));
  return occurrences.sort((a, b) => {
    const aActive = a.activeTypes.includes("drink") ? 0 : a.activeTypes.length ? 1 : 2;
    const bActive = b.activeTypes.includes("drink") ? 0 : b.activeTypes.length ? 1 : 2;
    return aActive - bActive || a.animal.nameDe.localeCompare(b.animal.nameDe);
  });
}

export function formatWindowList(windows: string[]): string {
  return windows.length ? windows.join(", ") : "–";
}
