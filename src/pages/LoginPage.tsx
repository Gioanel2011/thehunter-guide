import { Link, Navigate } from "react-router-dom";
import { AlertTriangle, CloudOff, Loader2, Lock, ShieldCheck, Users } from "lucide-react";
import { useAuth } from "../store/AuthStore";

function DiscordIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M20.32 4.37a19.8 19.8 0 0 0-4.93-1.52.07.07 0 0 0-.08.04c-.21.38-.45.87-.61 1.26a18.3 18.3 0 0 0-5.4 0 12.6 12.6 0 0 0-.62-1.26.08.08 0 0 0-.08-.04 19.74 19.74 0 0 0-4.93 1.52.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06a.08.08 0 0 0 .03.05 19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .09-.03c.46-.63.87-1.29 1.22-1.99a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.9.08.08 0 0 1-.01-.13l.37-.29a.07.07 0 0 1 .08-.01 14.2 14.2 0 0 0 12.06 0 .07.07 0 0 1 .08.01l.37.29a.08.08 0 0 1-.01.13c-.6.35-1.22.65-1.87.9a.08.08 0 0 0-.04.11c.36.7.77 1.36 1.22 1.99a.08.08 0 0 0 .09.03 19.84 19.84 0 0 0 6-3.03.08.08 0 0 0 .03-.05c.5-5.18-.84-9.67-3.54-13.66a.06.06 0 0 0-.03-.03ZM8.02 15.33c-1.18 0-2.15-1.08-2.15-2.41s.95-2.42 2.15-2.42c1.21 0 2.17 1.09 2.15 2.42 0 1.33-.95 2.41-2.15 2.41Zm7.97 0c-1.18 0-2.15-1.08-2.15-2.41s.95-2.42 2.15-2.42c1.21 0 2.17 1.09 2.15 2.42 0 1.33-.94 2.41-2.15 2.41Z" />
    </svg>
  );
}

export function LoginPage() {
  const { status, cloud, signIn, busy, error, clearError } = useAuth();

  if (status === "signed-in") return <Navigate to="/konto" replace />;

  return (
    <div className="mx-auto max-w-xl">
      <div className="card overflow-hidden">
        <div className="border-b border-ridge/60 bg-gradient-to-br from-[#5865F2]/15 via-transparent to-brass/10 px-5 py-6 sm:px-7">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl border border-[#5865F2]/40 bg-[#5865F2]/15 text-[#b9bcf8]">
              <DiscordIcon size={22} />
            </div>
            <div>
              <h1 className="font-display text-xl font-semibold text-slate-100">Anmelden</h1>
              <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500">
                Konto · Freunde · Chat · Online-Duell
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4 px-5 py-5 sm:px-7">
          {!cloud && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[12px] text-amber-200">
              <CloudOff size={15} className="mt-0.5 shrink-0" />
              <span>
                Keine Cloud-Konfiguration gefunden. Trage <code>VITE_SUPABASE_URL</code> und{" "}
                <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in die <code>.env</code> ein und starte neu.
              </span>
            </div>
          )}

          <button
            onClick={() => {
              clearError();
              void signIn();
            }}
            disabled={!cloud || busy || status === "loading"}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#5865F2]/60 bg-[#5865F2] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#5865F2]/20 transition hover:bg-[#4752c4] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? <Loader2 size={17} className="animate-spin" /> : <DiscordIcon />}
            {busy ? "Weiterleitung …" : "Mit Discord anmelden"}
          </button>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-200">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <ul className="space-y-2 text-[12px] text-slate-400">
            <li className="flex items-start gap-2">
              <Users size={14} className="mt-0.5 shrink-0 text-moss" />
              Freunde per Freundescode hinzufügen, privater Chat mit Filter.
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck size={14} className="mt-0.5 shrink-0 text-moss" />
              Tracker &amp; Favoriten werden optional mit dem Konto gesichert.
            </li>
            <li className="flex items-start gap-2">
              <Lock size={14} className="mt-0.5 shrink-0 text-moss" />
              Kein Passwort bei uns gespeichert – die Anmeldung läuft über Discord.
            </li>
          </ul>

          <div className="rounded-lg border border-ridge/60 bg-black/20 px-3 py-2.5 text-[11.5px] text-slate-500">
            <span className="font-semibold text-slate-300">Ohne Konto weiter?</span> Kein Problem – der komplette
            Guide, der Trophäen-Tracker und die LAN-Challenge funktionieren auch ohne Anmeldung.{" "}
            <Link to="/ueberblick" className="text-brass-soft underline decoration-brass/40 hover:text-brass">
              Zurück zum Überblick
            </Link>
          </div>

          <p className="text-[10.5px] leading-relaxed text-slate-600">
            Beim Anmelden werden Discord-Name, Avatar und deine Freundesliste gespeichert. Chats liegen
            serverseitig gefiltert in der Datenbank und können jederzeit über dein Konto gelöscht werden.
          </p>
        </div>
      </div>
    </div>
  );
}
