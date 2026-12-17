import fs from "node:fs/promises";
import sharp from "sharp";

await fs.mkdir("build", { recursive: true });
// Desktop-App-Symbol: oranges Geweih (Spiel-Icon), aus assets/game-icon-512.png
const png = await sharp("assets/game-icon-512.png").resize(512, 512).png().toBuffer();
await fs.writeFile("build/icon.png", png);
await fs.writeFile("electron/icon.png", png);
console.log("build/icon.png und electron/icon.png geschrieben (512 × 512).");
