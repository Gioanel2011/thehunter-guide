import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Crown,
  Globe2,
  KeyRound,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Swords,
  Users,
} from "lucide-react";
import { useAuth } from "../store/AuthStore";
import { LoginPage } from "./LoginPage";
import { EmptyState, SectionTitle } from "../components/ui";
import { cn } from "../lib/helpers";
import { RESERVES_BY_ID } from "../data/reserves";
import {
  MAX_LOBBY_PLAYERS,
  createLobby,
  defaultSetup,
  joinLobbyByCode,
  listPublicLobbies,
  normalizeCode,
  type PublicLobby,
} from "../lib/lobbies";

export function OnlinePage() {
  const { status, cloud, profile } = useAuth();
  const navigate = useNavigate();

  const [lobbies, setLobbies] = useState<PublicLobby[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);

  const [joinCode, setJoinCode] = useState("");
  const [joining, setJoining] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const list = await listPublicLobbies();
      setLobbies(list);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status !== "signed-in" || !profile) return;
    setLoading(true);
    void refresh();
    const timer = window.setInterval(() => void refresh(), 8000);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [status, profile, refresh]);

  async function handleCreate() {
    if (!profile || creating) return;
    setCreating(true);
    setError(null);
    try {
      const lobby = await createLobby(profile, {
        title: title.trim() || `Jagd von ${profile.display_name}`,
        isPublic,
        setup: defaultSetup(),
      });
      navigate(`/online/${lobby.code}`);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : String(createError));
    } finally {
      setCreating(false);
    }
  }

  async function handleJoin(code: string, key: string) {
    if (!profile || joining) return;
    setJoining(key);
    setError(null);
    try {
      const lobby = await joinLobbyByCode(code, profile.display_name);
      navigate(`/online/${lobby.code}`);
    } catch (joinError) {
      setError(joinError instanceof Error ? joinError.message : String(joinError));
    } finally {
      setJoining(null);
    }
  }

  if (!cloud) {
    return (
      <EmptyState
        title="Cloud nicht konfiguriert"
        hint="Online-Lobbys brauchen die Supabase-Verbindung (.env). Der lokale Challenge-Modus funktioniert weiterhin offline."
      />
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
        <div className="mx-auto max-w-xl rounded-xl border border-moss/30 bg-moss/[0.07] px-4 py-3 text-[12px] leading-relaxed text-slate-300">
          <b className="text-slate-100">Online-Duell:</b> Melde dich mit Discord an, um öffentliche Lobbys zu sehen,
          eine eigene Lobby zu erstellen oder mit einem Code beizutreten. Der lokale Challenge-Modus bleibt ohne Login
          nutzbar.
        </div>
        <LoginPage />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <SectionTitle
        eyebrow="Multiplayer"
        title="Online-Duell"
        description="2–4 Jäger, eigenes Reservat, gemeinsame Wertung: Erstelle eine Lobby oder tritt über Code bzw. öffentliche Liste bei. Jeder trägt nur die eigenen Erlegungen ein."
        action={
          <button className="btn btn-sm" onClick={() => void refresh()} disabled={loading}>
            <RefreshCw size={13} className={cn(loading && "animate-spin")} /> Aktualisieren
          </button>
        }
      />

      {error && (
        <div className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-200">
          {error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-4">
          <section className="card p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <Plus size={15} className="text-brass" />
              <h3 className="text-sm font-semibold text-slate-200">Neue Lobby erstellen</h3>
            </div>
            <label className="label mb-1 block" htmlFor="lobby-title">
              Lobby-Name
            </label>
            <input
              id="lobby-title"
              className="input"
              maxLength={48}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`z. B. Hirschfelden-Duell`}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleCreate();
              }}
            />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsPublic(true)}
                className={cn(
                  "rounded-xl border p-2.5 text-left transition",
                  isPublic ? "border-moss/50 bg-moss/[0.08]" : "border-ridge/60 bg-black/20 hover:border-ridge"
                )}
              >
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-100">
                  <Globe2 size={13} className="text-moss" /> Öffentlich
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                  Erscheint in der Liste, jeder kann beitreten.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setIsPublic(false)}
                className={cn(
                  "rounded-xl border p-2.5 text-left transition",
                  !isPublic ? "border-brass/50 bg-brass/[0.08]" : "border-ridge/60 bg-black/20 hover:border-ridge"
                )}
              >
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-100">
                  <Lock size={13} className="text-brass" /> Privat (Code)
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                  Nur wer den 6-stelligen Code kennt, kommt rein.
                </p>
              </button>
            </div>
            <button className="btn btn-primary mt-3 w-full justify-center" onClick={() => void handleCreate()} disabled={creating}>
              {creating ? <Loader2 size={14} className="animate-spin" /> : <Swords size={14} />} Lobby erstellen
            </button>
            <p className="mt-2 text-[10.5px] leading-relaxed text-slate-500">
              In der Lobby stellst du Modus, Zielpunkte, Best-of und Reservat ein und startest das Match, sobald alle da
              sind. Freunde kannst du auch direkt einladen – der Link enthält den Code.
            </p>
          </section>

          <section className="card p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <KeyRound size={15} className="text-moss" />
              <h3 className="text-sm font-semibold text-slate-200">Mit Code beitreten</h3>
            </div>
            <div className="flex gap-2">
              <input
                className="input font-display tracking-[0.18em] uppercase"
                maxLength={8}
                value={joinCode}
                onChange={(e) => setJoinCode(normalizeCode(e.target.value))}
                placeholder="ABC123"
                aria-label="Lobby-Code"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && joinCode.length >= 4) void handleJoin(joinCode, "code");
                }}
              />
              <button
                className="btn btn-primary shrink-0"
                disabled={joinCode.length < 4 || joining !== null}
                onClick={() => void handleJoin(joinCode, "code")}
              >
                {joining === "code" ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />} Beitreten
              </button>
            </div>
            <p className="mt-2 text-[10.5px] text-slate-500">
              Code nicht nötig? Öffentliche Lobbys findest du rechts in der Liste.
            </p>
          </section>

          <Link to="/challenge" className="btn w-full justify-center text-[11.5px]">
            <Swords size={13} /> Lokales Challenge-Duell (offline &amp; LAN)
          </Link>
        </div>

        <section>
          <div className="mb-2 flex items-center gap-2">
            <Globe2 size={15} className="text-moss" />
            <h3 className="text-sm font-semibold text-slate-200">Öffentliche Lobbys</h3>
            <span className="text-[11px] text-slate-500">{lobbies?.length ?? 0}</span>
          </div>
          {loading && !lobbies ? (
            <div className="card flex items-center gap-2 px-4 py-8 text-[12px] text-slate-400">
              <Loader2 size={14} className="animate-spin" /> Lade Lobbys …
            </div>
          ) : !lobbies || lobbies.length === 0 ? (
            <EmptyState
              title="Keine öffentlichen Lobbys"
              hint="Erstelle links die erste Lobby – oder nutze den Code eines Freundes."
              icon={<Globe2 size={26} />}
            />
          ) : (
            <div className="space-y-2">
              {lobbies.map(({ lobby, players }) => {
                const host = players.find((p) => p.user_id === lobby.host);
                const full = players.length >= MAX_LOBBY_PLAYERS;
                const reserve = lobby.reserve_id ? RESERVES_BY_ID[lobby.reserve_id as keyof typeof RESERVES_BY_ID] : null;
                return (
                  <div key={lobby.id} className="card flex flex-wrap items-center gap-3 p-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-[13px] font-semibold text-slate-100">{lobby.title}</span>
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide",
                            lobby.status === "running"
                              ? "border-brass/40 bg-brass/10 text-brass-soft"
                              : "border-moss/40 bg-moss/10 text-moss"
                          )}
                        >
                          {lobby.status === "running" ? "Läuft" : "Wartet"}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Crown size={10} className="text-brass" /> {host?.display_name ?? "Unbekannt"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users size={10} /> {players.length}/{MAX_LOBBY_PLAYERS}
                        </span>
                        <span>
                          {lobby.mode === "points"
                            ? `Punktejagd${lobby.state?.setup?.targetPoints ? ` bis ${lobby.state.setup.targetPoints}` : ""}`
                            : `Runden-Duell · Best of ${lobby.state?.setup?.bestOf ?? 3}`}
                        </span>
                        {reserve && lobby.mode === "points" && <span>{reserve.name}</span>}
                      </div>
                    </div>
                    <button
                      className="btn btn-sm border-moss/40 text-moss"
                      disabled={full || joining !== null}
                      onClick={() => void handleJoin(lobby.code, lobby.id)}
                      title={full ? "Lobby ist voll" : "Lobby beitreten"}
                    >
                      {joining === lobby.id ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <ArrowRight size={12} />
                      )}
                      {full ? "Voll" : lobby.status === "running" ? "Zuschauen" : "Beitreten"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
