import { readFileSync, writeFileSync } from "node:fs";

const raw = JSON.parse(readFileSync("raw-animals.json", "utf8"));

const DE = {
  "American Alligator": "Mississippi-Alligator",
  "American Mink": "Amerikanischer Nerz",
  "Ankole-watusi": "Ankole-Watusi-Rind",
  "Antelope Jackrabbit": "Antilopen-Hase",
  "Axis Deer": "Axishirsch",
  Banteng: "Banteng",
  Barasingha: "Barasingha",
  "Beceite Ibex": "Beceite-Steinbock",
  "Bengal Tiger": "Bengaltiger",
  "Black Bear": "Schwarzbär",
  "Black Caiman": "Mohrenkaiman",
  "Black Grouse": "Birkhuhn",
  Blackbuck: "Hirschziegenantilope",
  "Blacktail Deer": "Schwarzwedelhirsch",
  "Blue Sheep": "Blauschaf",
  "Blue Wildebeest": "Streifengnu",
  Bobcat: "Rotluchs",
  "Bobwhite Quail": "Virginiawachtel",
  "Canada Goose": "Kanadagans",
  "Cape Buffalo": "Kapbüffel",
  Capybara: "Wasserschwein",
  Chamois: "Gämse",
  "Cinnamon Teal": "Zimtente",
  "Collared Peccary": "Halsbandpekari",
  "Common Raccoon": "Waschbär",
  Coyote: "Kojote",
  "Desert Bighorn Sheep": "Wüsten-Dickhornschaf",
  "Dusky Grouse": "Blaugrouse",
  "Eastern Cottontail Rabbit": "Baumwollschwanzkaninchen",
  "Eastern Gray Kangaroo": "Östliches Graues Riesenkänguru",
  "Eastern Wild Turkey": "Wildtruthuhn",
  "Eurasian Brown Bear": "Europäischer Braunbär",
  "Eurasian Lynx": "Eurasischer Luchs",
  "Eurasian Pine Marten": "Baummarder",
  "Eurasian Teal": "Krickente",
  "Eurasian Wigeon": "Pfeifente",
  "Eurasian Woodcock": "Waldschnepfe",
  "European Badger": "Dachs",
  "European Bison": "Wisent",
  "European Hare": "Feldhase",
  "European Rabbit": "Wildkaninchen",
  "Fallow Deer": "Damhirsch",
  "Feral Goat": "Verwilderte Ziege",
  "Feral Pig": "Verwildertes Hausschwein",
  "Ferruginous Duck": "Moorente",
  Gadwall: "Schnatterente",
  Gemsbok: "Spießbock",
  Goldeneye: "Schellente",
  "Grant Caribou": "Grant-Karibu",
  "Gray Fox": "Graufuchs",
  "Gray Wolf": "Grauwolf",
  "Greater Grison": "Großer Grison",
  "Gredos Ibex": "Gredos-Steinbock",
  "Green Winged Teal": "Amerikanische Krickente",
  "Greylag Goose": "Graugans",
  "Grizzly Bear": "Grizzlybär",
  "Harlequin Duck": "Kragenente",
  "Hazel Grouse": "Haselhuhn",
  "Hog Deer": "Schweinshirsch",
  "Iberian Mouflon": "Iberisches Mufflon",
  "Iberian Wolf": "Iberischer Wolf",
  Jaguar: "Jaguar",
  "Javan Rusa": "Javanischer Mähnenhirsch",
  "Lesser Kudu": "Kleiner Kudu",
  Lion: "Löwe",
  "Magpie Goose": "Spaltfußgans",
  Mallard: "Stockente",
  "Manitoban Elk": "Manitoba-Wapiti",
  "Merriam Turkey": "Merriam-Truthuhn",
  "Mexican Bobcat": "Mexikanischer Rotluchs",
  Moose: "Elch",
  "Mountain Goat": "Schneeziege",
  "Mountain Hare": "Schneehase",
  "Mountain Lion": "Puma",
  "Mountain Reindeer": "Bergrentier",
  "Mule Deer": "Maultierhirsch",
  Nilgai: "Nilgauantilope",
  "North American Beaver": "Kanadischer Biber",
  "Northern Pintail": "Spießente",
  "Northern Red Muntjac": "Nordindischer Muntjak",
  Ocelot: "Ozelot",
  "Plains Bison": "Präriebison",
  Pronghorn: "Gabelbock",
  Puma: "Puma",
  "Père David's Deer": "Davidshirsch",
  "Raccoon Dog": "Marderhund",
  "Red Deer": "Rothirsch",
  "Red Fox": "Rotfuchs",
  "Red Grouse": "Schottisches Moorschneehuhn",
  "Ring-Necked Pheasant": "Fasan",
  "Rio Grande Turkey": "Rio-Grande-Truthuhn",
  "Rock Ptarmigan": "Alpenschneehuhn",
  "Rocky Mountain Bighorn Sheep": "Rocky-Mountain-Dickhornschaf",
  "Rocky Mountain Elk": "Rocky-Mountain-Wapiti",
  "Roe Deer": "Reh",
  "Ronda Ibex": "Ronda-Steinbock",
  "Roosevelt Elk": "Roosevelt-Wapiti",
  "Saltwater Crocodile": "Leistenkrokodil",
  Sambar: "Sambarhirsch",
  "Scimitar Horned Oryx": "Säbelantilope",
  "Scrub Hare": "Buschhase",
  "Siberian Musk Deer": "Sibirisches Moschustier",
  "Side-Striped Jackal": "Schabrackenschakal",
  "Sika Deer": "Sikahirsch",
  "Snow Goose": "Schneegans",
  "Snow Leopard": "Schneeleopard",
  "South American Tapir": "Flachlandtapir",
  "Southeastern Spanish Ibex": "Südostspanischer Steinbock",
  "Spectacled Bear": "Brillenbär",
  Springbok: "Springbock",
  "Stubble Quail": "Australische Wachtel",
  Tahr: "Himalaya-Tahr",
  Taruca: "Nordandenhirsch",
  "Tibetan Fox": "Tibetfuchs",
  "Tufted Duck": "Reiherente",
  "Tundra Bean Goose": "Tundrasaatgans",
  "Vicuña": "Vikunja",
  Warthog: "Warzenschwein",
  "Water Buffalo": "Wasserbüffel",
  "Western Capercaillie": "Auerhuhn",
  "Western Mountain Coati": "Anden-Nasenbär",
  "White-tailed Jackrabbit": "Weißschwanzhase",
  "Whitetail Deer": "Weißwedelhirsch",
  "Wild Boar": "Wildschwein",
  "Wild Hog": "Wildschwein",
  "Wild Yak": "Wildyak",
  "Willow Ptarmigan": "Moorschneehuhn",
  "Wood Bison": "Waldbison",
  "Wood Duck": "Brautente",
  "Woodland Caribou": "Waldkaribu",
  "Woolly Hare": "Wollhase",
};

const RESERVE_ALIASES = {
  hirschfelden: ["hirschfelden"],
  layton: ["layton"],
  medved: ["medved", "taiga"],
  vurhonga: ["vurhonga"],
  parque: ["parque"],
  yukon: ["yukon"],
  cuatro: ["cuatro"],
  silverridge: ["silver ridge"],
  teawaroa: ["te awaroa"],
  rancho: ["rancho"],
  mississippi: ["mississippi"],
  revontuli: ["revontuli"],
  newengland: ["new england"],
  emerald: ["emerald"],
  sundarpatan: ["sundarpatan"],
  salzwiesen: ["salzwiesen"],
  askiy: ["askiy"],
  torr: ["torr", "tòrr"],
  intisuyu: ["intisuyu"],
  goodnight: ["goodnight", "good night"],
};

// 15 species with confirmed Great Ones (wiki, status end of 2026)
const GREAT_ONES = new Set([
  "Whitetail Deer",
  "Red Deer",
  "Black Bear",
  "Moose",
  "Fallow Deer",
  "Tahr",
  "Red Fox",
  "Ring-Necked Pheasant",
  "Mule Deer",
  "Gray Wolf",
  "Wild Boar",
  "Roe Deer",
  "Jaguar",
  "Taruca",
  "Scimitar Horned Oryx",
]);

/** Deutsche Bezeichnung der Tierstufe (1 = Trivial … 9 = Legendär). */
const DIFFICULTY_LABEL = [
  "",
  "Sehr leicht",
  "Sehr leicht",
  "Sehr leicht",
  "Leicht",
  "Mittel",
  "Mittel",
  "Schwer",
  "Schwer",
  "Legendär",
];

/** Manuelle Korrekturen, wo die Wiki-Seiten keine oder uneinheitliche Werte liefern. */
const WEIGHT_FIX = {
  "Green Winged Teal": 0.5,
  "Ferruginous Duck": 1.1,
  Gadwall: 1.05,
  "Dusky Grouse": 1.6,
  "Northern Pintail": 1.1,
  "Wood Duck": 0.9,
  "Snow Goose": 4,
  "Wood Bison": 1000,
  Capybara: 70,
  "Père David's Deer": 214,
  "American Alligator": 450,
};

/** Trophäen-Scores, die auf der Wiki-Seite in Gramm statt Kilogramm stehen. */
const GRAM_SPECIES = new Set([
  "Gadwall",
  "Ferruginous Duck",
  "Bobwhite Quail",
  "Green Winged Teal",
  "Northern Pintail",
  "Wood Duck",
  "Eurasian Teal",
  "Hazel Grouse",
  "Rock Ptarmigan",
  "Willow Ptarmigan",
  "Tufted Duck",
  "Goldeneye",
]);

/** Wiki-Scores mit abweichender Einheit (x0,01 = Zentikilogramm, x0,1 = 100 g, x0,001 = Gramm, lb = Pfund). */
const SCORE_SCALE = {
  "American Mink": 0.01,
  "Eurasian Pine Marten": 0.01,
  "Greater Grison": 0.01,
  "Dusky Grouse": 0.01,
  "Black Grouse": 0.01,
  "Stubble Quail": 0.001,
  "Eurasian Wigeon": 0.001,
  "Harlequin Duck": 0.1,
  "Cinnamon Teal": 0.1,
  Coyote: 0.45359237,
  "Side-Striped Jackal": 0.45359237,
};

/** Scores, deren Einheit auf der Wiki-Seite unklar/fehlerhaft ist. */
const SCORE_FIX = {
  Mallard: [1.4, 1.9, 2.1],
};

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/['’.()]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const toMinutes = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

function normalizeZones(zones) {
  if (!zones?.length) return [];
  const sorted = [...zones].sort((a, b) => toMinutes(a.from) - toMinutes(b.from));
  const merged = [];
  for (const z of sorted) {
    const last = merged[merged.length - 1];
    if (
      last &&
      last.type === z.type &&
      toMinutes(z.from) <= toMinutes(last.to === "00:00" ? "24:00" : last.to)
    ) {
      if (toMinutes(z.to === "00:00" ? "24:00" : z.to) > toMinutes(last.to === "00:00" ? "24:00" : last.to)) {
        last.to = z.to;
      }
    } else {
      merged.push({ ...z });
    }
  }
  return merged;
}

function rarityOf(name) {
  const n = name.toLowerCase();
  if (/albino|melanistic|leucistic|piebald|erythristic|pseudo|mosaic|xanthic/.test(n)) return "rare";
  if (/blonde|glacier|spirit|cinnamon|chocolate|grey|gray|silver|straw/.test(n)) return "uncommon";
  return "common";
}

function buildFurs(a) {
  const out = [];
  const seen = new Set();
  const push = (name, rarity, chance) => {
    const cleanName = name.replace(/\s+/g, " ").trim();
    if (!cleanName) return;
    const key = cleanName.toLowerCase().replace(/[\s-]+/g, " ");
    // Schon vorhanden? Dann nur fehlende Chance ergänzen.
    const existing = out.find((o) => o.name.toLowerCase().replace(/[\s-]+/g, " ") === key);
    if (existing) {
      if (existing.chance === undefined && chance !== undefined) existing.chance = chance;
      return;
    }
    seen.add(key);
    out.push({ name: cleanName, rarity, ...(chance !== undefined ? { chance } : {}) });
  };
  if (a.rarity) {
    for (const rarity of ["common", "uncommon", "rare", "veryRare"]) {
      for (const entry of a.rarity[rarity] || []) {
        const [name, pct] = entry.split("|");
        push(name, rarity, pct ? Number(pct) : undefined);
      }
    }
  }
  for (const f of a.furs) {
    if (!out.some((o) => o.name.toLowerCase() === f.toLowerCase())) {
      push(f, rarityOf(f));
    }
  }
  return out;
}

const animals = {};
const reserveAnimals = {};
for (const [rid, titles] of Object.entries(raw.rosters)) reserveAnimals[rid] = [];

for (const [title, a] of Object.entries(raw.animals)) {
  if (a.error) continue;
  const rawWeights = (a.weights || []).filter((w) => w > 0);
  const weights = rawWeights.length ? rawWeights : WEIGHT_FIX[title] ? [WEIGHT_FIX[title] * 0.6, WEIGHT_FIX[title]] : [];
  const maxWeight = weights.length >= 3 ? weights[1] : Math.max(...(weights.length ? weights : [0]));
  const rawScores = SCORE_FIX[title] || a.scores || [];
  let scores = rawScores.map((s) => {
    if (SCORE_FIX[title]) return s;
    if (GRAM_SPECIES.has(title)) return s / 1000;
    const factor = SCORE_SCALE[title];
    return factor ? +(s * factor).toFixed(4) : s;
  });
  // Einige Wiki-Gewichtstrophäen sind offensichtlich falsch skaliert (z. B. Pfund oder Kopierfehler).
  if (a.trophy === "Weight" && maxWeight > 0 && scores.length >= 3 && !scores[3]) {
    const ratio = scores[2] / maxWeight;
    if (ratio < 0.7 || ratio > 1.1) {
      scores = [maxWeight * 0.5, maxWeight * 0.75, maxWeight * 0.93].map((v) => +v.toFixed(2));
      console.warn(`weight score fallback: ${title} (${scores.join("/")})`);
    }
  }
  const id = slug(title);
  const zonesByReserve = {};
  const defaults = a.zones?.[0]?.zones ?? [];
  for (const [rid, titles] of Object.entries(raw.rosters)) {
    if (!titles.includes(title)) continue;
    const aliases = RESERVE_ALIASES[rid] || [];
    let found = null;
    for (const block of a.zones || []) {
      const label = (block.label || "").toLowerCase().replace(/\s+/g, " ");
      if (aliases.some((al) => label.includes(al))) {
        found = block.zones;
        break;
      }
    }
    zonesByReserve[rid] = normalizeZones(found || defaults);
    reserveAnimals[rid].push(id);
  }
  const ammoClass = a.class || 1;
  // Die Wiki-Schwierigkeit ist die Tierstufe im Spiel ("1,5,10" = Stufe 1–5, Great One = 10).
  const difficultyLevels = (a.difficulty || "").match(/\d+/g)?.map(Number).filter((n) => n >= 1 && n <= 9) ?? [];
  const maxLevel = difficultyLevels.length ? Math.max(...difficultyLevels) : 5;
  if (!difficultyLevels.length) console.warn(`Tierstufe fehlt, Fallback 5: ${title}`);
  const tier = DIFFICULTY_LABEL[maxLevel];
  animals[id] = {
    id,
    name: title,
    nameDe: DE[title] || title,
    ammoClass,
    difficulty: (a.difficulty || "").trim(),
    maxWeight,
    ...(weights.length >= 3 ? { greatOneWeight: weights[2] } : {}),
    maxLevel,
    levelLabel: tier,
    scores: {
      silver: scores[0] ?? 0,
      gold: scores[1] ?? scores[0] ?? 0,
      diamond: scores[2] ?? scores[1] ?? 0,
      ...(scores[3] ? { greatOne: scores[3] } : {}),
    },
    greatOne: GREAT_ONES.has(title),
    greatOneVariants: [...new Set([...(a.goVariants || []), ...(a.fabledFromList || [])])]
      .map((v) => v.replace(/^Fabled\s+/i, "").replace(/^[:\s\-–]+/, "").trim())
      .filter(Boolean),
    furs: buildFurs(a),
    zones: normalizeZones(defaults),
    zonesByReserve,
    reserves: Object.entries(raw.rosters)
      .filter(([, t]) => t.includes(title))
      .map(([rid]) => rid),
  };
}

// manual score fallbacks for species where the wiki lacks a diamond value
const missing = Object.values(animals).filter((a) => !a.scores.diamond || !a.maxWeight);

const header = `// AUTO-GENERATED by scripts/build-data.mjs — Datenquelle: theHunter: COTW Community-Wiki.
// Werte sind Community-Referenzwerte und können direkt hier oder über die App angepasst werden.
import type { Animal } from "../types";

`;

let body = `export const ANIMALS: Animal[] = [\n`;
for (const a of Object.values(animals).sort((x, y) => x.ammoClass - y.ammoClass || x.nameDe.localeCompare(y.nameDe))) {
  body += `  ${JSON.stringify(a)},\n`;
}
body += `];\n\nexport const ANIMALS_BY_ID: Record<string, Animal> = Object.fromEntries(ANIMALS.map((a) => [a.id, a]));\n\nexport const RESERVE_ANIMAL_IDS: Record<string, string[]> = ${JSON.stringify(reserveAnimals, null, 2)};\n`;

writeFileSync("src/data/animals.ts", header + body);
console.log(
  "animals:",
  Object.keys(animals).length,
  "| missing data:",
  missing.map((m) => `${m.name} (diamond ${m.scores.diamond}, weight ${m.maxWeight})`).join(", ") || "none"
);
console.log(
  "reserve counts:",
  Object.entries(reserveAnimals).map(([k, v]) => `${k}:${v.length}`).join(" ")
);
