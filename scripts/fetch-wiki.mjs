// One-off data harvester for theHunter: COTW community wiki (fandom API).
// Writes raw-animals.json which is then curated into src/data.
import { writeFileSync } from "node:fs";

const API = "https://thehuntercotw.fandom.com/api.php";

const rosters = {
  hirschfelden: ["Canada Goose","Ring-Necked Pheasant","European Rabbit","Red Fox","Roe Deer","Fallow Deer","Wild Boar","Red Deer","European Bison"],
  layton: ["Mallard","Merriam Turkey","White-tailed Jackrabbit","Coyote","Blacktail Deer","Whitetail Deer","Black Bear","Roosevelt Elk","Moose"],
  medved: ["Western Capercaillie","Siberian Musk Deer","Eurasian Lynx","Wild Boar","Gray Wolf","Mountain Reindeer","Eurasian Brown Bear","Moose"],
  vurhonga: ["Scrub Hare","Side-Striped Jackal","Springbok","Warthog","Lesser Kudu","Blue Wildebeest","Gemsbok","Cape Buffalo","Lion"],
  parque: ["Cinnamon Teal","Blackbuck","Axis Deer","Collared Peccary","Puma","Mule Deer","Red Deer","Water Buffalo"],
  yukon: ["Harlequin Duck","Canada Goose","Red Fox","Gray Wolf","Grant Caribou","Moose","Grizzly Bear","Plains Bison"],
  cuatro: ["Ring-Necked Pheasant","European Hare","Roe Deer","Ronda Ibex","Beceite Ibex","Gredos Ibex","Southeastern Spanish Ibex","Iberian Mouflon","Wild Boar","Iberian Wolf","Red Deer"],
  silverridge: ["Merriam Turkey","Pronghorn","Mountain Goat","Rocky Mountain Bighorn Sheep","Mountain Lion","Mule Deer","Black Bear","Rocky Mountain Elk","Plains Bison"],
  teawaroa: ["Merriam Turkey","Mallard","European Rabbit","Chamois","Feral Goat","Sika Deer","Fallow Deer","Tahr","Feral Pig","Red Deer"],
  rancho: ["Rio Grande Turkey","Ring-Necked Pheasant","Antelope Jackrabbit","Coyote","Mexican Bobcat","Collared Peccary","Pronghorn","Whitetail Deer","Mule Deer","Desert Bighorn Sheep"],
  mississippi: ["Bobwhite Quail","Eastern Wild Turkey","Green Winged Teal","Eastern Cottontail Rabbit","Gray Fox","Common Raccoon","Whitetail Deer","Wild Hog","American Alligator","Black Bear"],
  revontuli: ["Eurasian Wigeon","Eurasian Teal","Black Grouse","Goldeneye","Hazel Grouse","Mallard","Western Capercaillie","Tufted Duck","Rock Ptarmigan","Canada Goose","Willow Ptarmigan","Tundra Bean Goose","Mountain Hare","Greylag Goose","Raccoon Dog","Eurasian Lynx","Whitetail Deer","Eurasian Brown Bear","Moose"],
  newengland: ["Ring-Necked Pheasant","Bobwhite Quail","Eastern Wild Turkey","Goldeneye","Mallard","Green Winged Teal","Eastern Cottontail Rabbit","Red Fox","Gray Fox","Coyote","Common Raccoon","Bobcat","Whitetail Deer","Black Bear","Moose"],
  emerald: ["Magpie Goose","Stubble Quail","Red Fox","Hog Deer","Axis Deer","Feral Goat","Eastern Gray Kangaroo","Fallow Deer","Feral Pig","Javan Rusa","Red Deer","Sambar","Saltwater Crocodile","Banteng"],
  sundarpatan: ["Greylag Goose","Woolly Hare","Northern Red Muntjac","Tibetan Fox","Blackbuck","Blue Sheep","Snow Leopard","Tahr","Barasingha","Nilgai","Bengal Tiger","Water Buffalo","Wild Yak"],
  salzwiesen: ["Eurasian Teal","Eurasian Wigeon","Tundra Bean Goose","Ferruginous Duck","Greylag Goose","Gadwall","European Rabbit","Goldeneye","Ring-Necked Pheasant","Mallard","Black Grouse","Tufted Duck","Common Raccoon","Raccoon Dog","Red Fox"],
  askiy: ["Ring-Necked Pheasant","Canada Goose","Snow Goose","Dusky Grouse","Mallard","Wood Duck","Northern Pintail","North American Beaver","Pronghorn","Mountain Goat","Whitetail Deer","Rocky Mountain Bighorn Sheep","Mule Deer","Gray Wolf","Woodland Caribou","Black Bear","Manitoban Elk","Moose","Wood Bison"],
  torr: ["Black Grouse","Red Grouse","Eurasian Wigeon","Eurasian Woodcock","Ring-Necked Pheasant","Western Capercaillie","Mountain Hare","American Mink","Eurasian Pine Marten","European Badger","Red Fox","Feral Goat","Roe Deer","Fallow Deer","Sika Deer","Wild Boar","Red Deer"],
  intisuyu: ["Western Mountain Coati","Greater Grison","Cinnamon Teal","Ocelot","Collared Peccary","Taruca","Vicuña","Whitetail Deer","Capybara","Puma","South American Tapir","Spectacled Bear","Jaguar","Black Caiman"],
  goodnight: ["Rio Grande Turkey","Axis Deer","Blackbuck","Pronghorn","Fallow Deer","Whitetail Deer","Desert Bighorn Sheep","Wild Hog","Barasingha","Nilgai","Père David's Deer","Scimitar Horned Oryx","Rocky Mountain Elk","Sambar","Ankole-watusi","Plains Bison"],
};

const titles = [...new Set(Object.values(rosters).flat())];

async function getPage(title) {
  const url = `${API}?action=parse&page=${encodeURIComponent(title)}&prop=wikitext&format=json`;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url);
      const json = await res.json();
      if (json.parse?.wikitext?.["*"]) return json.parse.wikitext["*"];
    } catch {}
    await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
  }
  return null;
}

const clean = (s = "") =>
  s
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<ref[^>]*\/>/gi, "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, "$2")
    .replace(/'''|''/g, "")
    .replace(/\{\{[^}]*\}\}/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function section(text, heading) {
  const re = new RegExp(`==\\s*${heading}[^=]*==`, "i");
  const m = text.match(re);
  if (!m) return "";
  const start = m.index + m[0].length;
  const rest = text.slice(start);
  const end = rest.search(/\n==[^=]/);
  return end > 0 ? rest.slice(0, end) : rest;
}

function splitBlocks(raw) {
  return raw.split(/\{\|/).slice(1);
}

function parseNeedZones(text) {
  const sec = section(text, "Need Zone Times?");
  if (!sec) return [];
  const blocks = [];
  for (const raw of splitBlocks(sec)) {
    const head = raw.match(/!\s*(?:colspan="?\d+"?[^\n|]*)?\|([^\n]+)/);
    let label = "";
    if (head && !/^\s*(Times|Time|Activity)/i.test(head[1])) label = clean(head[1]);
    const rows = [
      ...raw.matchAll(/\|\s*(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})\s*\n\s*\|\s*\{\{NZ\|([rfd])\}\}/gi),
    ];
    if (!rows.length) continue;
    const zones = rows.map((m) => ({
      from: m[1].padStart(5, "0"),
      to: m[2].padStart(5, "0"),
      type: { r: "rest", f: "feed", d: "drink" }[m[3].toLowerCase()],
    }));
    blocks.push({ label, zones });
  }
  return blocks;
}

function parseRarityTable(text) {
  const sec = section(text, "Fur Variant Rarity");
  if (!sec) return null;
  const raw = (sec.match(/\{\|[\s\S]*?\n\|\}/) || [""])[0];
  if (!raw) return null;
  const rows = raw.split(/\n\|-\n/);
  const groups = { common: new Map(), uncommon: new Map(), rare: new Map(), veryRare: new Map() };
  const keys = ["common", "uncommon", "rare", "veryRare"];
  for (const row of rows) {
    if (!/Male|Female|Sex/i.test(row)) continue;
    const cells = row
      .split(/\n\|(?!\|)/)
      .map((c) => c.replace(/^\|/, "").trim())
      .filter(Boolean);
    // drop leading "Male/Female" cell if present
    const body = cells.slice(1);
    body.forEach((cell, i) => {
      const key = keys[i];
      if (!key || /^\s*X\s*$/i.test(cell)) return;
      const entries = [...cell.matchAll(/([A-Za-zÀ-ÿ'’.\- ]+?)\s*\(([\d.]+)\s*%\)/g)];
      if (entries.length) {
        for (const [, name, pct] of entries) {
          const n = clean(name);
          if (n) groups[key].set(n.toLowerCase(), `${n}|${pct}`);
        }
      } else {
        for (const part of clean(cell).split(",")) {
          const n = part.trim();
          if (n && n !== "X") groups[key].set(n.toLowerCase(), `${n}|`);
        }
      }
    });
  }
  const out = {};
  for (const [k, map] of Object.entries(groups)) out[k] = [...map.values()];
  return Object.values(out).some((v) => v.length) ? out : null;
}

function parseAnimal(title, text) {
  const info = {};
  const box = text.match(/\{\{Infobox[ _]animal([\s\S]*?)\}\}/i);
  if (box) {
    const content = box[1].includes("\n|") ? box[1] : box[1].replace(/\|/g, "\n|");
    for (const line of content.split("\n")) {
      const m = line.match(/^\|\s*([a-z_]+)\s*=\s*(.*)$/i);
      if (m) info[m[1].toLowerCase()] = m[2].trim();
    }
  }
  const description = clean((text.match(/\{\{DescriptionQuote\|([\s\S]*?)\}\}/) || [])[1] || "");
  const scores = (info.score || "")
    .split(",")
    .map((s) => parseFloat(s))
    .filter((n) => !isNaN(n));
  const weights = [];
  for (const m of (info.weight || "").matchAll(/([\d.]+)\s*(kg|g|lbs?)/gi)) {
    const v = parseFloat(m[1]);
    const unit = m[2].toLowerCase();
    weights.push(unit === "g" ? v / 1000 : unit.startsWith("lb") ? v * 0.4536 : v);
  }

  // Infobox fur list, split off special groups
  const rawFur = (info.fur || info.plumage || "").replace(/<br\s*\/?>/gi, " ");
  const segments = rawFur.split(/(Fabled Exclusive|Mission Exclusive)/i);
  let mode = "base";
  const baseFurs = [];
  const fabledFromList = [];
  const missionFurs = [];
  for (const seg of segments) {
    if (/^\s*Fabled Exclusive\s*$/i.test(seg)) {
      mode = "fabled";
      continue;
    }
    if (/^\s*Mission Exclusive\s*$/i.test(seg)) {
      mode = "mission";
      continue;
    }
    const names = seg
      .replace(/^[:\s]+/, "")
      .split(/[,;]/)
      .map((s) => clean(s))
      .filter((n) => n && n.length < 48);
    const target = mode === "fabled" ? fabledFromList : mode === "mission" ? missionFurs : baseFurs;
    target.push(...names);
  }

  // Great One variants gallery
  const goSection = section(text, "Fur Variants?\\s*\\|\\s*Great Ones");
  const goVariants = [];
  for (const m of goSection.matchAll(/variants=([^\n}]+)/g)) {
    for (const v of m[1].split(",")) {
      const n = clean(v.split(":")[0]);
      if (n) goVariants.push(n);
    }
  }

  return {
    title,
    class: parseInt(info.class || "0", 10) || null,
    type: (info.type || "").trim(),
    difficulty: info.difficulty || "",
    trophy: clean(info.trophy || ""),
    scores,
    weights,
    furs: baseFurs,
    fabledFromList: [...new Set(fabledFromList)],
    missionFurs: [...new Set(missionFurs)],
    goVariants: [...new Set(goVariants)],
    rarity: parseRarityTable(text),
    description,
    zones: parseNeedZones(text),
  };
}

const results = {};
let done = 0;
async function worker(queue) {
  while (queue.length) {
    const title = queue.shift();
    const text = await getPage(title);
    results[title] = text ? parseAnimal(title, text) : { error: "missing" };
    done++;
    if (done % 20 === 0) console.log(`${done}/${titles.length}`);
  }
}
const queue = [...titles];
await Promise.all(Array.from({ length: 4 }, () => worker(queue)));

writeFileSync("raw-animals.json", JSON.stringify({ rosters, animals: results }, null, 1));
console.log("wrote raw-animals.json", Object.keys(results).length, "animals");
