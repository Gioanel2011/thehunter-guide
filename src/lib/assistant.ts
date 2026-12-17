/**
 * Lokaler Jagd-Assistent ("Offline-KI").
 * Beantwortet Fragen in natürlicher Sprache direkt aus den lokalen Daten
 * (Tiere, Reservate, Waffen, Bedürfniszeiten) – ohne Netzwerk und ohne API-Key.
 */
import { ANIMALS, ANIMALS_BY_ID } from "../data/animals";
import { RESERVES, RESERVES_BY_ID } from "../data/reserves";
import { CLASS_BY_NUMBER, WEAPONS, type Weapon } from "../data/weapons";
import { ANIMAL_IMAGES, RESERVE_MAPS, WEAPON_IMAGES } from "../data/media";
import type { Animal, FurRarity, NeedWindow, Reserve, ReserveId } from "../types";
import {
  ACTIVITY_META,
  activeTypesFor,
  minutesToTime,
  primaryDrinkWindow,
  windowsFor,
  zonesByType,
} from "./time";
import {
  animalsOfReserve,
  compactClasses,
  fmt,
  fmtScore,
  fmtWeight,
  greatOnesOfReserve,
  reserveClasses,
} from "./helpers";
import { GREAT_ONES, occurrencesInReserve, uniqueGreatOneVariants } from "./greatOnes";

export interface AssistantItem {
  title: string;
  subtitle?: string;
  meta?: string;
  href?: string;
  /** Pfad unter public/ (ohne Base-URL), z. B. "weapons/ranger-243.webp" */
  image?: string;
}

export interface AssistantLink {
  label: string;
  href: string;
}

export interface AssistantAnswer {
  text: string;
  items?: AssistantItem[];
  links?: AssistantLink[];
  suggestions?: string[];
}

export interface AssistantContext {
  /** Aktuelle Uhrzeit der App in Minuten seit Mitternacht */
  time: number;
  weightUnit: "kg" | "lb";
  /** Vorherige Nutzerfrage und Assistentenantwort (für Folge-Fragen wie „und in Hirschfelden?“) */
  lastUserQuestion?: string;
  lastAssistantText?: string;
}

/* ------------------------------------------------------------------ */
/* Normalisierung & Begriffe                                           */
/* ------------------------------------------------------------------ */

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const norm = normalizeText;

const STOP_WORDS = new Set([
  "der","die","das","den","dem","des","ein","eine","einen","einem","einer","eines",
  "und","oder","aber","fur","mit","von","vom","zum","zur","zu","im","in","am","an","auf","aus","bei","nach","über","unter","vor","um","bis","seit","gegen",
  "ist","sind","war","wird","werden","hat","haben","kann","kannst","konnen","soll","sollte","sollten","muss","mussen","darf","will","mochte","mochten","wurde",
  "ich","du","er","sie","es","wir","ihr","mir","mich","dir","dich","sich","mein","meine","meinen","dein","deine","man","wer","was","wie","wo","wann","warum","welche","welcher","welches","welchem","welchen",
  "nicht","kein","keine","keinen","auch","noch","nur","schon","mal","bitte","sehr","mehr","viel","viele","gibt","geht","los","jetzt","gerade","aktuell","aktive","aktiv","beste","bester","besten","gute","guten","guter","richtige","richtigen","passende","passenden","empfehlung","empfehlungen","tipp","tipps","info","infos","hilfe","hilf",
  "waffe","waffen","bewaffnung","kaliber","munition","patrone","patronen","schiessen","schuss","gewehr","buchse","flinte","bogen","armbrust","jagdgerat","womit","welche","zeug","ausrustung",
  "tier","tiere","tierart","tierarten","art","arten","jagd","jagen","jage","jager","jagst","spiel","spielt","spielen","nutzen","benutzen","nehmen","nehme","brauche","brauchen","eignet","eignen","gut","geeignet",
  "trophy","trophae","trophäen","trophaeen","diamant","diamanten","silber","gold","score","punkte","gewicht","maximalgewicht","schwelle","schwellen","stufe","level","wert","werte","wie","viel","schwer",
  "fell","felle","fellfarben","fellfarbe","farbung","farben","farbvariante","selten","seltene","seltenen","seltener","rare","haufig","haufige",
  "reservat","reservate","reservats","karte","karten","revier","reviere","vorkommen","verbreitung","finde","finden","findet","lebt","leben","kommt","kommen","gibt",
  "wann","trinkt","trinken","trinkzeit","trinkfenster","frisst","fressen","futtert","ruht","ruhen","ruhezeit","bedurfnis","bedurfnisse","bedurfniszeiten","uhrzeit","tageszeit","zeiten","zeit","uhr",
  "great","one","ones","greatone","fabled","fabel","arten","klasse","klassen","class","kl",
  "kann","konnt","wurde","wurden","mein","meine","meinem","meinen","dein","deine","deinem","deinen","sein","seine","ihre","ihren","dieser","diese","dieses","diesem","diesen","welchem","welcher","welches","welche",
  "hilf","erklare","erklar","zeige","zeig","sag","nenne","nenn","bitte","danke","hallöchen","hallo","hi","hey","moin","servus","gruss","gruß","tschuss","ciao",
]);

const ANIMAL_ALIASES: Record<string, string[]> = {
  "red-deer": ["rotwild", "roter hirsch", "red stag", "red deer", "rothirsch"],
  "roe-deer": ["rehwild", "rehbock", "roe deer", "reh"],
  "fallow-deer": ["damwild", "damhirsch", "fallow deer", "damwild"],
  "wild-boar": ["schwarzwild", "keiler", "bache", "wild boar", "sau", "wildsau"],
  "wild-hog": ["wild hog"],
  "moose": ["elchwild", "elchbullen", "elch", "moose"],
  "red-fox": ["fuchs", "reineke", "red fox"],
  "gray-fox": ["graufuchs"],
  "gray-wolf": ["wolf", "grauwolf", "timberwolf", "gray wolf"],
  "iberian-wolf": ["iberischer wolf"],
  "black-bear": ["schwarzbär", "bär", "bären", "baribal", "black bear"],
  "grizzly-bear": ["grizzly", "grizzlybär", "bär", "bären", "grizzly bear"],
  "eurasian-brown-bear": ["braunbär", "bär", "bären", "brown bear"],
  "spectacled-bear": ["brillenbär", "bär", "bären", "spectacled bear"],
  "whitetail-deer": ["weisswedelhirsch", "weisswedel", "whitetail"],
  "blacktail-deer": ["schwarzwedelhirsch", "blacktail"],
  "mule-deer": ["maultierhirsch"],
  "sika-deer": ["sikahirsch", "sika"],
  "axis-deer": ["axishirsch", "axis"],
  "canada-goose": ["kanadagans"],
  "snow-goose": ["schneegans"],
  "greylag-goose": ["graugans"],
  "ring-necked-pheasant": ["fasan"],
  "european-rabbit": ["wildkaninchen", "kaninchen"],
  "european-hare": ["feldhase", "hase"],
  "white-tailed-jackrabbit": ["weisschwanzhase", "jackrabbit"],
  "black-grouse": ["birkhuhn"],
  "western-capercaillie": ["auerhuhn"],
  "hazel-grouse": ["haselhuhn"],
  "rock-ptarmigan": ["alpenschneehuhn", "schneehuhn"],
  "willow-ptarmigan": ["moorschneehuhn"],
  "dusky-grouse": ["blaugrouse"],
  "mallard": ["stockente"],
  "wood-duck": ["brautente"],
  "northern-pintail": ["spiessente"],
  "eurasian-wigeon": ["pfeifente"],
  "tufted-duck": ["reiherente"],
  "goldeneye": ["schellente"],
  "gadwall": ["schnatterente"],
  "cinnamon-teal": ["zimtente"],
  "eurasian-teal": ["krickente"],
  "green-winged-teal": ["krickente"],
  "harlequin-duck": ["kragenente"],
  "ferruginous-duck": ["moorente"],
  "siberian-musk-deer": ["moschustier"],
  "european-bison": ["wisent"],
  "wood-bison": ["waldbison", "bison"],
  "plains-bison": ["präriebison", "bison"],
  "cape-buffalo": ["kapbüffel", "büffel", "buffalo"],
  "water-buffalo": ["wasserbüffel", "büffel", "buffalo"],
  "bengal-tiger": ["tiger", "bengaltiger"],
  "lion": ["löwe", "leu"],
  "snow-leopard": ["schneeleopard"],
  "saltwater-crocodile": ["krokodil", "leistenkrokodil"],
  "american-alligator": ["alligator"],
  "black-caiman": ["kaiman", "mohrenkaiman"],
  "jaguar": ["jaguar"],
  "scimitar-horned-oryx": ["säbelantilope", "oryx", "säbeloryx"],
  "gemsbok": ["spiessbock", "gemsbok"],
  "blue-wildebeest": ["streifengnu", "gnu", "wildebeest"],
  "warthog": ["warzenschwein"],
  "capybara": ["wasserschwein", "capybara"],
  "south-american-tapir": ["flachlandtapir", "tapir"],
  "vicu-a": ["vikunja", "vicuna"],
  "chamois": ["gämse", "gamse", "gams", "gemse", "chamois"],
  "pronghorn": ["gabelbock", "pronghorn"],
  "springbok": ["springbock"],
  "blackbuck": ["hirschziegenantilope", "blackbuck"],
  "nilgai": ["nilgauantilope", "nilgai"],
  "sambar": ["sambarhirsch", "sambar"],
  "hog-deer": ["schweinshirsch"],
  "javan-rusa": ["mähnenhirsch", "rusa"],
  "taruca": ["nordandenhirsch"],
  "p-re-davids-deer": ["davidshirsch", "pere davids deer", "père david's deer"],
  "ankole-watusi": ["ankole", "watusi"],
  "wild-yak": ["yak", "wildyak"],
  "manitoban-elk": ["wapiti", "manitoba wapiti"],
  "rocky-mountain-elk": ["wapiti", "rocky mountain wapiti"],
  "roosevelt-elk": ["wapiti", "roosevelt wapiti"],
  "eurasian-lynx": ["luchs", "lynx"],
  "ocelot": ["ozelot"],
  "side-striped-jackal": ["schabrackenschakal", "schakal", "jackal"],
  "tibetan-fox": ["tibetfuchs"],
  "eurasian-pine-marten": ["baummarder", "marder"],
  "american-mink": ["nerz", "mink"],
  "greater-grison": ["grison"],
  "western-mountain-coati": ["nasenbär", "coati"],
  "european-badger": ["dachs", "badger"],
  "raccoon-dog": ["marderhund"],
  "northern-red-muntjac": ["muntjak"],
  "feral-pig": ["hausschwein", "feral pig"],
  "feral-goat": ["verwilderte ziege", "ziege"],
  "rocky-mountain-bighorn-sheep": ["dickhornschaf", "bighorn"],
  "desert-bighorn-sheep": ["wüsten-dickhornschaf", "bighorn"],
  "iberian-mouflon": ["mufflon", "mouflon"],
  "mountain-goat": ["schneeziege"],
  "blue-sheep": ["blauschaf"],
  "tahr": ["himalaya-tahr"],
  "beceite-ibex": ["beceite-steinbock", "steinbock"],
  "gredos-ibex": ["gredos-steinbock", "steinbock"],
  "ronda-ibex": ["ronda-steinbock", "steinbock"],
  "southeastern-spanish-ibex": ["südostspanischer steinbock", "spanischer steinbock", "steinbock"],
  "eastern-gray-kangaroo": ["känguru", "kangaroo"],
  "collared-peccary": ["pekari", "peccary"],
  "north-american-beaver": ["biber", "beaver"],
  "raccoon": ["waschbär"],
  "coyote": ["kojote", "coyote"],
  "bobcat": ["rotluchs", "bobcat"],
  "mexican-bobcat": ["mexikanischer rotluchs"],
  "mountain-lion": ["berglöwe", "cougar", "silberlöwe"],
  "antelope-jackrabbit": ["antilopenhase"],
  "scrub-hare": ["buschhase"],
  "mountain-hare": ["schneehase"],
  "woolly-hare": ["wollhase"],
};

const WEAPON_ALIASES: Record<string, string[]> = {
  "virant-22lr": ["virant"],
  "kullman-22h": ["kullman"],
  "ranger-243": ["ranger"],
  "docent-223": ["docent"],
  "zagan-22-250": ["zagan"],
  "solokhin": ["solokhin"],
  "huntsman-270": ["huntsman"],
  "eckers-30-06": ["eckers"],
  "zarza-308": ["zarza"],
  "regent-7mm": ["regent"],
  "canning-300": ["canning"],
  "tsurugi-338": ["tsurugi"],
  "rangemaster-338": ["rangemaster"],
  "king-470db": ["king 470", "470db", "doppelbuchse", "nitro express", "king"],
  "coachmate-4570": ["coachmate"],
  "gopi-10g": ["gopi"],
  "cacciatore-12g": ["cacciatore"],
  "vasquez-cyclone": ["vasquez", "cyclone"],
  "hawk-edge-cb70": ["hawk edge", "cb 70", "cb70"],
  "crosspoint-cb165": ["crosspoint", "cb 165", "cb165"],
};

interface TermEntry {
  term: string;
  id: string;
}

function buildTerms(items: { id: string; values: string[] }[]): TermEntry[] {
  const out: TermEntry[] = [];
  for (const item of items) {
    const seen = new Set<string>();
    for (const value of item.values) {
      const term = norm(value);
      if (!term || seen.has(term)) continue;
      seen.add(term);
      out.push({ term, id: item.id });
    }
  }
  return out.sort((a, b) => b.term.length - a.term.length);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
}

function hasTerm(q: string, term: string): boolean {
  if (!term) return false;
  const escaped = escapeRegex(term);
  if (term.includes(" ")) return new RegExp(`(^|\\s)${escaped}(\\s|$)`).test(q);
  return new RegExp(`(^|\\s)${escaped}(e|s|n|en)?(\\s|$)`).test(q);
}

const ANIMAL_TERMS = buildTerms(
  ANIMALS.map((a) => ({
    id: a.id,
    values: [a.nameDe, a.name, ...(ANIMAL_ALIASES[a.id] ?? [])],
  }))
);

const WEAPON_TERMS = buildTerms(
  WEAPONS.map((w) => ({
    id: w.id,
    values: [w.name, ...(WEAPON_ALIASES[w.id] ?? [])],
  }))
);

const RESERVE_TERMS = buildTerms(
  RESERVES.map((r) => ({
    id: r.id,
    values: [r.name, r.nameDe, r.region, r.country, ...(r.aliases ?? [])],
  }))
);

function directMatches(q: string, terms: TermEntry[]): string[] {
  const ids: string[] = [];
  for (const entry of terms) {
    if (!ids.includes(entry.id) && hasTerm(q, entry.term)) ids.push(entry.id);
  }
  return ids;
}

function tokenize(q: string): string[] {
  return q.split(" ").filter((t) => t.length >= 4 && !STOP_WORDS.has(t));
}

function dedupeByName(list: Animal[]): Animal[] {
  return list.filter((a, i, arr) => arr.findIndex((x) => x.nameDe === a.nameDe) === i);
}

const PHANTOM_TERMS = new Set(["elch", "moose"]);
const PHANTOM_TOKENS = new Set(["welche", "welcher", "welchem", "welchen", "welches"]);

function redactKnownAnimals(q: string): string {
  let out = q;
  for (const entry of ANIMAL_TERMS) {
    const pattern = new RegExp(`\\b${escapeRegex(entry.term)}\\b`, "g");
    out = out.replace(pattern, " ");
  }
  return out.replace(/\s+/g, " ").trim();
}

function explicitAnimalIds(q: string): string[] {
  const ids = new Set<string>();
  for (const entry of ANIMAL_TERMS) {
    if (PHANTOM_TERMS.has(entry.term)) {
      if (new RegExp(`(^|\\s)${entry.term}(\\s|$)`).test(q)) ids.add(entry.id);
      continue;
    }
    if (hasTerm(q, entry.term)) ids.add(entry.id);
  }
  return [...ids];
}

function fuzzyScore(q: string, term: string): number {
  if (!term) return 0;
  if (q.includes(term)) return 100;
  if (term.includes(q)) return 80;
  const qTokens = q.split(" ").filter(Boolean);
  const tTokens = term.split(" ").filter(Boolean);
  let score = 0;
  for (const token of qTokens) {
    if (token.length < 3) continue;
    if (term.includes(token)) score += 18;
    else if (tTokens.some((tt) => tt.startsWith(token.slice(0, 4)) || token.startsWith(tt.slice(0, 4)))) score += 10;
  }
  return score;
}

export function findAnimals(q: string): Animal[] {
  const running = q.split(" ").map((t) => (PHANTOM_TOKENS.has(t) ? " " : t)).join(" ");
  let animals = explicitAnimalIds(running)
    .map((id) => ANIMALS_BY_ID[id])
    .filter(Boolean);
  animals = dedupeByName(animals);
  if (animals.length) return animals;

  const tokens = tokenize(running);
  if (!tokens.length) return [];
  const scored = ANIMALS.map((a) => {
    const terms = [a.nameDe, a.name, ...(ANIMAL_ALIASES[a.id] ?? [])].map(norm);
    let score = 0;
    for (const term of terms) score = Math.max(score, fuzzyScore(running, term));
    for (const token of tokens) {
      if (terms.some((term) => term.includes(token))) score += 15;
    }
    const exactMention = terms.some((term) => hasTerm(running, term));
    return { animal: a, score, exactMention };
  })
    .filter(({ score, exactMention }) => exactMention || score >= 55)
    .sort((a, b) => b.score - a.score || a.animal.nameDe.localeCompare(b.animal.nameDe));
  return dedupeByName(scored.map(({ animal }) => animal));
}

function findReserves(q: string): Reserve[] {
  let reserves = directMatches(q, RESERVE_TERMS)
    .map((id) => RESERVES_BY_ID[id as ReserveId])
    .filter(Boolean);
  if (reserves.length) return reserves;

  const tokens = tokenize(q);
  if (!tokens.length) return [];
  return RESERVES.filter((r) => {
    const hay = `${norm(r.name)} ${norm(r.nameDe)} ${norm(r.country)} ${norm(r.region)} ${norm(r.biomes.join(" "))} ${(r.aliases ?? []).map(norm).join(" ")}`;
    return tokens.some((t) => hay.includes(t));
  });
}

function findWeapons(q: string): Weapon[] {
  const direct = directMatches(q, WEAPON_TERMS)
    .map((id) => WEAPONS.find((w) => w.id === id))
    .filter((w): w is Weapon => !!w);
  if (direct.length) return direct;

  const scored = WEAPONS.map((w) => {
    const terms = [w.name, w.ammo, ...(WEAPON_ALIASES[w.id] ?? [])].map(norm);
    let score = 0;
    for (const term of terms) score = Math.max(score, fuzzyScore(q, term));
    return { weapon: w, score };
  })
    .filter(({ score }) => score >= 40)
    .sort((a, b) => b.score - a.score);
  if (scored.length) return scored.map(({ weapon }) => weapon);

  const tokens = tokenize(q);
  if (!tokens.length) return [];
  return WEAPONS.filter((w) => {
    const hay = `${norm(w.name)} ${norm(w.ammo)} ${(WEAPON_ALIASES[w.id] ?? []).map(norm).join(" ")}`;
    return tokens.some((t) => hay.includes(t));
  });
}

function hasAny(q: string, words: string[]): boolean {
  return words.some((w) => q.includes(norm(w)));
}

const WEAPON_WORDS = [
  "waffe","waffen","bewaffnung","kaliber","munition","patrone","schiess","schuss","gewehr","buchse","flinte","bogen","armbrust","jagdgerat","womit","wo mit","mit welcher","mit welchem","welche waffe","empfehlung waffe",
];
const WHERE_WORDS = [
  "wo finde","wo findet","wo lebt","wo leben","wo kommen","wo kommt","wo gibt","wo sind","wo ist","welches reservat","welche reservate","welchem reservat","in welchem reservat","vorkommen","verbreitung","finde ich","findet man","auf welcher karte","welche karte","welche reservate",
];
const TIME_WORDS = [
  "wann","trink","fress","frisst","ruh","bedurfnis","uhrzeit","tageszeit","zeiten","aktiv","zeit",
];
const ACTIVE_WORDS = ["aktiv","jetzt","gerade","aktuell","um diese uhrzeit","was geht","welche tiere sind"];
const COMPARE_WORDS = ["vergleich", "vergleichen", "unterschied", "vs", "gegenuber", "gegen über", "besser als", "welche ist besser", "besser fur"];
const BEST_WORDS = ["beste", "bester", "besten", "stärkste", "starkste", "beste waffe", "beste für", "top waffe", "universal"];
const COMBAT_WORDS = ["recoil", "rückstoß", "ruckstoss", "rückstoss", "panzerung", "schaden", "penetration", "durchschlag", "reichweite", "genauigkeit", "magazin", "schusswechsel", "zielfernrohr", "visierung"];
const TROPHY_WORDS = [
  "trophy","trophae","diamant","silber","gold","score","punkte","gewicht","wie schwer","wie viel","wieviel","maximalgewicht","schwelle","ab wann","stufe","level","wert","werte",
];
const FUR_WORDS = [
  "fell","felle","farbung","farben","selten","rare","albino","melanistic","piebald","leuzist","farbvariante","farben",
];
const GREAT_ONE_WORDS = ["great one","greatone","great-one","fabled","fabel","go arten","go-arten"];

/* ------------------------------------------------------------------ */
/* Helfer                                                              */
/* ------------------------------------------------------------------ */

function detectClass(q: string): number | null {
  const match = q.match(/\b(?:klasse|class|kl)\s*([1-9])\b/);
  return match ? parseInt(match[1], 10) : null;
}

function parseQueryTime(lowerOriginal: string, fallback: number): number {
  const match =
    lowerOriginal.match(/\b(?:um|gegen|ab)\s+(\d{1,2})(?:[:.](\d{2}))?\s*(?:uhr)?\b/) ||
    lowerOriginal.match(/\b(\d{1,2}):(\d{2})\b/);
  if (!match) return fallback;
  const hours = parseInt(match[1], 10);
  const minutes = match[2] ? parseInt(match[2], 10) : 0;
  if (hours < 0 || hours > 24 || minutes < 0 || minutes > 59) return fallback;
  return (hours % 24) * 60 + minutes;
}

function formatClassRange(weapon: Weapon): string {
  return weapon.minClass === weapon.maxClass
    ? `Klasse ${weapon.minClass}`
    : `Klasse ${weapon.minClass}–${weapon.maxClass}`;
}

function reserveName(id: ReserveId): string {
  return RESERVES_BY_ID[id]?.name ?? id;
}

function animalLabel(animal: Animal): string {
  return animal.nameDe === animal.name ? animal.nameDe : `${animal.nameDe} (${animal.name})`;
}

function animalItem(animal: Animal, subtitle?: string, meta?: string): AssistantItem {
  return {
    title: animal.nameDe,
    subtitle: subtitle ?? `${animal.name} · Klasse ${animal.ammoClass}`,
    meta,
    href: `/tiere?tier=${animal.id}`,
    image: ANIMAL_IMAGES[animal.id],
  };
}

function weaponItem(weapon: Weapon, subtitle?: string, meta?: string): AssistantItem {
  return {
    title: weapon.name,
    subtitle: subtitle ?? `${weapon.type} · ${formatClassRange(weapon)} · ${weapon.ammo}`,
    meta: meta ?? weapon.note,
    href: `/waffen?waffe=${weapon.id}`,
    image: WEAPON_IMAGES[weapon.id],
  };
}

function reserveItem(reserve: Reserve, meta?: string): AssistantItem {
  return {
    title: reserve.name,
    subtitle: `${reserve.region} · ${reserve.country}`,
    meta,
    href: `/reservate/${reserve.id}`,
    image: RESERVE_MAPS[reserve.id]?.src,
  };
}

/* ------------------------------------------------------------------ */
/* Waffen-Logik                                                        */
/* ------------------------------------------------------------------ */

const TYPE_RANK: Record<Weapon["type"], number> = {
  "Büchse": 0,
  "Flinte": 1,
  "Bogen": 2,
  "Armbrust": 2,
  "Luftgewehr": 3,
  "Pistole": 3,
};

/** Waffen, die eine Munitionsklasse abdecken – beste zuerst. */
export function weaponsForClassList(cls: number): Weapon[] {
  return WEAPONS.filter((w) => cls >= w.minClass && cls <= w.maxClass).sort((a, b) => {
    const centerA = Math.abs((a.minClass + a.maxClass) / 2 - cls);
    const centerB = Math.abs((b.minClass + b.maxClass) / 2 - cls);
    return (
      TYPE_RANK[a.type] - TYPE_RANK[b.type] ||
      centerA - centerB ||
      a.maxClass - a.minClass - (b.maxClass - b.minClass) ||
      b.minClass - a.minClass
    );
  });
}

function weaponForAnimal(animal: Animal): AssistantAnswer {
  const cls = animal.ammoClass;
  const list = weaponsForClassList(cls);
  const top = list.slice(0, 4);
  const guide = CLASS_BY_NUMBER[cls];

  const lines = [
    `**${animalLabel(animal)}** ist **Munitionsklasse ${cls}** – du brauchst also Munition der Klasse ${cls}.`,
    guide ? `${guide.title}: ${guide.ammo}` : "",
    top.length ? `**Empfohlene Waffen:**` : "Dazu habe ich leider keine passende Waffe gefunden.",
  ].filter(Boolean);

  return {
    text: lines.join("\n"),
    items: top.map((w) => weaponItem(w)),
    links: [
      { label: "Waffen & Munition öffnen", href: "/waffen" },
      { label: `${animal.nameDe} im Tier-Lexikon`, href: `/tiere?tier=${animal.id}` },
    ],
    suggestions: [
      `Wo finde ich ${animal.nameDe}?`,
      `Wann trinkt ${animal.nameDe}?`,
      `Welche Trophäenwerte hat ${animal.nameDe}?`,
      animal.greatOne ? `Wo kommt der Great One ${animal.nameDe} vor?` : `Welche Waffe für Klasse ${cls}?`,
    ],
  };
}

function weaponInfo(weapon: Weapon): AssistantAnswer {
  const animals = ANIMALS.filter((a) => a.ammoClass >= weapon.minClass && a.ammoClass <= weapon.maxClass);
  const samples = animals.slice(0, 6).map((a) => a.nameDe);
  return {
    text: [
      `**${weapon.name}** ist eine Waffe vom Typ **${weapon.type}** für **${formatClassRange(weapon)}**.`,
      `Munition: ${weapon.ammo}`,
      weapon.note,
      animals.length
        ? `Geeignet für **${animals.length} Arten**, z. B. ${samples.join(", ")}${animals.length > samples.length ? " …" : ""}.`
        : "",
    ]
      .filter(Boolean)
      .join("\n"),
    items: [weaponItem(weapon)],
    links: [{ label: "In der Waffenliste öffnen", href: `/waffen?waffe=${weapon.id}` }],
    suggestions: animals[0]
      ? [`Welche Waffe für ${animals[0].nameDe}?`, `Welche Waffe für Klasse ${weapon.minClass}?`]
      : [`Welche Waffe für Klasse ${weapon.minClass}?`],
  };
}

function weaponsForReserve(reserve: Reserve): AssistantAnswer {
  const animals = animalsOfReserve(reserve);
  const classes = [...new Set(animals.map((a) => a.ammoClass))].sort((a, b) => a - b);
  const picks: { cls: number; weapon: Weapon }[] = [];
  const seen = new Set<string>();
  for (const cls of classes) {
    const weapon = weaponsForClassList(cls)[0];
    if (weapon && !seen.has(weapon.id)) {
      seen.add(weapon.id);
      picks.push({ cls, weapon });
    }
  }
  return {
    text: [
      `In **${reserve.name}** sind Arten der Klassen **${compactClasses(classes)}** unterwegs.`,
      `Pro Klasse reicht meist eine Waffe – diese Empfehlungen decken das Reservat ab:`,
    ].join("\n"),
    items: picks.map(({ cls, weapon }) =>
      weaponItem(weapon, `Für Klasse ${cls} · ${weapon.type} · ${weapon.ammo}`)
    ),
    links: [{ label: `Reservat ${reserve.name} öffnen`, href: `/reservate/${reserve.id}` }],
    suggestions: [
      `Welche Tiere leben in ${reserve.name}?`,
      `Was ist jetzt in ${reserve.name} aktiv?`,
      `Welche Waffe für ${animals[0]?.nameDe ?? "Rothirsch"}?`,
    ],
  };
}

function weaponsForClass(cls: number): AssistantAnswer {
  const weapons = weaponsForClassList(cls);
  const guide = CLASS_BY_NUMBER[cls];
  const animals = ANIMALS.filter((a) => a.ammoClass === cls);
  return {
    text: [
      `**Klasse ${cls}${guide ? ` – ${guide.title}` : ""}**`,
      guide ? `Munition: ${guide.ammo}` : "",
      guide ? `Ziele: ${guide.targets}` : "",
      guide?.tactic ? `Taktik: ${guide.tactic}` : "",
      `**${weapons.length} passende Waffen** – sortiert nach Eignung:`,
    ]
      .filter(Boolean)
      .join("\n"),
    items: weapons.slice(0, 5).map((w) => weaponItem(w)),
    links: [
      { label: "Waffen & Munition öffnen", href: "/waffen" },
      ...(animals.length ? [{ label: `Alle ${animals.length} Arten der Klasse ${cls}`, href: `/tiere?klasse=${cls}` }] : []),
    ],
    suggestions: [
      animals[0] ? `Welche Waffe für ${animals[0].nameDe}?` : `Welche Waffe für Rothirsch?`,
      `Welche Tiere haben Klasse ${cls}?`,
      "Welche Waffe für Klasse 5?",
    ],
  };
}

function weaponOverview(): AssistantAnswer {
  return {
    text: [
      "Sag mir einfach, **für welches Tier** oder **welche Klasse** du eine Waffe suchst – ich empfehle dir passende Waffen aus der Datenbank.",
      "Beispiele: „Welche Waffe für Rothirsch?“, „Welche Waffe für Elch?“ oder „Welche Waffe für Klasse 4?“",
      "Du kannst auch zwei Waffen vergleichen: „Vergleich Ranger .243 und ZARZA-10 .308“.",
    ].join("\n"),
    suggestions: [
      "Welche Waffe für Rothirsch?",
      "Welche Waffe für Elch?",
      "Welche Waffe für Wildschwein?",
      "Welche Waffe für Klasse 5?",
      "Vergleich Ranger .243 und ZARZA-10 .308",
    ],
  };
}

function compareWeapons(weapons: Weapon[]): AssistantAnswer {
  const shown = weapons.slice(0, 3);
  const lines = shown.map(
    (w) =>
      `**${w.name}** – ${w.type}, ${formatClassRange(w)}, ${w.ammo}: ${w.note}`
  );
  const byClass = [...shown].sort((a, b) => b.maxClass - a.maxClass || b.minClass - a.minClass)[0];
  const widest = [...shown].sort((a, b) => b.maxClass - b.minClass - (a.maxClass - a.minClass))[0];
  return {
    text: [
      `**Vergleich:**`,
      ...lines,
      byClass ? `Für schweres Wild bis Klasse ${byClass.maxClass} ist **${byClass.name}** die stärkste Wahl.` : "",
      widest && shown.length > 1 ? `Den breitesten Einsatz (Klasse ${widest.minClass}–${widest.maxClass}) hat **${widest.name}**.` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    items: shown.map((w) => weaponItem(w)),
    links: [{ label: "Waffen & Munition öffnen", href: "/waffen" }],
    suggestions: shown.map((w) => `${w.name} für welches Wild?`),
  };
}

function compareAnimals(animals: Animal[], unit: "kg" | "lb"): AssistantAnswer {
  const shown = animals.slice(0, 4);
  const lines = shown.map(
    (a) =>
      `**${animalLabel(a)}** – Klasse ${a.ammoClass}, max. ${fmtWeight(a.maxWeight, unit)}, Diamant ${fmtScore(a.scores.diamond)}${a.greatOne ? ", Great One möglich" : ""}`
  );
  const heaviest = [...shown].sort((a, b) => b.maxWeight - a.maxWeight)[0];
  const highest = [...shown].sort((a, b) => b.scores.diamond - a.scores.diamond)[0];
  return {
    text: [
      `**Vergleich:**`,
      ...lines,
      heaviest ? `Am schwersten: **${heaviest.nameDe}** (${fmtWeight(heaviest.maxWeight, unit)} max.).` : "",
      highest && highest.id !== heaviest?.id ? `Höchster Diamantwert: **${highest.nameDe}** (${fmtScore(highest.scores.diamond)}).` : "",
    ].join("\n"),
    items: shown.map((a) => animalItem(a)),
    links: [{ label: `Waffen für ${shown[0]?.nameDe ?? "Rothirsch"}`, href: "/waffen" }],
    suggestions: shown.map((a) => `Welche Waffe für ${a.nameDe}?`),
  };
}

function bestForAnimal(animal: Animal): AssistantAnswer {
  const cls = animal.ammoClass;
  const list = weaponsForClassList(cls);
  const exact = list.find((w) => w.minClass <= cls && cls <= w.maxClass && w.minClass === cls) ?? list[0];
  const wide = [...list].sort((a, b) => b.maxClass - b.minClass - (a.maxClass - a.minClass))[0];
  const picks = [...new Set([exact, wide].filter(Boolean))];
  return {
    text: [
      `Für **${animalLabel(animal)}** (Klasse ${cls}) empfehle ich:`,
      ...picks.map((w) => `• **${w.name}** (${formatClassRange(w)}, ${w.ammo}) – ${w.note}`),
      `Wenn du nur eine Waffe mitnehmen willst, starte mit **${picks[0]?.name ?? "–"}**.`,
    ].join("\n"),
    items: picks.map((w) => weaponItem(w)),
    links: [{ label: "Waffen & Munition öffnen", href: "/waffen" }],
    suggestions: [`Welche Waffe für ${animal.nameDe}?`, `Wo finde ich ${animal.nameDe}?`],
  };
}

function weaponForAnimals(animals: Animal[], original: string): AssistantAnswer {
  if (animals.length === 1) return weaponForAnimal(animals[0]);
  const clsValues = [...new Set(animals.map((a) => a.ammoClass))].sort((a, b) => a - b);
  const cover = WEAPONS.filter((w) => clsValues.every((c) => c >= w.minClass && c <= w.maxClass)).sort(
    (a, b) => a.maxClass - a.minClass - (b.maxClass - b.minClass)
  );
  const perClass = clsValues.map((cls) => weaponsForClassList(cls)[0]).filter(Boolean);
  const picks = [...new Set([...(cover[0] ? [cover[0]] : []), ...perClass])].slice(0, 5);
  return {
    text: [
      `Für **${animals.map((a) => a.nameDe).join(" und ")}** (Klassen ${clsValues.join(", ")}) empfehle ich:`,
      cover[0]
        ? `Eine Waffe für alles: **${cover[0].name}** (${formatClassRange(cover[0])}, ${cover[0].ammo}).`
        : `Es gibt keine einzelne Waffe für alle Klassen – nimm pro Klasse eine mit:`,
      ...picks.map((w) => `• **${w.name}** (${formatClassRange(w)})`),
    ].join("\n"),
    items: picks.map((w) => weaponItem(w)),
    links: [{ label: "Waffen & Munition öffnen", href: "/waffen" }],
    suggestions: [original || "Welche Waffe für Rothirsch und Elch?"],
  };
}

/* ------------------------------------------------------------------ */
/* Tier-Antworten                                                      */
/* ------------------------------------------------------------------ */

function zoneLines(zones: NeedWindow[]): { drink: string; feed: string; rest: string } {
  const byType = zonesByType(zones);
  const join = (list: NeedWindow[]) => (list.length ? list.map((w) => `${w.from}–${w.to}`).join(", ") : "–");
  return { drink: join(byType.drink), feed: join(byType.feed), rest: join(byType.rest) };
}

function animalTimeAnswer(
  animal: Animal,
  reserve: Reserve | null,
  time: number,
  focus: "current" | "windows"
): AssistantAnswer {
  const reserveId: ReserveId | undefined =
    reserve && animal.reserves.includes(reserve.id) ? reserve.id : animal.reserves[0];
  const active = activeTypesFor(animal, reserveId, time);
  const zones = zoneLines(windowsFor(animal, reserveId));
  const primary = primaryDrinkWindow(animal, reserveId);
  const where = reserveId ? ` in ${reserveName(reserveId)}` : "";

  const otherReserves = animal.reserves.filter(
    (id) => id !== reserveId && JSON.stringify(windowsFor(animal, id)) !== JSON.stringify(windowsFor(animal, reserveId))
  );

  const currentLine = `**${animalLabel(animal)}** um **${minutesToTime(time)} Uhr**${where}: ${
    active.length ? active.map((t) => `**${ACTIVITY_META[t].label}**`).join(" & ") : "gerade in keiner aktiven Zone"
  }.`;
  const zoneLinesOut = [
    `**Trinken:** ${zones.drink}`,
    primary && zones.drink.includes(",") ? `**Längstes Trinkfenster:** ${primary.from}–${primary.to}` : "",
    `**Fressen:** ${zones.feed}`,
    `**Ruhen:** ${zones.rest}`,
  ].filter(Boolean);

  const lines =
    focus === "current"
      ? [
          currentLine,
          "",
          ...zoneLinesOut,
          otherReserves.length
            ? `Andere Zeiten gelten in: ${otherReserves.map(reserveName).join(", ")} – frag z. B. „Wann trinkt ${animal.nameDe} in ${reserveName(otherReserves[0])}?“`
            : "",
        ]
      : [
          `**${animalLabel(animal)} – Bedürfniszeiten**${where}:`,
          ...zoneLinesOut,
          "",
          currentLine,
          otherReserves.length
            ? `Andere Zeiten gelten in: ${otherReserves.map(reserveName).join(", ")} – frag z. B. „Wann trinkt ${animal.nameDe} in ${reserveName(otherReserves[0])}?“`
            : "",
        ];

  return {
    text: lines.filter((line, i, arr) => line !== "" || (i > 0 && arr[i - 1] !== "")).join("\n"),
    links: [{ label: `${animal.nameDe} im Tier-Lexikon`, href: `/tiere?tier=${animal.id}` }],
    suggestions: [
      `Welche Waffe für ${animal.nameDe}?`,
      `Wo finde ich ${animal.nameDe}?`,
      `Welche Trophäenwerte hat ${animal.nameDe}?`,
    ],
  };
}

function animalReservesAnswer(animal: Animal): AssistantAnswer {
  const reserves = animal.reserves.map((id) => RESERVES_BY_ID[id]).filter(Boolean);
  return {
    text: [
      `**${animalLabel(animal)}** kommt in **${reserves.length} Reservaten** vor:`,
      reserves.map((r) => r.name).join(", "),
      `Am schnellsten findest du die Art an ihren Trink- und Fresszonen – frag mich gern nach den Zeiten.`,
    ].join("\n"),
    items: reserves.map((r) => {
      const primary = primaryDrinkWindow(animal, r.id);
      return reserveItem(r, primary ? `Trinken (Hauptfenster): ${primary.from}–${primary.to}` : undefined);
    }),
    links: [{ label: `${animal.nameDe} im Tier-Lexikon`, href: `/tiere?tier=${animal.id}` }],
    suggestions: [
      `Welche Waffe für ${animal.nameDe}?`,
      `Wann trinkt ${animal.nameDe}?`,
      `Welche Trophäenwerte hat ${animal.nameDe}?`,
    ],
  };
}

function animalTrophyAnswer(animal: Animal, unit: "kg" | "lb"): AssistantAnswer {
  const s = animal.scores;
  return {
    text: [
      `**${animalLabel(animal)}**`,
      `Munitionsklasse **${animal.ammoClass}** · Tierstufe **${animal.maxLevel}** (${animal.levelLabel})`,
      `Maximalgewicht: **${fmtWeight(animal.maxWeight, unit)}**${
        animal.greatOneWeight ? ` · Great One: ${fmtWeight(animal.greatOneWeight, unit)}` : ""
      }`,
      `Silber **${fmtScore(s.silver)}** · Gold **${fmtScore(s.gold)}** · Diamant **${fmtScore(s.diamond)}**${
        s.greatOne ? ` · Great One **${fmtScore(s.greatOne)}**` : ""
      }`,
      animal.greatOne ? "Diese Art kann als **Great One (Fabled)** auftreten." : "",
      "Trophäenwerte sind Community-Richtwerte und können je nach Patch abweichen.",
    ]
      .filter(Boolean)
      .join("\n"),
    links: [
      { label: `${animal.nameDe} im Tier-Lexikon`, href: `/tiere?tier=${animal.id}` },
      { label: "Im Trophäen-Tracker", href: "/tracker" },
    ],
    suggestions: [
      `Welche Waffe für ${animal.nameDe}?`,
      `Wo finde ich ${animal.nameDe}?`,
      `Welche Felle hat ${animal.nameDe}?`,
    ],
  };
}

const FUR_ORDER: FurRarity[] = ["veryRare", "rare", "uncommon", "common"];
const FUR_LABEL: Record<FurRarity, string> = {
  common: "Häufig",
  uncommon: "Ungewöhnlich",
  rare: "Selten",
  veryRare: "Sehr selten",
};

function furList(animal: Animal, rarity: FurRarity): string {
  return animal.furs
    .filter((f) => f.rarity === rarity)
    .map((f) => (f.chance !== undefined ? `${f.name} (${fmt(f.chance)} %)` : f.name))
    .join(", ");
}

function animalFursAnswer(animal: Animal): AssistantAnswer {
  const lines = [`**Fellfarben von ${animal.nameDe}** (${animal.furs.length} Varianten):`];
  for (const rarity of FUR_ORDER) {
    const list = furList(animal, rarity);
    if (list) lines.push(`**${FUR_LABEL[rarity]}:** ${list}`);
  }
  const variants = uniqueGreatOneVariants(animal);
  if (variants.length) {
    lines.push(`**Great-One-Varianten (Fabled):** ${variants.join(", ")}`);
  }
  return {
    text: lines.join("\n"),
    links: [
      { label: `${animal.nameDe} im Tier-Lexikon`, href: `/tiere?tier=${animal.id}` },
      { label: "Fellfarben im Tracker abhaken", href: "/tracker" },
    ],
    suggestions: [
      `Welche Trophäenwerte hat ${animal.nameDe}?`,
      `Welche Waffe für ${animal.nameDe}?`,
      `Wo finde ich ${animal.nameDe}?`,
    ],
  };
}

function animalProfile(animal: Animal, ctx: AssistantContext): AssistantAnswer {
  const topWeapons = weaponsForClassList(animal.ammoClass).slice(0, 2);
  const primary = primaryDrinkWindow(animal, animal.reserves[0]);
  const lines = [
    `**${animalLabel(animal)}**`,
    `Munitionsklasse **${animal.ammoClass}** · Tierstufe **${animal.maxLevel}** (${animal.levelLabel}) · max. **${fmtWeight(animal.maxWeight, ctx.weightUnit)}**`,
    `Trophäen: Silber ${fmtScore(animal.scores.silver)} · Gold ${fmtScore(animal.scores.gold)} · Diamant ${fmtScore(animal.scores.diamond)}${
      animal.greatOne ? " · Great One möglich" : ""
    }`,
    `Vorkommen (${animal.reserves.length}): ${animal.reserves.map(reserveName).join(", ")}`,
    primary ? `Haupt-Trinkfenster: **${primary.from}–${primary.to}**` : "",
    topWeapons.length
      ? `Empfohlene Waffe: **${topWeapons[0].name}** (${formatClassRange(topWeapons[0])}, ${topWeapons[0].ammo})`
      : "",
  ].filter(Boolean);

  return {
    text: lines.join("\n"),
    items: topWeapons.map((w) => weaponItem(w)),
    links: [
      { label: `${animal.nameDe} im Tier-Lexikon`, href: `/tiere?tier=${animal.id}` },
      { label: "Waffen & Munition", href: "/waffen" },
    ],
    suggestions: [
      `Welche Waffe für ${animal.nameDe}?`,
      `Wo finde ich ${animal.nameDe}?`,
      `Wann trinkt ${animal.nameDe}?`,
      `Welche Felle hat ${animal.nameDe}?`,
      ...(animal.greatOne ? [`Wo kommt der Great One ${animal.nameDe} vor?`] : []),
    ],
  };
}

function animalGreatOneAnswer(animal: Animal, time: number): AssistantAnswer {
  const variants = uniqueGreatOneVariants(animal);
  const occurrences = animal.reserves
    .map((id) => RESERVES_BY_ID[id])
    .filter(Boolean)
    .map((r) => occurrencesInReserve(r, time).find((o) => o.animal.id === animal.id))
    .filter(Boolean) as ReturnType<typeof occurrencesInReserve>;
  const active = occurrences.filter((o) => o.activeTypes.includes("drink"));

  if (animal.greatOne) {
    const s = animal.scores;
    const occurrenceLines = occurrences.map(
      (o) => `**${o.reserve.name}** – Trinken ${o.drinkWindow ?? "–"}, Fressen ${o.feedWindows.join(", ") || "–"}`
    );
    return {
      text: [
        `**Ja – ${animalLabel(animal)} ist eine Great-One-Art (Fabled).**`,
        `Klasse ${animal.ammoClass} · Tierstufe ${animal.maxLevel} · Maximalgewicht ${animal.greatOneWeight ? fmtWeight(animal.greatOneWeight, "kg") : fmtWeight(animal.maxWeight, "kg")}`,
        s.greatOne ? `Great-One-Score: **${fmtScore(s.greatOne)}**` : "",
        variants.length ? `Fabled-Varianten: ${variants.join(", ")}` : "",
        "",
        `**Wo/wann** (normale Art – der Great One kann dort erscheinen):`,
        ...occurrenceLines,
        active.length
          ? `Gerade um ${minutesToTime(time)} Uhr am Trinken: ${active.map((o) => o.reserve.name).join(", ")}.`
          : `Um ${minutesToTime(time)} Uhr gerade nicht am Trinken – die Fenster oben zeigen die besten Zeiten.`,
      ]
        .filter((line) => line !== "")
        .join("\n"),
      items: occurrences.map((o) =>
        animalItem(
          animal,
          `${o.reserve.name} · Trinken ${o.drinkWindow ?? "–"}`,
          o.activeTypes.includes("drink") ? "◆ trinkt gerade" : undefined
        )
      ),
      links: [
        { label: `${animal.nameDe} im Tier-Lexikon`, href: `/tiere?tier=${animal.id}` },
        { label: "Great-Ones im Lexikon", href: "/tiere?great=1" },
      ],
      suggestions: [`Welche Waffe für ${animal.nameDe}?`, "Welche Great-One-Arten gibt es?", `Welche Felle hat ${animal.nameDe}?`],
    };
  }
  return {
    text: `**Nein – ${animalLabel(animal)}** kann nicht als Great One auftreten. Es gibt derzeit **15 Great-One-Arten** – frag mich gern „Welche Great-One-Arten gibt es?“ oder „Wo kommt der Great One Rothirsch vor?“.`,
    links: [{ label: `${animal.nameDe} im Tier-Lexikon`, href: `/tiere?tier=${animal.id}` }],
    suggestions: ["Welche Great-One-Arten gibt es?", `Welche Waffe für ${animal.nameDe}?`],
  };
}

function greatOnesAnswer(time: number): AssistantAnswer {
  const list = GREAT_ONES;
  const drinkingNow = list.filter((a) =>
    a.reserves.some((id) => activeTypesFor(a, id, time).includes("drink"))
  );
  const lines = [
    `Es gibt **${list.length} Great-One-Arten (Fabled)** – sie können als seltene Variante mit eigenem Score auftreten:`,
    list.map((a) => a.nameDe).join(", "),
    "",
    drinkingNow.length
      ? `**Gerade trinkend (${minutesToTime(time)} Uhr):** ${drinkingNow.map((a) => a.nameDe).join(", ")}`
      : `Gerade ist keine Great-One-Art an einer Trinkzone aktiv.`,
    "Frag z. B. „Wo kommt der Great One Rothirsch vor?“ für alle Vorkommen und Zeiten.",
  ];
  return {
    text: lines.join("\n"),
    items: list.map((a) =>
      animalItem(a, `${a.name} · Klasse ${a.ammoClass}`, `${uniqueGreatOneVariants(a).length} Fabled-Varianten`)
    ),
    links: [
      { label: "Great Ones im Tier-Lexikon", href: "/tiere?great=1" },
      { label: "Great Ones im Tracker", href: "/tracker" },
    ],
    suggestions: ["Wo kommt der Great One Rothirsch vor?", "Welche Waffe für Rothirsch?", "Welche Waffe für Elch?"],
  };
}

/* ------------------------------------------------------------------ */
/* Klassen- & Reservats-Antworten                                      */
/* ------------------------------------------------------------------ */

function classAnswer(cls: number): AssistantAnswer {
  const guide = CLASS_BY_NUMBER[cls];
  const animals = ANIMALS.filter((a) => a.ammoClass === cls);
  const weapons = weaponsForClassList(cls).slice(0, 4);
  const names = [...new Set(animals.map((a) => a.nameDe))].slice(0, 10);
  const lines = [
    `**Klasse ${cls}${guide ? ` – ${guide.title}` : ""}**`,
    guide ? `Munition: ${guide.ammo}` : "",
    guide ? `Taktik: ${guide.tactic}` : "",
    animals.length
      ? `**${animals.length} Arten** z. B.: ${names.join(", ")}${animals.length > names.length ? " …" : ""}`
      : "Keine Arten in dieser Klasse gefunden.",
    weapons.length ? "**Passende Waffen:**" : "",
  ].filter(Boolean);

  return {
    text: lines.join("\n"),
    items: weapons.map((w) => weaponItem(w)),
    links: [
      { label: `Alle Arten der Klasse ${cls}`, href: `/tiere?klasse=${cls}` },
      { label: "Waffen & Munition", href: "/waffen" },
    ],
    suggestions: [
      animals[0] ? `Welche Waffe für ${animals[0].nameDe}?` : "Welche Waffe für Rothirsch?",
      `Welche Waffe für Klasse ${cls}?`,
    ],
  };
}

function reserveAnswer(reserve: Reserve, detailed: boolean, time?: number): AssistantAnswer {
  const animals = animalsOfReserve(reserve).sort(
    (a, b) => a.ammoClass - b.ammoClass || a.nameDe.localeCompare(b.nameDe)
  );
  const classes = reserveClasses(reserve);
  const greatOnes = greatOnesOfReserve(reserve);
  const shown = animals.slice(0, detailed ? animals.length : 10);
  const greatOccurrences = time !== undefined ? occurrencesInReserve(reserve, time) : [];

  const lines = [
    `**${reserve.name}** (${reserve.region} · ${reserve.country}, ${reserve.kind === "base" ? "Basis" : "DLC"} ${reserve.release})`,
    reserve.aliases?.length ? `Auch bekannt als: ${reserve.aliases.join(", ")}` : "",
    reserve.description,
    `**${animals.length} Arten** · Klassen **${compactClasses(classes)}** · Great Ones: ${
      greatOnes.length ? greatOnes.map((a) => a.nameDe).join(", ") : "keine"
    }`,
    greatOccurrences.length
      ? `Great-One-Zeiten (${minutesToTime(time!)} Uhr): ${greatOccurrences
          .map((o) => `${o.animal.nameDe} trinkt ${o.drinkWindow ?? "–"}`)
          .join(" · ")}`
      : "",
    detailed || animals.length <= shown.length
      ? ""
      : `Zeige ${shown.length} von ${animals.length} Arten – frag z. B. „Welche Tiere leben in ${reserve.name}?“ für alle.`,
  ].filter(Boolean);

  return {
    text: lines.join("\n"),
    items: shown.map((a) => animalItem(a, `${a.name} · Klasse ${a.ammoClass} · Stufe ${a.maxLevel}`)),
    links: [
      { label: `Reservat ${reserve.name} öffnen`, href: `/reservate/${reserve.id}` },
      { label: "Passende Waffen für dieses Reservat", href: "/waffen" },
    ],
    suggestions: [
      `Was ist jetzt in ${reserve.name} aktiv?`,
      `Welche Waffe für ${animals[0]?.nameDe ?? "Rothirsch"}?`,
      ...(greatOnes.length ? [`Wo kommt der Great One ${greatOnes[0].nameDe} vor?`] : [`Welche Great Ones gibt es in ${reserve.name}?`]),
    ],
  };
}

function reserveGreatOnesAnswer(reserve: Reserve, time: number): AssistantAnswer {
  const greatOnes = greatOnesOfReserve(reserve);
  if (!greatOnes.length) {
    return {
      text: `In **${reserve.name}** kommen derzeit keine Great-One-Arten vor.`,
      links: [
        { label: "Alle Great-One-Arten", href: "/tiere?great=1" },
        { label: `Reservat ${reserve.name}`, href: `/reservate/${reserve.id}` },
      ],
      suggestions: ["Welche Great-One-Arten gibt es?", `Welche Tiere leben in ${reserve.name}?`],
    };
  }
  const occurrences = occurrencesInReserve(reserve, time);
  const drinkingNow = occurrences.filter((o) => o.activeTypes.includes("drink"));
  const lines = [
    `In **${reserve.name}** gibt es **${greatOnes.length} Great-One-Arten**: ${greatOnes.map((a) => a.nameDe).join(", ")}.`,
    "",
    ...occurrences.map(
      (o) =>
        `• **${o.animal.nameDe}:** Trinken ${o.drinkWindow ?? "–"}, Fressen ${o.feedWindows.join(", ") || "–"}${
          o.activeTypes.includes("drink") ? " ◆ trinkt gerade" : ""
        }`
    ),
    drinkingNow.length
      ? `Gerade um ${minutesToTime(time)} Uhr am Trinken: ${drinkingNow.map((o) => o.animal.nameDe).join(", ")}.`
      : "",
  ].filter(Boolean);
  return {
    text: lines.join("\n"),
    items: occurrences.map((o) =>
      animalItem(
        o.animal,
        `${o.reserve.name} · Trinken ${o.drinkWindow ?? "–"}`,
        o.activeTypes.includes("drink") ? "◆ trinkt gerade" : `${uniqueGreatOneVariants(o.animal).length} Fabled-Varianten`
      )
    ),
    links: [{ label: `Reservat ${reserve.name} öffnen`, href: `/reservate/${reserve.id}` }],
    suggestions: [`Welche Waffe für ${greatOnes[0].nameDe}?`, `Was ist jetzt in ${reserve.name} aktiv?`, `Wo kommt der Great One ${greatOnes[0].nameDe} vor?`],
  };
}

function reserveActiveAnswer(reserve: Reserve, time: number): AssistantAnswer {
  const animals = animalsOfReserve(reserve);
  const groups: Record<"drink" | "feed" | "rest", Animal[]> = { drink: [], feed: [], rest: [] };
  for (const animal of animals) {
    for (const type of activeTypesFor(animal, reserve.id, time)) groups[type].push(animal);
  }
  const names = (list: Animal[]) => (list.length ? list.map((a) => a.nameDe).join(", ") : "–");
  const drinkers = groups.drink;

  return {
    text: [
      `**Um ${minutesToTime(time)} Uhr** in **${reserve.name}** aktiv:`,
      `**Trinken:** ${names(groups.drink)}`,
      `**Fressen:** ${names(groups.feed)}`,
      `**Ruhen:** ${names(groups.rest)}`,
    ].join("\n"),
    items: drinkers.slice(0, 8).map((a) => {
      const primary = primaryDrinkWindow(a, reserve.id);
      return animalItem(
        a,
        `Trinkt gerade · Klasse ${a.ammoClass}`,
        primary ? `Trinkfenster ${primary.from}–${primary.to}` : undefined
      );
    }),
    links: [{ label: `Reservat ${reserve.name} öffnen`, href: `/reservate/${reserve.id}` }],
    suggestions: [
      `Welche Waffe für ${(drinkers[0] ?? animals[0])?.nameDe ?? "Rothirsch"}?`,
      `Welche Tiere leben in ${reserve.name}?`,
      `Welche Great Ones gibt es in ${reserve.name}?`,
    ],
  };
}

function reserveMissingActivityAnswer(): AssistantAnswer {
  const picks = ["hirschfelden", "layton", "revontuli", "sundarpatan"]
    .map((id) => RESERVES_BY_ID[id as ReserveId])
    .filter(Boolean);
  return {
    text: [
      "In welchem Reservat möchtest du nachsehen? Die Bedürfniszeiten unterscheiden sich je nach Karte.",
      "Sag z. B. „Was ist jetzt in Hirschfelden aktiv?“ – oder wähle unten ein Reservat.",
    ].join("\n"),
    items: picks.map((r) => reserveItem(r)),
    suggestions: picks.map((r) => `Was ist jetzt in ${r.name} aktiv?`),
  };
}

function reservesListAnswer(reserves: Reserve[]): AssistantAnswer {
  return {
    text: `Ich habe **${reserves.length} Reservate** gefunden, die zu deiner Frage passen. Wähle eines aus – oder nenne den Namen genauer:`,
    items: reserves.slice(0, 12).map((r) =>
      reserveItem(r, `${animalsOfReserve(r).length} Arten · Klassen ${compactClasses(reserveClasses(r))}`)
    ),
    suggestions: reserves.slice(0, 4).map((r) => `Welche Tiere leben in ${r.name}?`),
  };
}

/* ------------------------------------------------------------------ */
/* Rückfragen, Hilfe & Fallback                                        */
/* ------------------------------------------------------------------ */

function disambiguateAnimals(
  animals: Animal[],
  flags: { weapon?: boolean; where?: boolean; time?: boolean; trophy?: boolean; fur?: boolean; greatOne?: boolean }
): AssistantAnswer {
  const question = (a: Animal): string => {
    if (flags.weapon) return `Welche Waffe für ${a.nameDe}?`;
    if (flags.fur) return `Welche Felle hat ${a.nameDe}?`;
    if (flags.where) return `Wo finde ich ${a.nameDe}?`;
    if (flags.time) return `Wann trinkt ${a.nameDe}?`;
    if (flags.trophy) return `Welche Trophäenwerte hat ${a.nameDe}?`;
    if (flags.greatOne) return `Ist ${a.nameDe} ein Great One?`;
    return `Infos zu ${a.nameDe}`;
  };
  const shown = animals.slice(0, 12);
  return {
    text: `Welche Art meinst du? Ich habe **${animals.length} Treffer** gefunden – wähle eine aus:`,
    items: shown.map((a) => animalItem(a, `${a.name} · Klasse ${a.ammoClass}`)),
    suggestions: shown.slice(0, 6).map(question),
  };
}

export function assistantWelcome(): AssistantAnswer {
  return {
    text: [
      "Hallo! Ich bin dein **Jagd-Assistent** – ich beantworte Fragen direkt aus den lokalen Daten dieser App, ganz ohne Internet.",
      "Frag mich z. B.:",
      "• „**Welche Waffe für Rothirsch?**“",
      "• „Wo finde ich Elch?“",
      "• „Wann trinkt Wildschwein?“",
      "• „Welche Tiere leben in Hirschfelden?“",
    ].join("\n"),
    suggestions: [
      "Welche Waffe für Rothirsch?",
      "Wo finde ich Elch?",
      "Wann trinkt Wildschwein?",
      "Welche Great-One-Arten gibt es?",
    ],
  };
}

function helpAnswer(): AssistantAnswer {
  return {
    text: [
      "Ich bin der lokale Jagd-Assistent und antworte aus den Daten dieser App – **ohne Internet und ohne Cloud**.",
      "**Das kann ich zum Beispiel:**",
      "• Waffen empfehlen: „Welche Waffe für Rothirsch?“ oder „Welche Waffe für Klasse 4?“",
      "• Vorkommen zeigen: „Wo finde ich Elch?“",
      "• Bedürfniszeiten nennen: „Wann trinkt Wildschwein?“",
      "• Aktivität prüfen: „Was ist jetzt in Hirschfelden aktiv?“",
      "• Trophäenwerte erklären: „Welche Trophäenwerte hat Damhirsch?“",
      "• Felle auflisten: „Welche seltenen Felle hat Schwarzbär?“",
      "• Reservate vorstellen: „Welche Tiere leben in Revontuli Coast?“",
      "• Great Ones finden: „Welche Great-One-Arten gibt es?“",
    ].join("\n"),
    suggestions: [
      "Welche Waffe für Rothirsch?",
      "Was ist jetzt in Hirschfelden aktiv?",
      "Welche Tiere leben in Revontuli Coast?",
      "Welche Trophäenwerte hat Damhirsch?",
    ],
  };
}

function greetingAnswer(): AssistantAnswer {
  return {
    text: "Hallo! Sag mir einfach, welches Tier du jagen willst – oder frag nach Waffen, Zeiten, Trophäen, Fellen oder Reservaten.",
    suggestions: [
      "Welche Waffe für Rothirsch?",
      "Welche Waffe für Wildschwein?",
      "Was ist jetzt in Hirschfelden aktiv?",
    ],
  };
}

function fallbackAnswer(original: string): AssistantAnswer {
  return {
    text: [
      `Dazu habe ich leider nichts in den lokalen Daten gefunden${original.trim() ? ` („${original.trim()}“)` : ""}.`,
      "Nenne mir gern eine Tierart, ein Reservat, eine Waffe oder eine Munitionsklasse – z. B. „Welche Waffe für Rothirsch?“.",
    ].join("\n"),
    suggestions: [
      "Welche Waffe für Rothirsch?",
      "Wo finde ich Elch?",
      "Wann trinkt Wildschwein?",
      "Welche Tiere leben in Hirschfelden?",
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Hauptfunktion                                                       */
/* ------------------------------------------------------------------ */

export function askAssistant(rawQuery: string, ctx: AssistantContext): AssistantAnswer {
  let original = rawQuery.trim();
  let q = norm(original);
  if (!q) return helpAnswer();

  // Folge-Fragen („und in Hirschfelden?“, „wann trinkt er?“) über den Kontext auflösen
  const isFollowUp =
    /^(und |auch |dort |da |davon |damit |wie sieht|was ist mit|und wie)\b/.test(q) ||
    /\b(und in|und bei|in der karte|dort|da drüben)\b/.test(q);
  if (isFollowUp && ctx.lastUserQuestion) {
    const merged = `${ctx.lastUserQuestion} ${original}`;
    const mergedAnswer = askAssistant(merged, { ...ctx, lastUserQuestion: undefined, lastAssistantText: undefined });
    if (!mergedAnswer.text.startsWith("Dazu habe ich leider nichts")) return mergedAnswer;
  }

  // Begrüßung / Dank / Hilfe
  if (/^(hallo|hi|hey|moin|servus|guten tag|gruss|hallöchen|hej)\b/.test(q) && q.split(" ").length <= 5) {
    return greetingAnswer();
  }
  if (/^(danke|vielen dank|dankeschön|top danke|super danke)\b/.test(q)) {
    return {
      text: "Gern! Wenn du noch etwas wissen willst – frag einfach.",
      suggestions: ["Welche Waffe für Rothirsch?", "Was ist jetzt in Hirschfelden aktiv?"],
    };
  }
  if (hasAny(q, ["hilfe", "was kannst du", "was konnen sie", "wie funktioniert", "hilf mir", "was weisst du", "beispiele", "unterstutzt du"])) {
    return helpAnswer();
  }

  const animalMatches = findAnimals(q);
  const reserveMatches = findReserves(q);
  const weaponMatches = findWeapons(q);
  const cls = detectClass(q);
  const queryTime = parseQueryTime(original.toLowerCase(), ctx.time);
  const explicitAnimalMention = redactKnownAnimals(q) !== q;
  const flags = {
    weapon: hasAny(q, WEAPON_WORDS),
    where: hasAny(q, WHERE_WORDS),
    time: hasAny(q, TIME_WORDS),
    active: hasAny(q, ACTIVE_WORDS),
    trophy: hasAny(q, TROPHY_WORDS),
    fur: hasAny(q, FUR_WORDS),
    greatOne: hasAny(q, GREAT_ONE_WORDS),
    greatOneWhere:
      hasAny(q, GREAT_ONE_WORDS) &&
      explicitAnimalMention &&
      (hasAny(q, WHERE_WORDS) || hasAny(q, TIME_WORDS) || /\b(wo|wann)\b/.test(q)),
    compare: hasAny(q, COMPARE_WORDS),
    best: hasAny(q, BEST_WORDS),
    combat: hasAny(q, COMBAT_WORDS),
  };

  const animal = animalMatches.length === 1 ? animalMatches[0] : null;
  const multipleAnimals = animalMatches.length > 1;
  const reserve = reserveMatches.length === 1 ? reserveMatches[0] : null;

  // Vergleich: zwei Waffen oder Tiere
  if (flags.compare) {
    if (weaponMatches.length >= 2) return compareWeapons(weaponMatches);
    if (animalMatches.length >= 2) return compareAnimals(animalMatches, ctx.weightUnit);
    if (weaponMatches.length === 1 && animalMatches.length >= 1) {
      return {
        text: `**${weaponMatches[0].name}** (${formatClassRange(weaponMatches[0])}, ${weaponMatches[0].ammo}) passt zu **${animalLabel(animalMatches[0])}** (Klasse ${animalMatches[0].ammoClass}), wenn die Klasse im Waffenbereich liegt – ${weaponMatches[0].note}`,
        items: [weaponItem(weaponMatches[0])],
        links: [{ label: "Waffen & Munition öffnen", href: "/waffen" }],
      };
    }
    return {
      text: "Nenne mir zwei Waffen oder Tiere, z. B. „Vergleich Ranger .243 und ZARZA-10 .308“ oder „Rothirsch gegen Elch“.",
      suggestions: ["Vergleich Ranger .243 und ZARZA-10 .308", "Rothirsch gegen Elch", "Welche Waffe für Klasse 6?"],
    };
  }

  // „Beste Waffe für …“
  if (flags.best && flags.weapon) {
    if (animal) return bestForAnimal(animal);
    if (multipleAnimals) return weaponForAnimals(animalMatches, original);
    if (cls) return weaponsForClass(cls);
  }

  // Waffen-Fragen mit mehreren Tieren („für Rothirsch und Elch“)
  if (flags.weapon && multipleAnimals && !flags.greatOne) {
    // Nur wenn wirklich Tiere gemeint sind – „für Hirsch“ o. ä. bleibt mehrdeutig.
    const explicit = animalMatches.filter((a) => {
      const terms = [a.nameDe, a.name, ...(ANIMAL_ALIASES[a.id] ?? [])].map(norm);
      return terms.some((term) => hasTerm(q, term));
    });
    if (explicit.length >= 2 && explicit.length <= 4) {
      return weaponForAnimals(explicit, original);
    }
    if (!reserve) {
      return disambiguateAnimals(animalMatches, { weapon: true });
    }
  }

  // Great-One-Vorkommen („Wo kommt der Great One Rothirsch vor?“)
  if (flags.greatOneWhere) {
    if (animal) return animalGreatOneAnswer(animal, queryTime);
    if (multipleAnimals) {
      const inReserve = reserve ? animalMatches.filter((a) => a.reserves.includes(reserve.id)) : animalMatches;
      if (inReserve.length === 1) return animalGreatOneAnswer(inReserve[0], queryTime);
      return disambiguateAnimals(inReserve.length ? inReserve : animalMatches, { weapon: false, where: true, time: false, trophy: false, fur: false, greatOne: true });
    }
    if (reserve) return reserveGreatOnesAnswer(reserve, queryTime);
  }

  // Great-One-Übersicht (ohne konkrete Art)
  if (flags.greatOne && !animal && !multipleAnimals) {
    if (reserve) return reserveGreatOnesAnswer(reserve, queryTime);
    if (reserveMatches.length > 1) return reservesListAnswer(reserveMatches);
    return greatOnesAnswer(queryTime);
  }

  // Waffen-Fragen
  if (flags.weapon) {
    if (animal) return weaponForAnimal(animal);
    if (multipleAnimals) return disambiguateAnimals(animalMatches, { weapon: true });
    if (cls) return weaponsForClass(cls);
    if (weaponMatches.length === 1) return weaponInfo(weaponMatches[0]);
    if (reserve) return weaponsForReserve(reserve);
    if (reserveMatches.length > 1) return reservesListAnswer(reserveMatches);
    if (tokenize(q).length > 0) return fallbackAnswer(original);
    return weaponOverview();
  }

  // Vergleich ohne „Vergleich“-Wort („Rothirsch gegen Elch“ steht oben; hier Fallback)
  if (multipleAnimals && /\b(gegen|vs|und)\b/.test(q) && /\b(und|gegen|vs)\b.*\b/.test(q) && animalMatches.length >= 2) {
    // nur wenn tatsächlich zwei eigenständige Tiere genannt wurden und keine andere Absicht dominiert
    if (!flags.where && !flags.time && !flags.trophy && !flags.fur) return compareAnimals(animalMatches, ctx.weightUnit);
  }

  // Tierbezogene Fragen
  if (multipleAnimals) {
    return disambiguateAnimals(animalMatches, {
      weapon: false,
      where: flags.where,
      time: flags.time || flags.active,
      trophy: flags.trophy,
      fur: flags.fur,
      greatOne: flags.greatOne,
    });
  }

  if (animal) {
    if (flags.fur) return animalFursAnswer(animal);
    if (flags.trophy) return animalTrophyAnswer(animal, ctx.weightUnit);
    if (flags.greatOne) return animalGreatOneAnswer(animal, queryTime);
    if (flags.time || flags.active) {
      const wantsCurrent = flags.active || /\b(jetzt|gerade|aktuell)\b/.test(original.toLowerCase()) || /\bum\s+\d/.test(original.toLowerCase());
      return animalTimeAnswer(animal, reserve, queryTime, wantsCurrent ? "current" : "windows");
    }
    if (flags.where) return animalReservesAnswer(animal);
    return animalProfile(animal, ctx);
  }

  // Klassen-Fragen (ohne Waffen-/Tierbezug)
  if (cls && !flags.where && !flags.active) {
    if (weaponMatches.length === 1) return weaponInfo(weaponMatches[0]);
    return classAnswer(cls);
  }

  // Aktivität ohne Tier
  if (flags.active) {
    if (reserve) return reserveActiveAnswer(reserve, queryTime);
    if (reserveMatches.length > 1) return reserveMissingActivityAnswer();
    return reserveMissingActivityAnswer();
  }

  // Waffe direkt genannt (z. B. „Ranger .243“)
  if (weaponMatches.length === 1 && !reserve) return weaponInfo(weaponMatches[0]);

  // Reservats-Fragen
  if (reserve) {
    const detailed = hasAny(q, ["welche tiere","welche arten","tierliste","was gibt es","was lebt","tierwelt","alle tiere","tiere in"]);
    return reserveAnswer(reserve, detailed, ctx.time);
  }
  if (reserveMatches.length > 1) return reservesListAnswer(reserveMatches);

  // „Welche Tiere leben in X?“ ohne expliziten Reservats-Treffer (z. B. Fuzzy)
  if (q.includes("tiere leben") || q.includes("tiere gibt")) {
    const tokenMatches = findReserves(q);
    if (tokenMatches.length === 1) return reserveAnswer(tokenMatches[0], true, ctx.time);
    if (tokenMatches.length > 1) return reservesListAnswer(tokenMatches);
  }

  // Reine Zeitfrage ohne Tier/Reservat
  if (flags.time) {
    return {
      text: "Für welche Tierart oder welches Reservat möchtest du die Zeiten wissen? Beispiele: „Wann trinkt Rothirsch?“ oder „Was ist jetzt in Hirschfelden aktiv?“",
      suggestions: [
        "Wann trinkt Rothirsch?",
        "Wann frisst Wildschwein?",
        "Was ist jetzt in Hirschfelden aktiv?",
      ],
    };
  }

  // Trophäen- / Fellfrage ohne Tier
  if (flags.trophy) {
    return {
      text: "Welche Tierart meinst du? Frag z. B. „Welche Trophäenwerte hat Rothirsch?“ oder „Welche Trophäenwerte hat Elch?“",
      suggestions: ["Welche Trophäenwerte hat Rothirsch?", "Welche Trophäenwerte hat Damhirsch?", "Welche Trophäenwerte hat Elch?"],
    };
  }
  if (flags.fur) {
    return {
      text: "Welche Tierart meinst du? Frag z. B. „Welche Felle hat Rothirsch?“ oder „Welche seltenen Felle hat Schwarzbär?“",
      suggestions: ["Welche Felle hat Rothirsch?", "Welche seltenen Felle hat Schwarzbär?", "Welche Felle hat Wildschwein?"],
    };
  }

  // Kampf-/Waffen-Info ohne Tier
  if (flags.combat && weaponMatches.length === 1) return weaponInfo(weaponMatches[0]);

  // Vielleicht nur ein Klassenwort ohne Tier/Waffe
  if (cls) return classAnswer(cls);

  return fallbackAnswer(original);
}
