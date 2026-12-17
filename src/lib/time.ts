import type { ActivityType, Animal, NeedWindow, ReserveId } from "../types";

export const ACTIVITY_META: Record<
  ActivityType,
  { label: string; short: string; color: string; bg: string; border: string; dot: string; text: string }
> = {
  drink: {
    label: "Trinken",
    short: "Drink",
    color: "text-drink",
    bg: "bg-drink/12",
    border: "border-drink/35",
    dot: "bg-drink",
    text: "text-drink",
  },
  feed: {
    label: "Fressen",
    short: "Feed",
    color: "text-feed",
    bg: "bg-feed/12",
    border: "border-feed/35",
    dot: "bg-feed",
    text: "text-feed",
  },
  rest: {
    label: "Ruhen",
    short: "Rest",
    color: "text-rest",
    bg: "bg-rest/12",
    border: "border-rest/35",
    dot: "bg-rest",
    text: "text-rest",
  },
};

const DAY = 24 * 60;

export function parseTime(value: string): number {
  const [h, m] = value.split(":").map((n) => parseInt(n, 10));
  return ((h || 0) % 24) * 60 + (m || 0);
}

export function minutesToTime(total: number): string {
  const t = ((Math.round(total) % DAY) + DAY) % DAY;
  const h = Math.floor(t / 60);
  const m = t % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatTime(value: string | number): string {
  return typeof value === "number" ? minutesToTime(value) : value;
}

function span(window: NeedWindow): { start: number; end: number } {
  const start = parseTime(window.from);
  let end = parseTime(window.to);
  if (end === 0 && start !== 0) end = DAY;
  if (end <= start) end += DAY;
  return { start, end };
}

export function windowContains(window: NeedWindow, minute: number): boolean {
  const { start, end } = span(window);
  const m = minute % DAY;
  return (m >= start && m < end) || (m + DAY >= start && m + DAY < end);
}

export function windowsFor(animal: Animal, reserveId?: ReserveId): NeedWindow[] {
  if (reserveId && animal.zonesByReserve[reserveId]?.length) {
    return animal.zonesByReserve[reserveId];
  }
  return animal.zones;
}

export function activeTypesFor(animal: Animal, reserveId: ReserveId | undefined, minute: number): ActivityType[] {
  const zones = windowsFor(animal, reserveId);
  const types = new Set<ActivityType>();
  for (const z of zones) if (windowContains(z, minute)) types.add(z.type);
  return [...types];
}

export function isActive(animal: Animal, reserveId: ReserveId | undefined, minute: number, type?: ActivityType): boolean {
  const types = activeTypesFor(animal, reserveId, minute);
  return type ? types.includes(type) : types.length > 0;
}

export function zonesByType(zones: NeedWindow[]): Record<ActivityType, NeedWindow[]> {
  return {
    drink: zones.filter((z) => z.type === "drink"),
    feed: zones.filter((z) => z.type === "feed"),
    rest: zones.filter((z) => z.type === "rest"),
  };
}

export function primaryDrinkWindow(animal: Animal, reserveId?: ReserveId): NeedWindow | undefined {
  const drinks = windowsFor(animal, reserveId).filter((z) => z.type === "drink");
  if (!drinks.length) return undefined;
  return [...drinks].sort((a, b) => span(b).end - span(b).start - (span(a).end - span(a).start))[0];
}

export function zoneDuration(window: NeedWindow): number {
  const { start, end } = span(window);
  return end - start;
}

export function dayPhase(minute: number): string {
  if (minute < 5 * 60) return "Nacht";
  if (minute < 7 * 60) return "Morgengrauen";
  if (minute < 11 * 60) return "Morgen";
  if (minute < 14 * 60) return "Mittag";
  if (minute < 18 * 60) return "Nachmittag";
  if (minute < 21 * 60) return "Abenddämmerung";
  return "Nacht";
}

export function clockAngle(minute: number): number {
  return ((minute % DAY) / DAY) * 360;
}

export function timeToPercent(minute: number): number {
  return (minute / DAY) * 100;
}

export const QUICK_TIMES: { label: string; time: string }[] = [
  { label: "Morgengrauen", time: "05:30" },
  { label: "Morgen", time: "08:00" },
  { label: "Mittag", time: "12:00" },
  { label: "Nachmittag", time: "15:00" },
  { label: "Dämmerung", time: "18:30" },
  { label: "Nacht", time: "22:00" },
];
