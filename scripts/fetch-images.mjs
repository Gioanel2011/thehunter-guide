/**
 * Lädt Tierbilder und Reservatskarten aus dem Community-Wiki herunter.
 * Aufruf:
 *   node scripts/fetch-images.mjs --dry     (nur Plan anzeigen)
 *   node scripts/fetch-images.mjs           (Bilder laden und src/data/media.ts schreiben)
 */
import fs from "node:fs/promises";
import path from "node:path";

const API = "https://thehuntercotw.fandom.com/api.php";
const UA = "TheHunterGuide/1.0 (personal, offline reference guide)";
const ROOT = process.cwd();
const DRY = process.argv.includes("--dry");

const RESERVES = [
  ["hirschfelden", "Hirschfelden", "HirschfeldenHuntingReserve_Map.jpg"],
  ["layton", "Layton Lake District", "LaytonLakeDistrict_Map.jpg"],
  ["medved", "Medved-Taiga", "MedvedTaigaNationalPark_Map.jpg"],
  ["vurhonga", "Vurhonga Savanna", "VurhongaSavanna_Map.jpg"],
  ["parque", "Parque Fernando", "ParqueFernando_Map.jpg"],
  ["yukon", "Yukon Valley", "YukonValleyNatureReserve_Map.jpg"],
  ["cuatro", "Cuatro Colinas", "CuatroColinasGameReserve_Map.jpg"],
  ["silverridge", "Silver Ridge Peaks", "SilverRidgePeaks_Map.jpg"],
  ["teawaroa", "Te Awaroa", "TeAwaroaNationalPark_Map.jpg"],
  ["rancho", "Rancho del Arroyo", "RanchoDelArroyo_Map.jpg"],
  ["mississippi", "Mississippi Acres", "MississippiAcresPreserve_Map.jpg"],
  ["revontuli", "Revontuli Coast", "RevontuliCoast_Map.jpg"],
  ["newengland", "New England Mountains", "NewEnglandMountains_Map.jpg"],
  ["emerald", "Emerald Coast", "EmeraldCoast_Map.jpg"],
  ["sundarpatan", "Sundarpatan", "Sundarpatan_Map.jpg"],
  ["salzwiesen", "Salzwiesen Park", "Salzwiesen_Park_Map.png"],
  ["askiy", "Askiy Ridge", "Askiy_Ridge_Map.jpg"],
];

/** Seiten ohne Infobox-Bild: passende Datei aus dem Wiki verwenden. */
const WEAPON_FILE_OVERRIDES = {
  "Gopi 10G Grand": "Gopi10GGrand.png",
};

async function api(params) {
  const u = new URL(API);
  u.search = new URLSearchParams({ format: "json", formatversion: "2", ...params });
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(u, { headers: { "User-Agent": UA } });
    if (res.ok) return res.json();
    await sleep(700 * (attempt + 1));
  }
  throw new Error(`API-Fehler: ${u}`);
}

async function imageInfo(files, width) {
  const out = {};
  for (let i = 0; i < files.length; i += 40) {
    const chunk = files.slice(i, i + 40);
    const data = await api({
      action: "query",
      titles: chunk.map((f) => `File:${f}`).join("|"),
      prop: "imageinfo",
      iiprop: "url|size|mime",
      iiurlwidth: String(width),
    });
    for (const page of data.query?.pages || []) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      out[page.title.replace(/^File:/, "").replace(/ /g, "_")] = info;
    }
  }
  return out;
}

async function readAnimals() {
  const src = await fs.readFile(path.join(ROOT, "src/data/animals.ts"), "utf8");
  return src
    .split(/\r?\n/)
    .filter((l) => l.trim().startsWith('{"id"'))
    .map((l) => JSON.parse(l.trim().replace(/,$/, "")));
}

async function readWeapons() {
  const src = await fs.readFile(path.join(ROOT, "src/data/weapons.ts"), "utf8");
  return [...src.matchAll(/id: "([^"]+)",\s*\n\s*name: "([^"]+)"/g)].map((m) => ({
    id: m[1],
    name: m[2],
  }));
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function download(url, dest) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": UA,
      Accept: "image/avif,image/webp,image/*,*/*;q=0.8",
      Referer: "https://thehuntercotw.fandom.com/",
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} für ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.writeFile(dest, buf);
  return buf.length;
}

const animals = await readAnimals();
console.log(`Tiere: ${animals.length}`);

const animalThumbs = {};
for (let i = 0; i < animals.length; i += 40) {
  const chunk = animals.slice(i, i + 40);
  const data = await api({
    action: "query",
    titles: chunk.map((a) => a.name).join("|"),
    prop: "pageimages",
    piprop: "thumbnail",
    pithumbsize: "800",
    redirects: "1",
  });
  for (const page of data.query?.pages || []) {
    const thumb = page.thumbnail;
    if (thumb?.source) animalThumbs[page.title] = thumb;
  }
  await sleep(200);
}

const missingAnimals = animals.filter((a) => !animalThumbs[a.name]);
console.log(`Tierbilder gefunden: ${animals.length - missingAnimals.length}/${animals.length}`);
if (missingAnimals.length) console.log("  fehlen:", missingAnimals.map((a) => a.name).join(", "));

const weapons = await readWeapons();
console.log(`Waffen: ${weapons.length}`);

const weaponThumbs = {};
{
  const data = await api({
    action: "query",
    titles: weapons.map((w) => w.name).join("|"),
    prop: "pageimages",
    piprop: "thumbnail",
    pithumbsize: "640",
    redirects: "1",
  });
  for (const page of data.query?.pages || []) {
    if (page.thumbnail?.source) weaponThumbs[page.title] = page.thumbnail;
  }
  // Weiterleitungen (z. B. Vasquez → Vásquez) auf den Originaltitel abbilden
  for (const entry of [...(data.query?.normalized || []), ...(data.query?.redirects || [])]) {
    const thumb = weaponThumbs[entry.to];
    if (thumb) weaponThumbs[entry.from] = thumb;
  }
  const overrideFiles = Object.values(WEAPON_FILE_OVERRIDES);
  if (overrideFiles.length) {
    const info = await imageInfo(overrideFiles, 640);
    for (const [title, file] of Object.entries(WEAPON_FILE_OVERRIDES)) {
      const fi = info[file];
      if (fi) weaponThumbs[title] = { source: fi.thumburl || fi.url };
    }
  }
}
const missingWeapons = weapons.filter((w) => !weaponThumbs[w.name]);
console.log(`Waffenbilder gefunden: ${weapons.length - missingWeapons.length}/${weapons.length}`);
if (missingWeapons.length) console.log("  fehlen:", missingWeapons.map((w) => w.name).join(", "));

const mapFiles = RESERVES.map(([, , file]) => file);
const mapInfo = await imageInfo(mapFiles, 1600);
const missingMaps = mapFiles.filter((f) => !mapInfo[f]);
if (missingMaps.length) console.log("Karten fehlen:", missingMaps.join(", "));
for (const [id, , file] of RESERVES) {
  const info = mapInfo[file];
  console.log(`  ${id.padEnd(12)} ${info ? `${info.width}x${info.height} ${(info.thumbwidth || info.width)}px` : "FEHLT"}`);
}

if (DRY) {
  console.log("\nDry-Run: nichts heruntergeladen.");
  process.exit(0);
}

let count = 0;
let total = 0;
const FORCE = process.argv.includes("--force");
for (const animal of animals) {
  const thumb = animalThumbs[animal.name];
  if (!thumb) continue;
  const dest = path.join(ROOT, "public/animals", `${animal.id}.webp`);
  const existing = await fs.stat(dest).catch(() => null);
  total += existing && !FORCE ? existing.size : await download(thumb.source, dest);
  count++;
  if (count % 20 === 0) console.log(`  ${count} Tierbilder …`);
}
console.log(`Tierbilder: ${count} (${(total / 1048576).toFixed(1)} MB)`);

let weaponCount = 0;
let weaponBytes = 0;
for (const weapon of weapons) {
  const thumb = weaponThumbs[weapon.name];
  if (!thumb) continue;
  const dest = path.join(ROOT, "public/weapons", `${weapon.id}.webp`);
  const existing = await fs.stat(dest).catch(() => null);
  weaponBytes += existing && !FORCE ? existing.size : await download(thumb.source, dest);
  weaponCount++;
}
console.log(`Waffenbilder: ${weaponCount} (${(weaponBytes / 1048576).toFixed(1)} MB)`);

let mapBytes = 0;
for (const [id, , file] of RESERVES) {
  const info = mapInfo[file];
  if (!info) continue;
  const dest = path.join(ROOT, "public/maps", `${id}.webp`);
  const existing = await fs.stat(dest).catch(() => null);
  mapBytes += existing && !FORCE ? existing.size : await download(info.thumburl || info.url, dest);
}
console.log(`Karten: ${RESERVES.filter(([, , f]) => mapInfo[f]).length} (${(mapBytes / 1048576).toFixed(1)} MB)`);

/** Manuelle Ergänzungen für Arten ohne Bild im Wiki (Fotos von Wikimedia Commons). */
const EXTRA_ANIMALS = ["greater-grison", "black-caiman", "ankole-watusi"];
/** Reservate ohne Wiki-Karte: Karten aus TacMaps-Kacheln (cotw.tictactical.co.uk), 1600 × 1600. */
const EXTRA_MAPS = [
  ["torr", 1600, 1600],
  ["intisuyu", 1600, 1600],
  ["goodnight", 1600, 1600],
];

const animalLines = animals
  .filter((a) => animalThumbs[a.name])
  .map((a) => `  "${a.id}": "animals/${a.id}.webp",`)
  .concat(EXTRA_ANIMALS.filter((id) => !animalThumbs[id]).map((id) => `  "${id}": "animals/${id}.webp",`))
  .join("\n");

const weaponLines = weapons
  .filter((w) => weaponThumbs[w.name])
  .map((w) => `  "${w.id}": "weapons/${w.id}.webp",`)
  .join("\n");

const reserveLines = RESERVES.filter(([, , f]) => mapInfo[f])
  .map(([id, , file]) => {
    const info = mapInfo[file];
    return `  "${id}": { src: "maps/${id}.webp", width: ${info.width}, height: ${info.height} },`;
  })
  .concat(EXTRA_MAPS.map(([id, width, height]) => `  "${id}": { src: "maps/${id}.webp", width: ${width}, height: ${height} },`))
  .join("\n");

const media = `// AUTO-GENERATED by scripts/fetch-images.mjs
// Bilder: theHunter: COTW Community-Wiki (Fandom). Rechte bei den jeweiligen Eigentümern.
export interface MapImage {
  src: string;
  width: number;
  height: number;
}

export const ANIMAL_IMAGES: Record<string, string> = {
${animalLines}
};

export const WEAPON_IMAGES: Record<string, string> = {
${weaponLines}
};

export const RESERVE_MAPS: Record<string, MapImage> = {
${reserveLines}
};
`;
await fs.writeFile(path.join(ROOT, "src/data/media.ts"), media);
console.log("src/data/media.ts geschrieben.");

const greatOneFiles = (await fs.readdir(path.join(ROOT, "public/greatones")).catch(() => []))
  .filter((f) => f.endsWith(".webp"))
  .map((f) => `./greatones/${f}`);

const mediaList = [
  ...animals.filter((a) => animalThumbs[a.name]).map((a) => `./animals/${a.id}.webp`),
  ...EXTRA_ANIMALS.filter((id) => !animalThumbs[id]).map((id) => `./animals/${id}.webp`),
  ...weapons.filter((w) => weaponThumbs[w.name]).map((w) => `./weapons/${w.id}.webp`),
  ...RESERVES.filter(([, , f]) => mapInfo[f]).map(([id]) => `./maps/${id}.webp`),
  ...EXTRA_MAPS.map(([id]) => `./maps/${id}.webp`),
  ...greatOneFiles,
];
await fs.writeFile(path.join(ROOT, "public/media-list.json"), JSON.stringify(mediaList));
console.log(`public/media-list.json geschrieben (${mediaList.length} Dateien).`);
