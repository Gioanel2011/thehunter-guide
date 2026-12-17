import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import {
  CLOUD_CONFIGURED,
  IS_DESKTOP,
  errorMessage,
  oauthRedirectUrl,
  supabase,
} from "../lib/supabase";

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  friend_code: string;
  color: string;
  avatar_url: string | null;
  last_seen: string;
  created_at: string;
}

export type AuthStatus = "disabled" | "loading" | "signed-out" | "signed-in";

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  error: string | null;
  busy: boolean;
  cloud: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  completeDesktopLogin: (code: string) => Promise<boolean>;
  refreshProfile: () => Promise<void>;
  saveProfile: (patch: Partial<Pick<Profile, "username" | "display_name" | "color">>) => Promise<string | null>;
  deleteAccount: () => Promise<string | null>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Aus Discord-Namen einen gültigen Benutzernamen bauen. */
function slugifyUsername(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9_.-]/g, "")
    .replace(/^[._-]+|[._-]+$/g, "");
  if (cleaned.length >= 3) return cleaned.slice(0, 20);
  return `jaeger${Math.random().toString(36).slice(2, 6)}`;
}

function suggestedIdentity(user: User): { username: string; displayName: string } {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const rawName =
    [meta.full_name, meta.name, meta.global_name, meta.user_name, meta.preferred_username]
      .find((v) => typeof v === "string" && v.trim().length > 0) ?? "Jäger";
  const displayName = String(rawName).trim().slice(0, 32) || "Jäger";
  return { username: slugifyUsername(displayName), displayName };
}

async function createProfileFor(user: User): Promise<Profile> {
  const client = supabase;
  if (!client) throw new Error("Cloud ist nicht konfiguriert.");

  const { username, displayName } = suggestedIdentity(user);
  const avatar =
    (user.user_metadata?.avatar_url as string | undefined) ??
    (user.user_metadata?.picture as string | undefined) ??
    null;

  let candidate = username;
  for (let attempt = 0; attempt < 6; attempt++) {
    const { data, error } = await client
      .from("profiles")
      .insert({
        id: user.id,
        username: candidate,
        display_name: displayName,
        avatar_url: avatar,
      })
      .select("*")
      .single();

    if (!error) return data as Profile;
    // 23505 = Benutzername oder Freundescode bereits vergeben → neuer Versuch
    if (error.code === "23505" && attempt < 5) {
      candidate = `${username.slice(0, 14)}${attempt + 2}`;
      continue;
    }
    throw new Error(errorMessage(error));
  }

  throw new Error("Benutzername konnte nicht vergeben werden.");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(CLOUD_CONFIGURED ? "loading" : "disabled");
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const profileFor = useRef<string | null>(null);

  const loadProfile = useCallback(async (user: User | null) => {
    if (!supabase || !user) {
      setProfile(null);
      profileFor.current = null;
      return;
    }
    profileFor.current = user.id;
    const { data, error: loadError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (loadError) {
      setError(errorMessage(loadError));
      return;
    }

    if (data) {
      setProfile(data as Profile);
      // letztes Lebenszeichen (best effort)
      void supabase
        .from("profiles")
        .update({ last_seen: new Date().toISOString() })
        .eq("id", user.id);
      return;
    }

    try {
      const created = await createProfileFor(user);
      setProfile(created);
    } catch (createError) {
      setError(errorMessage(createError));
    }
  }, []);

  const applySession = useCallback(
    (next: Session | null) => {
      setSession(next);
      if (!next?.user) {
        setStatus(CLOUD_CONFIGURED ? "signed-out" : "disabled");
        setProfile(null);
        profileFor.current = null;
        return;
      }
      setStatus("signed-in");
      if (profileFor.current !== next.user.id) {
        void loadProfile(next.user);
      }
    },
    [loadProfile]
  );

  // Fehler aus dem OAuth-Rücksprung (?error=…&error_description=…) anzeigen und URL säubern.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("error_description") || params.get("error");
    if (!raw || params.has("code")) return;
    const text = raw.replace(/\+/g, " ");
    setError(
      /exchange external code/i.test(text)
        ? "Discord-Anmeldung fehlgeschlagen: Supabase konnte den Discord-Code nicht einlösen. Prüfe Client ID und Client Secret des Discord-Providers in Supabase."
        : `Discord-Anmeldung fehlgeschlagen: ${text}`
    );
    params.delete("error");
    params.delete("error_code");
    params.delete("error_description");
    const qs = params.toString();
    window.history.replaceState(
      {},
      "",
      `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`
    );
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      applySession(data.session);
      if (!data.session) setStatus("signed-out");
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!active) return;
      applySession(next);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [applySession]);

  const signIn = useCallback(async () => {
    if (!supabase) {
      setError("Cloud ist nicht konfiguriert.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithOAuth({
        provider: "discord",
        options: {
          redirectTo: oauthRedirectUrl(),
          scopes: "identify email",
          skipBrowserRedirect: IS_DESKTOP,
        },
      });
      if (signInError) throw signInError;
      if (IS_DESKTOP && data?.url) {
        // Systembrowser öffnen; electron/main.cjs fängt den Rücksprung ab.
        window.open(data.url, "_blank");
      }
    } catch (signInError) {
      setError(errorMessage(signInError));
    } finally {
      setBusy(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    setBusy(true);
    await supabase.auth.signOut();
    setProfile(null);
    profileFor.current = null;
    setSession(null);
    setStatus("signed-out");
    setBusy(false);
  }, []);

  const completeDesktopLogin = useCallback(async (code: string) => {
    if (!supabase) return false;
    setBusy(true);
    try {
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (exchangeError) throw exchangeError;
      return true;
    } catch (exchangeFail) {
      setError(errorMessage(exchangeFail));
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return;
    await loadProfile(session.user);
  }, [loadProfile, session?.user]);

  const saveProfile = useCallback(
    async (patch: Partial<Pick<Profile, "username" | "display_name" | "color">>) => {
      if (!supabase || !session?.user) return "Nicht angemeldet.";
      const cleaned: Record<string, string> = {};
      if (patch.username !== undefined) {
        const username = patch.username.trim();
        if (!/^[A-Za-z0-9_.-]{3,24}$/.test(username)) {
          return "Benutzername: 3–24 Zeichen, nur Buchstaben, Zahlen, . _ -";
        }
        cleaned.username = username;
      }
      if (patch.display_name !== undefined) {
        const name = patch.display_name.trim();
        if (name.length < 1 || name.length > 32) return "Anzeigename: 1–32 Zeichen.";
        cleaned.display_name = name;
      }
      if (patch.color !== undefined) cleaned.color = patch.color;

      const { data, error: updateError } = await supabase
        .from("profiles")
        .update(cleaned)
        .eq("id", session.user.id)
        .select("*")
        .single();

      if (updateError) {
        if (updateError.code === "23505") return "Dieser Benutzername ist schon vergeben.";
        return errorMessage(updateError);
      }
      setProfile(data as Profile);
      return null;
    },
    [session?.user]
  );

  const deleteAccount = useCallback(async () => {
    if (!supabase) return "Cloud ist nicht konfiguriert.";
    setBusy(true);
    try {
      const { error: rpcError } = await supabase.rpc("delete_my_account");
      if (rpcError) throw rpcError;
      await supabase.auth.signOut();
      setProfile(null);
      setSession(null);
      setStatus("signed-out");
      return null;
    } catch (deleteError) {
      return errorMessage(deleteError);
    } finally {
      setBusy(false);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user: session?.user ?? null,
      session,
      profile,
      error,
      busy,
      cloud: CLOUD_CONFIGURED,
      signIn,
      signOut,
      completeDesktopLogin,
      refreshProfile,
      saveProfile,
      deleteAccount,
      clearError: () => setError(null),
    }),
    [
      status,
      session,
      profile,
      error,
      busy,
      signIn,
      signOut,
      completeDesktopLogin,
      refreshProfile,
      saveProfile,
      deleteAccount,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth muss innerhalb von <AuthProvider> verwendet werden.");
  return ctx;
}
