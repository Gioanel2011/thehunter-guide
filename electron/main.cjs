/* eslint-disable no-console */
const {
  app,
  BrowserWindow,
  Menu,
  protocol,
  screen,
  shell,
} = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const http = require("node:http");
const os = require("node:os");

const APP_SCHEME = "app";
const APP_HOST = "bundle";
const DIST = path.join(__dirname, "..", "dist");
const IS_SMOKE = process.argv.includes("--smoke-test");
const SMOKE_OUT = (() => {
  const arg = process.argv.find((a) => a.startsWith("--smoke-out="));
  return arg ? arg.slice("--smoke-out=".length) : path.join(os.tmpdir(), "cotw-guide-smoke.json");
})();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

let mainWindow = null;

function stateFile() {
  return path.join(app.getPath("userData"), "window-state.json");
}

function readWindowState() {
  try {
    const saved = JSON.parse(fs.readFileSync(stateFile(), "utf8"));
    if (!Number.isFinite(saved.width) || !Number.isFinite(saved.height)) return null;
    const bounds = {
      width: Math.max(960, Math.round(saved.width)),
      height: Math.max(640, Math.round(saved.height)),
      x: Math.round(saved.x),
      y: Math.round(saved.y),
    };
    const visible = screen.getAllDisplays().some((display) => {
      const a = display.workArea;
      return (
        Number.isFinite(bounds.x) &&
        Number.isFinite(bounds.y) &&
        bounds.x < a.x + a.width &&
        bounds.x + bounds.width > a.x &&
        bounds.y < a.y + a.height &&
        bounds.y + bounds.height > a.y
      );
    });
    return visible ? bounds : { width: bounds.width, height: bounds.height };
  } catch {
    return null;
  }
}

function saveWindowState(win) {
  if (!win || win.isMinimized() || win.isFullScreen()) return;
  try {
    fs.writeFileSync(stateFile(), JSON.stringify(win.getNormalBounds()));
  } catch {
    /* Fenstergröße ist nicht kritisch */
  }
}

async function handleAppRequest(request) {
  const url = new URL(request.url);
  if (url.host !== APP_HOST) return new Response("Not found", { status: 404 });

  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "" || pathname === "/") pathname = "/index.html";

  const filePath = path.normalize(path.join(DIST, pathname.replace(/^\/+/, "")));
  if (filePath !== DIST && !filePath.startsWith(DIST + path.sep)) {
    return new Response("Forbidden", { status: 403 });
  }

  try {
    const data = await fsp.readFile(filePath);
    return new Response(data, {
      headers: {
        "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

/* ---------------- LAN-Challenge-Server ----------------
 * Die Desktop-App (Host) liefert die App im lokalen Netzwerk aus.
 * Der Host steuert den Spielstand (nur von localhost erlaubt),
 * Mitspieler auf Handy/PC senden nur ihre eigenen Einträge. */
const LAN_PORT = 5317;
let lanServer = null;
let lanState = null;

function lanStateFile() {
  return path.join(app.getPath("userData"), "challenge-lan.json");
}

function loadLanState() {
  try {
    const saved = JSON.parse(fs.readFileSync(lanStateFile(), "utf8"));
    if (saved && Array.isArray(saved.players) && Array.isArray(saved.rounds)) lanState = saved;
  } catch {
    lanState = null;
  }
}

function saveLanState() {
  try {
    fs.writeFileSync(lanStateFile(), JSON.stringify(lanState));
  } catch {
    /* LAN-Stand ist nicht kritisch, Host hält den Spielstand lokal */
  }
}

function lanAddresses() {
  const list = [];
  for (const addrs of Object.values(os.networkInterfaces())) {
    for (const a of addrs || []) {
      if (a.family === "IPv4" && !a.internal) list.push(a.address);
    }
  }
  // Echte Heim-WLAN-Adressen (192.168.x) vor virtuellen (Hyper-V/WSL) anzeigen
  return list.sort((a, b) => {
    const rank = (ip) => (ip.startsWith("192.168.") ? 0 : ip.startsWith("10.") ? 1 : 2);
    return rank(a) - rank(b);
  });
}

function isLocalRequest(req) {
  const a = req.socket.remoteAddress || "";
  return a === "127.0.0.1" || a === "::1" || a === "::ffff:127.0.0.1";
}

function sendJson(res, code, obj) {
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 2 * 1024 * 1024) {
        req.destroy();
        resolve(null);
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch {
        resolve(null);
      }
    });
    req.on("error", () => resolve(null));
  });
}

async function handleLanApi(req, res, url) {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    res.end();
    return true;
  }
  if (url.pathname === "/api/info" && req.method === "GET") {
    sendJson(res, 200, { ok: true, port: LAN_PORT, addresses: lanAddresses() });
    return true;
  }
  if (url.pathname === "/api/challenge" && req.method === "GET") {
    sendJson(res, 200, { state: lanState });
    return true;
  }
  if (url.pathname === "/api/challenge" && req.method === "POST") {
    if (!isLocalRequest(req)) {
      sendJson(res, 403, { error: "Nur der Host darf den Spielstand steuern." });
      return true;
    }
    const body = await readBody(req);
    if (!body || !("state" in body)) {
      sendJson(res, 400, { error: "state fehlt." });
      return true;
    }
    const s = body.state;
    if (s !== null && !(s && typeof s === "object" && Array.isArray(s.players) && Array.isArray(s.rounds))) {
      sendJson(res, 400, { error: "Ungültiger Spielstand." });
      return true;
    }
    lanState = s;
    saveLanState();
    sendJson(res, 200, { state: lanState });
    return true;
  }
  if (url.pathname === "/api/challenge" && req.method === "DELETE") {
    if (!isLocalRequest(req)) {
      sendJson(res, 403, { error: "Nur der Host darf den Spielstand steuern." });
      return true;
    }
    lanState = null;
    saveLanState();
    sendJson(res, 200, { state: null });
    return true;
  }
  if (url.pathname === "/api/entries" && req.method === "POST") {
    const body = await readBody(req);
    const entry = body && body.entry;
    const fail = (msg) => sendJson(res, 400, { error: msg });
    if (!lanState || lanState.status !== "playing") {
      fail("Kein laufendes Match.");
      return true;
    }
    const round = lanState.rounds[lanState.rounds.length - 1];
    if (!round || round.finished) {
      fail("Die Runde ist bereits beendet.");
      return true;
    }
    if (!entry || typeof entry.id !== "string" || typeof entry.animalId !== "string" ||
        !lanState.players.some((p) => p.id === entry.playerId)) {
      fail("Eintrag ungültig.");
      return true;
    }
    if (!["none", "silver", "gold", "diamond", "greatOne"].includes(entry.medal)) {
      fail("Medaille ungültig.");
      return true;
    }
    entry.timeMinutes = Number.isFinite(entry.timeMinutes)
      ? Math.min(1439, Math.max(0, Math.round(entry.timeMinutes)))
      : 510;
    if (!round.entries.some((e) => e.id === entry.id)) round.entries.push(entry);
    saveLanState();
    sendJson(res, 200, { state: lanState });
    return true;
  }
  if (url.pathname === "/api/entries/delete" && req.method === "POST") {
    const body = await readBody(req);
    const round = lanState && lanState.rounds[lanState.rounds.length - 1];
    if (!round || round.finished || !lanState || lanState.status !== "playing") {
      sendJson(res, 400, { error: "Eintrag kann nicht gelöscht werden." });
      return true;
    }
    const id = body && body.id;
    const playerId = body && body.playerId;
    const idx = round.entries.findIndex((e) => e.id === id && e.playerId === playerId);
    if (idx < 0) {
      sendJson(res, 404, { error: "Eintrag nicht gefunden oder gehört nicht dir." });
      return true;
    }
    round.entries.splice(idx, 1);
    saveLanState();
    sendJson(res, 200, { state: lanState });
    return true;
  }
  return false;
}

async function handleLanRequest(req, res) {
  const url = new URL(req.url || "/", "http://localhost");
  if (url.pathname.startsWith("/api/")) {
    const handled = await handleLanApi(req, res, url);
    if (handled) return;
  }
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "" || pathname === "/") pathname = "/index.html";
  const filePath = path.normalize(path.join(DIST, pathname.replace(/^\/+/, "")));
  if (filePath !== DIST && !filePath.startsWith(DIST + path.sep)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  try {
    const data = await fsp.readFile(filePath);
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
    });
    res.end(data);
  } catch {
    if (!path.extname(pathname)) {
      try {
        const index = await fsp.readFile(path.join(DIST, "index.html"));
        res.writeHead(200, { "Content-Type": MIME[".html"], "Cache-Control": "no-store" });
        res.end(index);
        return;
      } catch {
        /* unten 404 */
      }
    }
    res.writeHead(404);
    res.end("Not found");
  }
}

function startLanServer() {
  loadLanState();
  lanServer = http.createServer((req, res) => {
    handleLanRequest(req, res).catch(() => {
      try {
        res.writeHead(500);
        res.end("Serverfehler");
      } catch {
        /* Antwort bereits möglich geschlossen */
      }
    });
  });
  lanServer.on("error", (err) => {
    console.log("LAN-Challenge-Server:", err.message);
  });
  lanServer.listen(LAN_PORT, "0.0.0.0", () => {
    console.log(
      `LAN-Challenge-Server auf Port ${LAN_PORT} – Adressen: ${lanAddresses().join(", ") || "keine (nur lokal)"}`
    );
  });
}

/* ---------------- OAuth-Rücksprung (Desktop) ----------------
 * Discord leitet nach dem Login auf http://localhost:5318/callback zurück.
 * Der Code wird an das App-Fenster gereicht, das ihn gegen eine
 * Supabase-Sitzung tauscht. Der Server lauscht ausschließlich lokal. */
const OAUTH_PORT = 5318;
let oauthServer = null;

function appBaseUrl() {
  return process.env.VITE_DEV_SERVER_URL || `${APP_SCHEME}://${APP_HOST}/index.html`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

function oauthResultPage(title, message, ok) {
  const color = ok ? "#9dc08b" : "#e0a26a";
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>
  body{margin:0;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#0b1210;color:#e2e8e4;font-family:system-ui,-apple-system,Segoe UI,sans-serif}
  .box{max-width:440px;padding:34px 38px;border:1px solid #253530;border-radius:16px;background:#111a17;text-align:center}
  h1{margin:0 0 10px;font-size:19px;font-weight:600;color:${color}}
  p{margin:0;font-size:13px;line-height:1.65;color:#93a39c}
</style></head>
<body><div class="box"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p></div></body></html>`;
}

function handleOauthRequest(req, res) {
  let parsed;
  try {
    parsed = new URL(req.url || "/", `http://localhost:${OAUTH_PORT}`);
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Ungültige Anfrage");
    return;
  }

  if (parsed.pathname !== "/callback") {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Nicht gefunden");
    return;
  }

  const code = parsed.searchParams.get("code");
  const failure = parsed.searchParams.get("error_description") || parsed.searchParams.get("error");

  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });

  if (!code) {
    res.end(
      oauthResultPage(
        "Anmeldung fehlgeschlagen",
        failure || "Es wurde kein Login-Code übermittelt. Bitte in der App erneut anmelden.",
        false
      )
    );
    return;
  }

  res.end(
    oauthResultPage(
      "Anmeldung erfolgreich",
      "Du kannst dieses Browserfenster schließen – die Field Guide übernimmt jetzt.",
      true
    )
  );

  setTimeout(() => {
    const win = mainWindow;
    if (!win || win.isDestroyed()) return;
    win.loadURL(`${appBaseUrl()}#/auth/callback?code=${encodeURIComponent(code)}`);
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  }, 900);
}

function startOauthServer() {
  oauthServer = http.createServer(handleOauthRequest);
  oauthServer.on("error", (error) => {
    console.log("OAuth-Rücksprung (dual-stack):", error.message);
    try {
      oauthServer.close();
    } catch {
      /* bereits geschlossen */
    }
    oauthServer = http.createServer(handleOauthRequest);
    oauthServer.on("error", (fallbackError) => console.log("OAuth-Rücksprung:", fallbackError.message));
    oauthServer.listen(OAUTH_PORT, "127.0.0.1", () => {
      console.log(`OAuth-Rücksprung lauscht auf http://127.0.0.1:${OAUTH_PORT}/callback`);
    });
  });
  oauthServer.listen({ port: OAUTH_PORT, host: "::", ipv6Only: false }, () => {
    console.log(`OAuth-Rücksprung lauscht auf http://localhost:${OAUTH_PORT}/callback`);
  });
}

function createWindow() {
  const saved = readWindowState();
  const win = new BrowserWindow({
    width: saved?.width ?? 1440,
    height: saved?.height ?? 920,
    ...(saved?.x !== undefined ? { x: saved.x, y: saved.y } : {}),
    minWidth: 960,
    minHeight: 640,
    backgroundColor: "#0b1210",
    show: false,
    autoHideMenuBar: true,
    title: "TheHunter Field Guide",
    icon: path.join(__dirname, "icon.png"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow = win;

  win.once("ready-to-show", () => {
    if (!IS_SMOKE) win.show();
  });
  win.on("close", () => saveWindowState(win));
  win.on("closed", () => {
    if (mainWindow === win) mainWindow = null;
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith(`${APP_SCHEME}://${APP_HOST}/`)) {
      event.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
    }
  });

  win.loadURL(`${appBaseUrl()}${IS_SMOKE ? "#/tiere" : ""}`);

  if (IS_SMOKE) {
    win.webContents.once("did-finish-load", () => runSmokeTest(win));
  }

  return win;
}

async function runSmokeTest(win) {
  try {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const result = await win.webContents.executeJavaScript(`(async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const checks = {
        protocol: location.protocol,
        hash: location.hash,
        title: document.title,
        h1: document.querySelector("h1")?.textContent?.trim() ?? null,
        cards: document.querySelectorAll('article[role="button"]').length,
        thumbnails: 0,
        animalFetch: null,
        mapFetch: null,
        storage: null,
        modal: false,
      };
      checks.thumbnails = [...document.images].filter((img) => (img.currentSrc || "").includes("/animals/")).length;

      const animal = await fetch("./animals/whitetail-deer.webp");
      checks.animalFetch = {
        ok: animal.ok,
        type: animal.headers.get("content-type"),
        size: (await animal.arrayBuffer()).byteLength,
      };

      const map = await fetch("./maps/hirschfelden.webp");
      checks.mapFetch = {
        ok: map.ok,
        type: map.headers.get("content-type"),
        size: (await map.arrayBuffer()).byteLength,
      };

      localStorage.setItem("cotw-smoke", "ok");
      checks.storage = localStorage.getItem("cotw-smoke");
      localStorage.removeItem("cotw-smoke");

      const firstCard = document.querySelector('article[role="button"]');
      firstCard?.click();
      await sleep(600);
      checks.modal = !!document.querySelector('[role="dialog"]');

      return checks;
    })()`);

    fs.writeFileSync(SMOKE_OUT, JSON.stringify(result, null, 2));
    const pass =
      result.protocol === "app:" &&
      result.cards === 131 &&
      result.animalFetch?.ok &&
      result.mapFetch?.ok &&
      result.storage === "ok" &&
      result.modal;
    console.log("Smoke-Test:", pass ? "OK" : "FEHLGESCHLAGEN", result);
    app.exit(pass ? 0 : 1);
  } catch (error) {
    fs.writeFileSync(SMOKE_OUT, JSON.stringify({ error: String(error) }, null, 2));
    console.error("Smoke-Test Fehler:", error);
    app.exit(1);
  }
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    app.setAppUserModelId("de.thehunter.fieldguide");
    Menu.setApplicationMenu(null);
    protocol.handle(APP_SCHEME, handleAppRequest);
    startLanServer();
    startOauthServer();
    createWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });

  app.on("will-quit", () => {
    try {
      lanServer?.close();
    } catch {
      /* Server bereits geschlossen */
    }
    try {
      oauthServer?.close();
    } catch {
      /* Server bereits geschlossen */
    }
  });
}
