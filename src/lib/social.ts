import type { Profile } from "../store/AuthStore";
import { errorMessage, supabase } from "./supabase";

/** Freundschaften, Blockierungen und Profilsuche. */

export interface FriendshipRow {
  id: string;
  requester: string;
  addressee: string;
  status: "pending" | "accepted";
  created_at: string;
  responded_at: string | null;
}

export interface FriendLink {
  friendshipId: string;
  profile: Profile;
  since: string;
}

export interface SocialState {
  friends: FriendLink[];
  incoming: FriendLink[];
  outgoing: FriendLink[];
  blocked: Profile[];
}

function client() {
  if (!supabase) throw new Error("Cloud ist nicht konfiguriert.");
  return supabase;
}

function sanitizeQuery(raw: string): string {
  return raw.replace(/[^A-Za-z0-9 _.\-]/g, "").trim();
}

export function isOnline(profile: Pick<Profile, "last_seen"> | null | undefined): boolean {
  if (!profile?.last_seen) return false;
  const seen = new Date(profile.last_seen).getTime();
  if (Number.isNaN(seen)) return false;
  return Date.now() - seen < 3 * 60 * 1000;
}

export async function searchProfiles(query: string, selfId: string): Promise<Profile[]> {
  const q = sanitizeQuery(query);
  if (q.length < 2) return [];
  const { data, error } = await client()
    .from("profiles")
    .select("*")
    .or(`username.ilike.%${q}%,display_name.ilike.%${q}%,friend_code.ilike.%${q}%`)
    .neq("id", selfId)
    .limit(12);
  if (error) throw new Error(errorMessage(error));
  return (data ?? []) as Profile[];
}

export async function loadSocial(selfId: string): Promise<SocialState> {
  const db = client();
  const [friendshipResult, blockResult] = await Promise.all([
    db.from("friendships").select("*").or(`requester.eq.${selfId},addressee.eq.${selfId}`),
    db.from("blocks").select("blocked").eq("blocker", selfId),
  ]);

  if (friendshipResult.error) throw new Error(errorMessage(friendshipResult.error));
  if (blockResult.error) throw new Error(errorMessage(blockResult.error));

  const rows = (friendshipResult.data ?? []) as FriendshipRow[];
  const otherIds = Array.from(
    new Set(rows.map((row) => (row.requester === selfId ? row.addressee : row.requester)))
  );

  const blockedIds = (blockResult.data ?? []).map((row) => (row as { blocked: string }).blocked);
  const profileIds = Array.from(new Set([...otherIds, ...blockedIds]));

  let profiles: Profile[] = [];
  if (profileIds.length) {
    const { data, error } = await db.from("profiles").select("*").in("id", profileIds);
    if (error) throw new Error(errorMessage(error));
    profiles = (data ?? []) as Profile[];
  }
  const byId = new Map(profiles.map((profile) => [profile.id, profile]));

  const friends: FriendLink[] = [];
  const incoming: FriendLink[] = [];
  const outgoing: FriendLink[] = [];

  for (const row of rows) {
    const otherId = row.requester === selfId ? row.addressee : row.requester;
    const profile = byId.get(otherId);
    if (!profile) continue;
    const link: FriendLink = {
      friendshipId: row.id,
      profile,
      since: row.responded_at ?? row.created_at,
    };
    if (row.status === "accepted") friends.push(link);
    else if (row.addressee === selfId) incoming.push(link);
    else outgoing.push(link);
  }

  friends.sort((a, b) => a.profile.display_name.localeCompare(b.profile.display_name, "de"));

  return {
    friends,
    incoming,
    outgoing,
    blocked: blockedIds.map((id) => byId.get(id)).filter((p): p is Profile => Boolean(p)),
  };
}

export async function sendFriendRequest(selfId: string, targetId: string): Promise<"sent" | "accepted"> {
  const db = client();
  const { data: existing, error: lookupError } = await db
    .from("friendships")
    .select("*")
    .or(
      `and(requester.eq.${selfId},addressee.eq.${targetId}),and(requester.eq.${targetId},addressee.eq.${selfId})`
    )
    .maybeSingle();

  if (lookupError) throw new Error(errorMessage(lookupError));

  const row = existing as FriendshipRow | null;
  if (row) {
    if (row.status === "accepted") return "accepted";
    if (row.requester === targetId) {
      const { error } = await db
        .from("friendships")
        .update({ status: "accepted", responded_at: new Date().toISOString() })
        .eq("id", row.id);
      if (error) throw new Error(errorMessage(error));
      return "accepted";
    }
    return "sent";
  }

  const { error } = await db.from("friendships").insert({
    requester: selfId,
    addressee: targetId,
    status: "pending",
  });
  if (error) throw new Error(errorMessage(error));
  return "sent";
}

export async function acceptRequest(friendshipId: string): Promise<void> {
  const { error } = await client()
    .from("friendships")
    .update({ status: "accepted", responded_at: new Date().toISOString() })
    .eq("id", friendshipId);
  if (error) throw new Error(errorMessage(error));
}

export async function removeFriendship(friendshipId: string): Promise<void> {
  const { error } = await client().from("friendships").delete().eq("id", friendshipId);
  if (error) throw new Error(errorMessage(error));
}

export async function blockUser(selfId: string, targetId: string): Promise<void> {
  const db = client();
  const { error } = await db.from("blocks").insert({ blocker: selfId, blocked: targetId });
  if (error && error.code !== "23505") throw new Error(errorMessage(error));

  await db
    .from("friendships")
    .delete()
    .or(
      `and(requester.eq.${selfId},addressee.eq.${targetId}),and(requester.eq.${targetId},addressee.eq.${selfId})`
    );
}

export async function unblockUser(selfId: string, targetId: string): Promise<void> {
  const { error } = await client().from("blocks").delete().eq("blocker", selfId).eq("blocked", targetId);
  if (error) throw new Error(errorMessage(error));
}

/** Live-Aktualisierung bei neuen/geänderten Freundschaften. */
export function subscribeFriendships(selfId: string, onChange: () => void): () => void {
  const db = supabase;
  if (!db) return () => {};

  const channel = db
    .channel(`friendships:${selfId}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "friendships" }, () => onChange())
    .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => onChange())
    .subscribe();

  return () => {
    void db.removeChannel(channel);
  };
}
