import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Check,
  Cloud,
  CloudOff,
  Copy,
  Loader2,
  LogOut,
  RefreshCw,
  Save,
  ShieldAlert,
  Trash2,
  UserRound,
} from "lucide-react";
import { useAuth } from "../store/AuthStore";
import { useApp } from "../store/AppStore";
import { useCloudSync } from "../components/CloudSyncBridge";
import { LoginPage } from "./LoginPage";
import { SectionTitle, Stat } from "../components/ui";
import { cn } from "../lib/helpers";

const COLORS = ["#d9ad62", "#7fb7d9", "#6fae83", "#e489d8", "#e0a26a", "#9d8cf0"];

function formatTimestamp(iso: string | null): string {
  if (!iso) return "noch nie";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "unbekannt";
  return date.toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AccountPage() {
  const { status, cloud, profile, user, busy, error, clearError, signOut, saveProfile, deleteAccount, refreshProfile } =
    useAuth();
  const { stats } = useApp();
  const { lastSync, syncing, error: syncError, pushNow } = useCloudSync();

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name);
    setUsername(profile.username);
    setColor(profile.color || COLORS[0]);
  }, [profile]);

  const dirty = useMemo(() => {
    if (!profile) return false;
    return (
      displayName.trim() !== profile.display_name ||
      username.trim() !== profile.username ||
      color !== profile.color
    );
  }, [profile, displayName, username, color]);

  if (!cloud) {
    return (
      <div className="mx-auto max-w-2xl">
        <SectionTitle eyebrow="Konto" title="Cloud nicht konfiguriert" />
        <div className="card flex items-start gap-3 p-5 text-[12.5px] text-slate-400">
          <CloudOff size={18} className="mt-0.5 shrink-0 text-amber-300" />
          <div>
            <p className="font-semibold text-slate-200">Keine Supabase-Zugangsdaten gefunden.</p>
            <p className="mt-1">
              Trage in der Datei <code className="rounded bg-black/40 px-1">.env</code> die Werte{" "}
              <code className="rounded bg-black/40 px-1">VITE_SUPABASE_URL</code> und{" "}
              <code className="rounded bg-black/40 px-1">VITE_SUPABASE_PUBLISHABLE_KEY</code> ein und starte die App
              neu. Ohne Cloud bleibt der Guide vollständig nutzbar.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-400">
        <Loader2 size={18} className="animate-spin" /> Anmeldung wird geprüft …
      </div>
    );
  }

  if (status !== "signed-in" || !profile) {
    return (
      <div className="space-y-4">
        <LoginPage />
        {status === "signed-in" && !profile && (
          <div className="mx-auto max-w-xl rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[12px] text-amber-200">
            <div className="flex items-center justify-between gap-2">
              <span>Profil konnte nicht geladen werden. Wurde das Datenbank-Schema schon ausgeführt?</span>
              <button className="btn btn-sm" onClick={() => void refreshProfile()}>
                <RefreshCw size={13} /> Erneut
              </button>
            </div>
            {error && <p className="mt-1 text-[11px] text-amber-100/80">{error}</p>}
          </div>
        )}
      </div>
    );
  }

  async function handleSave() {
    clearError();
    setSaveMessage(null);
    const problem = await saveProfile({ display_name: displayName, username, color });
    setSaveMessage(problem ?? "Gespeichert.");
  }

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(profile!.friend_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-5">
      <SectionTitle
        eyebrow="Konto"
        title="Dein Profil"
        description="Anzeigename, Benutzername und Freundescode – damit finden euch die anderen Jäger."
      />

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="card p-4 sm:p-5">
          <div className="flex items-center gap-3">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt=""
                className="h-14 w-14 rounded-xl border border-ridge/70 object-cover"
              />
            ) : (
              <div className="grid h-14 w-14 place-items-center rounded-xl border border-ridge/70 bg-black/30 text-slate-400">
                <UserRound size={24} />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: profile.color }} />
                <h3 className="truncate font-display text-lg text-slate-100">{profile.display_name}</h3>
              </div>
              <p className="truncate text-[11.5px] text-slate-500">@{profile.username}</p>
              <p className="truncate text-[10.5px] text-slate-600">
                Discord: {user?.user_metadata?.user_name ? `@${user.user_metadata.user_name}` : "verbunden"}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-brass/25 bg-brass/[0.07] p-3">
            <div className="label mb-1">Freundescode</div>
            <div className="flex items-center gap-2">
              <span className="font-display text-xl tracking-[0.18em] text-brass-soft">{profile.friend_code}</span>
              <button className="btn btn-sm ml-auto" onClick={() => void handleCopyCode()}>
                {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? "Kopiert" : "Kopieren"}
              </button>
            </div>
            <p className="mt-1.5 text-[10.5px] text-slate-500">
              Diesen Code (oder deinen Benutzernamen) geben Freunde ein, um dich hinzuzufügen.
            </p>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <label className="label mb-1 block" htmlFor="display-name">
                Anzeigename
              </label>
              <input
                id="display-name"
                className="input"
                value={displayName}
                maxLength={32}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
            <div>
              <label className="label mb-1 block" htmlFor="username">
                Benutzername
              </label>
              <input
                id="username"
                className="input"
                value={username}
                maxLength={24}
                onChange={(e) => setUsername(e.target.value)}
              />
              <p className="mt-1 text-[10px] text-slate-600">3–24 Zeichen: Buchstaben, Zahlen, . _ -</p>
            </div>
            <div>
              <span className="label mb-1 block">Farbe</span>
              <div className="flex flex-wrap gap-2">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    aria-label={`Farbe ${c}`}
                    className={cn(
                      "h-7 w-7 rounded-full border-2 transition",
                      color === c ? "border-white/80 scale-110" : "border-transparent opacity-70 hover:opacity-100"
                    )}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button className="btn btn-primary" onClick={() => void handleSave()} disabled={!dirty || busy}>
                <Save size={14} /> Speichern
              </button>
              {saveMessage && <span className="text-[11px] text-slate-400">{saveMessage}</span>}
            </div>
          </div>
        </section>

        <div className="space-y-4">
          <section className="card p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <Cloud size={15} className="text-moss" />
              <h3 className="text-sm font-semibold text-slate-200">Cloud-Sicherung</h3>
              {syncing && <Loader2 size={13} className="animate-spin text-slate-500" />}
            </div>
            <p className="text-[11.5px] text-slate-400">
              Tracker, Favoriten und Karten-Pins werden mit deinem Konto gesichert. Lokal bleibt alles
              offline verfügbar; beim Anmelden werden beide Stände zusammengeführt.
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-white/[0.03] px-2 py-1.5">
                <div className="font-display text-lg text-brass-soft tabular-nums">{stats.diamonds}</div>
                <div className="text-[9px] uppercase tracking-wide text-slate-500">Diamanten</div>
              </div>
              <div className="rounded-lg bg-white/[0.03] px-2 py-1.5">
                <div className="font-display text-lg text-fuchsia-200 tabular-nums">{stats.greatOnes}</div>
                <div className="text-[9px] uppercase tracking-wide text-slate-500">Great Ones</div>
              </div>
              <div className="rounded-lg bg-white/[0.03] px-2 py-1.5">
                <div className="font-display text-lg text-slate-200 tabular-nums">{stats.tracked}</div>
                <div className="text-[9px] uppercase tracking-wide text-slate-500">Arten</div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>Letzte Sicherung: {formatTimestamp(lastSync)}</span>
              <button className="btn btn-sm" onClick={() => void pushNow()}>
                <RefreshCw size={12} /> Jetzt sichern
              </button>
            </div>
            {syncError && (
              <p className="mt-2 rounded border border-amber-400/30 bg-amber-400/10 px-2 py-1 text-[11px] text-amber-200">
                {syncError}
              </p>
            )}
          </section>

          <section className="card p-4 sm:p-5">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-200">
              <ShieldAlert size={15} className="text-amber-300" /> Konto
            </h3>
            <div className="space-y-2">
              <button className="btn w-full justify-start" onClick={() => void signOut()} disabled={busy}>
                <LogOut size={14} /> Abmelden
              </button>
              <Link to="/einstellungen" className="btn w-full justify-start">
                <Cloud size={14} /> Backup exportieren / importieren
              </Link>

              {!confirmDelete ? (
                <button
                  className="btn w-full justify-start border-red-400/30 text-red-200 hover:bg-red-500/10"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 size={14} /> Konto löschen
                </button>
              ) : (
                <div className="rounded-lg border border-red-400/30 bg-red-500/10 p-3">
                  <p className="text-[11.5px] text-red-100">
                    Wirklich löschen? Profil, Freundschaften, Chats und Cloud-Sicherung werden dauerhaft entfernt.
                  </p>
                  <div className="mt-2 flex gap-2">
                    <button
                      className="btn btn-sm border-red-400/40 text-red-100"
                      disabled={busy}
                      onClick={async () => {
                        const problem = await deleteAccount();
                        if (problem) setSaveMessage(problem);
                        setConfirmDelete(false);
                      }}
                    >
                      {busy ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />} Endgültig löschen
                    </button>
                    <button className="btn btn-sm" onClick={() => setConfirmDelete(false)}>
                      Abbrechen
                    </button>
                  </div>
                </div>
              )}
            </div>
            {error && (
              <p className="mt-2 flex items-start gap-1.5 text-[11px] text-red-200">
                <AlertTriangle size={12} className="mt-0.5" /> {error}
              </p>
            )}
          </section>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <Stat value={stats.kills} label="Kills" hint="lokal & im Konto gesichert" />
        <Stat value={stats.furs} label="Fellfarben" hint="gesammelt" />
        <Stat value={`${stats.goldSpecies} Arten`} label="Gold" hint="Checkliste" />
      </div>
    </div>
  );
}
