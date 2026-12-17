import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  Flag,
  Loader2,
  MessageCircle,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAuth } from "../store/AuthStore";
import { LoginPage } from "./LoginPage";
import { SectionTitle, EmptyState } from "../components/ui";
import { cn } from "../lib/helpers";
import { isOnline, loadSocial, subscribeFriendships, type SocialState } from "../lib/social";
import {
  fetchRecentMessages,
  formatChatTime,
  markThreadRead,
  reportMessage,
  sendMessage,
  subscribeMessages,
  type ChatMessage,
} from "../lib/chat";

export function ChatPage() {
  const { status, cloud, profile } = useAuth();
  const { id: routeId } = useParams();
  const navigate = useNavigate();

  const [social, setSocial] = useState<SocialState | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [reported, setReported] = useState<Set<string>>(new Set());
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const me = profile?.id ?? null;

  const activeId = routeId ?? social?.friends[0]?.profile.id ?? null;
  const activeFriend = social?.friends.find((f) => f.profile.id === activeId) ?? null;

  const refreshSocial = useCallback(async () => {
    if (!me) return;
    try {
      setSocial(await loadSocial(me));
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setLoading(false);
    }
  }, [me]);

  useEffect(() => {
    if (!me) {
      setLoading(false);
      return;
    }
    void refreshSocial();
    return subscribeFriendships(me, () => void refreshSocial());
  }, [me, refreshSocial]);

  useEffect(() => {
    if (!me) return;
    let cancelled = false;
    (async () => {
      try {
        const recent = await fetchRecentMessages(me);
        if (!cancelled) setMessages(recent);
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : String(loadError));
      }
    })();
    const stop = subscribeMessages(me, (message) => {
      setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
      if (message.recipient === me && message.sender === activeId) {
        void markThreadRead(me, message.sender);
      }
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, [me, activeId]);

  const thread = useMemo(() => {
    if (!me || !activeId) return [] as ChatMessage[];
    return messages
      .filter(
        (m) =>
          (m.sender === me && m.recipient === activeId) || (m.sender === activeId && m.recipient === me)
      )
      .slice(-200);
  }, [messages, me, activeId]);

  const unreadByFriend = useMemo(() => {
    const map = new Map<string, number>();
    if (!me) return map;
    for (const m of messages) {
      if (m.recipient === me && !m.read_at) {
        map.set(m.sender, (map.get(m.sender) ?? 0) + 1);
      }
    }
    return map;
  }, [messages, me]);

  const lastByFriend = useMemo(() => {
    const map = new Map<string, ChatMessage>();
    if (!me) return map;
    for (const m of messages) {
      const other = m.sender === me ? m.recipient : m.sender;
      map.set(other, m);
    }
    return map;
  }, [messages, me]);

  // Beim Öffnen als gelesen markieren
  useEffect(() => {
    if (!me || !activeId) return;
    if (!(unreadByFriend.get(activeId) ?? 0)) return;
    void markThreadRead(me, activeId).then(() => {
      setMessages((prev) =>
        prev.map((m) =>
          m.sender === activeId && m.recipient === me && !m.read_at
            ? { ...m, read_at: new Date().toISOString() }
            : m
        )
      );
    });
  }, [me, activeId, unreadByFriend]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [thread.length, activeId]);

  async function handleSend() {
    if (!me || !activeId || !draft.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      const created = await sendMessage(me, activeId, draft);
      setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]));
      setDraft("");
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : String(sendError));
    } finally {
      setSending(false);
    }
  }

  if (!cloud) {
    return <EmptyState title="Cloud nicht konfiguriert" hint="Der private Chat benötigt die Supabase-Verbindung." />;
  }
  if (status === "loading") {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-400">
        <Loader2 size={18} className="animate-spin" /> Lade Chat …
      </div>
    );
  }
  if (status !== "signed-in" || !profile) return <LoginPage />;

  const friends = social?.friends ?? [];

  return (
    <div className="space-y-4">
      <SectionTitle
        eyebrow="Privat"
        title="Chat"
        description="Nur zwischen bestätigten Freunden. Nachrichten werden serverseitig auf Schimpfwörter geprüft und maskiert."
      />

      {error && (
        <div className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-200">{error}</div>
      )}

      {loading ? (
        <div className="card flex items-center gap-2 px-4 py-8 text-[12px] text-slate-400">
          <Loader2 size={15} className="animate-spin" /> Lade Unterhaltungen …
        </div>
      ) : friends.length === 0 ? (
        <EmptyState
          title="Noch keine Unterhaltungen"
          hint="Chats sind nur mit bestätigten Freunden möglich."
          icon={<MessageCircle size={26} />}
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-[290px_1fr]">
          {/* Unterhaltungsliste */}
          <aside className="card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-ridge/60 px-3 py-2">
              <Users size={13} className="text-slate-500" />
              <span className="label">Freunde</span>
              <Link to="/freunde" className="ml-auto text-[10.5px] text-brass-soft hover:text-brass">
                verwalten
              </Link>
            </div>
            <ul className="max-h-[420px] divide-y divide-ridge/40 overflow-y-auto lg:max-h-[540px]">
              {friends.map((friend) => {
                const other = friend.profile.id;
                const last = lastByFriend.get(other);
                const unread = unreadByFriend.get(other) ?? 0;
                const active = other === activeId;
                return (
                  <li key={friend.friendshipId}>
                    <button
                      onClick={() => navigate(`/chat/${other}`)}
                      className={cn(
                        "flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition",
                        active ? "bg-brass/10" : "hover:bg-white/[0.03]"
                      )}
                    >
                      <span
                        className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full text-[12px] font-bold text-black/80"
                        style={{ background: friend.profile.color }}
                      >
                        {friend.profile.display_name.slice(0, 1).toUpperCase()}
                        <span
                          className={cn(
                            "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0d1512]",
                            isOnline(friend.profile) ? "bg-moss" : "bg-slate-600"
                          )}
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-[12.5px] font-medium text-slate-200">
                            {friend.profile.display_name}
                          </span>
                          {last && (
                            <span className="ml-auto shrink-0 text-[9.5px] text-slate-600">
                              {formatChatTime(last.created_at)}
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5">
                          <span className="truncate text-[10.5px] text-slate-500">
                            {last
                              ? `${last.sender === me ? "Du: " : ""}${last.body}`
                              : "Noch keine Nachricht"}
                          </span>
                          {unread > 0 && (
                            <span className="ml-auto shrink-0 rounded-full bg-brass px-1.5 text-[9.5px] font-bold text-black">
                              {unread}
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Verlauf */}
          <section className="card flex min-h-[420px] flex-col overflow-hidden">
            {activeFriend ? (
              <>
                <header className="flex items-center gap-2 border-b border-ridge/60 px-3 py-2">
                  <span
                    className="grid h-8 w-8 place-items-center rounded-full text-[11px] font-bold text-black/80"
                    style={{ background: activeFriend.profile.color }}
                  >
                    {activeFriend.profile.display_name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-medium text-slate-200">
                      {activeFriend.profile.display_name}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {isOnline(activeFriend.profile) ? "online" : "zuletzt gesehen: " + formatChatTime(activeFriend.profile.last_seen)}
                    </div>
                  </div>
                  <span className="ml-auto hidden items-center gap-1 text-[10px] text-slate-600 sm:flex">
                    <ShieldCheck size={11} /> Filter aktiv
                  </span>
                </header>

                <div className="flex-1 space-y-2 overflow-y-auto px-3 py-3 lg:max-h-[440px]">
                  {thread.length === 0 && (
                    <p className="py-10 text-center text-[11.5px] text-slate-600">
                      Noch keine Nachrichten – schreib die erste.
                    </p>
                  )}
                  {thread.map((message) => {
                    const mine = message.sender === me;
                    return (
                      <div key={message.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                        <div className={cn("group max-w-[78%]", mine && "items-end")}>
                          <div
                            className={cn(
                              "rounded-2xl px-3 py-2 text-[12.5px] leading-relaxed",
                              mine
                                ? "rounded-br-sm bg-brass/85 text-black"
                                : "rounded-bl-sm border border-ridge/70 bg-white/[0.04] text-slate-200"
                            )}
                          >
                            {message.body}
                          </div>
                          <div
                            className={cn(
                              "mt-0.5 flex items-center gap-2 text-[9.5px] text-slate-600",
                              mine ? "justify-end" : "justify-start"
                            )}
                          >
                            <span>{formatChatTime(message.created_at)}</span>
                            {mine && message.read_at && <span>gelesen</span>}
                            {!mine && (
                              reported.has(message.id) ? (
                                <span className="text-moss">gemeldet</span>
                              ) : (
                                <button
                                  className="inline-flex items-center gap-0.5 text-slate-600 opacity-0 transition group-hover:opacity-100 hover:text-red-300"
                                  title="Nachricht melden"
                                  onClick={async () => {
                                    if (!me || !activeId) return;
                                    try {
                                      await reportMessage(me, activeId, message.id, "unangemessen");
                                      setReported((prev) => new Set(prev).add(message.id));
                                    } catch (reportError) {
                                      setError(
                                        reportError instanceof Error ? reportError.message : String(reportError)
                                      );
                                    }
                                  }}
                                >
                                  <Flag size={10} /> melden
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={bottomRef} />
                </div>

                <div className="border-t border-ridge/60 p-2.5">
                  <div className="flex items-end gap-2">
                    <textarea
                      className="input max-h-28 min-h-[38px] resize-none py-2 text-[12.5px]"
                      rows={1}
                      placeholder="Nachricht schreiben … (Enter sendet, Shift+Enter neue Zeile)"
                      value={draft}
                      maxLength={1000}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          void handleSend();
                        }
                      }}
                    />
                    <button
                      className="btn btn-primary h-[38px] shrink-0"
                      onClick={() => void handleSend()}
                      disabled={!draft.trim() || sending}
                    >
                      {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                    </button>
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-[9.5px] text-slate-600">
                    <AlertTriangle size={9} /> Schimpfwörter werden automatisch maskiert. Missbrauch bitte melden.
                  </p>
                </div>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-8 text-[12px] text-slate-500">
                Wähle links einen Freund aus.
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
