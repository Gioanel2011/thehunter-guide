import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Ban,
  Check,
  Clock,
  Copy,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldOff,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAuth, type Profile } from "../store/AuthStore";
import { LoginPage } from "./LoginPage";
import { SectionTitle, EmptyState } from "../components/ui";
import { cn } from "../lib/helpers";
import {
  acceptRequest,
  blockUser,
  isOnline,
  loadSocial,
  removeFriendship,
  searchProfiles,
  sendFriendRequest,
  subscribeFriendships,
  unblockUser,
  type FriendLink,
  type SocialState,
} from "../lib/social";

export function FriendsPage() {
  const { status, cloud, profile } = useAuth();
  const [social, setSocial] = useState<SocialState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Profile[]>([]);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const selfId = profile?.id ?? null;

  const refresh = useCallback(async () => {
    if (!selfId) return;
    try {
      const next = await loadSocial(selfId);
      setSocial(next);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setLoading(false);
    }
  }, [selfId]);

  useEffect(() => {
    if (!selfId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void refresh();
    return subscribeFriendships(selfId, () => void refresh());
  }, [selfId, refresh]);

  const knownIds = useMemo(() => {
    if (!social) return new Set<string>();
    return new Set([
      ...social.friends.map((f) => f.profile.id),
      ...social.incoming.map((f) => f.profile.id),
      ...social.outgoing.map((f) => f.profile.id),
      ...social.blocked.map((p) => p.id),
    ]);
  }, [social]);

  async function run(action: () => Promise<void>, busyKey: string) {
    setBusyId(busyKey);
    setError(null);
    setNotice(null);
    try {
      await action();
      await refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : String(actionError));
    } finally {
      setBusyId(null);
    }
  }

  async function handleSearch() {
    if (!selfId || query.trim().length < 2) return;
    setSearching(true);
    setError(null);
    try {
      const found = await searchProfiles(query, selfId);
      setResults(found);
      if (!found.length) setNotice("Niemanden gefunden – prüfe Schreibweise oder Freundescode.");
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : String(searchError));
    } finally {
      setSearching(false);
    }
  }

  async function handleAdd(target: Profile) {
    if (!selfId) return;
    setBusyId(target.id);
    setError(null);
    setNotice(null);
    try {
      const outcome = await sendFriendRequest(selfId, target.id);
      setNotice(
        outcome === "accepted"
          ? `${target.display_name} ist jetzt dein Freund.`
          : `Anfrage an ${target.display_name} gesendet.`
      );
      setResults((prev) => prev.filter((p) => p.id !== target.id));
      await refresh();
    } catch (addError) {
      setError(addError instanceof Error ? addError.message : String(addError));
    } finally {
      setBusyId(null);
    }
  }

  if (!cloud) {
    return <EmptyState title="Cloud nicht konfiguriert" hint="Freunde brauchen die Supabase-Verbindung (.env)." />;
  }

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-400">
        <Loader2 size={18} className="animate-spin" /> Lade Freundesliste …
      </div>
    );
  }

  if (status !== "signed-in" || !profile) return <LoginPage />;

  return (
    <div className="space-y-5">
      <SectionTitle
        eyebrow="Community"
        title="Freunde"
        description="Füge Jäger über Freundescode oder Benutzernamen hinzu – dann könnt ihr privat chatten und Online-Duelle starten."
        action={
          <button className="btn btn-sm" onClick={() => void refresh()} disabled={loading}>
            <RefreshCw size={13} className={cn(loading && "animate-spin")} /> Aktualisieren
          </button>
        }
      />

      {error && (
        <div className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-200">{error}</div>
      )}
      {notice && (
        <div className="rounded-lg border border-moss/40 bg-moss/10 px-3 py-2 text-[12px] text-moss">{notice}</div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_0.85fr]">
        <section className="card p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <UserPlus size={15} className="text-brass" />
            <h3 className="text-sm font-semibold text-slate-200">Jäger hinzufügen</h3>
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                className="input pl-9"
                placeholder="Benutzername oder Freundescode (z. B. ABCD-2345)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void handleSearch();
                }}
              />
            </div>
            <button className="btn btn-primary" onClick={() => void handleSearch()} disabled={searching || query.trim().length < 2}>
              {searching ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />} Suchen
            </button>
          </div>

          <div className="mt-3 space-y-2">
            {results.length === 0 && (
              <p className="text-[11.5px] text-slate-600">
                Tipp: Dein eigener Freundescode steht rechts – schick ihn einfach per Discord.
              </p>
            )}
            {results.map((person) => {
              const already = knownIds.has(person.id);
              return (
                <div
                  key={person.id}
                  className="flex items-center gap-2 rounded-lg border border-ridge/60 bg-black/20 px-3 py-2"
                >
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[12px] font-bold text-black/80"
                    style={{ background: person.color }}
                  >
                    {person.display_name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[12.5px] font-medium text-slate-200">{person.display_name}</span>
                      <span className={cn("h-1.5 w-1.5 rounded-full", isOnline(person) ? "bg-moss" : "bg-slate-600")} />
                    </div>
                    <div className="truncate text-[10.5px] text-slate-500">
                      @{person.username} · {person.friend_code}
                    </div>
                  </div>
                  {already ? (
                    <span className="text-[10.5px] text-slate-500">bereits verbunden</span>
                  ) : (
                    <button
                      className="btn btn-sm border-brass/40 text-brass-soft"
                      onClick={() => void handleAdd(person)}
                      disabled={busyId === person.id}
                    >
                      {busyId === person.id ? <Loader2 size={12} className="animate-spin" /> : <UserPlus size={12} />} Anfragen
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="card p-4 sm:p-5">
          <div className="label mb-2">Dein Freundescode</div>
          <div className="flex items-center gap-2">
            <span className="font-display text-xl tracking-[0.16em] text-brass-soft">{profile.friend_code}</span>
            <button
              className="btn btn-sm ml-auto"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(profile.friend_code);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                } catch {
                  /* Zwischenablage nicht verfügbar */
                }
              }}
            >
              {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? "Kopiert" : "Kopieren"}
            </button>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Angemeldet als <span className="text-slate-300">@{profile.username}</span>
          </p>
          <Link to="/konto" className="btn btn-sm mt-3 w-full justify-center">
            Profil bearbeiten
          </Link>
        </section>
      </div>

      {social && social.incoming.length > 0 && (
        <section className="card border-brass/30 p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <UserPlus size={15} className="text-brass" />
            <h3 className="text-sm font-semibold text-slate-200">Freundschaftsanfragen</h3>
            <span className="rounded-full bg-brass/20 px-2 py-0.5 text-[10px] font-bold text-brass-soft">
              {social.incoming.length}
            </span>
          </div>
          <div className="space-y-2">
            {social.incoming.map((request) => (
              <PersonRow key={request.friendshipId} link={request}>
                <button
                  className="btn btn-sm border-moss/50 text-moss"
                  disabled={busyId === request.friendshipId}
                  onClick={() => void run(() => acceptRequest(request.friendshipId), request.friendshipId)}
                >
                  <Check size={12} /> Annehmen
                </button>
                <button
                  className="btn btn-sm"
                  disabled={busyId === request.friendshipId}
                  onClick={() => void run(() => removeFriendship(request.friendshipId), request.friendshipId)}
                >
                  <X size={12} /> Ablehnen
                </button>
              </PersonRow>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-2 flex items-center gap-2">
          <Users size={15} className="text-moss" />
          <h3 className="text-sm font-semibold text-slate-200">Deine Freunde</h3>
          <span className="text-[11px] text-slate-500">{social?.friends.length ?? 0}</span>
        </div>
        {loading && !social ? (
          <div className="card flex items-center gap-2 px-4 py-6 text-[12px] text-slate-400">
            <Loader2 size={14} className="animate-spin" /> Lade …
          </div>
        ) : social && social.friends.length > 0 ? (
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {social.friends.map((friend) => (
              <div key={friend.friendshipId} className="card p-3">
                <div className="flex items-center gap-2">
                  <span
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[13px] font-bold text-black/80"
                    style={{ background: friend.profile.color }}
                  >
                    {friend.profile.display_name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[12.5px] font-medium text-slate-200">
                        {friend.profile.display_name}
                      </span>
                      <span
                        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", isOnline(friend.profile) ? "bg-moss" : "bg-slate-600")}
                        title={isOnline(friend.profile) ? "online" : "offline"}
                      />
                    </div>
                    <div className="truncate text-[10.5px] text-slate-500">@{friend.profile.username}</div>
                  </div>
                </div>
                <div className="mt-2.5 flex gap-1.5">
                  <Link to={`/chat/${friend.profile.id}`} className="btn btn-sm flex-1 justify-center border-moss/40 text-moss">
                    <MessageCircle size={12} /> Chat
                  </Link>
                  <button
                    className="btn btn-sm"
                    title="Freund entfernen"
                    disabled={busyId === friend.friendshipId}
                    onClick={() => void run(() => removeFriendship(friend.friendshipId), friend.friendshipId)}
                  >
                    <Trash2 size={12} />
                  </button>
                  <button
                    className="btn btn-sm border-red-400/30 text-red-200"
                    title="Blockieren"
                    disabled={busyId === friend.friendshipId}
                    onClick={() => void run(() => blockUser(profile.id, friend.profile.id), friend.friendshipId)}
                  >
                    <Ban size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Noch keine Freunde"
            hint="Teile deinen Freundescode oder suche nach dem Benutzernamen deines Bruders."
            icon={<Users size={28} />}
          />
        )}
      </section>

      {social && social.outgoing.length > 0 && (
        <section className="card p-4 sm:p-5">
          <div className="mb-2 flex items-center gap-2">
            <Clock size={14} className="text-slate-400" />
            <h3 className="text-sm font-semibold text-slate-200">Gesendete Anfragen</h3>
          </div>
          <div className="space-y-2">
            {social.outgoing.map((request) => (
              <PersonRow key={request.friendshipId} link={request} muted>
                <button
                  className="btn btn-sm"
                  disabled={busyId === request.friendshipId}
                  onClick={() => void run(() => removeFriendship(request.friendshipId), request.friendshipId)}
                >
                  <X size={12} /> Zurückziehen
                </button>
              </PersonRow>
            ))}
          </div>
        </section>
      )}

      {social && social.blocked.length > 0 && (
        <section className="card p-4 sm:p-5">
          <div className="mb-2 flex items-center gap-2">
            <ShieldOff size={14} className="text-red-300" />
            <h3 className="text-sm font-semibold text-slate-200">Blockiert</h3>
          </div>
          <div className="space-y-2">
            {social.blocked.map((person) => (
              <div key={person.id} className="flex items-center gap-2 rounded-lg border border-ridge/60 bg-black/20 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] text-slate-300">{person.display_name}</div>
                  <div className="truncate text-[10.5px] text-slate-500">@{person.username}</div>
                </div>
                <button
                  className="btn btn-sm"
                  disabled={busyId === person.id}
                  onClick={() => void run(() => unblockUser(profile.id, person.id), person.id)}
                >
                  Entblocken
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function PersonRow({
  link,
  children,
  muted = false,
}: {
  link: FriendLink;
  children: ReactNode;
  muted?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-lg border border-ridge/60 bg-black/20 px-3 py-2",
        muted && "opacity-80"
      )}
    >
      <span
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[12px] font-bold text-black/80"
        style={{ background: link.profile.color }}
      >
        {link.profile.display_name.slice(0, 1).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[12.5px] font-medium text-slate-200">{link.profile.display_name}</span>
          <span className={cn("h-1.5 w-1.5 rounded-full", isOnline(link.profile) ? "bg-moss" : "bg-slate-600")} />
        </div>
        <div className="truncate text-[10.5px] text-slate-500">@{link.profile.username}</div>
      </div>
      {children}
    </div>
  );
}
