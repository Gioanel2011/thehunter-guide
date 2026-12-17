import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  Clock,
  Crown,
  Dices,
  Info,
  MapPin,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Swords,
  Target,
  Trash2,
  Trophy,
  Users,
  Wifi,
  X,
} from "lucide-react";
import { useApp } from "../store/AppStore";
import { RESERVES, RESERVES_BY_ID } from "../data/reserves";
import { ANIMALS_BY_ID } from "../data/animals";
import { animalsOfReserve, cn, fmtWeight } from "../lib/helpers";
import { minutesToTime, parseTime } from "../lib/time";
import {
  MEDAL_LABEL,
  PLAYER_COLORS,
  addEntry,
  createChallenge,
  currentRound,
  entryPoints,
  finishCurrentRound,
  isObjectiveMet,
  matchTotals,
  medalFromScore,
  mergeRemoteEntries,
  nextRound,
  removeEntry,
  roundPlayerResult,
  uid,
  type ChallengeState,
  type HarvestEntry,
  type Medal,
} from "../lib/challenge";
import { MapThumb } from "../components/ReserveCard";
import { AnimalPhoto } from "../components/AnimalPhoto";
import { ClassBadge } from "../components/ui";
import type { FurRarity, ReserveId } from "../types";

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

/** Mitspieler-Modus: Seite wurde über die LAN-IP des Hosts geöffnet (nicht localhost/app://). */
export function isRemoteClient(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.protocol === "http:" && !["localhost", "127.0.0.1"].includes(window.location.hostname);
}

export function lanApiBase(): string {
  if (typeof window === "undefined") return "http://127.0.0.1:5317/api";
  return isRemoteClient() ? `${window.location.origin}/api` : "http://127.0.0.1:5317/api";
}

export function ChallengePage() {
  const { challenge, setChallenge } = useApp();
  const remote = useMemo(() => isRemoteClient(), []);
  const isElectron = typeof window !== "undefined" && window.location.protocol === "app:";
  const [lanOk, setLanOk] = useState(false);
  const [lanAddresses, setLanAddresses] = useState<string[]>([]);
  const challengeRef = useRef(challenge);
  challengeRef.current = challenge;
  const lastPostedRef = useRef<string | null>(null);
  const hostSyncedRef = useRef(false);

  const postToServer = useCallback(async (state: ChallengeState | null) => {
    const signature = JSON.stringify(state);
    if (lastPostedRef.current === signature) return;
    lastPostedRef.current = signature;
    try {
      await fetch(`${lanApiBase()}/challenge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state }),
      });
    } catch {
      lastPostedRef.current = null;
    }
  }, []);

  // Host: Spielstand an den LAN-Server spiegeln (Mitspieler sehen ihn live).
  // Erst nach dem ersten Abgleich schreiben, sonst überschreibt ein veralteter
  // lokaler Stand beim Neu laden die Einträge der Mitspieler auf dem Server.
  useEffect(() => {
    if (remote || !hostSyncedRef.current) return;
    void postToServer(challenge);
  }, [challenge, remote, postToServer]);

  // Verbindung + Abgleich: Host übernimmt fremde Einträge, Mitspieler übernimmt den Serverstand
  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      try {
        const infoRes = await fetch(`${lanApiBase()}/info`);
        if (!infoRes.ok) throw new Error("offline");
        const info = (await infoRes.json()) as { addresses?: string[] };
        if (cancelled) return;
        setLanOk(true);
        setLanAddresses(info.addresses ?? []);
        const res = await fetch(`${lanApiBase()}/challenge`);
        if (!res.ok) return;
        const data = (await res.json()) as { state: ChallengeState | null };
        if (cancelled) return;
        if (remote) {
          if (data.state && JSON.stringify(data.state) !== JSON.stringify(challengeRef.current)) {
            setChallenge(data.state);
          }
          return;
        }
        const local = challengeRef.current;
        if (data.state && !local) {
          // Host startet frisch, Server hat schon einen Stand: übernehmen statt überschreiben
          lastPostedRef.current = JSON.stringify(data.state);
          setChallenge(data.state);
        } else if (!data.state && local) {
          // Server ist leer, lokaler Stand ist die Wahrheit: einmalig übernehmen
          void postToServer(local);
        } else if (data.state && local) {
          let merged = mergeRemoteEntries(local, data.state);
          if (merged !== local) {
            if (merged.mode === "points" && merged.targetPoints && merged.status === "playing") {
              const totals = matchTotals(merged);
              if (totals[0] && totals[0].total >= merged.targetPoints) {
                merged = finishCurrentRound(merged);
              }
            }
            setChallenge(merged);
            void postToServer(merged);
          }
        }
        hostSyncedRef.current = true;
      } catch {
        if (!cancelled) setLanOk(false);
      }
    };
    void tick();
    const id = window.setInterval(tick, 2500);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [remote, postToServer, setChallenge]);

  // Setup-Zustand (bleibt erhalten, wenn ein Match läuft/endet)
  const [names, setNames] = useState<string[]>(["", ""]);
  const [mode, setMode] = useState<"points" | "rounds">("points");
  const [targetPoints, setTargetPoints] = useState(200);
  const [bestOf, setBestOf] = useState(3);
  const [reserveMode, setReserveMode] = useState<"random" | "fixed">("random");
  const [fixedReserveId, setFixedReserveId] = useState<ReserveId>("hirschfelden");
  const [includeObjectives, setIncludeObjectives] = useState(true);

  const startMatch = () => {
    const cleanNames = names.map((n, i) => n.trim() || `Spieler ${i + 1}`);
    setChallenge(
      createChallenge({
        players: cleanNames.map((name) => ({ name })),
        mode,
        targetPoints,
        bestOf,
        reserveMode,
        fixedReserveId: reserveMode === "fixed" ? fixedReserveId : undefined,
        includeObjectives,
      })
    );
  };

  if (!challenge) {
    if (remote) {
      return (
        <div className="space-y-5">
          <header>
            <div className="label mb-1">Mitspieler-Modus</div>
            <h1 className="font-display text-3xl text-slate-50">Challenge-Duell</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-400">
              Du bist über das Heimnetz verbunden. Sobald der Host ein Match startet, erscheint es hier automatisch –
              dann trägst du nur deine eigenen Erlegungen ein.
            </p>
          </header>
          <section className="card flex items-center gap-3 p-4 text-[12px] text-slate-300">
            <Wifi size={16} className={lanOk ? "text-moss" : "animate-pulse text-brass"} />
            <span>
              {lanOk
                ? "Verbunden mit dem Host. Warte auf den Start – die Seite aktualisiert sich von selbst."
                : "Keine Verbindung zum Host erkannt. Läuft die Desktop-App auf dem PC deines Bruders?"}
            </span>
          </section>
        </div>
      );
    }
    return (
      <div className="space-y-5">
        <header>
          <div className="label mb-1">1 gegen 1 & mehr</div>
          <h1 className="font-display text-3xl text-slate-50">Challenge-Duell</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            Fordere deinen Bruder (oder bis zu 4 Spieler) heraus: Gleiches Reservat, gleiche Bedingungen – wer am
            Ende vorne liegt, gewinnt. Ihr spielt in euren eigenen Spiel-Sessions und tragt jede Erlegung hier ein.
          </p>
        </header>

        <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
          <section className="card p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <Users size={16} className="text-moss" />
              <h2 className="text-base font-semibold text-slate-100">Spieler</h2>
            </div>
            <div className="space-y-2">
              {names.map((name, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border text-[11px] font-bold"
                    style={{
                      color: PLAYER_COLORS[i % PLAYER_COLORS.length],
                      borderColor: `${PLAYER_COLORS[i % PLAYER_COLORS.length]}66`,
                      background: `${PLAYER_COLORS[i % PLAYER_COLORS.length]}14`,
                    }}
                  >
                    {i + 1}
                  </span>
                  <input
                    value={name}
                    onChange={(e) => setNames(names.map((n, j) => (j === i ? e.target.value : n)))}
                    placeholder={i === 0 ? "Name Spieler 1, z. B. Gio" : `Name Spieler ${i + 1}`}
                    className="input h-9 flex-1 text-[12.5px]"
                    aria-label={`Name Spieler ${i + 1}`}
                    maxLength={24}
                  />
                  {names.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setNames(names.filter((_, j) => j !== i))}
                      className="btn btn-ghost btn-sm shrink-0 text-slate-500 hover:text-rose-300"
                      aria-label={`Spieler ${i + 1} entfernen`}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {names.length < 4 && (
              <button
                type="button"
                onClick={() => setNames([...names, ""])}
                className="btn mt-2 text-[11px] text-slate-300"
              >
                <Plus size={12} /> Spieler hinzufügen
              </button>
            )}

            <div className="mt-5 border-t border-ridge/50 pt-4">
              <div className="mb-2 flex items-center gap-2">
                <Swords size={15} className="text-brass" />
                <h3 className="text-sm font-semibold text-slate-100">Modus</h3>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMode("points")}
                  className={cn(
                    "rounded-xl border p-3 text-left transition",
                    mode === "points"
                      ? "border-brass/50 bg-brass/[0.08]"
                      : "border-ridge/60 bg-black/20 hover:border-ridge"
                  )}
                >
                  <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-100">
                    <Target size={13} className="text-brass" /> Punktejagd
                  </div>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">
                    Ein Reservat, ein Durchgang: Wer zuerst die Zielpunktzahl erreicht (oder bei Abbruch vorne liegt),
                    gewinnt.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setMode("rounds")}
                  className={cn(
                    "rounded-xl border p-3 text-left transition",
                    mode === "rounds"
                      ? "border-brass/50 bg-brass/[0.08]"
                      : "border-ridge/60 bg-black/20 hover:border-ridge"
                  )}
                >
                  <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-100">
                    <Trophy size={13} className="text-brass" /> Runden-Duell (Best of)
                  </div>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">
                    Jede Runde neues Reservat + 3 Zielkarten. Wer die meisten Runden gewinnt, holt den Match-Sieg.
                  </p>
                </button>
              </div>

              {mode === "points" ? (
                <div className="mt-3">
                  <div className="label mb-1.5">Zielpunkte</div>
                  <div className="flex flex-wrap gap-1.5">
                    {[100, 200, 300, 500].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setTargetPoints(n)}
                        className={cn(
                          "rounded-lg border px-3 py-1.5 text-[11px] font-semibold tabular-nums transition",
                          targetPoints === n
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
                      checked={includeObjectives}
                      onChange={(e) => setIncludeObjectives(e.target.checked)}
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
                        onClick={() => setBestOf(n)}
                        className={cn(
                          "rounded-lg border px-3 py-1.5 text-[11px] font-semibold tabular-nums transition",
                          bestOf === n
                            ? "border-brass/50 bg-brass/15 text-brass-soft"
                            : "border-ridge/60 text-slate-400 hover:text-slate-200"
                        )}
                      >
                        Best of {n}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[10.5px] text-slate-500">
                    Wer {Math.ceil(bestOf / 2)} von {bestOf} Runden gewinnt, gewinnt das Match.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-5 border-t border-ridge/50 pt-4">
              <div className="mb-2 flex items-center gap-2">
                <MapPin size={15} className="text-moss" />
                <h3 className="text-sm font-semibold text-slate-100">Reservat</h3>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setReserveMode("random")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition",
                    reserveMode === "random"
                      ? "border-brass/50 bg-brass/15 text-brass-soft"
                      : "border-ridge/60 text-slate-400 hover:text-slate-200"
                  )}
                >
                  <Dices size={12} /> Zufällig ziehen
                </button>
                <button
                  type="button"
                  onClick={() => setReserveMode("fixed")}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition",
                    reserveMode === "fixed"
                      ? "border-brass/50 bg-brass/15 text-brass-soft"
                      : "border-ridge/60 text-slate-400 hover:text-slate-200"
                  )}
                >
                  Festes Reservat wählen
                </button>
              </div>
              {reserveMode === "fixed" && (
                <select
                  value={fixedReserveId}
                  onChange={(e) => setFixedReserveId(e.target.value as ReserveId)}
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
              <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-500">
                {mode === "rounds"
                  ? reserveMode === "random"
                    ? "Jede Runde zieht ein neues Reservat aus dem Pool – ohne Wiederholung, bis alle 20 durch sind."
                    : "Gleiches Reservat in jeder Runde, aber neue Zielkarten pro Runde."
                  : reserveMode === "random"
                    ? "Das Reservat wird beim Start zufällig gezogen – fair für beide, Überraschung inklusive."
                    : "Ihr spielt die ganze Session in diesem einen Reservat."}
              </p>
            </div>

            <button type="button" onClick={startMatch} className="btn btn-primary mt-5 w-full sm:w-auto">
              <Play size={15} /> Match starten
            </button>
          </section>

          <aside className="space-y-3">
            <section className="card p-4">
              <div className="mb-2 flex items-center gap-2">
                <Sparkles size={15} className="text-brass" />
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
                Tipp: Trage den Trophäen-Score vom Erntebildschirm ein – die Medaille wird dann automatisch aus den
                Schwellen der Art bestimmt.
              </p>
            </section>

            <section className="card p-4">
              <div className="mb-2 flex items-center gap-2">
                <Info size={15} className="text-moss" />
                <h3 className="text-sm font-semibold text-slate-100">Spielideen & Varianten</h3>
              </div>
              <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-slate-400">
                <li>• <b className="text-slate-200">60-Minuten-Sprint:</b> Beide starten zur gleichen Uhrzeit, nach 60 Minuten Echtzeit ist Schluss – Foto vom Erntebildschirm als Beweis.</li>
                <li>• <b className="text-slate-200">Nur Bogen:</b> Nur Compoundbogen/Armbrust erlaubt (Ehrensystem).</li>
                <li>• <b className="text-slate-200">Kleinstwild-Duell:</b> Nur Klasse 1–2 – Virant & Flinte, Zielkarten drehen sich um Enten, Gänse und Raubzeug.</li>
                <li>• <b className="text-slate-200">GO-Jackpot:</b> Ein Great One-Eintrag = 60 Punkte plus Klassenbonus – kann ein ganzes Match drehen.</li>
                <li>• <b className="text-slate-200">Foto-Beweis:</b> Diamant und Great One nur mit Screenshot vom Harvest-Screen werten.</li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    );
  }

  return <MatchView isRemote={remote} lanOk={lanOk} lanAddresses={lanAddresses} isElectron={isElectron} />;
}

function MatchView({
  isRemote = false,
  lanOk = false,
  lanAddresses = [],
  isElectron = false,
}: {
  isRemote?: boolean;
  lanOk?: boolean;
  lanAddresses?: string[];
  isElectron?: boolean;
}) {
  const { challenge, setChallenge, time, settings } = useApp();
  const [activePlayerId, setActivePlayerId] = useState<string | null>(null);
  const [animalText, setAnimalText] = useState("");
  const [medal, setMedal] = useState<Medal>("gold");
  const [scoreText, setScoreText] = useState("");
  const [furName, setFurName] = useState("");
  const [timeText, setTimeText] = useState(minutesToTime(time));
  const [formError, setFormError] = useState("");
  const [identityId, setIdentityId] = useState<string | null>(() => sessionStorage.getItem("challenge-identity"));
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);

  const round = challenge ? currentRound(challenge) : undefined;
  const reserve = round ? RESERVES_BY_ID[round.reserveId] : undefined;
  const reserveAnimals = useMemo(() => (reserve ? animalsOfReserve(reserve) : []), [reserve]);
  const totals = useMemo(() => (challenge ? matchTotals(challenge) : []), [challenge]);
  const results = useMemo(() => {
    if (!challenge || !round) return new Map<string, ReturnType<typeof roundPlayerResult>>();
    const map = new Map<string, ReturnType<typeof roundPlayerResult>>();
    for (const p of challenge.players) map.set(p.id, roundPlayerResult(round, p.id));
    return map;
  }, [challenge, round]);

  if (!challenge || !round || !reserve) return null;

  const players = challenge.players;
  const identityValid = !!identityId && players.some((p) => p.id === identityId);
  const currentPlayerId = isRemote
    ? identityValid
      ? identityId
      : undefined
    : activePlayerId && players.some((p) => p.id === activePlayerId)
      ? activePlayerId
      : players[0]?.id;
  const playerById = new Map(players.map((p) => [p.id, p]));
  const roundIndex = challenge.rounds.length;
  const isFinished = challenge.status === "finished";
  const champion = challenge.championId ? playerById.get(challenge.championId) : undefined;

  const resolvedAnimal =
    reserveAnimals.find(
      (a) =>
        a.nameDe.toLowerCase() === animalText.trim().toLowerCase() ||
        a.name.toLowerCase() === animalText.trim().toLowerCase()
    ) ?? null;
  const scoreValue = scoreText.trim() ? Number(scoreText.replace(",", ".")) : NaN;
  const derivedMedal = resolvedAnimal && Number.isFinite(scoreValue) && scoreValue > 0 ? medalFromScore(resolvedAnimal, scoreValue) : null;
  const effectiveMedal: Medal = derivedMedal ?? medal;

  const submitEntry = async () => {
    if (!resolvedAnimal || !currentPlayerId) {
      setFormError(
        isRemote && !identityValid
          ? "Bitte zuerst oben wählen, wer du bist."
          : `Bitte ein Tier aus ${reserve.name} auswählen (Liste anklicken).`
      );
      return;
    }
    setFormError("");
    const fur = resolvedAnimal.furs.find((f) => f.name === furName);
    const furRarity: HarvestEntry["furRarity"] = fur
      ? fur.rarity
      : furName && resolvedAnimal.greatOneVariants.includes(furName)
        ? "greatOne"
        : undefined;
    const entry: HarvestEntry = {
      id: uid("harvest-"),
      playerId: currentPlayerId,
      animalId: resolvedAnimal.id,
      medal: effectiveMedal,
      furName: furName || undefined,
      furRarity,
      trophyScore: Number.isFinite(scoreValue) && scoreValue > 0 ? scoreValue : undefined,
      timeMinutes: parseTime(timeText || minutesToTime(time)),
    };
    const resetForm = () => {
      setAnimalText("");
      setScoreText("");
      setFurName("");
      setTimeText(minutesToTime(time));
    };
    if (isRemote) {
      setSending(true);
      try {
        const res = await fetch(`${lanApiBase()}/entries`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ entry }),
        });
        const data = (await res.json().catch(() => null)) as { state?: ChallengeState; error?: string } | null;
        if (!res.ok || !data?.state) {
          setFormError(data?.error ?? "Eintrag konnte nicht gesendet werden.");
          return;
        }
        setChallenge(data.state);
        resetForm();
      } catch {
        setFormError("Keine Verbindung zum Host.");
      } finally {
        setSending(false);
      }
      return;
    }
    setChallenge(addEntry(challenge, entry));
    // Am selben Gerät automatisch zum nächsten Spieler wechseln – kein Tippen für andere nötig
    const idx = players.findIndex((p) => p.id === currentPlayerId);
    if (idx >= 0 && players.length > 1) {
      setActivePlayerId(players[(idx + 1) % players.length].id);
    }
    resetForm();
  };

  const deleteEntry = async (entryId: string) => {
    if (isRemote) {
      if (!identityId) return;
      try {
        const res = await fetch(`${lanApiBase()}/entries/delete`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: entryId, playerId: identityId }),
        });
        const data = (await res.json().catch(() => null)) as { state?: ChallengeState } | null;
        if (res.ok && data?.state) setChallenge(data.state);
      } catch {
        /* Host nicht erreichbar – Eintrag bleibt lokal sichtbar */
      }
      return;
    }
    setChallenge(removeEntry(challenge, entryId));
  };

  const pickIdentity = (playerId: string) => {
    setIdentityId(playerId);
    sessionStorage.setItem("challenge-identity", playerId);
  };

  const abort = () => {
    if (window.confirm("Match wirklich abbrechen? Der Spielstand wird gelöscht.")) setChallenge(null);
  };

  const rematch = () => {
    setChallenge(
      createChallenge({
        players: players.map((p) => ({ name: p.name })),
        mode: challenge.mode,
        targetPoints: challenge.targetPoints ?? 200,
        bestOf: 3,
        reserveMode: challenge.reserveMode,
        fixedReserveId: challenge.fixedReserveId,
        includeObjectives: challenge.includeObjectives,
      })
    );
  };

  const totalOf = (playerId: string) => totals.find((t) => t.playerId === playerId);
  const leaderId = totals[0]?.playerId;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label mb-1">
            {challenge.mode === "rounds" ? `Runden-Duell · Runde ${roundIndex}` : "Punktejagd"} ·{" "}
            {isFinished ? "Beendet" : "Läuft"}
          </div>
          <h1 className="font-display text-3xl text-slate-50">Challenge</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            {challenge.mode === "rounds"
              ? `Wer zuerst ${challenge.winsNeeded} Rundensiege hat, gewinnt das Match.`
              : `Wer zuerst ${challenge.targetPoints} Punkte erreicht, gewinnt.`}
          </p>
        </div>
        {!isRemote && (
          <div className="flex gap-1.5">
            <button type="button" onClick={abort} className="btn btn-ghost text-[11px] text-rose-300/80 hover:text-rose-200">
              <Trash2 size={12} /> Match abbrechen
            </button>
          </div>
        )}
      </header>

      {!isRemote && (isElectron || lanOk) && (
        <section className="flex flex-wrap items-center gap-2.5 rounded-xl border border-moss/25 bg-moss/[0.06] px-3.5 py-2.5">
          <Wifi size={15} className={lanOk ? "shrink-0 text-moss" : "shrink-0 animate-pulse text-brass"} />
          <div className="min-w-0 flex-1 text-[11px] leading-relaxed text-slate-300">
            <span className="font-semibold text-slate-100">LAN-Modus aktiv:</span> Dein Bruder öffnet auf Handy oder
            PC im selben WLAN{" "}
            <span className="font-mono font-semibold text-moss">
              {lanAddresses[0] ? `http://${lanAddresses[0]}:5317/#/challenge` : "die Host-Adresse …"}
            </span>{" "}
            , wählt „Ich spiele als“ und trägt nur seine Erlegungen ein – sie erscheinen hier automatisch. Ohne
            Passwort (nur im Heimnetz).
          </div>
          {lanAddresses[0] && (
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(`http://${lanAddresses[0]}:5317/#/challenge`);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                } catch {
                  /* Zwischenablage nicht verfügbar */
                }
              }}
              className="btn shrink-0 text-[10px]"
            >
              {copied ? "Kopiert ✓" : "Adresse kopieren"}
            </button>
          )}
        </section>
      )}

      {isRemote && !identityValid && (
        <section className="rounded-xl border border-brass/35 bg-brass/[0.07] p-4">
          <div className="mb-1 flex items-center gap-2 text-[12px] font-semibold text-slate-100">
            <Users size={14} className="text-brass" /> Wer bist du?
          </div>
          <p className="text-[11px] text-slate-400">
            Wähle deinen Namen – danach trägst du nur deine eigenen Erlegungen ein. Der Host steuert Runde und
            Reservat.
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {players.map((player) => (
              <button
                key={player.id}
                type="button"
                onClick={() => pickIdentity(player.id)}
                className="rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition hover:bg-white/[0.05]"
                style={{ borderColor: `${player.color}77`, color: player.color, background: `${player.color}14` }}
              >
                Ich spiele als {player.name}
              </button>
            ))}
          </div>
        </section>
      )}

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
            <div className="font-display text-xl text-slate-50">{champion.name} gewinnt!</div>
            <div className="text-[11px] text-slate-400">
              {challenge.mode === "rounds"
                ? `${totalOf(champion.id)?.roundWins ?? 0} Rundensiege · Endstand ${totalOf(champion.id)?.total ?? 0} Punkte`
                : (totalOf(champion.id)?.total ?? 0) >= (challenge.targetPoints ?? Infinity)
                  ? `Ziel erreicht mit ${totalOf(champion.id)?.total ?? 0} Punkten`
                  : `Endstand nach Abbruch: ${totalOf(champion.id)?.total ?? 0} Punkte (Führender gewinnt)`}
            </div>
          </div>
          {!isRemote && (
            <div className="ml-auto flex gap-1.5">
              <button type="button" onClick={rematch} className="btn btn-primary">
                <RotateCcw size={13} /> Revanche
              </button>
              <button type="button" onClick={() => setChallenge(null)} className="btn">
                Neues Setup
              </button>
            </div>
          )}
        </section>
      )}

      {/* Spielstand */}
      <section className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {players.map((player) => {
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
                </span>
                {isLeader && <Crown size={13} style={{ color: player.color }} className="shrink-0" />}
              </div>
              <div className="mt-2 flex items-end justify-between gap-2">
                <span className="font-display text-2xl tabular-nums leading-none text-slate-50">{total?.total ?? 0}</span>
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
                Runde: {result?.total ?? 0} Punkte · {result?.entriesCount ?? 0} Erlegungen · {total?.diamonds ?? 0}{" "}
                Diamanten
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
              {challenge.mode === "rounds" ? `Runde ${roundIndex}` : "Durchgang"} · {round.finished ? "ausgewertet" : "laufend"}
            </div>
            <h2 className="text-lg font-semibold leading-tight text-slate-100">{reserve.name}</h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
              <MapPin size={10} className="text-brass/70" /> {reserve.region} · {reserve.country} ·{" "}
              {reserveAnimals.length} Arten
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {animalsOfReserve(reserve)
                .filter((a) => a.greatOne)
                .map((a) => (
                  <Link
                    key={a.id}
                    to={`/tiere?tier=${a.id}`}
                    className="chip border-fuchsia-300/25 text-fuchsia-200 hover:border-fuchsia-300/50"
                    title="Great-One-Art in diesem Reservat"
                  >
                    ◆ {a.nameDe}
                  </Link>
                ))}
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
                    <span className="text-[11px] font-medium leading-snug text-slate-200">{objective.label}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {players.map((player) => {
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
                              ? { borderColor: `${player.color}88`, background: `${player.color}22`, color: player.color }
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

        {!round.finished && !isFinished && (
          <div className="border-b border-ridge/50 bg-black/10 px-4 py-3">
            <div className="label mb-2">Erlegung eintragen</div>
            {isRemote ? (
              identityValid ? (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                  <span>
                    Du spielst als{" "}
                    <span className="font-semibold" style={{ color: playerById.get(identityId!)?.color }}>
                      {playerById.get(identityId!)?.name}
                    </span>{" "}
                    – nur deine Einträge.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIdentityId(null);
                      sessionStorage.removeItem("challenge-identity");
                    }}
                    className="text-[10px] text-slate-500 underline-offset-2 hover:text-slate-200 hover:underline"
                  >
                    Identität wechseln
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-slate-500">Wähle oben zuerst „Ich spiele als …“, dann kannst du eintragen.</p>
              )
            ) : (
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Spieler wählen">
                {players.map((player) => (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => setActivePlayerId(player.id)}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition",
                      currentPlayerId === player.id ? "text-slate-50" : "border-ridge/60 text-slate-400 hover:text-slate-200"
                    )}
                    style={
                      currentPlayerId === player.id
                        ? { borderColor: `${player.color}88`, background: `${player.color}26`, color: player.color }
                        : undefined
                    }
                  >
                    {player.name}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-2.5 grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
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
                  list="challenge-animals"
                  aria-label="Tier wählen"
                  autoComplete="off"
                />
                <datalist id="challenge-animals">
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
                <Clock size={12} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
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
                  {resolvedAnimal.nameDe} · Klasse {resolvedAnimal.ammoClass} · max. {fmtWeight(resolvedAnimal.maxWeight, settings.weightUnit)}
                </span>
              )}
            </div>

            {formError && <p className="mt-1.5 text-[11px] text-rose-300">{formError}</p>}

            <button type="button" onClick={() => void submitEntry()} disabled={sending} className="btn btn-primary mt-2.5 disabled:opacity-60">
              <Check size={13} strokeWidth={3} /> {sending ? "Senden …" : "Erlegung eintragen"}
            </button>
          </div>
        )}

        <div className="px-4 py-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="label">Erlegungen ({round.entries.length})</div>
            {!isRemote && !isFinished && !round.finished && (
              <button
                type="button"
                onClick={() => setChallenge(finishCurrentRound(challenge))}
                className="btn btn-primary text-[11px]"
              >
                {challenge.mode === "rounds" ? "Runde beenden & werten" : "Match beenden (Führender gewinnt)"}
              </button>
            )}
            {!isRemote && !isFinished && round.finished && challenge.mode === "rounds" && (
              <button type="button" onClick={() => setChallenge(nextRound(challenge))} className="btn btn-primary text-[11px]">
                <Play size={12} /> Nächste Runde starten
              </button>
            )}
          </div>

          {round.finished && !isFinished && (
            <div className="mb-2 rounded-lg border border-brass/30 bg-brass/[0.06] px-3 py-2 text-[11px] text-slate-300">
              {round.winnerId
                ? `Rundensieger: ${playerById.get(round.winnerId)?.name ?? "–"} (${results.get(round.winnerId)?.total ?? 0} Punkte)`
                : "Unentschieden in dieser Runde – kein Rundensieg vergeben."}{" "}
              Starte die nächste Runde, um weiterzuspielen.
            </div>
          )}

          {round.entries.length === 0 ? (
            <p className="text-[11px] text-slate-500">
              Noch keine Erlegungen. Geht auf Jagd in {reserve.name} und tragt jede Beute oben ein – der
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
                        <span className={cn("rounded border px-1.5 py-0.5 text-[9px] font-bold", MEDAL_STYLE[entry.medal])}>
                          {entry.medal === "none" ? "Ohne Medaille" : MEDAL_LABEL[entry.medal]}
                        </span>
                        {entry.furName && (
                          <span className="text-[9.5px] text-slate-400">
                            {entry.furName}
                            {entry.furRarity && entry.furRarity !== "common" ? ` · ${FUR_LABEL[entry.furRarity]}` : ""}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap gap-x-2 text-[9.5px] tabular-nums text-slate-500">
                        <span style={{ color: player?.color }}>{player?.name}</span>
                        <span>{minutesToTime(entry.timeMinutes)} Uhr</span>
                        {entry.trophyScore !== undefined && <span>Score {entry.trophyScore}</span>}
                        <span title={`Medaille ${points.medalPoints} + Klasse ${points.classBonus}${points.furBonus ? ` + Fell ${points.furBonus}` : ""}`}>
                          ◆ {points.total} Punkte
                        </span>
                      </div>
                    </div>
                    {!round.finished && !isFinished && (!isRemote || entry.playerId === identityId) && (
                      <button
                        type="button"
                        onClick={() => void deleteEntry(entry.id)}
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
              {players.map((player) => {
                const result = results.get(player.id);
                if (!result) return null;
                return (
                  <div key={player.id} className="rounded-lg border border-ridge/60 bg-black/20 px-3 py-2 text-[10.5px] text-slate-400">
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
          <span className="font-semibold text-slate-300">Fairness:</span> Beide spielen im selben Reservat. Starthaltet
          euch an die gleiche In-Game-Zeit (z. B. 08:30) und gleiche Dauer. Zielkarten und Medaillen werden
          automatisch aus euren Einträgen geprüft – Ehrensystem bei Uhrzeit und Fell. Über den LAN-Modus trägt
          jeder seine Erlegungen auf dem eigenen Handy/PC ein. Am selben Gerät wechselt der Spieler nach jedem
          Eintrag automatisch.
        </p>
      </div>
    </div>
  );
}
