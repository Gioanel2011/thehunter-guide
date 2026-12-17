import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { useAuth } from "../store/AuthStore";

/** Verhindert doppelten Austausch (React StrictMode mountet Effekte zweimal). */
const handledCodes = new Set<string>();

export function AuthCallbackPage() {
  const { completeDesktopLogin, error } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [state, setState] = useState<"working" | "ok" | "failed">("working");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const params = new URLSearchParams(location.search);
    const code = params.get("code");
    if (!code) {
      setState("failed");
      return;
    }
    if (handledCodes.has(code)) {
      setState("failed");
      return;
    }
    handledCodes.add(code);

    void completeDesktopLogin(code).then((ok) => {
      setState(ok ? "ok" : "failed");
      if (ok) window.setTimeout(() => navigate("/konto", { replace: true }), 700);
    });
  }, [completeDesktopLogin, location.search, navigate]);

  return (
    <div className="mx-auto max-w-md">
      <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
        {state === "working" && (
          <>
            <Loader2 size={26} className="animate-spin text-brass" />
            <h1 className="font-display text-lg text-slate-100">Anmeldung wird abgeschlossen …</h1>
            <p className="text-[12px] text-slate-500">Einen Moment, wir tauschen den Discord-Login gegen eine Sitzung.</p>
          </>
        )}
        {state === "ok" && (
          <>
            <CheckCircle2 size={26} className="text-moss" />
            <h1 className="font-display text-lg text-slate-100">Angemeldet</h1>
            <p className="text-[12px] text-slate-500">Weiterleitung zu deinem Profil …</p>
          </>
        )}
        {state === "failed" && (
          <>
            <AlertTriangle size={26} className="text-amber-300" />
            <h1 className="font-display text-lg text-slate-100">Anmeldung nicht abgeschlossen</h1>
            <p className="text-[12px] text-slate-500">
              {error ?? "Der Login-Code fehlt oder wurde bereits verwendet. Starte die Anmeldung erneut."}
            </p>
            <div className="mt-2 flex gap-2">
              <Link to="/login" className="btn btn-primary btn-sm">
                Erneut anmelden
              </Link>
              <Link to="/ueberblick" className="btn btn-sm">
                Zum Überblick
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
