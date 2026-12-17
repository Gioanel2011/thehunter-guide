import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Bot, Clock, Compass, Crosshair, Sparkles, Target, Trophy } from "lucide-react";
import { ANIMALS } from "../data/animals";
import { RESERVES } from "../data/reserves";
import { useApp } from "../store/AppStore";
import { animalsOfReserve, classTone, cn } from "../lib/helpers";
import { primaryDrinkWindow } from "../lib/time";
import { uniqueGreatOneVariants } from "../lib/greatOnes";
import { TimeSlider } from "../components/TimeSlider";
import { ActivityBoard } from "../components/ActivityBoard";
import { ReserveCard } from "../components/ReserveCard";
import { AnimalDetail } from "../components/AnimalDetail";
import { AnimalPhoto } from "../components/AnimalPhoto";
import { Stat } from "../components/ui";
import type { Animal } from "../types";

export function Dashboard() {
  const { stats, settings, favorites, time, setTime, getProgress } = useApp();
  const [reserveId, setReserveId] = useState("hirschfelden");
  const [selected, setSelected] = useState<Animal | null>(null);

  const reserve = RESERVES.find((r) => r.id === reserveId) ?? RESERVES[0];
  const animals = useMemo(() => animalsOfReserve(reserve), [reserve]);
  const greatOnes = useMemo(() => ANIMALS.filter((a) => a.greatOne), []);
  const featured = useMemo(
    () => [...RESERVES].sort((a, b) => b.animalIds.length - a.animalIds.length).slice(0, 6),
    []
  );
  const favouriteAnimals = ANIMALS.filter((a) => favorites.includes(a.id)).slice(0, 6);
  const favouriteReserves = RESERVES.filter((r) => favorites.includes(r.id)).slice(0, 4);
  const completedGreatOnes = greatOnes.filter((a) => getProgress(a.id).greatOneDone).length;

  return (
    <div className="space-y-8">
      {/* HERO */}
      <section className="relative overflow-hidden rounded-2xl border border-ridge/60 bg-panel/60 px-5 py-7 sm:px-8 sm:py-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brass/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-10 h-72 w-72 rounded-full bg-forest/15 blur-3xl" />
        <div className="relative">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brass/25 bg-brass/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-brass-soft">
            <Sparkles size={11} /> Offline-Feldhandbuch · 20 Reservate
          </div>
          <h1 className="max-w-2xl text-balance font-display text-3xl leading-[1.08] text-slate-50 sm:text-[42px]">
            Jede Spur. Jede Zone.
            <span className="block text-brass-soft">Jede Trophäe.</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
            Dein persönliches Nachschlagewerk für <span className="text-slate-200">theHunter: Call of the Wild</span> –
            alle Tiere, Munitionsklassen, Bedürfniszeiten und Fellfarben. Komplett lokal, blitzschnell und ohne Internet.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link to="/reservate" className="btn btn-primary">
              <Compass size={15} /> Reservate entdecken
            </Link>
            <Link to="/tiere" className="btn">
              <BookOpen size={15} /> Tier-Lexikon
            </Link>
            <Link to="/assistent" className="btn">
              <Bot size={15} /> Jagd-Assistent
            </Link>
            <Link to="/tracker" className="btn">
              <Trophy size={15} /> Trophäen-Tracker
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat value={RESERVES.length} label="Reservate" hint="Basis & DLC" />
            <Stat value={ANIMALS.length} label="Tierarten" hint="global durchsuchbar" />
            <Stat value={greatOnes.length} label="Great Ones" hint="Fabled-Arten" accent />
            <Stat value={stats.diamonds} label="Deine Diamanten" hint={`${stats.kills} Kills erfasst`} accent={stats.diamonds > 0} />
          </div>
        </div>
      </section>

      {/* TIME + ACTIVITY */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="label mb-1">Live-Simulation</div>
            <h2 className="text-xl font-semibold text-slate-100">Was ist gerade aktiv?</h2>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[10px] uppercase tracking-wider text-slate-500" htmlFor="dash-reserve">
              Reservat
            </label>
            <select
              id="dash-reserve"
              value={reserveId}
              onChange={(e) => setReserveId(e.target.value)}
              className="input h-9 w-auto min-w-[170px] py-0 text-[12px]"
            >
              {RESERVES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <Link to={`/reservate/${reserve.id}`} className="btn btn-ghost px-2" title="Reservat öffnen">
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>

        <TimeSlider value={time} onChange={setTime} animals={animals} reserveId={reserve.id} />
        <ActivityBoard animals={animals} reserveId={reserve.id} time={time} onSelect={setSelected} />

        <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-slate-500">
          <Clock size={11} className="text-brass/70" />
          Ideal für Herden-Management: Trinkzonen zuerst, dann Fressen, Ruhen für den Ansitz nutzen.
          <Link to={`/reservate/${reserve.id}`} className="ml-auto inline-flex items-center gap-1 text-brass/80 hover:text-brass-soft">
            Alle {animals.length} Arten in {reserve.name} <ArrowRight size={11} />
          </Link>
        </div>
      </section>

      {/* DEINE JAGD */}
      <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="label mb-1">Fortschritt</div>
              <h2 className="text-lg font-semibold text-slate-100">Deine Jagd</h2>
            </div>
            <Link to="/tracker" className="btn btn-ghost btn-sm text-[11px] text-brass/90">
              Tracker <ArrowRight size={12} />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Link to="/tracker" className="rounded-xl border border-ridge/60 bg-black/20 p-3 transition hover:border-brass/30">
              <div className="font-display text-2xl text-brass-soft tabular-nums">{stats.diamondSpecies}</div>
              <div className="text-[10px] font-semibold text-slate-300">Diamant-Arten</div>
              <div className="mt-0.5 text-[9px] text-slate-600">von {ANIMALS.length}</div>
            </Link>
            <Link to="/tracker" className="rounded-xl border border-ridge/60 bg-black/20 p-3 transition hover:border-fuchsia-400/30">
              <div className="font-display text-2xl text-fuchsia-200 tabular-nums">{completedGreatOnes}</div>
              <div className="text-[10px] font-semibold text-slate-300">Great Ones</div>
              <div className="mt-0.5 text-[9px] text-slate-600">von {greatOnes.length} Arten</div>
            </Link>
            <div className="rounded-xl border border-ridge/60 bg-black/20 p-3">
              <div className="font-display text-2xl text-slate-100 tabular-nums">{stats.furs}</div>
              <div className="text-[10px] font-semibold text-slate-300">Fellfarben</div>
              <div className="mt-0.5 text-[9px] text-slate-600">gesammelt</div>
            </div>
            <div className="rounded-xl border border-ridge/60 bg-black/20 p-3">
              <div className="font-display text-2xl text-slate-100 tabular-nums">{stats.tracked}</div>
              <div className="text-[10px] font-semibold text-slate-300">Arten erfasst</div>
              <div className="mt-0.5 text-[9px] text-slate-600">Kills & Notizen</div>
            </div>
          </div>

          {settings.hunterName ? (
            <p className="mt-3 text-[11px] text-slate-500">
              Willkommen zurück, <span className="text-slate-300">{settings.hunterName}</span>. Alles lokal gespeichert.
            </p>
          ) : (
            <p className="mt-3 text-[11px] text-slate-500">
              Tipp: Trage in den{" "}
              <Link to="/einstellungen" className="text-brass/80 hover:text-brass-soft">
                Einstellungen
              </Link>{" "}
              deinen Jägernamen ein und exportiere regelmäßig ein Backup.
            </p>
          )}
        </div>

        <div className="card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100">Favoriten</h2>
            <span className="text-[10px] text-slate-500">{favorites.length} markiert</span>
          </div>
          {favouriteAnimals.length || favouriteReserves.length ? (
            <div className="flex flex-wrap gap-1.5">
              {favouriteReserves.map((r) => (
                <Link key={r.id} to={`/reservate/${r.id}`} className="chip hover:border-brass/40 hover:text-brass-soft">
                  <Compass size={9} /> {r.name}
                </Link>
              ))}
              {favouriteAnimals.map((a) => (
                <button key={a.id} className="chip hover:border-brass/40 hover:text-brass-soft" onClick={() => setSelected(a)}>
                  <Target size={9} /> {a.nameDe}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[11px] leading-relaxed text-slate-500">
              Noch keine Favoriten. Tippe bei einem Tier oder Reservat auf den Stern – die Auswahl erscheint hier und
              bleibt offline gespeichert.
            </p>
          )}

          <div className="mt-4 rounded-lg border border-ridge/50 bg-black/20 p-2.5">
            <div className="label mb-1.5 flex items-center gap-1">
              <Crosshair size={10} /> Schnellstart
            </div>
            <div className="flex flex-wrap gap-1">
              {[1, 3, 5, 7, 9].map((c) => {
                const tone = classTone(c);
                return (
                  <Link
                    key={c}
                    to={`/tiere?klasse=${c}`}
                    className="rounded-md border px-2 py-1 text-[10px] font-semibold transition hover:brightness-125"
                    style={{ color: tone.color, borderColor: tone.border, background: tone.bg }}
                  >
                    Klasse {c}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* RESERVATE */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="label mb-1">Deine Reviere</div>
            <h2 className="text-xl font-semibold text-slate-100">Reservate mit den meisten Arten</h2>
          </div>
          <Link to="/reservate" className="btn btn-ghost btn-sm text-[11px] text-brass/90">
            Alle 20 ansehen <ArrowRight size={12} />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {featured.map((r) => (
            <ReserveCard key={r.id} reserve={r} />
          ))}
        </div>
      </section>

      {/* GREAT ONES */}
      <section>
        <div className="mb-4">
          <div className="label mb-1">Die Königsklasse</div>
          <h2 className="text-xl font-semibold text-slate-100">Great Ones im Überblick</h2>
          <p className="mt-1 text-sm text-slate-400">
            {greatOnes.length} Arten können als „Fabled“ erscheinen – die seltenste Trophäe des Spiels.
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {greatOnes.map((a) => {
            const p = getProgress(a.id);
            return (
              <button
                key={a.id}
                onClick={() => setSelected(a)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-3 py-2 text-left transition",
                  p.greatOneDone
                    ? "border-brass/40 bg-brass/[0.07]"
                    : "border-ridge/60 bg-white/[0.02] hover:border-ridge hover:bg-white/[0.04]"
                )}
              >
                <div className="relative h-11 w-11 shrink-0">
                  <div className="h-full w-full overflow-hidden rounded-lg border border-ridge/50 bg-black/30">
                    <AnimalPhoto animal={a} className="h-full w-full" />
                  </div>
                  <span
                    className="absolute -bottom-1 -right-1 grid h-4 min-w-4 place-items-center rounded bg-black/75 px-0.5 text-[8px] font-bold ring-1 ring-black/50"
                    style={{ color: classTone(a.ammoClass).color }}
                  >
                    {a.ammoClass}
                  </span>
                </div>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-semibold text-slate-100">{a.nameDe}</span>
                  <span className="block truncate text-[10px] text-slate-500">
                    {a.name} · {uniqueGreatOneVariants(a).length} Varianten
                  </span>
                  {(() => {
                    const firstReserve = RESERVES.find((r) => r.id === a.reserves[0]);
                    const drink = firstReserve ? primaryDrinkWindow(a, firstReserve.id) : primaryDrinkWindow(a);
                    return (
                      <span className="mt-0.5 block truncate text-[9.5px] text-fuchsia-200/70">
                        {firstReserve ? `${firstReserve.name} trinken ${drink ? `${drink.from}–${drink.to}` : "–"}` : ""}
                      </span>
                    );
                  })()}
                </span>
                {p.greatOneDone ? (
                  <span className="shrink-0 text-[9px] font-bold uppercase tracking-wider text-brass">✓ erlegt</span>
                ) : (
                  <span className="shrink-0 text-[9px] text-slate-600">offen</span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <AnimalDetail animal={selected} time={time} onClose={() => setSelected(null)} />
    </div>
  );
}
