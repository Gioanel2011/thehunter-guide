import { writeFileSync } from "node:fs";
const API = "https://thehuntercotw.fandom.com/api.php";
const pages = {
  hirschfelden: "Hirschfelden Hunting Reserve",
  layton: "Layton Lake District",
  medved: "Medved-Taiga National Park",
  vurhonga: "Vurhonga Savanna",
  parque: "Parque Fernando",
  yukon: "Yukon Valley Nature Reserve",
  cuatro: "Cuatro Colinas Game Reserve",
  silverridge: "Silver Ridge Peaks",
  teawaroa: "Te Awaroa National Park",
  rancho: "Rancho del Arroyo",
  mississippi: "Mississippi Acres Preserve",
  revontuli: "Revontuli Coast",
  newengland: "New England Mountains",
  emerald: "Emerald Coast",
  sundarpatan: "Sundarpatan",
  salzwiesen: "Salzwiesen Park",
  askiy: "Askiy Ridge Hunting Preserve",
  torr: "Tòrr nan Sithean",
  intisuyu: "Intisuyu",
  goodnight: "Goodnight Ranch",
};
const out = {};
for (const [id, title] of Object.entries(pages)) {
  const res = await fetch(`${API}?action=parse&page=${encodeURIComponent(title)}&prop=wikitext&format=json`);
  const j = await res.json();
  const t = j.parse?.wikitext?.["*"] || "";
  const quote = (t.match(/\{\{Quote\|([\s\S]*?)\|[^|]*\}\}/) || [])[1] || "";
  const cleanQuote = quote.replace(/\[\[|\]\]|\{\{[^}]*\}\}/g, "").replace(/\s+/g, " ").trim();
  const released = (t.match(/Released on ([^\n.<]+)/i) || [])[1] || "";
  out[id] = { title, quote: cleanQuote.slice(0, 600), released };
  await new Promise((r) => setTimeout(r, 250));
}
writeFileSync("raw-reserves.json", JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1).slice(0, 4000));
