import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Globe2,
  Info,
  Monitor,
  ShieldAlert,
  Smartphone,
  UserRound,
  WifiOff,
} from "lucide-react";
import { SectionTitle } from "../components/ui";
import { detectPlatform, usePwaInstall, type DevicePlatform } from "../lib/pwaInstall";

/** Muss zur package.json-Version passen (Setup-/Portable-Dateinamen). */
const APP_VERSION = "1.0.0";
const SETUP_FILE = `TheHunter-Field-Guide-Setup-${APP_VERSION}.exe`;
const PORTABLE_FILE = `TheHunter-Field-Guide-${APP_VERSION}-Portable.exe`;

/** Die Windows-Dateien liegen als Release-Assets auf GitHub (zu groß fürs Repo). */
const GITHUB_REPO = "Gioanel2011/thehunter-guide";
const RELEASE_BASE = `https://github.com/${GITHUB_REPO}/releases/download/v${APP_VERSION}`;
const SETUP_URL = `${RELEASE_BASE}/${SETUP_FILE}`;
const PORTABLE_URL = `${RELEASE_BASE}/${PORTABLE_FILE}`;

function WindowsCard({ collapsed, isWindows }: { collapsed: boolean; isWindows: boolean }) {
  const body = (
    <>
      <div className="flex items-center gap-2.5">
        <span className="grid h-10 w-10 place-items-center rounded-xl border border-brass/30 bg-brass/10 text-brass">
          <Monitor size={19} />
        </span>
        <div>
          <div className="label mb-0">Windows 10 / 11 · 64-Bit</div>
          <h2 className="font-display text-xl text-slate-50">Desktop-App</h2>
        </div>
      </div>

      <p className="mt-3 text-[12px] leading-relaxed text-slate-400">
        Komplett eigenständiges Programm – offline, mit LAN-Challenge-Modus (<code className="rounded bg-black/30 px-1">http://PC-IP:5317</code>) und
        Anmeldung über den Systembrowser. Enthält den gesamten Guide, alle Tierfotos, Karten und Waffen.
      </p>

      <div className="mt-4 space-y-2">
        <a href={SETUP_URL} className="btn btn-primary w-full justify-center" rel="noreferrer">
          <Download size={15} /> Installer herunterladen
        </a>
        <div className="text-center text-[10px] text-slate-500">
          {SETUP_FILE} · ca. 134 MB · Installation mit Desktop-Verknüpfung
        </div>
        <a href={PORTABLE_URL} className="btn w-full justify-center" rel="noreferrer">
          <Download size={15} /> Portable-Version herunterladen
        </a>
        <div className="text-center text-[10px] text-slate-500">
          {PORTABLE_FILE} · ca. 122 MB · Einzeldatei, kein Setup nötig
        </div>
      </div>

      <ul className="mt-4 space-y-1.5 border-t border-ridge/50 pt-3 text-[11px] leading-relaxed text-slate-400">
        <li className="flex gap-1.5">
          <CheckCircle2 size={12} className="mt-0.5 shrink-0 text-moss" />
          <span>Kein Installationspflicht-Ordner: Portable einfach auf den Desktop legen und starten.</span>
        </li>
        <li className="flex gap-1.5">
          <ShieldAlert size={12} className="mt-0.5 shrink-0 text-amber-300" />
          <span>
            Die Datei ist nicht signiert – Windows SmartScreen kann nachfragen. Klicke auf{" "}
            <span className="text-slate-300">„Weitere Informationen“ → „Trotzdem ausführen“</span>. Chrome kann vor
            dem Download warnen – wähle dort <span className="text-slate-300">„Behalten“</span>.
          </span>
        </li>
        <li className="flex gap-1.5">
          <UserRound size={12} className="mt-0.5 shrink-0 text-slate-500" />
          <span>
            Desktop-App speichert getrennt vom Browser. Vorhandene Daten vorher unter{" "}
            <Link to="/einstellungen" className="text-brass-soft underline-offset-2 hover:underline">
              Einstellungen → Backup
            </Link>{" "}
            exportieren und in der Desktop-App importieren.
          </span>
        </li>
      </ul>
    </>
  );

  if (collapsed) {
    return (
      <section className="card p-5 md:col-span-2 xl:col-span-1">
        <details>
          <summary className="flex cursor-pointer list-none items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-ridge/70 bg-white/[0.03] text-slate-400">
              <Monitor size={17} />
            </span>
            <span>
              <span className="block font-display text-lg text-slate-200">Windows-Desktop-App</span>
              <span className="block text-[11px] text-slate-500">
                Nur für Windows 10/11 (64-Bit) – auf diesem Gerät nicht nötig. Trotzdem anzeigen?
              </span>
            </span>
          </summary>
          <div className="mt-4 flex flex-col">{body}</div>
        </details>
      </section>
    );
  }

  return (
    <section className="card flex flex-col p-5">
      {!isWindows && (
        <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-400/[0.07] px-2.5 py-2 text-[11px] leading-relaxed text-amber-200/90">
          <Info size={13} className="mt-0.5 shrink-0" />
          Die Desktop-App läuft nur unter Windows 10/11 – auf Smartphones und anderen Systemen nicht installierbar.
        </div>
      )}
      {body}
    </section>
  );
}

function AndroidCard({ installed, canInstall }: { installed: boolean; canInstall: boolean }) {
  const { promptInstall } = usePwaInstall();
  const [hint, setHint] = useState<string | null>(null);

  const handleInstall = async () => {
    const outcome = await promptInstall();
    if (outcome === "dismissed") setHint("Installation abgebrochen – du kannst es jederzeit erneut versuchen.");
    if (outcome === "unavailable") setHint("Der Installationsdialog ist gerade nicht verfügbar – nutze die Schritte unten.");
  };

  return (
    <section className="card flex flex-col p-5">
      <div className="flex items-center gap-2.5">
        <span className="grid h-10 w-10 place-items-center rounded-xl border border-moss/30 bg-moss/10 text-moss">
          <Smartphone size={19} />
        </span>
        <div>
          <div className="label mb-0">Android · ohne Play Store</div>
          <h2 className="font-display text-xl text-slate-50">Web-App als PWA</h2>
        </div>
      </div>

      <p className="mt-3 text-[12px] leading-relaxed text-slate-400">
        Die Android-Version ist die Web-App als installierbare App (PWA) – kein APK, kein Play Store. Nach dem ersten
        Öffnen funktioniert der gesamte Guide offline – inklusive Trophäen-Tracker und Fotos.
      </p>

      <div className="mt-4 space-y-2">
        {installed ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-moss/40 bg-moss/10 px-3 py-2.5 text-[12.5px] font-semibold text-moss">
            <CheckCircle2 size={15} /> App ist bereits installiert
          </div>
        ) : canInstall ? (
          <>
            <button type="button" onClick={handleInstall} className="btn btn-primary w-full justify-center py-2.5">
              <Download size={15} /> Field Guide installieren
            </button>
            <p className="text-center text-[10px] leading-relaxed text-slate-500">
              Öffnet den Installationsdialog deines Browsers – die App landet mit Icon auf dem Startbildschirm.
            </p>
          </>
        ) : (
          <div className="rounded-xl border border-moss/25 bg-moss/[0.06] px-3 py-2.5 text-[11.5px] leading-relaxed text-slate-300">
            <span className="font-semibold text-slate-100">So installierst du die App:</span> Öffne diese Seite in{" "}
            <b>Chrome auf dem Android-Handy</b> – dort erscheint dann hier ein{" "}
            <b className="text-moss">„Field Guide installieren“</b>-Button (oder direkt die Frage „App installieren“).
          </div>
        )}
        {hint && <p className="text-center text-[10.5px] text-amber-200/90">{hint}</p>}
      </div>

      <ol className="mt-4 space-y-2 text-[11.5px] leading-relaxed text-slate-300">
        <li className="flex gap-2">
          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-moss/15 text-[10px] font-bold text-moss">
            1
          </span>
          <span>
            Diese Webseite in <b className="text-slate-100">Chrome auf dem Android-Handy</b> öffnen.
          </span>
        </li>
        <li className="flex gap-2">
          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-moss/15 text-[10px] font-bold text-moss">
            2
          </span>
          <span>
            Auf <b className="text-slate-100">„Installieren“</b> tippen – oder oben rechts das Menü{" "}
            <b className="text-slate-100">⋮</b> →{" "}
            <b className="text-slate-100">„Zum Startbildschirm hinzufügen“</b> bzw. <b className="text-slate-100">„App installieren“</b>.
          </span>
        </li>
        <li className="flex gap-2">
          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-moss/15 text-[10px] font-bold text-moss">
            3
          </span>
          <span>
            Bestätigen – die Field Guide erscheint mit Icon auf dem Startbildschirm und startet ohne Browser-Leiste.
          </span>
        </li>
      </ol>

      <div className="mt-auto space-y-2 pt-4">
        <Link to="/ueberblick" className="btn btn-primary w-full justify-center">
          <Globe2 size={15} /> Web-App öffnen
        </Link>
        <p className="text-center text-[10px] leading-relaxed text-slate-500">
          Es gibt keine APK und keinen Play-Store-Eintrag. iPhone/iPad und macOS werden nicht unterstützt.
        </p>
      </div>
    </section>
  );
}

function BrowserCard({ canInstall, platform }: { canInstall: boolean; platform: DevicePlatform }) {
  const { promptInstall } = usePwaInstall();
  const [hint, setHint] = useState<string | null>(null);

  return (
    <section className="card flex flex-col p-5">
      <div className="flex items-center gap-2.5">
        <span className="grid h-10 w-10 place-items-center rounded-xl border border-ridge/70 bg-white/[0.04] text-slate-300">
          <Globe2 size={19} />
        </span>
        <div>
          <div className="label mb-0">Windows · Android · Browser</div>
          <h2 className="font-display text-xl text-slate-50">Direkt im Browser</h2>
        </div>
      </div>

      <p className="mt-3 text-[12px] leading-relaxed text-slate-400">
        Kein Download nötig: Der Guide läuft direkt im Browser und wird nach dem ersten Laden vom Service Worker
        zwischengespeichert. Am PC lässt er sich in Chrome oder Edge als App installieren (Adressleiste →
        Installations-Symbol) – oder direkt hier:
      </p>

      {canInstall && platform !== "android" && (
        <div className="mt-3">
          <button
            type="button"
            onClick={async () => {
              const outcome = await promptInstall();
              if (outcome === "unavailable") setHint("Der Installationsdialog ist gerade nicht verfügbar – nutze das Symbol in der Adressleiste.");
            }}
            className="btn w-full justify-center"
          >
            <Download size={15} /> Als App installieren
          </button>
          {hint && <p className="mt-1.5 text-center text-[10.5px] text-amber-200/90">{hint}</p>}
        </div>
      )}

      <ul className="mt-4 space-y-2 text-[11.5px] leading-relaxed text-slate-300">
        <li className="flex gap-2">
          <WifiOff size={13} className="mt-0.5 shrink-0 text-moss" />
          <span>
            Offline-Nutzung: Reservate, Tier-Lexikon, Waffen, Assistent, Tastenkürzel, Tracker und lokales
            Challenge-Duell funktionieren ohne Internet.
          </span>
        </li>
        <li className="flex gap-2">
          <UserRound size={13} className="mt-0.5 shrink-0 text-brass" />
          <span>
            Online-Funktionen (Freunde, privater Chat, Online-Duell, Cloud-Sicherung) brauchen eine Anmeldung mit
            Discord – der Guide bleibt aber auch ohne Konto vollständig nutzbar.
          </span>
        </li>
        <li className="flex gap-2">
          <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-moss" />
          <span>
            Trophäen-Tracker, Favoriten und Karten-Pins werden lokal gespeichert und können unter{" "}
            <Link to="/einstellungen" className="text-brass-soft underline-offset-2 hover:underline">
              Einstellungen
            </Link>{" "}
            exportiert oder importiert werden.
          </span>
        </li>
      </ul>

      <div className="mt-auto pt-4">
        <Link to="/ueberblick" className="btn w-full justify-center">
          Zum Guide <ArrowRight size={14} />
        </Link>
      </div>
    </section>
  );
}

export function DownloadPage() {
  const [platform] = useState<DevicePlatform>(() => detectPlatform());
  const { canInstall, installed } = usePwaInstall();

  const androidCard = <AndroidCard key="android" installed={installed} canInstall={canInstall} />;
  const browserCard = <BrowserCard key="browser" canInstall={canInstall} platform={platform} />;

  let cards: ReactNode;
  if (platform === "android") {
    // Auf dem Handy zuerst die Android-App zeigen; Windows-Downloads nur eingeklappt.
    cards = (
      <>
        {androidCard}
        {browserCard}
        <WindowsCard collapsed isWindows={false} />
      </>
    );
  } else {
    cards = (
      <>
        <WindowsCard collapsed={false} isWindows={platform === "windows"} />
        {androidCard}
        {browserCard}
      </>
    );
  }

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Download & Installation"
        title="Field Guide auf dein Gerät"
        description="Windows-Programm mit Installer oder als Portable-Datei – oder die Web-App auf dem Android-Smartphone als App auf den Startbildschirm legen. Alles läuft offline, sobald es einmal geladen ist."
      />

      {platform === "android" && (
        <div className="flex items-start gap-2.5 rounded-xl border border-moss/30 bg-moss/[0.07] px-4 py-3 text-[11.5px] leading-relaxed text-slate-300">
          <Smartphone size={15} className="mt-0.5 shrink-0 text-moss" />
          <p>
            <span className="font-semibold text-slate-100">Du bist auf Android unterwegs:</span> Die Android-App ist die
            Web-App zum Installieren (PWA) – kein Play Store, keine APK. Die Windows-Dateien brauchst du hier nicht.
          </p>
        </div>
      )}

      {platform === "ios" && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-400/[0.07] px-4 py-3 text-[11.5px] leading-relaxed text-amber-200/90">
          <Info size={15} className="mt-0.5 shrink-0" />
          <p>
            <span className="font-semibold text-amber-100">iPhone / iPad werden nicht unterstützt.</span> Der Guide
            funktioniert im Browser, eine Installation als App gibt es aber nur für Android und Windows.
          </p>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{cards}</div>

      <div className="flex items-start gap-2.5 rounded-xl border border-ridge/60 bg-white/[0.02] px-4 py-3 text-[11px] leading-relaxed text-slate-500">
        <ShieldAlert size={14} className="mt-0.5 shrink-0 text-amber-300" />
        <p>
          <span className="font-semibold text-slate-300">Hinweis zur Version {APP_VERSION}:</span> Die Windows-Dateien
          werden über GitHub Releases bereitgestellt. Die Desktop-App ist ein privates, nicht kommerzielles Fan-Projekt
          und steht in keiner Verbindung zu Expansive Worlds oder Avalanche Studios. theHunter: Call of the Wild ist
          eine Marke seiner jeweiligen Rechteinhaber.
        </p>
      </div>
    </div>
  );
}
