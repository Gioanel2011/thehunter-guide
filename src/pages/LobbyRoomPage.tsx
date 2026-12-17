import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Check,
  Clock,
  Copy,
  Crown,
  Dices,
  Globe2,
  Info,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  Play,
  RotateCcw,
  Swords,
  Target,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../store/AuthStore";
import { useApp } from "../store/AppStore";
import { LoginPage } from "./LoginPage";
import { ClassBadge, EmptyState } from "../components/ui";
import { MapThumb } from "../components/ReserveCard";
import { AnimalPhoto } from "../components/AnimalPhoto";
import { RESERVES, RESERVES_BY_ID } from "../data/reserves";
import { ANIMALS_BY_ID } from "../data/animals";
import { animalsOfReserve, cn, fmtWeight } from "../lib/helpers";
import { minutesToTime, parseTime } from "../lib/time";
import { publicAppUrl } from "../lib/supabase";
import {
  MEDAL_LABEL,
  createChallenge,
  currentRound,
  entryPoints,
  finishCurrentRound,
  isObjectiveMet,
  matchTotals,
  medalFromScore,
  nextRound as engineNextRound,
  roundPlayerResult,
  uid,
  type ChallengeMode,
  type ChallengeState,
  type Medal,
} from "../lib/challenge";
import type { FurRarity, ReserveId } from "../types";
import {
  MAX_LOBBY_PLAYERS,
  addLobbyEntry,
  applyLobbyEntries,
  deleteLobbyEntry,
  defaultSetup,
  fetchLobbyBundle,
  fetchLobbyBundleByCode,
  joinLobbyByCode,
  leaveLobby,
  stripEntries,
  subscribeLobby,
  updateLobby,
  type LobbyBundle,
  type LobbySetup,
  type LobbyState,
  type LobbyStatus,
} from "../lib/lobbies";

const MEDALS: Medal[] = ["none", "silver", "gold", "diamond", "greatOne"];
const MEDAL_STYLE: Record<Medal, string> = {
  none: "border-ridge/60 text-slate-400",
  silver: "border-slate-400/40 bg-slate-400/10 text-slate-200",
  gold: "border-amber-300/40 bg-amber-300/10 text-amber-200",
  diamond: "border-brass/50 bg-brass/15 text-brass-soft",
  greatOne: "border-fuchsia-300/50 bg-fuchsia-300/15 text-fuchsia-100",
};
const FUR_LABEL: Record<FurRarity | "greatOne", string> = {
  common: "Häufig",
  uncommon: "Ungewöhnlich",
  rare: "Selten",
  veryRare: "Sehr selten",
  greatOne: "Great One",
};

function msg(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function LobbyRoomPage() {
  const { status, cloud, profile } = useAuth();
  const { time, settings } = useApp();
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const me = profile?.id ?? null;
  const profileName = profile?.display_name ?? "";

  const [bundle, setBundle] = useState<LobbyBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const [starting, setStarting] = useState(false);

  // Setup-Entwurf (nur Host, wird sofort in die Lobby gespeichert)
  const [setupDraft, setSetupDraft] = useState<LobbySetup | null>(null);

  // Eintragsformular
  const [animalText, setAnimalText] = useState("");
  const [scoreText, setScoreText] = useState("");
  const [furName, setFurName] = useState("");
  const [timeText, setTimeText] = useState(() => minutesToTime(time));
  const [medal, setMedal] = useState<Medal>("gold");
  const [formError, setFormError] = useState("");
  const [sendingEntry, setSendingEntry] = useState(false);

  const bundleRef = useRef<LobbyBundle | null>(null);
  bundleRef.current = bundle;
  const lobbyIdRef = useRef<string | null>(null);
  const inFlightRef = useRef(false);
  const lastWrittenRef = useRef<string | null>(null);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    lobbyIdRef.current = bundle?.lobby.id ?? null;
  }, [bundle?.lobby.id]);

  const refresh = useCallback(async () => {
    const id = lobbyIdRef.current;
    if (!id || inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      const next = await fetchLobbyBundle(id);
      if (!next) {
        setBundle(null);
        setError("Diese Lobby wurde geschlossen oder aufgelöst.");
      } else {
        setBundle(next);
      }
    } catch {
      /* Netzwerkfehler beim Abgleich – der nächste Realtime-Push/Poll holt es nach */
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  const scheduleRefresh = useCallback(() => {
    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      debounceRef.current = null;
      void refresh();
    }, 120);
  }, [refresh]);

  // Erstes Laden: Code auflösen, ggf. beitreten
  useEffect(() => {
    if (!me) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setBundle(null);
    lastWrittenRef.current = null;
    (async () => {
      try {
        let found = await fetchLobbyBundleByCode(code);
        const alreadyIn = !!found && found.players.some((p) => p.user_id === me);
        if (!found || (!alreadyIn && found.lobby.status !== "finished")) {
          await joinLobbyByCode(code, profileName);
          found = await fetchLobbyBundleByCode(code);
        }
        if (cancelled) return;
        if (!found) throw new Error("Lobby nicht gefunden. Prüfe den Code oder frag den Host.");
        setBundle(found);
        setError(null);
      } catch (loadError) {
        if (!cancelled) setError(msg(loadError));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, me, profileName]);

  // Live-Aktualisierung per Realtime + Polling als Fallback
  const lobbyId = bundle?.lobby.id ?? null;
  useEffect(() => {
    if (!lobbyId) return;
    const stop = subscribeLobby(lobbyId, scheduleRefresh);
    const timer = window.setInterval(() => void refresh(), 5000);
    return () => {
      stop();
      window.clearInterval(timer);
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
    };
  }, [lobbyId, scheduleRefresh, refresh]);

  const isHost = !!bundle && !!me && bundle.lobby.host === me;

  // Setup-Entwurf des Hosts mit dem Serverstand synchronisieren
  useEffect(() => {
    if (!bundle || !isHost) return;
    if (bundle.lobby.status === "lobby") {
      setSetupDraft(bundle.lobby.state?.setup ?? defaultSetup());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bundle?.lobby.id, bundle?.lobby.status, isHost]);

  const baseChallenge: ChallengeState | undefined = bundle?.lobby.state?.challenge;
  const effective = useMemo(
    () => (baseChallenge && bundle ? applyLobbyEntries(baseChallenge, bundle.entries) : null),
    [baseChallenge, bundle]
  );
  const round = effective ? currentRound(effective) : undefined;
  const reserve = round ? RESERVES_BY_ID[round.reserveId] : undefined;
  const reserveAnimals = useMemo(() => (reserve ? animalsOfReserve(reserve) : []), [reserve]);

  const totals = useMemo(() => (effective ? matchTotals(effective) : []), [effective]);
  const results = useMemo(() => {
    const map = new Map<string, ReturnType<typeof roundPlayerResult>>();
    if (!effective || !round) return map;
    for (const p of effective.players) map.set(p.id, roundPlayerResult(round, p.id));
    return map;
  }, [effective, round]);

  const writeChallenge = useCallback(
    async (next: ChallengeState, nextStatus: LobbyStatus) => {
      const current = bundleRef.current;
      if (!current) return;
      const stripped = stripEntries(next);
      const state: LobbyState = { ...(current.lobby.state ?? {}), challenge: stripped };
      const signature = JSON.stringify({ nextStatus, state });
      if (lastWrittenRef.current === signature) return;
      lastWrittenRef.current = signature;
      try {
        await updateLobby(current.lobby.id, {
          status: nextStatus,
          mode: next.mode,
          reserve_id: currentRound(next)?.reserveId ?? current.lobby.reserve_id,
          state,
        });
        await refresh();
      } catch (writeError) {
        lastWrittenRef.current = null;
        setError(msg(writeError));
      }
    },
    [refresh]
  );

  // Host: Punktejagd automatisch beenden, sobald jemand die Zielpunkte erreicht
  useEffect(() => {
    if (!isHost || !bundle || bundle.lobby.status !== "running" || !effective) return;
    if (effective.status !== "playing" || effective.mode !== "points" || !effective.targetPoints) return;
    const leader = matchTotals(effective)[0];
    if (leader && leader.total >= effective.targetPoints) {
      const finished = finishCurrentRound(effective);
      void writeChallenge(finished, "finished");
    }
  }, [isHost, bundle, effective, writeChallenge]);

  // Formular leeren, wenn eine neue Runde startet
  useEffect(() => {
    setAnimalText("");
    setScoreText("");
    setFurName("");
    setFormError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round?.id]);

  async function handleLeave() {
    if (!bundle || !me) return;
    if (isHost && !window.confirm("Lobby wirklich auflösen? Alle Spieler werden entfernt.")) return;
    try {
      await leaveLobby(bundle.lobby, me);
      navigate("/online");
    } catch (leaveError) {
      setError(msg(leaveError));
    }
  }

  async function persistSetup(next: LobbySetup) {
    if (!bundle || !isHost) return;
    try {
      await updateLobby(bundle.lobby.id, {
        state: { ...(bundle.lobby.state ?? {}), setup: next },
        mode: next.mode,
        reserve_id: next.reserveMode === "fixed" ? (next.fixedReserveId ?? "hirschfelden") : null,
      });
      await refresh();
    } catch (setupError) {
      setError(msg(setupError));
    }
  }

  function changeSetup(patch: Partial<LobbySetup>) {
    const current = setupDraft ?? bundle?.lobby.state?.setup ?? defaultSetup();
    const next: LobbySetup = {
      ...current,
      ...patch,
    };
    if (patch.reserveMode === "fixed" && !next.fixedReserveId) next.fixedReserveId = "hirschfelden";
    setSetupDraft(next);
    void persistSetup(next);
  }

  async function handleTogglePublic(nextPublic: boolean) {
    if (!bundle || !isHost) return;
    try {
      await updateLobby(bundle.lobby.id, { is_public: nextPublic });
      await refresh();
    } catch (toggleError) {
      setError(msg(toggleError));
    }
  }

  async function startMatch() {
    const current = bundleRef.current;
    if (!current || !isHost) return;
    if (current.players.length < 2) {
      setError("Mindestens 2 Spieler werden gebraucht – teile den Lobby-Code mit einem Freund.");
      return;
    }
    const setup = setupDraft ?? current.lobby.state?.setup ?? defaultSetup();
    setStarting(true);
    setError(null);
    try {
      const base = createChallenge({
        players: current.players.map((p) => ({ name: p.display_name })),
        mode: setup.mode,
        targetPoints: setup.targetPoints,
        bestOf: setup.bestOf,
        reserveMode: setup.reserveMode,
        fixedReserveId: setup.reserveMode === "fixed" ? (setup.fixedReserveId ?? "hirschfelden") : undefined,
        includeObjectives: setup.includeObjectives,
      });
      const mapped: ChallengeState = {
        ...base,
        players: base.players.map((_player, i) => ({
          id: current.players[i].user_id,
          name: current.players[i].display_name,
          color: current.players[i].color,
        })),
      };
      lastWrittenRef.current = null;
      await writeChallenge(mapped, "running");
    } finally {
      setStarting(false);
    }
  }

  async function handleFinishRound() {
    if (!isHost || !effective || effective.status !== "playing") return;
    const next = finishCurrentRound(effective);
    if (next === effective) return;
    await writeChallenge(next, next.status === "finished" ? "finished" : "running");
  }

  async function handleNextRound() {
    if (!isHost || !effective || effective.status !== "playing") return;
    const next = engineNextRound(effective);
    if (next === effective) return;
    await writeChallenge(next, "running");
  }

  async function handleBackToSetup() {
    const current = bundleRef.current;
    if (!current || !isHost) return;
    try {
      const setup = setupDraft ?? current.lobby.state?.setup ?? defaultSetup();
      await updateLobby(current.lobby.id, { status: "lobby", state: { setup } });
      lastWrittenRef.current = null;
      await refresh();
    } catch (resetError) {
      setError(msg(resetError));
    }
  }

  async function handleDeleteEntry(entryId: string) {
    if (!me) return;
    try {
      await deleteLobbyEntry(entryId, me);
      await refresh();
    } catch (deleteError) {
      setError(msg(deleteError));
    }
  }

  async function handleCopy(text: string, key: "code" | "link") {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1600);
    } catch {
      setError("Kopieren nicht möglich – bitte den Text markieren und selbst kopieren.");
    }
  }

  // ---------- Hooks sind durch, ab hier dürfen Früh-Ausstiege kommen ----------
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

  if (status !== "signed-in" || !profile || !me) {
    return (
      <div className="space-y-4">
        <div className="mx-auto max-w-xl rounded-xl border border-moss/30 bg-moss/[0.07] px-4 py-3 text-[12px] leading-relaxed text-slate-300">
          <b className="text-slate-100">Online-Lobby:</b> Melde dich mit Discord an, um beizutreten oder mitzuspielen.
        </div>
        <LoginPage />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-400">
        <Loader2 size={18} className="animate-spin" /> Lobby wird geladen …
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="mx-auto max-w-lg space-y-3">
        <EmptyState
          title="Lobby nicht verfügbar"
          hint={error ?? "Die Lobby existiert nicht mehr oder der Code stimmt nicht."}
          icon={<Swords size={26} />}
        />
        <div className="flex justify-center">
          <Link to="/online" className="btn btn-primary">
            Zurück zu Online-Lobbys
          </Link>
        </div>
      </div>
    );
  }

  const { lobby, players } = bundle;
  const isHostNow = lobby.host === me;
  const setup = setupDraft ?? lobby.state?.setup ?? defaultSetup();
  const playerById = new Map(players.map((p) => [p.user_id, p]));
  const inviteUrl = `${publicAppUrl() || window.location.origin}/#/online/${lobby.code}`;
  const statusLabel =
    lobby.status === "running" ? "Läuft" : lobby.status === "finished" ? "Beendet" : "Wartet auf Start";

  // ---------- Match-Ableitungen ----------
  const challenge = effective;
  const inMatch = lobby.status !== "lobby" && !!challenge && !!round && !!reserve;
  const isFinished = lobby.status === "finished" || challenge?.status === "finished";
  const championId = challenge?.championId ?? null;
  const champion = championId ? playerById.get(championId) : undefined;
  const roundIndex = challenge ? challenge.rounds.length : 0;
  const leaderId = totals[0]?.playerId ?? null;
  const totalOf = (playerId: string) => totals.find((t) => t.playerId === playerId);
  const canSubmit = lobby.status === "running" && !!round && !round.finished && !isFinished;

  // ---------- Eintragsformular ----------
  const resolvedAnimal =
    reserveAnimals.find(
      (a) =>
        a.nameDe.toLowerCase() === animalText.trim().toLowerCase() ||
        a.name.toLowerCase() === animalText.trim().toLowerCase()
    ) ?? null;
  const scoreValue = scoreText.trim() ? Number(scoreText.replace(",", ".")) : NaN;
  const derivedMedal =
    resolvedAnimal && Number.isFinite(scoreValue) && scoreValue > 0
      ? medalFromScore(resolvedAnimal, scoreValue)
      : null;
  const effectiveMedal: Medal = derivedMedal ?? medal;

  async function submitEntry() {
    if (!me || !bundle || !round) return;
    if (!canSubmit) {
      setFormError("Aktuell können keine Einträge gemacht werden.");
      return;
    }
    if (!resolvedAnimal) {
      setFormError(`Bitte ein Tier aus ${reserve?.name ?? "dem Reservat"} auswählen (Liste anklicken).`);
      return;
    }
    setFormError("");
    const fur = resolvedAnimal.furs.find((f) => f.name === furName);
    const furRarityValue = fur
      ? fur.rarity
      : furName && resolvedAnimal.greatOneVariants.includes(furName)
        ? "greatOne"
        : null;
    const entryTime = parseTime(timeText || minutesToTime(time));
    setSendingEntry(true);
    try {
      await addLobbyEntry({
        id: uid("harvest-"),
        lobby_id: bundle.lobby.id,
        user_id: me,
        round_id: round.id,
        animal_id: resolvedAnimal.id,
        medal: effectiveMedal,
        fur_name: furName || null,
        fur_rarity: furRarityValue,
        trophy_score: Number.isFinite(scoreValue) && scoreValue > 0 ? scoreValue : null,
        time_minutes: entryTime,
      });
      setAnimalText("");
      setScoreText("");
      setFurName("");
      setTimeText(minutesToTime(time));
      await refresh();
    } catch (submitError) {
      setFormError(msg(submitError));
    } finally {
      setSendingEntry(false);
    }
  }

  const setupModes: ChallengeMode[] = ["points", "rounds"];

  return (
    <div className="space-y-4">
      {/* Kopf */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="label mb-1 flex items-center gap-1.5">
            {lobby.is_public ? <Globe2 size={11} /> : <Lock size={11} />}
            Online-Lobby · {statusLabel}
          </div>
          <h1 className="truncate font-display text-3xl text-slate-50">{lobby.title}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              Code:{" "}
              <span className="font-display tracking-[0.22em] text-brass-soft">{lobby.code}</span>
              <button
                className="btn btn-ghost btn-sm px-1.5 py-0.5 text-[10px]"
                onClick={() => void handleCopy(lobby.code, "code")}
                title="Code kopieren"
              >
                {copied === "code" ? <Check size={11} /> : <Copy size={11} />}
                {copied === "code" ? "Kopiert" : "Kopieren"}
              </button>
            </span>
            <button
              className="btn btn-ghost btn-sm px-1.5 py-0.5 text-[10px] text-slate-400"
              onClick={() => void handleCopy(inviteUrl, "link")}
              title="Einladungslink kopieren"
            >
              {copied === "link" ? <Check size={11} /> : <Copy size={11} />}
              {copied === "link" ? "Link kopiert" : "Link teilen"}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Link to="/online" className="btn btn-sm">
            Lobbys
          </Link>
          <button
            className="btn btn-sm border-red-400/30 text-red-200 hover:bg-red-500/10"
            onClick={() => void handleLeave()}
          >
            <LogOut size={13} /> {isHostNow ? "Lobby auflösen" : "Lobby verlassen"}
          </button>
        </div>
      </header>

      {error && (
        <div className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-200">
          {error}
        </div>
      )}

      {/* Spieler */}
      <section className="card flex flex-wrap items-center gap-2 px-3.5 py-3">
        <Users size={14} className="shrink-0 text-moss" />
        <span className="label">Spieler {players.length}/{MAX_LOBBY_PLAYERS}</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {players.map((player) => (
            <span
              key={player.user_id}
              className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold"
              style={{
                borderColor: `${player.color}66`,
                background: `${player.color}16`,
                color: player.color,
              }}
            >
              <span className="grid h-4 w-4 place-items-center rounded-full text-[8px] font-bold text-black/80" style={{ background: player.color }}>
                {player.display_name.slice(0, 1).toUpperCase()}
              </span>
              {player.display_name}
              {player.user_id === lobby.host && <Crown size={10} className="text-brass-soft" />}
              {player.user_id === me && <span className="text-[9px] text-slate-400">(du)</span>}
            </span>
          ))}
          {players.length < MAX_LOBBY_PLAYERS && (
            <span className="text-[10.5px] text-slate-600">
              · noch {MAX_LOBBY_PLAYERS - players.length} Platz
            </span>
          )}
        </div>
        {players.length === 1 && (
          <span className="ml-auto text-[10.5px] text-slate-500">
            Teile den Code <span className="font-mono text-brass-soft">{lobby.code}</span>, um Mitspieler einzuladen.
          </span>
        )}
      </section>

      {/* ---------- Setup-Phase ---------- */}
      {!inMatch && lobby.status === "lobby" && (
        <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
          <section className="card p-4 sm:p-5">
            {isHostNow ? (
              <>
                <div className="mb-3 flex items-center gap-2">
                  <Swords size={16} className="text-brass" />
                  <h2 className="text-base font-semibold text-slate-100">Lobby-Einstellungen</h2>
                  <span className="ml-auto text-[10px] text-slate-600">Nur der Host kann das ändern</span>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {setupModes.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => changeSetup({ mode: m })}
                      className={cn(
                        "rounded-xl border p-3 text-left transition",
                        setup.mode === m
                          ? "border-brass/50 bg-brass/[0.08]"
                          : "border-ridge/60 bg-black/20 hover:border-ridge"
                      )}
                    >
                      <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-100">
                        {m === "points" ? (
                          <>
                            <Target size={13} className="text-brass" /> Punktejagd
                          </>
                        ) : (
                          <>
                            <Crown size={13} className="text-brass" /> Runden-Duell (Best of)
                          </>
                        )}
                      </div>
                      <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">
                        {m === "points"
                          ? "Ein Reservat, ein Durchgang: Wer zuerst die Zielpunktzahl erreicht, gewinnt."
                          : "Jede Runde neues Reservat + 3 Zielkarten. Wer die meisten Runden gewinnt, holt den Match-Sieg."}
                      </p>
                    </button>
                  ))}
                </div>

                {setup.mode === "points" ? (
                  <div className="mt-3">
                    <div className="label mb-1.5">Zielpunkte</div>
                    <div className="flex flex-wrap gap-1.5">
                      {[100, 200, 300, 500].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => changeSetup({ targetPoints: n })}
                          className={cn(
                            "rounded-lg border px-3 py-1.5 text-[11px] font-semibold tabular-nums transition",
                            setup.targetPoints === n
                              ? "border-brass/50 bg-brass/15 text-brass-soft"
                              : "border-ridge/60 text-slate-400 hover:text-slate-200"
                          )}
                        >
                          {n} Punkte
                        </button>
                      ))}
                    </div>
                    <label className="mt-3 flex items-center gap-2 text-[11.5px] text-slate-300">
                      <input
                        type="checkbox"
                        checked={setup.includeObjectives}
                        onChange={(e) => changeSetup({ includeObjectives: e.target.checked })}
                        className="h-4 w-4 accent-[#d9ad62]"
                      />
                      Zielkarten aktivieren (+10 Punkte je erfüllter Karte)
                    </label>
                  </div>
                ) : (
                  <div className="mt-3">
                    <div className="label mb-1.5">Best of (Rundensiege entscheiden)</div>
                    <div className="flex flex-wrap gap-1.5">
                      {[3, 5, 7].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => changeSetup({ bestOf: n })}
                          className={cn(
                            "rounded-lg border px-3 py-1.5 text-[11px] font-semibold tabular-nums transition",
                            setup.bestOf === n
                              ? "border-brass/50 bg-brass/15 text-brass-soft"
                              : "border-ridge/60 text-slate-400 hover:text-slate-200"
                          )}
                        >
                          Best of {n}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[10.5px] text-slate-500">
                      Wer {Math.ceil(setup.bestOf / 2)} von {setup.bestOf} Runden gewinnt, gewinnt das Match.
                    </p>
                  </div>
                )}

                <div className="mt-4 border-t border-ridge/50 pt-3">
                  <div className="mb-2 flex items-center gap-2">
                    <MapPin size={15} className="text-moss" />
                    <h3 className="text-sm font-semibold text-slate-100">Reservat</h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => changeSetup({ reserveMode: "random" })}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition",
                        setup.reserveMode === "random"
                          ? "border-brass/50 bg-brass/15 text-brass-soft"
                          : "border-ridge/60 text-slate-400 hover:text-slate-200"
                      )}
                    >
                      <Dices size={12} /> Zufällig ziehen
                    </button>
                    <button
                      type="button"
                      onClick={() => changeSetup({ reserveMode: "fixed" })}
                      className={cn(
                        "rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition",
                        setup.reserveMode === "fixed"
                          ? "border-brass/50 bg-brass/15 text-brass-soft"
                          : "border-ridge/60 text-slate-400 hover:text-slate-200"
                      )}
                    >
                      Festes Reservat wählen
                    </button>
                  </div>
                  {setup.reserveMode === "fixed" && (
                    <select
                      value={setup.fixedReserveId ?? "hirschfelden"}
                      onChange={(e) => changeSetup({ fixedReserveId: e.target.value as ReserveId })}
                      className="input mt-2 h-9 w-full text-[12px]"
                      aria-label="Reservat wählen"
                    >
                      {RESERVES.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.region}) · {r.animalIds.length} Arten
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="mt-4 border-t border-ridge/50 pt-3">
                  <label className="flex items-center gap-2 text-[11.5px] text-slate-300">
                    <input
                      type="checkbox"
                      checked={lobby.is_public}
                      onChange={(e) => void handleTogglePublic(e.target.checked)}
                      className="h-4 w-4 accent-[#d9ad62]"
                    />
                    Öffentlich in der Lobby-Liste sichtbar (jeder kann beitreten)
                  </label>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void startMatch()}
                    disabled={starting || players.length < 2}
                    className="btn btn-primary"
                    title={players.length < 2 ? "Mindestens 2 Spieler nötig" : undefined}
                  >
                    {starting ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />} Match starten
                  </button>
                  {players.length < 2 && (
                    <span className="text-[11px] text-slate-500">
                      Warte auf mindestens einen Mitspieler (1/{MAX_LOBBY_PLAYERS}).
                    </span>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="mb-3 flex items-center gap-2">
                  <Loader2 size={15} className="animate-spin text-brass" />
                  <h2 className="text-base font-semibold text-slate-100">Warte auf den Host …</h2>
                </div>
                <p className="text-[11.5px] leading-relaxed text-slate-400">
                  {playerById.get(lobby.host)?.display_name ?? "Der Host"} startet das Match, sobald alle bereit sind.
                  Die Seite aktualisiert sich automatisch.
                </p>
                <dl className="mt-3 grid gap-2 text-[11.5px] sm:grid-cols-2">
                  <div className="rounded-lg border border-ridge/60 bg-black/20 px-3 py-2">
                    <dt className="text-[9.5px] uppercase tracking-wide text-slate-500">Modus</dt>
                    <dd className="mt-0.5 text-slate-200">
                      {setup.mode === "points"
                        ? `Punktejagd bis ${setup.targetPoints} Punkte`
                        : `Runden-Duell · Best of ${setup.bestOf}`}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-ridge/60 bg-black/20 px-3 py-2">
                    <dt className="text-[9.5px] uppercase tracking-wide text-slate-500">Reservat</dt>
                    <dd className="mt-0.5 text-slate-200">
                      {setup.reserveMode === "fixed"
                        ? (RESERVES_BY_ID[setup.fixedReserveId ?? "hirschfelden"]?.name ?? "Fest")
                        : "Zufällig gezogen"}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-ridge/60 bg-black/20 px-3 py-2 sm:col-span-2">
                    <dt className="text-[9.5px] uppercase tracking-wide text-slate-500">Zielkarten</dt>
                    <dd className="mt-0.5 text-slate-200">
                      {setup.mode === "rounds" || setup.includeObjectives
                        ? "Aktiv (+10 Punkte je erfüllter Karte)"
                        : "Deaktiviert"}
                    </dd>
                  </div>
                </dl>
              </>
            )}
          </section>

          <aside className="space-y-3">
            <section className="card p-4">
              <div className="mb-2 flex items-center gap-2">
                <Info size={15} className="text-moss" />
                <h3 className="text-sm font-semibold text-slate-100">So wird gewertet</h3>
              </div>
              <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-slate-400">
                <li>• <b className="text-slate-200">Medaille:</b> Silber 3 · Gold 8 · Diamant 20 · Great One 60 Punkte</li>
                <li>• <b className="text-slate-200">Klassenbonus:</b> + Punktzahl der Munitionsklasse (Klasse 9 = +9)</li>
                <li>• <b className="text-slate-200">Fellbonus:</b> ungewöhnlich +2 · selten +6 · sehr selten +15</li>
                <li>• <b className="text-slate-200">Zielkarten:</b> +10 je Karte (werden automatisch geprüft)</li>
                <li>• <b className="text-slate-200">Artenvielfalt:</b> +2 je weiterer Art (max. +10 pro Runde)</li>
              </ul>
              <p className="mt-2 text-[10.5px] leading-relaxed text-slate-500">
                Jeder Spieler trägt nur die eigenen Erlegungen ein – sie erscheinen bei allen live. Den
                Trophäen-Score vom Erntebildschirm eintragen: die Medaille wird automatisch bestimmt.
              </p>
            </section>
            <Link to="/challenge" className="btn w-full justify-center text-[11.5px]">
              <Swords size={13} /> Lokales Challenge-Duell
            </Link>
          </aside>
        </div>
      )}

      {/* ---------- Match-Ansicht ---------- */}
      {inMatch && challenge && round && reserve && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="label mb-1">
                {challenge.mode === "rounds" ? `Runden-Duell · Runde ${roundIndex}` : "Punktejagd"} ·{" "}
                {isFinished ? "Beendet" : "Läuft"} · Online
              </div>
              <h2 className="font-display text-2xl text-slate-50">Challenge</h2>
              <p className="mt-1 max-w-2xl text-[12.5px] text-slate-400">
                {challenge.mode === "rounds"
                  ? `Wer zuerst ${challenge.winsNeeded} Rundensiege hat, gewinnt das Match.`
                  : `Wer zuerst ${challenge.targetPoints} Punkte erreicht, gewinnt.`}
              </p>
            </div>
            {isHostNow && isFinished && (
              <div className="flex gap-1.5">
                <button type="button" onClick={() => void startMatch()} className="btn btn-primary btn-sm" disabled={starting}>
                  {starting ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />} Revanche
                </button>
                <button type="button" onClick={() => void handleBackToSetup()} className="btn btn-sm">
                  Neues Setup
                </button>
              </div>
            )}
          </div>

          {/* Sieger-Banner */}
          {isFinished && champion && (
            <section
              className="flex flex-wrap items-center gap-3 rounded-2xl border p-4"
              style={{
                borderColor: `${champion.color}66`,
                background: `linear-gradient(135deg, ${champion.color}22, transparent 60%)`,
              }}
            >
              <Crown size={26} style={{ color: champion.color }} className="shrink-0" />
              <div className="min-w-0">
                <div className="font-display text-xl text-slate-50">{champion.display_name} gewinnt!</div>
                <div className="text-[11px] text-slate-400">
                  {challenge.mode === "rounds"
                    ? `${totalOf(champion.user_id)?.roundWins ?? 0} Rundensiege · Endstand ${totalOf(champion.user_id)?.total ?? 0} Punkte`
                    : (totalOf(champion.user_id)?.total ?? 0) >= (challenge.targetPoints ?? Infinity)
                      ? `Ziel erreicht mit ${totalOf(champion.user_id)?.total ?? 0} Punkten`
                      : `Endstand nach Abbruch: ${totalOf(champion.user_id)?.total ?? 0} Punkte (Führender gewinnt)`}
                </div>
              </div>
              {!isHostNow && (
                <span className="ml-auto text-[11px] text-slate-500">
                  Warte auf Revanche oder neues Setup durch den Host …
                </span>
              )}
            </section>
          )}

          {/* Spielstand */}
          <section className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {challenge.players.map((player) => {
              const total = totalOf(player.id);
              const result = results.get(player.id);
              const isLeader = leaderId === player.id && (total?.total ?? 0) > 0;
              const winsNeeded = challenge.winsNeeded;
              const progress =
                challenge.mode === "points" && challenge.targetPoints
                  ? Math.min(100, Math.round(((total?.total ?? 0) / challenge.targetPoints) * 100))
                  : winsNeeded
                    ? Math.min(100, Math.round(((total?.roundWins ?? 0) / winsNeeded) * 100))
                    : 0;
              return (
                <div
                  key={player.id}
                  className="card p-3"
                  style={{ borderColor: isLeader ? `${player.color}77` : undefined }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border text-[11px] font-bold"
                      style={{
                        color: player.color,
                        borderColor: `${player.color}66`,
                        background: `${player.color}14`,
                      }}
                    >
                      {player.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-slate-100">
                      {player.name}
                      {player.id === me && <span className="ml-1 text-[10px] font-normal text-slate-500">(du)</span>}
                    </span>
                    {isLeader && <Crown size={13} style={{ color: player.color }} className="shrink-0" />}
                  </div>
                  <div className="mt-2 flex items-end justify-between gap-2">
                    <span className="font-display text-2xl tabular-nums leading-none text-slate-50">
                      {total?.total ?? 0}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {challenge.mode === "rounds"
                        ? `${total?.roundWins ?? 0}/${winsNeeded} Rundensiege`
                        : `von ${challenge.targetPoints} Punkten`}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${progress}%`, background: player.color }}
                    />
                  </div>
                  <div className="mt-1.5 text-[9.5px] tabular-nums text-slate-500">
                    Runde: {result?.total ?? 0} Punkte · {result?.entriesCount ?? 0} Erlegungen ·{" "}
                    {total?.diamonds ?? 0} Diamanten
                  </div>
                </div>
              );
            })}
          </section>

          {/* Aktuelle Runde */}
          <section className="card overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-ridge/60 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-lg border border-ridge/60 sm:h-20 sm:w-36">
                <MapThumb reserve={reserve} className="h-full w-full" label={false} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="label mb-0.5">
                  {challenge.mode === "rounds" ? `Runde ${roundIndex}` : "Durchgang"} ·{" "}
                  {round.finished ? "ausgewertet" : "laufend"}
                </div>
                <h3 className="text-lg font-semibold leading-tight text-slate-100">{reserve.name}</h3>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                  <MapPin size={10} className="text-brass/70" /> {reserve.region} · {reserve.country} ·{" "}
                  {reserveAnimals.length} Arten
                </div>
              </div>
              <Link to={`/reservate/${reserve.id}`} className="btn shrink-0 text-[11px] text-slate-300">
                Reservat öffnen
              </Link>
            </div>

            {round.objectives.length > 0 && (
              <div className="border-b border-ridge/50 px-4 py-3">
                <div className="label mb-2">Zielkarten (+10 Punkte, automatisch geprüft)</div>
                <div className="grid gap-2 md:grid-cols-3">
                  {round.objectives.map((objective) => (
                    <div key={objective.id} className="rounded-lg border border-ridge/60 bg-black/20 p-2.5">
                      <div className="flex items-start gap-1.5">
                        <Target size={12} className="mt-0.5 shrink-0 text-brass" />
                        <span className="text-[11px] font-medium leading-snug text-slate-200">
                          {objective.label}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {challenge.players.map((player) => {
                          const met = isObjectiveMet(
                            objective,
                            round.entries.filter((e) => e.playerId === player.id),
                            round.reserveId
                          );
                          return (
                            <span
                              key={player.id}
                              className={cn(
                                "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9px] font-semibold",
                                met ? "text-slate-100" : "border-ridge/60 text-slate-500"
                              )}
                              style={
                                met
                                  ? {
                                      borderColor: `${player.color}88`,
                                      background: `${player.color}22`,
                                      color: player.color,
                                    }
                                  : undefined
                              }
                            >
                              {met ? <Check size={9} strokeWidth={3} /> : <X size={9} />}
                              {player.name}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Eintragsformular für eigene Erlegungen */}
            {canSubmit && (
              <div className="border-b border-ridge/50 bg-black/10 px-4 py-3">
                <div className="label mb-2">Erlegung eintragen</div>
                <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                  <span>
                    Du spielst als{" "}
                    <span className="font-semibold" style={{ color: playerById.get(me)?.color }}>
                      {profile.display_name}
                    </span>{" "}
                    – deine Einträge erscheinen für alle.
                  </span>
                </div>

                <div className="mt-1 grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
                  <div className="relative">
                    <input
                      value={animalText}
                      onChange={(e) => {
                        setAnimalText(e.target.value);
                        setFurName("");
                        setFormError("");
                      }}
                      placeholder={`Tier in ${reserve.name} suchen …`}
                      className="input h-9 text-[12px]"
                      list="lobby-animals"
                      aria-label="Tier wählen"
                      autoComplete="off"
                    />
                    <datalist id="lobby-animals">
                      {reserveAnimals.map((a) => (
                        <option key={a.id} value={a.nameDe}>
                          {`${a.name} · Klasse ${a.ammoClass}`}
                        </option>
                      ))}
                    </datalist>
                  </div>
                  <input
                    value={scoreText}
                    onChange={(e) => setScoreText(e.target.value)}
                    placeholder="Trophäen-Score (optional)"
                    inputMode="decimal"
                    className="input h-9 text-[12px]"
                    aria-label="Trophäen-Score aus dem Spiel"
                  />
                  <select
                    value={furName}
                    onChange={(e) => setFurName(e.target.value)}
                    className="input h-9 text-[12px]"
                    aria-label="Fellfarbe wählen"
                    disabled={!resolvedAnimal}
                  >
                    <option value="">Fell: Standard (kein Bonus)</option>
                    {resolvedAnimal?.furs.map((f) => (
                      <option key={f.name} value={f.name}>
                        {f.name} ({FUR_LABEL[f.rarity]})
                      </option>
                    ))}
                    {resolvedAnimal &&
                      [...new Set(resolvedAnimal.greatOneVariants)].map((v) => (
                        <option key={v} value={v}>
                          Great One: {v}
                        </option>
                      ))}
                  </select>
                  <div className="relative w-full sm:w-32">
                    <Clock
                      size={12}
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      type="time"
                      value={timeText}
                      onChange={(e) => setTimeText(e.target.value)}
                      className="input h-9 pl-7 text-[12px]"
                      aria-label="Uhrzeit der Erlegung"
                    />
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-slate-500">Medaille:</span>
                  {MEDALS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setMedal(m);
                        setScoreText("");
                      }}
                      className={cn(
                        "rounded-md border px-2 py-1 text-[10px] font-bold transition",
                        effectiveMedal === m ? MEDAL_STYLE[m] : "border-ridge/50 text-slate-500 hover:text-slate-200"
                      )}
                    >
                      {m === "none" ? "Ohne" : MEDAL_LABEL[m]}
                    </button>
                  ))}
                  {derivedMedal && resolvedAnimal && (
                    <span className="text-[10px] text-moss">automatisch aus Score {scoreText}</span>
                  )}
                  {resolvedAnimal && (
                    <span className="ml-auto text-[10px] tabular-nums text-slate-500">
                      {resolvedAnimal.nameDe} · Klasse {resolvedAnimal.ammoClass} · max.{" "}
                      {fmtWeight(resolvedAnimal.maxWeight, settings.weightUnit)}
                    </span>
                  )}
                </div>

                {formError && <p className="mt-1.5 text-[11px] text-rose-300">{formError}</p>}

                <button
                  type="button"
                  onClick={() => void submitEntry()}
                  disabled={sendingEntry}
                  className="btn btn-primary mt-2.5 disabled:opacity-60"
                >
                  <Check size={13} strokeWidth={3} /> {sendingEntry ? "Senden …" : "Erlegung eintragen"}
                </button>
              </div>
            )}

            <div className="px-4 py-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="label">Erlegungen ({round.entries.length})</div>
                {isHostNow && !isFinished && !round.finished && (
                  <button
                    type="button"
                    onClick={() => void handleFinishRound()}
                    className="btn btn-primary text-[11px]"
                  >
                    {challenge.mode === "rounds"
                      ? "Runde beenden & werten"
                      : "Match beenden (Führender gewinnt)"}
                  </button>
                )}
                {isHostNow && !isFinished && round.finished && challenge.mode === "rounds" && (
                  <button
                    type="button"
                    onClick={() => void handleNextRound()}
                    className="btn btn-primary text-[11px]"
                  >
                    <Play size={12} /> Nächste Runde starten
                  </button>
                )}
              </div>

              {round.finished && !isFinished && (
                <div className="mb-2 rounded-lg border border-brass/30 bg-brass/[0.06] px-3 py-2 text-[11px] text-slate-300">
                  {round.winnerId
                    ? `Rundensieger: ${playerById.get(round.winnerId)?.display_name ?? "–"} (${results.get(round.winnerId)?.total ?? 0} Punkte)`
                    : "Unentschieden in dieser Runde – kein Rundensieg vergeben."}{" "}
                  {isHostNow
                    ? "Starte die nächste Runde, um weiterzuspielen."
                    : "Der Host startet die nächste Runde …"}
                </div>
              )}

              {round.finished && !isFinished && challenge.mode === "points" && (
                <div className="mb-2 rounded-lg border border-brass/30 bg-brass/[0.06] px-3 py-2 text-[11px] text-slate-300">
                  Durchgang ausgewertet – der Host startet die Revanche oder ein neues Setup.
                </div>
              )}

              {round.entries.length === 0 ? (
                <p className="text-[11px] text-slate-500">
                  Noch keine Erlegungen. Geht auf Jagd in {reserve.name} und tragt eure Beute oben ein – der
                  Trophäen-Score steht auf dem Erntebildschirm im Spiel.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {[...round.entries].reverse().map((entry) => {
                    const animal = ANIMALS_BY_ID[entry.animalId];
                    const player = playerById.get(entry.playerId);
                    if (!animal) return null;
                    const points = entryPoints(entry, animal);
                    return (
                      <div
                        key={entry.id}
                        className="flex items-center gap-2.5 rounded-lg border border-ridge/50 bg-black/20 px-2.5 py-2"
                      >
                        <div className="h-8 w-10 shrink-0 overflow-hidden rounded-md border border-ridge/50 bg-black/30">
                          <AnimalPhoto animal={animal} className="h-full w-full" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[12px] font-semibold text-slate-100">{animal.nameDe}</span>
                            <ClassBadge cls={animal.ammoClass} size="sm" />
                            <span
                              className={cn(
                                "rounded border px-1.5 py-0.5 text-[9px] font-bold",
                                MEDAL_STYLE[entry.medal]
                              )}
                            >
                              {entry.medal === "none" ? "Ohne Medaille" : MEDAL_LABEL[entry.medal]}
                            </span>
                            {entry.furName && (
                              <span className="text-[9.5px] text-slate-400">
                                {entry.furName}
                                {entry.furRarity && entry.furRarity !== "common"
                                  ? ` · ${FUR_LABEL[entry.furRarity]}`
                                  : ""}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap gap-x-2 text-[9.5px] tabular-nums text-slate-500">
                            <span style={{ color: player?.color }}>{player?.display_name}</span>
                            <span>{minutesToTime(entry.timeMinutes)} Uhr</span>
                            {entry.trophyScore !== undefined && <span>Score {entry.trophyScore}</span>}
                            <span
                              title={`Medaille ${points.medalPoints} + Klasse ${points.classBonus}${points.furBonus ? ` + Fell ${points.furBonus}` : ""}`}
                            >
                              ◆ {points.total} Punkte
                            </span>
                          </div>
                        </div>
                        {entry.playerId === me && canSubmit && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteEntry(entry.id)}
                            className="btn btn-ghost btn-sm shrink-0 text-slate-500 hover:text-rose-300"
                            aria-label={`${animal.nameDe}-Eintrag löschen`}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {round.finished && (
                <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                  {challenge.players.map((player) => {
                    const result = results.get(player.id);
                    if (!result) return null;
                    return (
                      <div
                        key={player.id}
                        className="rounded-lg border border-ridge/60 bg-black/20 px-3 py-2 text-[10.5px] text-slate-400"
                      >
                        <span className="font-semibold" style={{ color: player.color }}>
                          {player.name}
                        </span>{" "}
                        · Erlegungen {result.entryPointsTotal} · Vielfalt +{result.diversityBonus} · Zielkarten +
                        {result.objectiveBonus}{" "}
                        <span className="font-bold tabular-nums text-slate-100">= {result.total} Punkte</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          <div className="flex items-start gap-2.5 rounded-xl border border-ridge/60 bg-white/[0.02] px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-500">
            <Info size={14} className="mt-0.5 shrink-0 text-moss" />
            <p>
              <span className="font-semibold text-slate-300">Fairness:</span> Alle spielen im selben Reservat mit
              gleicher In-Game-Zeit und Dauer. Jeder trägt nur die eigenen Erlegungen ein; der Host wertet Runden aus
              und startet die nächste. Bei Punktejagd endet das Match automatisch, sobald jemand die Zielpunkte
              erreicht.
            </p>
          </div>
        </div>
      )}

      {/* Lobby läuft, aber (noch) kein Spielstand – z. B. direkt nach dem Öffnen */}
      {!inMatch && lobby.status !== "lobby" && (
        <div className="card flex flex-wrap items-center gap-2 px-4 py-6 text-[12px] text-slate-400">
          <Loader2 size={14} className="animate-spin" /> Spielstand wird geladen …
          {isHostNow && (
            <button type="button" onClick={() => void handleBackToSetup()} className="btn btn-sm ml-auto">
              Zurück zum Setup
            </button>
          )}
        </div>
      )}
    </div>
  );
}
