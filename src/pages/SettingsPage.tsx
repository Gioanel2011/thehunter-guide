import { useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  Database,
  Download,
  HardDrive,
  Image,
  RotateCcw,
  Save,
  Settings2,
  Upload,
  User,
} from "lucide-react";
import { useApp } from "../store/AppStore";
import { QUICK_TIMES, minutesToTime, parseTime } from "../lib/time";
import { cn } from "../lib/helpers";
import { STORAGE_KEYS, PREFIX } from "../lib/storage";

export function SettingsPage() {
  const { settings, updateSettings, exportData, importData, resetAll, stats, time, setTime } = useApp();
  const [toast, setToast] = useState<{ ok: boolean; message: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const notify = (ok: boolean, message: string) => {
    setToast({ ok, message });
    window.setTimeout(() => setToast(null), 4000);
  };

  const download = () => {
    const blob = new Blob([exportData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `thehunter-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify(true, "Backup als JSON heruntergeladen.");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(exportData());
      notify(true, "Backup in die Zwischenablage kopiert.");
    } catch {
      notify(false, "Kopieren nicht möglich – nutze den Download.");
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const result = importData(text);
    notify(result.ok, result.message);
    if (fileRef.current) fileRef.current.value = "";
  };

  const bytes = Object.values(STORAGE_KEYS).reduce((n, key) => {
    try {
      return n + (localStorage.getItem(PREFIX + key)?.length ?? 0);
    } catch {
      return n;
    }
  }, 0);

  return (
    <div className="space-y-5">
      <header>
        <div className="label mb-1">Konfiguration</div>
        <h1 className="font-display text-3xl text-slate-50">Einstellungen</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-400">
          Profil, Zeitsimulator und Datensicherung. Alles wird ausschließlich in deinem Browser gespeichert.
        </p>
      </header>

      {toast && (
        <div
          className={cn(
            "flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px]",
            toast.ok ? "border-moss/40 bg-moss/10 text-moss" : "border-rose-500/40 bg-rose-500/10 text-rose-300"
          )}
        >
          {toast.ok ? <Check size={13} /> : <AlertTriangle size={13} />}
          {toast.message}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* PROFIL */}
        <section className="card p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <User size={16} className="text-brass" />
            <h2 className="text-base font-semibold text-slate-100">Jägerprofil</h2>
          </div>
          <div className="space-y-3">
            <div>
              <label className="label mb-1 block" htmlFor="hunter">
                Name
              </label>
              <input
                id="hunter"
                value={settings.hunterName}
                onChange={(e) => updateSettings({ hunterName: e.target.value })}
                placeholder="z. B. Gio"
                className="input"
              />
            </div>
            <div>
              <span className="label mb-1 block">Gewichtseinheit</span>
              <div className="inline-flex rounded-lg border border-ridge/60 bg-black/20 p-0.5">
                {(["kg", "lb"] as const).map((u) => (
                  <button
                    key={u}
                    onClick={() => updateSettings({ weightUnit: u })}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-[11px] font-semibold uppercase transition",
                      settings.weightUnit === u ? "bg-white/10 text-slate-100" : "text-slate-500 hover:text-slate-300"
                    )}
                  >
                    {u === "kg" ? "Kilogramm" : "Pfund"}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-ridge/50 bg-black/20 px-3 py-2 text-[10.5px] text-slate-500">
              {stats.tracked} Arten erfasst · {stats.diamonds} Diamanten · {stats.furs} Fellfarben
            </div>
          </div>
        </section>

        {/* ZEIT */}
        <section className="card p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <Clock size={16} className="text-brass" />
            <h2 className="text-base font-semibold text-slate-100">Zeitsimulator</h2>
          </div>
          <div className="space-y-3">
            <div>
              <span className="label mb-1 block">Schrittweite des Reglers</span>
              <div className="flex flex-wrap gap-1">
                {[5, 15, 30, 60].map((s) => (
                  <button
                    key={s}
                    onClick={() => updateSettings({ timeStep: s })}
                    className={cn(
                      "rounded-md border px-2.5 py-1.5 text-[11px] font-semibold tabular-nums transition",
                      settings.timeStep === s
                        ? "border-brass/40 bg-brass/10 text-brass-soft"
                        : "border-ridge/50 text-slate-500 hover:text-slate-300"
                    )}
                  >
                    {s} Minuten
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label mb-1 block" htmlFor="default-time">
                Startzeit beim ersten Öffnen
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="default-time"
                  type="time"
                  value={settings.defaultTime}
                  onChange={(e) => updateSettings({ defaultTime: e.target.value })}
                  className="input w-auto tabular-nums"
                />
                <button className="btn btn-sm" onClick={() => setTime(parseTime(settings.defaultTime))}>
                  Jetzt anwenden
                </button>
                <span className="text-[10.5px] text-slate-500">Aktuell: {minutesToTime(time)}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {QUICK_TIMES.map((q) => (
                  <button
                    key={q.time}
                    onClick={() => updateSettings({ defaultTime: q.time })}
                    className={cn(
                      "rounded border px-1.5 py-0.5 text-[9.5px] font-medium",
                      settings.defaultTime === q.time
                        ? "border-brass/40 text-brass-soft"
                        : "border-ridge/50 text-slate-500 hover:text-slate-300"
                    )}
                  >
                    {q.time}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-ridge/50 bg-black/20 px-3 py-2">
              <input
                type="checkbox"
                checked={settings.showOnlyActive}
                onChange={(e) => updateSettings({ showOnlyActive: e.target.checked })}
                className="mt-0.5 h-3.5 w-3.5 accent-[#d9ad62]"
              />
              <span>
                <span className="block text-[11px] font-semibold text-slate-200">Nur aktive Arten anzeigen</span>
                <span className="block text-[10px] text-slate-500">
                  Filtert Tierlisten automatisch auf die aktuelle In-Game-Uhrzeit.
                </span>
              </span>
            </label>
          </div>
        </section>

        {/* BACKUP */}
        <section className="card p-4 sm:p-5 lg:col-span-2">
          <div className="mb-3 flex items-center gap-2">
            <Database size={16} className="text-brass" />
            <h2 className="text-base font-semibold text-slate-100">Daten & Backup</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="text-[11px] leading-relaxed text-slate-400">
                Exportiere Einstellungen, Fortschritt, Favoriten, Notizen und Map-Pins als JSON. Die Datei kannst du
                jederzeit wieder importieren – auch auf einem anderen Gerät.
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button className="btn btn-primary" onClick={download}>
                  <Download size={14} /> Backup herunterladen
                </button>
                <button className="btn" onClick={copy}>
                  <Copy size={14} /> In Zwischenablage
                </button>
                <button className="btn" onClick={() => fileRef.current?.click()}>
                  <Upload size={14} /> Importieren
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => onFile(e.target.files?.[0])}
                />
              </div>
              <div className="flex items-center gap-2 text-[10px] text-slate-600">
                <HardDrive size={11} />
                Lokaler Speicher: {(bytes / 1024).toFixed(1)} KB belegt
              </div>
            </div>

            <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.04] p-3">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-rose-200">
                <AlertTriangle size={13} /> Alles zurücksetzen
              </div>
              <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">
                Löscht Fortschritt, Notizen, Favoriten, Pins und Einstellungen aus diesem Browser. Ein vorher
                exportiertes Backup kannst du danach wieder importieren.
              </p>
              {confirmReset ? (
                <div className="mt-2 flex gap-1.5">
                  <button
                    className="btn btn-sm border-rose-500/50 bg-rose-500/15 text-rose-200"
                    onClick={() => {
                      resetAll();
                      setConfirmReset(false);
                      notify(true, "Alle lokalen Daten wurden gelöscht.");
                    }}
                  >
                    <RotateCcw size={12} /> Ja, löschen
                  </button>
                  <button className="btn btn-sm" onClick={() => setConfirmReset(false)}>
                    Abbrechen
                  </button>
                </div>
              ) : (
                <button className="btn btn-sm mt-2 text-rose-300" onClick={() => setConfirmReset(true)}>
                  <RotateCcw size={12} /> Daten zurücksetzen
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ÜBER */}
        <section className="card p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <Save size={16} className="text-brass" />
            <h2 className="text-base font-semibold text-slate-100">Über diese App</h2>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            TheHunter Field Guide ist ein privates, nicht kommerzielles Nachschlagewerk. Spieldaten basieren auf dem
            Community-Wiki und eigenen Einträgen; Trophäen-Scores, Gewichte und Fell-Wahrscheinlichkeiten sind
            Richtwerte und können sich mit Patches ändern.
          </p>
          <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
            Tierfotos, Waffen und Karten stammen aus dem theHunter: COTW Community-Wiki (Fandom) und liegen lokal in der
            App – auch ohne Internet verfügbar.
          </p>
          <p className="mt-2 text-[10px] text-slate-600">
            theHunter: Call of the Wild und alle zugehörigen Inhalte sind Eigentum von Expansive Worlds. Diese App
            steht in keiner offiziellen Verbindung zum Entwickler.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="chip">131 Arten</span>
            <span className="chip">20 Reservate</span>
            <span className="chip">Klassen 1–9</span>
            <span className="chip border-moss/30 text-moss">100 % offline</span>
          </div>
        </section>

        {/* KARTEN */}
        <section className="card p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <Image size={16} className="text-brass" />
            <h2 className="text-base font-semibold text-slate-100">Eigene Kartenbilder</h2>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Lege deine Screenshots oder Karten unter{" "}
            <code className="rounded bg-black/40 px-1 text-[10px] text-slate-200">public/maps/&lt;reservat-id&gt;.jpg</code>{" "}
            ab – z. B. <code className="rounded bg-black/40 px-1 text-[10px] text-slate-200">public/maps/hirschfelden.jpg</code>.
            Beim nächsten Laden erscheint das Bild automatisch im Reservat und als Vorschau.
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
            Praktische IDs: hirschfelden, layton, medved, vurhonga, parque, yukon, cuatro, silverridge, teawaroa,
            rancho, mississippi, revontuli, newengland, emerald, sundarpatan, salzwiesen, askiy, torr, intisuyu,
            goodnight.
          </p>
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-ridge/50 bg-black/20 px-2 py-1 text-[10px] text-slate-500">
            <Settings2 size={11} /> Map-Pins werden pro Reservat im Browser gespeichert.
          </div>
        </section>
      </div>
    </div>
  );
}
