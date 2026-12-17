import type { Reserve } from "../types";
import { RESERVE_ANIMAL_IDS } from "./animals";

/**
 * Alle 20 Reservate (2 Basis + 18 DLC).
 * Karten: public/maps/<id>.webp (generiert von scripts/fetch-images.mjs).
 * Eigene Karte: <id>.jpg ablegen und hier `mapFile: "<id>.jpg"` setzen.
 */
const base = [
  {
    id: "hirschfelden",
    name: "Hirschfelden",
    nameDe: "Hirschfelden Jagdschutzgebiet",
    country: "Deutschland",
    region: "Mitteleuropa",
    biomes: ["Buchenwald", "Fichtenwald", "Ackerland", "Hügel"],
    description:
      "Rollende Hügel, weite Felder und tiefe Buchenwälder: Hirschfelden ist die klassische europäische Kulturlandschaft. Im Osten dominieren offene Flächen und Niederwild, im Westen steigen bewaldete Hänge zu anspruchsvollen Bergrevieren an.",
    release: "2017",
    kind: "base",
    tips: [
      "Klasse 1 für Fasan und Kanadagans, Klasse 6 für Rotwild und Klasse 9 für Wisent einplanen.",
      "Rehe und Damwild wechseln gern entlang der Feldkanten – morgens und abends ansitzen.",
      "Der Wisent im westlichen Bergland verlangt saubere Schüsse mit Klasse 9 und viel Geduld.",
    ],
  },
  {
    id: "layton",
    name: "Layton Lake District",
    nameDe: "Layton-Lake-Distrikt",
    country: "USA",
    region: "Pazifischer Nordwesten",
    biomes: ["Nadelwald", "Marsch", "Seen", "Bergrücken"],
    description:
      "Urwald aus Fichte, Lärche und Pappel, dazwischen Seen, Sümpfe und felsige Hänge. Layton ist das Einsteigerrevier Nordamerikas – und mit Elch, Schwarzbär und Roosevelt-Wapiti bis heute eines der vielseitigsten.",
    release: "2017",
    kind: "base",
    tips: [
      "Elche und Schwarzbären in der Dämmerung ansprechen, Wapiti-Rufe morgens entlang der Waldkanten.",
      "Klasse 8 für Elch und Grizzly deckt die schwersten Ziele, Klasse 1 bleibt für Wasservögel.",
      "Entlang der Seeufer findest du die dichtesten Trinkzonen für Weißwedel- und Schwarzwedelhirsche.",
    ],
  },
  {
    id: "medved",
    name: "Medved-Taiga",
    nameDe: "Medved-Taiga-Nationalpark",
    country: "Russland",
    region: "Sibirien",
    biomes: ["Taiga", "Tundra", "Permafrost", "Flussläufe"],
    description:
      "Eisige Täler, sibirische Taiga und unzuverlässiges Wetter. Medved-Taiga ist ein Revier für geduldige Jäger: weite Wege, spärliche Sicht und große, dickfellige Ziele.",
    release: "2017",
    kind: "dlc",
    tips: [
      "Braunbär und Elch sind die Königsklasse – Klasse 7 bis 8, am besten mit schwerem Kaliber.",
      "Sibirisches Moschustier und Luchs sind scheu; früh am Morgen an Waldrändern ansetzen.",
      "Rentiere ziehen in Gruppen – ein Aufklärungspunkt genügt, um die Herde zu verfolgen.",
    ],
  },
  {
    id: "vurhonga",
    name: "Vurhonga Savanna",
    nameDe: "Vurhonga-Savanne",
    country: "Südliches Afrika",
    region: "Savanne",
    biomes: ["Savanne", "Mopane-Wald", "Fieberraum", "Sumpf"],
    description:
      "Offene Graslandschaften, Fieberbaumwälder und Sümpfe. Vurhonga ist die afrikanische Steppe des Spiels: Büffel, Löwe und Gemsbok verlangen Distanz, gutes Glas und starke Munition.",
    release: "2018",
    kind: "dlc",
    tips: [
      "Klasse 9 ist Pflicht für Kapbüffel und Löwen – immer zwei saubere Schüsse reserveieren.",
      "Gemsbok und Streifengnu stehen offen; nach dem ersten Schuss sofort mit dem Glas nachfassen.",
      "Springbock und Buschhase sind Klasse 1 bis 3 – ideal, um zwischendurch Munition zu sparen.",
    ],
  },
  {
    id: "parque",
    name: "Parque Fernando",
    nameDe: "Parque-Fernando-Reservat",
    country: "Argentinien / Chile",
    region: "Patagonien",
    biomes: ["Steppe", "Südbuchenwald", "Feuchtgebiet", "Hochland"],
    description:
      "Wo die patagonische Steppe auf südliche Buchenwälder trifft, wurden Tiere aus aller Welt angesiedelt. Parque Fernando kombiniert offene Hochflächen mit dichten Wäldern und einem weiten Feuchtgebiet.",
    release: "2018",
    kind: "dlc",
    tips: [
      "Pumas jagen im Hochland – leise und mit Gegenwind arbeiten, sonst bist du selbst das Ziel.",
      "Wasserbüffel im Sumpf nur mit Klasse 9 und Fluchtlinie zum Ufer planen.",
      "Rotwild, Axishirsch und Maultierhirsch teilen sich die offenen Hänge – ein guter Aussichtspunkt lohnt.",
    ],
  },
  {
    id: "yukon",
    name: "Yukon Valley",
    nameDe: "Yukon-Tal",
    country: "Kanada",
    region: "Yukon",
    biomes: ["Borealer Wald", "Tundra", "Flüsse", "Gebirge"],
    description:
      "Flüsse, boreale Wälder und schneebedeckte Grate. Das Yukon-Tal ist mit seinen riesigen Distanzen ein Revier für Weitwanderer – und Heimat von Grizzly, Elch und Präriebison.",
    release: "2019",
    kind: "dlc",
    tips: [
      "Grizzly und Elch mit Klasse 8, Präriebison mit Klasse 9 – ein Päckchen für alles ist zu leicht.",
      "Offene Tundra heißt lange Sicht: Windrichtung wichtiger als Tarnung.",
      "Grant-Karibu und Grauwolf nutzen dieselben offenen Flächen – geduldig am Rand abwarten.",
    ],
  },
  {
    id: "cuatro",
    name: "Cuatro Colinas",
    nameDe: "Cuatro-Colinas-Jagdreservat",
    country: "Spanien",
    region: "Kastilien",
    biomes: ["Korkeichenwald", "Macchie", "Felsen", "Weinberge"],
    description:
      "Vier Hügel, Korkeichen und trockene Macchie: Cuatro Colinas ist das Revier der Iberischen Steinböcke. Vier Steinbockarten, Mufflon und Iberischer Wolf machen es zum Sammlerparadies.",
    release: "2019",
    kind: "dlc",
    tips: [
      "Die vier Steinbockarten unterscheiden sich in Klasse und Lebensraum – Reservatkarte vorher prüfen.",
      "Der Iberische Wolf ist Klasse 7 und sehr aufmerksam; ohne Windkontrolle kaum zu bekommen.",
      "Ringfasan und Feldhase sind Klasse 1 – perfekt für ruhige Ansitze zwischen den Bergen.",
    ],
  },
  {
    id: "silverridge",
    name: "Silver Ridge Peaks",
    nameDe: "Silver-Ridge-Peaks",
    country: "USA",
    region: "Colorado, Rocky Mountains",
    biomes: ["Alpin", "Prärie", "Espenwald", "Gletschersee"],
    description:
      "Hochgebirge, Espenwälder und weite Prärieflächen. Silver Ridge Peaks ist das klassische Nordamerika-Revier: Pronghorn in der Ebene, Dickhornschaf und Schneeziege am Grat, Elch im Wald.",
    release: "2020",
    kind: "dlc",
    tips: [
      "Für das Hochgebirge unbedingt Klasse 5 für Dickhornschaf und Schneeziege mitnehmen.",
      "Pronghorn ist extrem scheu – mit hoher Deckung und weitem Glas anpirschen.",
      "Berglöwen jagen gern in der Dämmerung an Felskanten; ein Bogen ist oft leiser als das Gewehr.",
    ],
  },
  {
    id: "teawaroa",
    name: "Te Awaroa",
    nameDe: "Te-Awaroa-Nationalpark",
    country: "Neuseeland",
    region: "Südinsel",
    biomes: ["Regenwald", "Alpin", "Küste", "Farmland"],
    description:
      "Neuseeländische Fjorde, Regenwald und Hochgebirge. Te Awaroa ist kompakt, aber vielseitig: Sikahirsche und Damwild im Busch, Tahr und Gämse an den steilen Hängen.",
    release: "2020",
    kind: "dlc",
    tips: [
      "Tahr und Gämse leben in steilem Gelände – Schussabstand und Kugelfang doppelt prüfen.",
      "Sikahirsche antworten auf Rufe; morgens entlang der Waldlichtungen ansetzen.",
      "Verwilderte Ziegen und Schwarzwild sind ideal, um Klasse 3 bis 5 zu trainieren.",
    ],
  },
  {
    id: "rancho",
    name: "Rancho del Arroyo",
    nameDe: "Rancho del Arroyo",
    country: "Mexiko",
    region: "Sonora-Wüste",
    biomes: ["Halbwüste", "Canyon", "Flussufer", "Trockenwald"],
    description:
      "Sonnenverbrannte Canyons, trockene Flussbetten und dornige Hügel. Rancho del Arroyo ist das Wüstenrevier: Gabelbock, Wüsten-Dickhornschaf und Weißwedelhirsch teilen sich spärliche Wasserstellen.",
    release: "2021",
    kind: "dlc",
    tips: [
      "Wasserstellen sind hier der Schlüssel – Trinkzeiten der Art gezielt im Reiter prüfen.",
      "Wüsten-Dickhornschaf steht in unübersichtlichen Felsen; nach dem Schuss nicht sofort nachrücken.",
      "Kojote und Mexikanischer Rotluchs sind Klasse 2 und reagieren stark auf Lockmittel.",
    ],
  },
  {
    id: "mississippi",
    name: "Mississippi Acres",
    nameDe: "Mississippi-Acres-Schutzgebiet",
    country: "USA",
    region: "Mississippi",
    biomes: ["Sumpf", "Kiefernwald", "Baumwollfelder", "Fluss"],
    description:
      "Sumpf, Zypressen und endlose Baumwollfelder. Mississippi Acres ist ein Revier für nahe Begegnungen – und das einzige mit dem Mississippi-Alligator als Klasse-6-Ziel.",
    release: "2021",
    kind: "dlc",
    tips: [
      "Alligatoren sonnen sich an den Ufern – Schüsse auf Kopf oder Nacken vermeiden die Jagd im Wasser.",
      "Wildschwein und Schwarzbär sind Klasse 5 bis 7; Klasse 7 deckt beide ab.",
      "Virginiawachtel und Truthahn lassen sich morgens gut mit dem Ruf locken.",
    ],
  },
  {
    id: "revontuli",
    name: "Revontuli Coast",
    nameDe: "Revontuli-Küste",
    country: "Finnland",
    region: "Skandinavien",
    biomes: ["Nadelwald", "Moor", "Schären", "Tundra"],
    description:
      "Finnische Seenplatten, Moore und Schäreninseln. Revontuli ist das Wasservogel- und Niederwildparadies: 19 Arten, davon die meisten Klasse 1 – und mit Elch und Braunbär auch schweres Wild.",
    release: "2022",
    kind: "dlc",
    tips: [
      "Lockrufe und Decoys sind hier wichtiger als Kaliber – Enten und Gänse kommen angeflogen.",
      "Braunbär und Elch brauchen Klasse 7 bis 8; der Rest des Reviers spielt sich in Klasse 1 bis 4 ab.",
      "Moore in der Dämmerung sind die beste Chance auf Birk- und Auerhuhn.",
    ],
  },
  {
    id: "newengland",
    name: "New England Mountains",
    nameDe: "New-England-Berge",
    country: "USA",
    region: "Neuengland",
    biomes: ["Laubwald", "Nadelwald", "See", "Bergkamm"],
    description:
      "Herbstlicher Mischwald, kleine Seen und neblige Bergkämme. New England ist ein kompaktes Revier mit hoher Dichte – ideal für Rotluchs, Fuchs und Weißwedelhirsch.",
    release: "2022",
    kind: "dlc",
    tips: [
      "Klasse 2 deckt Fuchs, Kojote, Waschbär und Rotluchs ab – eine Waffe für die halbe Karte.",
      "Weißwedelhirsch und Schwarzbär in der Abenddämmerung an Waldlichtungen.",
      "Enten und Truthähne morgens an den Seen; Klasse 1 nicht vergessen.",
    ],
  },
  {
    id: "emerald",
    name: "Emerald Coast",
    nameDe: "Smaragdküste",
    country: "Australien",
    region: "Queensland",
    biomes: ["Eukalyptuswald", "Regenwald", "Küste", "Feuchtgebiet"],
    description:
      "Eukalyptus, Regenwald und tropische Küste. Emerald Coast ist das australische Revier mit Känguru, Sambar und Leistenkrokodil – und mit drei Great Ones eine der besten Sammlermaps.",
    release: "2023",
    kind: "dlc",
    tips: [
      "Leistenkrokodile nie aus dem Wasser beschießen – an Land warten, Klasse 8 einplanen.",
      "Sambar und Rothirsch im dichten Wald mit Klasse 6 bis 7 und viel Geduld.",
      "Kängurus sind neugierig, aber schnell – Distanz halten und ruhig ansprechen.",
    ],
  },
  {
    id: "sundarpatan",
    name: "Sundarpatan",
    nameDe: "Sundarpatan",
    country: "Nepal",
    region: "Himalaya",
    biomes: ["Dschungel", "Hochgebirge", "Flusstal", "Almweide"],
    description:
      "Vom feuchten Dschungel bis zu eisigen Höhen: Sundarpatan ist ein Höhenrevier mit Bengal-Tiger, Schneeleopard und Wildyak. Acht Arten gibt es nur hier.",
    release: "2024",
    kind: "dlc",
    tips: [
      "Bengal-Tiger und Wildyak verlangen Klasse 9 – immer mit Kugelfang und Rückzugsweg jagen.",
      "Der Tahr ist die einzige Great-One-Art der Karte; Felskämme in der Dämmerung absuchen.",
      "Schneeleopard und Blauschaf leben oberhalb der Baumgrenze – warme Kleidung und Ausdauer mitbringen.",
    ],
  },
  {
    id: "salzwiesen",
    name: "Salzwiesen Park",
    nameDe: "Salzwiesen-Park",
    country: "Deutschland",
    region: "Schleswig-Holstein",
    biomes: ["Salzwiese", "Watt", "Teich", "Weide"],
    description:
      "Das kleinste Revier des Spiels – und ein Paradies für Niederwild. Salzwiesen Park besteht fast ausschließlich aus Klasse 1 und 2: Enten, Gänse, Fasane, Kaninchen und Füchse.",
    release: "2024",
    kind: "dlc",
    tips: [
      "Nur Klasse 1 und 2 nötig – eine Flinte und ein Kleinkaliber reichen für die ganze Karte.",
      "Fuchs und Marderhund sind die einzigen Klasse-2-Räuber; Ansitz an den Wiesenkanten.",
      "Morgen- und Abendflug der Enten abpassen, dann ist der Park am lebendigsten.",
    ],
  },
  {
    id: "askiy",
    name: "Askiy Ridge",
    nameDe: "Askiy-Ridge-Schutzgebiet",
    aliases: ["Alberta Hunting Preserve", "Alberta Preserve", "Alberta"],
    country: "Kanada",
    region: "Alberta",
    biomes: ["Borealer Wald", "See", "Prärie", "Felsenhügel"],
    description:
      "Borealer Wald, weite Feuchtgebiete und felsige Rücken im winterlichen Alberta. Askiy Ridge (DLC: Alberta Hunting Preserve) ist mit 19 Arten und sechs Great Ones eine der vollständigsten Karten – vom Wasservogel bis zum Waldbison.",
    release: "2025",
    kind: "dlc",
    tips: [
      "Sieben Klasse-1-Arten an den Seen – Lockrufe und Decoys sparen viel Zeit.",
      "Waldbison ist Klasse 9 und der schwerste Brocken; Manitoban-Wapiti und Elch folgen dicht dahinter.",
      "Weißwedelhirsch, Maultierhirsch und Präriegrouse teilen die offenen Flächen – ein Hochstand lohnt.",
    ],
  },
  {
    id: "torr",
    name: "Tòrr nan Sithean",
    nameDe: "Tòrr nan Sithean",
    country: "Schottland",
    region: "Highlands",
    biomes: ["Moor", "Küste", "Kiefernwald", "Granit"],
    description:
      "Schottische Highlands mit Mooren, Lochs und kahlen Granitkämmen. Das Revier ist wildreich und voller Great Ones – sechs Arten können hier als Fabled erscheinen.",
    release: "2025",
    kind: "dlc",
    tips: [
      "Sechs Great-One-Arten: Fasan, Rotfuchs, Reh, Rothirsch, Damhirsch und Wildschwein.",
      "Moorhühner und Waldschnepfe sind Klasse 1; mit dem Hund oder gezielt am Boden suchen.",
      "Rotwild in der Brunft akustisch orten und gegen den Wind anpirschen.",
    ],
  },
  {
    id: "intisuyu",
    name: "Intisuyu",
    nameDe: "Intisuyu",
    country: "Peru",
    region: "Anden",
    biomes: ["Wolkenwald", "Andenhochland", "Regenwald", "Fluss"],
    description:
      "Die unteren Anden Perus: Nebelwald, Hochland und tropische Flussufer. Intisuyu bringt zehn neue Arten – von Vikunja und Taruca bis Jaguar und Schwarzem Kaiman.",
    release: "2026",
    kind: "dlc",
    tips: [
      "Jaguar (Klasse 6) und Schwarzer Kaiman (Klasse 7) sind die Topziele – Klasse 7 deckt beide.",
      "Vikunja und Taruca im offenen Hochland; gegen den Wind und mit weitem Glas.",
      "Wasserschwein und Puma teilen die Uferzonen – auf Geräusche achten.",
    ],
  },
  {
    id: "goodnight",
    name: "Goodnight Ranch",
    nameDe: "Goodnight Ranch",
    country: "USA",
    region: "Texas",
    biomes: ["Prärie", "Eichenhain", "Canyon", "Weide"],
    description:
      "Weite texanische Prärie, Eichenhaine und trockene Canyons. Goodnight Ranch ist ein Exoten-Revier: Axishirsch, Nilgai, Barasingha und Säbelantilope neben Weißwedelhirsch und Präriebison.",
    release: "2026",
    kind: "dlc",
    tips: [
      "Säbelantilope ist die einzige Great-One-Art der Karte – offene Prärie und viel Geduld.",
      "Nilgai und Barasingha sind Klasse 6, Präriebison Klasse 9.",
      "An den Wasserstellen treffen sich Exoten und heimisches Wild – ideal für den Tracker.",
    ],
  },
] satisfies Omit<Reserve, "animalIds">[];

export const RESERVES: Reserve[] = base.map((r) => ({
  ...r,
  animalIds: RESERVE_ANIMAL_IDS[r.id] ?? [],
  mapFile: `${r.id}.webp`,
}));

export const RESERVES_BY_ID: Record<string, Reserve> = Object.fromEntries(RESERVES.map((r) => [r.id, r]));
