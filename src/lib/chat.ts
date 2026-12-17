import { errorMessage, supabase } from "./supabase";

/** Privater 1:1-Chat. Der Text wird serverseitig gefiltert (Trigger in schema.sql). */

export interface ChatMessage {
  id: string;
  sender: string;
  recipient: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

function client() {
  if (!supabase) throw new Error("Cloud ist nicht konfiguriert.");
  return supabase;
}

function pairFilter(a: string, b: string): string {
  return `and(sender.eq.${a},recipient.eq.${b}),and(sender.eq.${b},recipient.eq.${a})`;
}

export async function fetchThread(selfId: string, otherId: string, limit = 300): Promise<ChatMessage[]> {
  const { data, error } = await client()
    .from("messages")
    .select("*")
    .or(pairFilter(selfId, otherId))
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) throw new Error(errorMessage(error));
  return (data ?? []) as ChatMessage[];
}

export async function fetchRecentMessages(selfId: string, limit = 500): Promise<ChatMessage[]> {
  const { data, error } = await client()
    .from("messages")
    .select("*")
    .or(`sender.eq.${selfId},recipient.eq.${selfId}`)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(errorMessage(error));
  return ((data ?? []) as ChatMessage[]).reverse();
}

export async function sendMessage(selfId: string, otherId: string, body: string): Promise<ChatMessage> {
  const text = body.trim();
  if (!text) throw new Error("Nachricht ist leer.");
  const { data, error } = await client()
    .from("messages")
    .insert({ sender: selfId, recipient: otherId, body: text.slice(0, 1000) })
    .select("*")
    .single();
  if (error) throw new Error(errorMessage(error));
  return data as ChatMessage;
}

export async function markThreadRead(selfId: string, otherId: string): Promise<void> {
  const { error } = await client()
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient", selfId)
    .eq("sender", otherId)
    .is("read_at", null);
  if (error) throw new Error(errorMessage(error));
}

export async function reportMessage(
  reporter: string,
  target: string,
  messageId: string,
  reason: string
): Promise<void> {
  const { error } = await client().from("reports").insert({
    reporter,
    target,
    message_id: messageId,
    reason: reason.slice(0, 300),
  });
  if (error) throw new Error(errorMessage(error));
}

/** Live-Updates für neue Nachrichten (RLS beschränkt auf eigene Zeilen). */
export function subscribeMessages(selfId: string, onMessage: (message: ChatMessage) => void): () => void {
  const db = supabase;
  if (!db) return () => {};

  const channel = db
    .channel(`messages:${selfId}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "messages" },
      (payload) => onMessage(payload.new as ChatMessage)
    )
    .subscribe();

  return () => {
    void db.removeChannel(channel);
  };
}

export function formatChatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) {
    return date.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "gestern";
  return date.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
}
