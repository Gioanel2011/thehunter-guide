/**
 * Macht den Vite-Build (dist/) bereit fürs Hochladen:
 *  - Standard (All-Inkl): kopiert Installer & Portable-EXE nach dist/downloads/ und legt .htaccess an
 *  - --pages (GitHub Pages): keine EXEs im Build (die liegen als Release-Assets auf GitHub),
 *    dafür .nojekyll und keine .htaccess
 *
 * Aufruf:  npm run build:web    (All-Inkl)
 *           npm run build:pages  (GitHub Pages)
 */
import fs from "node:fs/promises";
import path from "node:path";

const DIST = path.resolve("dist");
const RELEASE = path.resolve("release");
const DOWNLOADS = path.join(DIST, "downloads");
const PAGES = process.argv.includes("--pages");

async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

async function findArtifacts() {
  let names = [];
  try {
    names = await fs.readdir(RELEASE);
  } catch {
    return { setup: null, portable: null, setupSize: 0, portableSize: 0 };
  }
  const pick = (list) => {
    if (!list.length) return null;
    // Neueste Version = höchste Zahl im Namen; sonst alphabetisch letzte
    list.sort((a, b) => a.localeCompare(b, "de", { numeric: true }));
    return list[list.length - 1];
  };
  const setup = pick(names.filter((n) => /^TheHunter-Field-Guide-Setup-.*\.exe$/i.test(n)));
  const portable = pick(names.filter((n) => /^TheHunter-Field-Guide-.*-Portable\.exe$/i.test(n)));
  const size = async (name) => {
    if (!name) return 0;
    try {
      return (await fs.stat(path.join(RELEASE, name))).size;
    } catch {
      return 0;
    }
  };
  return { setup, portable, setupSize: await size(setup), portableSize: await size(portable) };
}

const HTACCESS = `# TheHunter Field Guide – All-Inkl (Apache/LiteSpeed)
Options -Indexes
AddDefaultCharset UTF-8
AddType application/manifest+json .webmanifest
AddType image/svg+xml .svg
AddType image/webp .webp

<IfModule mod_headers.c>
  <FilesMatch "(^index\\.html$|sw\\.js$|manifest\\.webmanifest$)">
    Header set Cache-Control "no-cache, must-revalidate"
  </FilesMatch>
  <FilesMatch "\\.exe$">
    Header set Content-Disposition "attachment"
  </FilesMatch>
</IfModule>

<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType text/html "access plus 0 seconds"
  ExpiresByType application/javascript "access plus 0 seconds"
  ExpiresByType text/css "access plus 0 seconds"
  ExpiresByType image/webp "access plus 30 days"
  ExpiresByType image/svg+xml "access plus 30 days"
  ExpiresByType image/png "access plus 30 days"
</IfModule>
`;

const { setup, portable, setupSize, portableSize } = await findArtifacts();

if (!(await exists(path.join(DIST, "index.html")))) {
  console.error("dist/index.html fehlt – bitte zuerst `npm run build` ausführen.");
  process.exit(1);
}

if (PAGES) {
  await fs.rm(DOWNLOADS, { recursive: true, force: true });
  await fs.rm(path.join(DIST, ".htaccess"), { force: true });
  await fs.writeFile(path.join(DIST, ".nojekyll"), "", "utf8");
  console.log("GitHub Pages: .nojekyll geschrieben, keine EXEs im Build.");
  for (const [label, name, size] of [
    ["Installer", setup, setupSize],
    ["Portable", portable, portableSize],
  ]) {
    if (name) console.log(`  Release-Asset ${label}: ${name} (${(size / 1048576).toFixed(1)} MB)`);
  }
  const entries = await fs.readdir(DIST);
  console.log(`\ndist/ ist bereit (${entries.length} Einträge). Inhalt auf den gh-pages-Branch veröffentlichen.`);
} else {
  await fs.mkdir(DOWNLOADS, { recursive: true });

  for (const [label, name] of [
    ["Installer", setup],
    ["Portable", portable],
  ]) {
    if (!name) {
      console.warn(`! Keine ${label}-EXE in release/ gefunden – Download-Link bleibt leer.`);
      continue;
    }
    const target = path.join(DOWNLOADS, name);
    const source = path.join(RELEASE, name);
    if (!(await exists(target)) || (await fs.stat(target)).size !== (await fs.stat(source)).size) {
      await fs.copyFile(source, target);
    }
    const sizeMb = ((label === "Installer" ? setupSize : portableSize) / (1024 * 1024)).toFixed(0);
    console.log(`✓ ${label}: downloads/${name} (${sizeMb} MB)`);
  }

  await fs.writeFile(path.join(DIST, ".htaccess"), HTACCESS, "utf8");
  console.log("✓ dist/.htaccess geschrieben");

  const entries = await fs.readdir(DIST);
  console.log(`\ndist/ ist bereit (${entries.length} Einträge). Upload-Inhalt von dist/ in das Web-Root auf All-Inkl hochladen.`);
}
