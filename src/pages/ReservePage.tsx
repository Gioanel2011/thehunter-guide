import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Compass,
  Droplets,
  Layers,
  MapPin,
  Search,
  Star,
  Target,
  Trophy,
} from "lucide-react";
import type { Animal } from "../types";
import { RESERVES_BY_ID } from "../data/reserves";
import { useApp } from "../store/AppStore";
import { animalsOfReserve, classTone, cn, compactClasses, reserveClasses } from "../lib/helpers";
import { ACTIVITY_META, isActive, minutesToTime, primaryDrinkWindow } from "../lib/time";
import { formatWindowList, occurrencesInReserve } from "../lib/greatOnes";
import { TimeSlider } from "../components/TimeSlider";
import { ActivityBoard } from "../components/ActivityBoard";
import { AnimalCard } from "../components/AnimalCard";
import { AnimalDetail } from "../components/AnimalDetail";
import { MapPanel } from "../components/MapPanel";
import { ClassBadge, EmptyState } from "../components/ui";
import { MapThumb } from "../components/ReserveCard";

export function ReservePage() {
  const { id } = useParams();
  const reserve = id ? RESERVES_BY_ID[id] : undefined;
  const { time, setTime, settings, updateSettings, isFavorite, toggleFavorite, getProgress } = useApp();

  const [selected, setSelected] = useState<Animal | null>(null);
  const [query, setQuery] = useState("");
  const [cls, setCls] = useState<number | null>(null);
  const [activity, setActivity] = useState<"all" | "active" | "drink" | "feed" | "rest">("all");
  const [greatOnly, setGreatOnly] = useState(false);

  const animals = useMemo(() => (reserve ? animalsOfReserve(reserve) : []), [reserve]);
  const classes = useMemo(() => (reserve ? reserveClasses(reserve) : []), [reserve]);
  const greatOnes = animals.filter((a) => a.greatOne);

  const filtered = useMemo(() => {
    if (!reserve) return [];
    const q = query.trim().toLowerCase();
    return animals
      .filter((a) => {
        if (cls && a.ammoClass !== cls) return false;
        if (greatOnly && !a.greatOne) return false;
        if (q && !`${a.name} ${a.nameDe}`.toLowerCase().includes(q)) return false;
        if (activity === "active" && !isActive(a, reserve.id, time)) return false;
        if (activity !== "all" && activity !== "active" && !isActive(a, reserve.id, time, activity)) return false;
        return true;
      })
      .sort((a, b) => a.ammoClass - b.ammoClass || a.nameDe.localeCompare(b.nameDe));
  }, [animals, cls, greatOnly, query, activity, reserve, time]);

  if (!reserve) {
    return (
      <EmptyState
        title="Reservat nicht gefunden"
        hint="Vielleicht wurde die Karte umbenannt. Zurück zur Übersicht?"
        icon="⌖"
      />
    );
  }

  const fav = isFavorite(reserve.id);
  const diamonds = animals.reduce((n, a) => n + getProgress(a.id).diamonds, 0);
  const primary = animals
    .map((a) => ({ a, window: primaryDrinkWindow(a, reserve.id) }))
    .filter((x) => x.window && isActive(x.a, reserve.id, time, "drink"))
    .slice(0, 3);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-[11px] text-slate-500">
        <Link to="/reservate" className="inline-flex items-center gap-1 hover:text-slate-300">
          <ArrowLeft size={12} /> Reservate
        </Link>
        <span className="text-slate-700">/</span>
        <span className="text-slate-300">{reserve.name}</span>
      </div>

      {/* HEADER */}
      <header className="card overflow-hidden">
        <div className="relative h-40 sm:h-52">
          <MapThumb reserve={reserve} className="h-full w-full" label={false} />
          <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/35 to-transparent" />
          <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
            <span className="rounded bg-black/50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-slate-200 backdrop-blur">
              {reserve.kind === "base" ? "Basis-Reservat" : "DLC-Reservat"}
            </span>
            <span className="rounded bg-black/50 px-2 py-0.5 text-[9px] font-semibold tabular-nums text-slate-300 backdrop-blur">
              {reserve.release}
            </span>
          </div>
          <button
            onClick={() => toggleFavorite(reserve.id)}
            className={cn(
              "absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-lg border backdrop-blur transition",
              fav
                ? "border-brass/50 bg-black/55 text-brass"
                : "border-white/15 bg-black/35 text-slate-300 hover:text-white"
            )}
            aria-label={fav ? "Favorit entfernen" : "Reservat merken"}
          >
            <Star size={16} fill={fav ? "currentColor" : "none"} />
          </button>
        </div>

        <div className="relative -mt-12 px-4 pb-4 sm:px-5">
          <h1 className="font-display text-3xl leading-tight text-slate-50 sm:text-4xl">{reserve.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <MapPin size={11} className="text-brass/70" /> {reserve.region} · {reserve.country}
            </span>
            <span className="text-slate-600">·</span>
            <span>{reserve.nameDe}</span>
            {reserve.aliases?.length ? (
              <>
                <span className="text-slate-600">·</span>
                <span>auch bekannt als {reserve.aliases[0]}</span>
              </>
            ) : null}
            <span className="text-slate-600">·</span>
            <span>{reserve.biomes.join(" · ")}</span>
          </div>
          <p className="mt-3 max-w-3xl text-[12.5px] leading-relaxed text-slate-400">{reserve.description}</p>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-lg border border-ridge/50 bg-black/20 px-3 py-2">
              <div className="label">Arten</div>
              <div className="font-display text-xl text-slate-100 tabular-nums">{animals.length}</div>
            </div>
            <div className="rounded-lg border border-ridge/50 bg-black/20 px-3 py-2">
              <div className="label">Klassen</div>
              <div className="font-display text-xl text-slate-100">{compactClasses(classes)}</div>
            </div>
            <div className="rounded-lg border border-brass/25 bg-brass/[0.05] px-3 py-2">
              <div className="label text-brass/70">Great Ones</div>
              <div className="font-display text-xl text-brass-soft tabular-nums">{greatOnes.length}</div>
            </div>
            <div className="rounded-lg border border-ridge/50 bg-black/20 px-3 py-2">
              <div className="label">Deine Diamanten</div>
              <div className="font-display text-xl text-slate-100 tabular-nums">{diamonds}</div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="label mr-1">Abdeckung</span>
            {classes.map((c) => {
              const tone = classTone(c);
              const count = animals.filter((a) => a.ammoClass === c).length;
              return (
                <button
                  key={c}
                  onClick={() => setCls(cls === c ? null : c)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition",
                    cls === c ? "ring-1 ring-inset ring-white/20" : "opacity-85 hover:opacity-100"
                  )}
                  style={{ color: tone.color, borderColor: tone.border, background: tone.bg }}
                  title={`${count} Arten · Klasse ${c}`}
                >
                  {c} <span className="opacity-60">({count})</span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {reserve.tips.map((tip) => (
              <span
                key={tip}
                className="inline-flex max-w-full items-start gap-1.5 rounded-lg border border-ridge/50 bg-white/[0.02] px-2 py-1 text-[10.5px] leading-relaxed text-slate-400"
              >
                <Target size={10} className="mt-0.5 shrink-0 text-moss" />
                <span>{tip}</span>
              </span>
            ))}
          </div>
        </div>
      </header>

      {/* TIME */}
      <TimeSlider value={time} onChange={setTime} animals={animals} reserveId={reserve.id} />

      {/* ACTIVITY */}
      <section>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="label mb-0.5">Bedürfniszonen um {minutesToTime(time)}</div>
            <h2 className="text-lg font-semibold text-slate-100">Was ist gerade aktiv?</h2>
          </div>
          {primary.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
              <Droplets size={11} className="text-drink" />
              Trinkt gerade:
              {primary.map(({ a }) => (
                <button key={a.id} onClick={() => setSelected(a)} className="chip border-drink/30 text-drink">
                  {a.nameDe}
                </button>
              ))}
            </div>
          )}
        </div>
        <ActivityBoard animals={animals} reserveId={reserve.id} time={time} onSelect={setSelected} />
      </section>

      {occurrencesInReserve(reserve, time).length > 0 && (
        <section>
          <div className="mb-2">
            <div className="label mb-0.5">Great-One-Vorkommen · {minutesToTime(time)} Uhr</div>
            <h2 className="text-lg font-semibold text-slate-100">Wo du sie findest</h2>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Die Art erscheint wie normal – achte auf Trink- und Fressfenster dieser Great-One-Arten.
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {occurrencesInReserve(reserve, time).map((occurrence) => {
              const drinkNow = occurrence.activeTypes.includes("drink");
              return (
                <button
                  key={occurrence.animal.id}
                  onClick={() => setSelected(occurrence.animal)}
                  className={cn(
                    "card card-hover p-3 text-left",
                    drinkNow && "border-drink/30 bg-drink/[0.06]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[12.5px] font-semibold text-slate-100">
                      {occurrence.animal.nameDe}
                    </span>
                    {drinkNow ? (
                      <span className="shrink-0 rounded bg-drink/15 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-drink">
                        ◆ trinkt
                      </span>
                    ) : (
                      <span className="shrink-0 rounded border border-fuchsia-300/25 bg-fuchsia-300/10 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-fuchsia-200">
                        Great One
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 space-y-0.5 text-[10px] leading-relaxed text-slate-400">
                    <div>
                      <span className="text-drink">Trinken:</span>{" "}
                      <span className="tabular-nums text-slate-200">
                        {occurrence.drinkWindow ?? formatWindowList(occurrence.zones.filter((z) => z.type === "drink").map((z) => `${z.from}–${z.to}`))}
                      </span>
                    </div>
                    <div>
                      <span className="text-feed">Fressen:</span>{" "}
                      <span className="tabular-nums">{formatWindowList(occurrence.feedWindows)}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* FILTER + TIERE */}
      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="label mb-0.5">Tierliste</div>
            <h2 className="text-lg font-semibold text-slate-100">Arten in {reserve.name}</h2>
          </div>
          <span className="text-[10.5px] text-slate-500">
            {filtered.length} von {animals.length} Arten
          </span>
        </div>

        <div className="card mb-3 flex flex-wrap items-center gap-2 p-2.5">
          <div className="relative min-w-[180px] flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tier suchen …"
              className="input h-8 pl-9 text-[12px]"
              aria-label="Tiere im Reservat suchen"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {(["all", "active", "drink", "feed", "rest"] as const).map((a) => (
              <button
                key={a}
                onClick={() => setActivity(a)}
                className={cn(
                  "rounded-md border px-2 py-1 text-[10px] font-semibold transition",
                  activity === a
                    ? a === "all" || a === "active"
                      ? "border-brass/40 bg-brass/10 text-brass-soft"
                      : cn(ACTIVITY_META[a].border, ACTIVITY_META[a].bg, ACTIVITY_META[a].text)
                    : "border-ridge/50 text-slate-500 hover:text-slate-300"
                )}
              >
                {a === "all" ? "Alle" : a === "active" ? "Jetzt aktiv" : ACTIVITY_META[a].label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setGreatOnly((v) => !v)}
            className={cn("btn btn-sm gap-1 text-[10px]", greatOnly && "border-brass/40 text-brass")}
            title="Nur Great-One-Arten"
          >
            <Trophy size={11} /> GO
          </button>

          {(cls || greatOnly || query || activity !== "all") && (
            <button
              className="btn btn-ghost btn-sm text-[10px] text-slate-500"
              onClick={() => {
                setCls(null);
                setGreatOnly(false);
                setQuery("");
                setActivity("all");
              }}
            >
              Zurücksetzen
            </button>
          )}
        </div>

        {filtered.length ? (
          <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((a) => (
              <AnimalCard
                key={a.id}
                animal={a}
                reserveId={reserve.id}
                time={time}
                onOpen={setSelected}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Keine Treffer"
            hint="Passe Filter oder Uhrzeit an – vielleicht ist gerade keine der Arten aktiv."
            icon="⌖"
          />
        )}
      </section>

      {/* KARTE */}
      <MapPanel reserve={reserve} />

      {/* SUMMARY */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="card p-4">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-200">
            <Layers size={14} className="text-moss" /> Klassen-Strategie
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Ideal für dieses Reservat:{" "}
            <span className="font-semibold text-slate-200">
              {compactClasses(classes)}
            </span>
            . Nimm pro Klasse eine Waffe mit – so bist du für alle {animals.length} Arten gerüstet.
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            {classes.map((c) => (
              <ClassBadge key={c} cls={c} />
            ))}
          </div>
        </div>

        <div className="card p-4">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-200">
            <Droplets size={14} className="text-drink" /> Trinkfenster
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Beste Chancen auf Herden: morgens und am späten Nachmittag an den Gewässern. Filtere oben nach
            „Trinken“, um nur Arten mit aktiver Trinkzone zu sehen.
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            {animals
              .filter((a) => a.zones.some((z) => z.type === "drink"))
              .slice(0, 5)
              .map((a) => (
                <span key={a.id} className="chip border-drink/25 text-drink/90">
                  {a.nameDe}
                </span>
              ))}
          </div>
        </div>

        <div className="card p-4">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-200">
            <Compass size={14} className="text-brass" /> Karten-Shortcut
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Lege deine eigene Karte unter{" "}
            <code className="rounded bg-black/40 px-1 text-[10px] text-slate-300">public/maps/{reserve.id}.jpg</code> ab.
            Danach kannst du Zelte, Hochstände und Hotspots direkt per Klick setzen.
          </p>
          <div className="mt-2 flex gap-1.5">
            <span className="chip">Zelt</span>
            <span className="chip">Hochstand</span>
            <span className="chip">Hotspot</span>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ridge/40 bg-black/20 px-3 py-2 text-[10px] text-slate-600">
        <span>
          Gewicht in {settings.weightUnit === "kg" ? "Kilogramm" : "Pfund"} ·{" "}
          <button className="underline decoration-dotted hover:text-slate-400" onClick={() => updateSettings({ weightUnit: settings.weightUnit === "kg" ? "lb" : "kg" })}>
            Einheit wechseln
          </button>
        </span>
        <span>
          Trophäenwerte: Community-Referenz · eigene Notizen & Zähler werden lokal gespeichert
        </span>
        <span className="inline-flex items-center gap-1">
          <Target size={10} /> {animals.filter((a) => getProgress(a.id).kills > 0).length} Arten mit Kills
        </span>
      </div>

      <AnimalDetail animal={selected} reserveId={reserve.id} time={time} onClose={() => setSelected(null)} />
    </div>
  );
}
