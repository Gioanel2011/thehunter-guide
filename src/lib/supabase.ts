import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Zentrale Cloud-Anbindung.
 *
 * Die App bleibt vollständig offline nutzbar: Ist keine Supabase-Konfiguration
 * vorhanden (oder das Netz weg), laufen Tracker, Lexikon und Challenge wie bisher
 * rein lokal. Konten, Freunde, Chat und Online-Lobbys brauchen die Cloud.
 */

const url = (import.meta.env.VITE_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
const key = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  ""
).trim();

/** Ist die Cloud überhaupt konfiguriert? */
export const CLOUD_CONFIGURED = Boolean(url && key);

/** Läuft die App in der Desktop-Hülle (Electron)? */
export const IS_DESKTOP =
  typeof window !== "undefined" &&
  (window.location.protocol === "app:" || /electron/i.test(navigator.userAgent));

/** Port des lokalen OAuth-Rücksprungs in der Desktop-App (siehe electron/main.cjs). */
export const DESKTOP_OAUTH_CALLBACK = "http://localhost:5318/callback";

export const SUPABASE_URL = url;

export const supabase: SupabaseClient | null = CLOUD_CONFIGURED
  ? createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // Im Browser liest supabase-js den ?code=…-Rücksprung selbst aus.
        detectSessionInUrl: !IS_DESKTOP,
        flowType: "pkce",
        storageKey: "cotw-guide:auth",
      },
      realtime: { params: { eventsPerSecond: 8 } },
      global: { headers: { "x-application-name": "thehunter-field-guide" } },
    })
  : null;

/** Adresse, an die Supabase nach dem Discord-Login zurückspringt. */
export function oauthRedirectUrl(): string {
  if (IS_DESKTOP) return DESKTOP_OAUTH_CALLBACK;
  const { origin, pathname } = window.location;
  return `${origin}${pathname}`;
}

/** Öffentliche Basis-URL der Web-App (für Einladungslinks). */
export function publicAppUrl(): string {
  const fromEnv = (import.meta.env.VITE_PUBLIC_URL ?? "").trim().replace(/\/+$/, "");
  if (fromEnv) return fromEnv;
  if (IS_DESKTOP) return "";
  return window.location.origin + window.location.pathname.replace(/index\.html$/, "");
}

/** Einheitliche, lesbare Fehlermeldung für UI und Logs. */
export function errorMessage(error: unknown): string {
  if (!error) return "Unbekannter Fehler.";
  if (typeof error === "string") return error;
  const e = error as { message?: string; error_description?: string; details?: string };
  return e.message || e.error_description || e.details || "Unbekannter Fehler.";
}
