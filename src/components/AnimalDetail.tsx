import { useEffect, useMemo, useState } from "react";import { Link } from "react-router-dom";
import { Droplets, ExternalLink, MapPin, NotebookPen, Star, Trophy } from "lucide-react";
import type { Animal } from "../types";
import { useApp } from "../store/AppStore";
import { RARITY_META, cn, fmtScore, fmtWeight, greatOnesOfReserve } from "../lib/helpers";
import { ACTIVITY_META, activeTypesFor, minutesToTime, primaryDrinkWindow, windowsFor, zoneDuration } from "../lib/time";
import { ActivityPill, ClassBadge, Counter, FurChip, MedalBar, Modal, RarityLegend } from "./ui";
import { AnimalPhoto } from "./AnimalPhoto";
import { GreatOneGuide } from "./GreatOneGuide";
import { RESERVES_BY_ID } from "../data/reserves";

const RARITY_ORDER = ["common", "uncommon", "rare", "veryRare"] as const;

export function AnimalDetail({
  animal,
  reserveId: initialReserve,
  time,
  onClose,
}: {
  animal: Animal | null;
  reserveId?: string;
  time: number;
  onClose: () => void;
}) {
  const { getProgress, updateProgress, toggleFur, toggleFavorite, isFavorite, settings } = useApp();
  const [reserveId, setReserveId] = useState<string | undefined>(initialReserve);

  useEffect(() => {
    setReserveId(initialReserve);
  }, [animal?.id, initialReserve]);

  const activeReserve = reserveId && animal?.reserves.includes(reserveId) ? reserveId : animal?.reserves[0];
  const zones = useMemo(() => (animal ? windowsFor(animal, activeReserve) : []), [animal, activeReserve]);
  const progress = animal ? getProgress(animal.id) : null;
  const favourite = animal ? isFavorite(animal.id) : false;
  const active = animal ? activeTypesFor(animal, activeReserve, time) : [];
  const primaryDrink = animal ? primaryDrinkWindow(animal, activeReserve) : undefined;
  const maxDiamond = animal?.scores.diamond ?? 0;

  if (!animal || !progress) return null;

  const groups = RARITY_ORDER.map((r) => ({
    rarity: r,
    meta: RARITY_META[r],
    items: animal.furs.filter((f) => f.rarity === r),
  })).filter((g) => g.items.length);

  const collected = progress.furs.length;
  const totalFurs = animal.furs.length;

  return (
    <Modal
      open={!!animal}
      onClose={onClose}
      wide
      eyebrow={`${animal.name} · Munitionsklasse ${animal.ammoClass}`}
      title={
        <span className="flex flex-wrap items-center gap-2">
          {animal.nameDe}
          {animal.greatOne && (
            <span className="rounded bg-gradient-to-r from-brass/25 to-transparent px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-brass-soft ring-1 ring-inset ring-brass/30">
              Great One
            </span>
          )}
        </span>
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              className={cn("btn", favourite && "border-brass/40 text-brass")}
              onClick={() => toggleFavorite(animal.id)}
            >
              <Star size={14} fill={favourite ? "currentColor" : "none"} />
              {favourite ? "Favorit" : "Merken"}
            </button>
            <button
              className={cn("btn", progress.silverDone && "border-slate-300/60 text-slate-100")}
              onClick={() => updateProgress(animal.id, { silverDone: !progress.silverDone })}
            >
              <Trophy size={14} /> Silber {progress.silverDone ? "erledigt" : "offen"}
            </button>
            <button
              className={cn("btn", progress.goldDone && "border-amber-300/60 text-amber-200")}
              onClick={() => updateProgress(animal.id, { goldDone: !progress.goldDone })}
            >
              <Trophy size={14} /> Gold {progress.goldDone ? "erledigt" : "offen"}
            </button>
            <button
              className={cn("btn", progress.diamondDone && "btn-primary")}
              onClick={() => updateProgress(animal.id, { diamondDone: !progress.diamondDone })}
            >
              <Trophy size={14} /> Diamant {progress.diamondDone ? "erledigt" : "offen"}
            </button>
            {animal.greatOne && (
              <button
                className={cn("btn", progress.greatOneDone && "border-fuchsia-400/50 text-fuchsia-200")}
                onClick={() => updateProgress(animal.id, { greatOneDone: !progress.greatOneDone })}
              >
                ◆ Great One {progress.greatOneDone ? "erledigt" : "offen"}
              </button>
            )}
          </div>
          <Link to="/tracker" className="btn btn-ghost text-[11px] text-slate-400" onClick={onClose}>
            Im Tracker <ExternalLink size={12} />
          </Link>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Tierfoto */}
        <div className="relative -mx-5 -mt-4 mb-4 aspect-[2/1] max-h-[44vh] w-full overflow-hidden border-b border-ridge/60 bg-black/30">
          <AnimalPhoto animal={animal} iconSize="lg" className="h-full w-full" imgClassName="object-[center_38%]" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-panel via-panel/10 to-transparent" />
        </div>

        {/* Kennzahlen */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-ridge/60 bg-black/20 p-3">
            <div className="label">Klasse</div>
            <div className="mt-1 flex items-center gap-2">
              <ClassBadge cls={animal.ammoClass} size="lg" />
              <span className="text-[11px] text-slate-400">Munitionsklasse</span>
            </div>
          </div>
          <div className="rounded-xl border border-ridge/60 bg-black/20 p-3">
            <div className="label">Max. Gewicht</div>
            <div className="mt-1 font-display text-lg text-slate-100">{fmtWeight(animal.maxWeight, settings.weightUnit)}</div>
            {animal.greatOneWeight && (
              <div className="text-[10px] text-fuchsia-300/70">GO {fmtWeight(animal.greatOneWeight, settings.weightUnit)}</div>
            )}
          </div>
          <div className="rounded-xl border border-ridge/60 bg-black/20 p-3">
            <div className="label">Tierstufe</div>
            <div className="mt-1 font-display text-lg text-slate-100">Stufe {animal.maxLevel}</div>
            <div className="text-[10px] text-slate-500">{animal.levelLabel}</div>
          </div>
          <div className="rounded-xl border border-ridge/60 bg-black/20 p-3">
            <div className="label">Fellfarben</div>
            <div className="mt-1 font-display text-lg text-slate-100">
              {collected}/{totalFurs}
            </div>
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-moss to-brass" style={{ width: `${totalFurs ? (collected / totalFurs) * 100 : 0}%` }} />
            </div>
          </div>
        </div>

        {/* Trophäen-Schwellen */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-200">Trophäen-Schwellen</h3>
            <span className="text-[10px] text-slate-500">Diamant = Referenzwert</span>
          </div>
          <MedalBar animal={animal} />
          <div className="mt-2 grid gap-1 text-[10.5px] text-slate-500 sm:grid-cols-2">
            <div>
              Diamant-Score: <span className="font-semibold tabular-nums text-brass-soft">{fmtScore(maxDiamond)}</span>
              {animal.scores.greatOne ? (
                <> · Great One: <span className="font-semibold tabular-nums text-fuchsia-200">{fmtScore(animal.scores.greatOne)}</span></>
              ) : null}
            </div>
            <div className="sm:text-right">Gewichtstrophäen in kg · Community-Werte, können abweichen.</div>
          </div>
        </section>

        {/* Bedürfniszeiten */}
        <section>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-200">Bedürfniszeiten</h3>
            {animal.reserves.length > 1 && (
              <select
                value={activeReserve}
                onChange={(e) => setReserveId(e.target.value)}
                className="input h-7 w-auto py-0 text-[11px]"
              >
                {animal.reserves.map((r) => (
                  <option key={r} value={r}>
                    {RESERVES_BY_ID[r]?.name ?? r}
                  </option>
                ))}
              </select>
            )}
          </div>

          {primaryDrink && (
            <div className="mb-2 flex items-start gap-2 rounded-lg border border-drink/30 bg-drink/[0.07] px-3 py-2">
              <Droplets size={14} className="mt-0.5 shrink-0 text-drink" />
              <div className="text-[11px] leading-relaxed text-slate-300">
                <span className="font-semibold text-drink">Primäre Trinkzeit: {primaryDrink.from}–{primaryDrink.to}</span>
                <span className="text-slate-500"> · {Math.round(zoneDuration(primaryDrink) / 60)} h Fenster – ideal für Herden-Management.</span>
              </div>
            </div>
          )}

          <div className="grid gap-2 sm:grid-cols-3">
            {(["drink", "feed", "rest"] as const).map((type) => {
              const meta = ACTIVITY_META[type];
              const list = zones.filter((z) => z.type === type);
              const isNow = active.includes(type);
              return (
                <div
                  key={type}
                  className={cn(
                    "rounded-xl border p-2.5",
                    isNow ? cn(meta.bg, meta.border) : "border-ridge/60 bg-white/[0.015]"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className={cn("text-[10px] font-bold uppercase tracking-widest", isNow ? meta.text : "text-slate-400")}>
                      {meta.label}
                    </span>
                    {isNow && <span className={cn("h-1.5 w-1.5 animate-pulse rounded-full", meta.dot)} />}
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {list.length ? (
                      list.map((z, i) => (
                        <div key={i} className="flex items-center justify-between text-[12px] tabular-nums">
                          <span className="text-slate-200">
                            {z.from}–{z.to}
                          </span>
                          <span className="text-[9px] text-slate-500">{Math.round(zoneDuration(z) / 6) / 10} h</span>
                        </div>
                      ))
                    ) : (
                      <div className="py-1 text-[11px] text-slate-600">Keine Zone</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
            <span>Aktuell ({minutesToTime(time)}):</span>
            {active.length ? (
              active.map((t) => <ActivityPill key={t} type={t} active />)
            ) : (
              <span className="text-slate-600">keine aktive Zone</span>
            )}
            {!zones.some((z) => z.type === "drink") && (
              <span className="text-slate-500">· Art trinkt nicht an Zonen (z. B. Bau/Wasser)</span>
            )}
          </div>
        </section>

        {/* Fellfarben */}
        <section>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-200">Fellfarben</h3>
            <RarityLegend />
          </div>
          <div className="space-y-2.5">
            {groups.map((g) => (
              <div key={g.rarity}>
                <div className="mb-1 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: g.meta.color }} />
                  <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: g.meta.color }}>
                    {g.meta.label}
                  </span>
                  <span className="text-[9px] text-slate-600">{g.meta.short}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {g.items.map((f) => (
                    <FurChip
                      key={f.name}
                      fur={f}
                      collected={progress.furs.includes(f.name)}
                      onClick={() => toggleFur(animal.id, f.name)}
                    />
                  ))}
                </div>
              </div>
            ))}
            {!groups.length && <p className="text-[11px] text-slate-500">Keine Fellvarianten hinterlegt.</p>}
          </div>

          {animal.greatOne && (
            <GreatOneGuide
              animal={animal}
              reserves={animal.reserves.map((id) => RESERVES_BY_ID[id]).filter(Boolean)}
              time={time}
            />
          )}

          {animal.greatOne && animal.greatOneVariants.length > 0 && (
            <div className="mt-3 rounded-xl border border-brass/25 bg-brass/[0.05] p-2.5">
              <div className="text-[10px] font-bold uppercase tracking-widest text-brass-soft">
                Great-One-Varianten (Fabled)
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {animal.greatOneVariants.map((v) => (
                  <span
                    key={v}
                    className="rounded border border-brass/25 bg-brass/10 px-1.5 py-0.5 text-[10px] font-medium text-brass-soft"
                  >
                    {v}
                  </span>
                ))}
              </div>
            </div>
          )}
          <p className="mt-2 text-[10px] text-slate-600">Tippe eine Fellfarbe an, um sie als gesammelt zu markieren.</p>
        </section>

        {/* Persönlich */}
        <section className="rounded-xl border border-ridge/60 bg-black/20 p-3">
          <div className="mb-2 flex items-center gap-2">
            <NotebookPen size={14} className="text-moss" />
            <h3 className="text-sm font-semibold text-slate-200">Deine Jagd</h3>
          </div>
          <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
            <Counter label="Kills" value={progress.kills} onChange={(v) => updateProgress(animal.id, { kills: v })} />
            <Counter label="Silber" tone="silver" value={progress.silvers} onChange={(v) => updateProgress(animal.id, { silvers: v })} />
            <Counter label="Gold" tone="gold" value={progress.golds} onChange={(v) => updateProgress(animal.id, { golds: v })} />
            <Counter label="Diamanten" tone="diamond" value={progress.diamonds} onChange={(v) => updateProgress(animal.id, { diamonds: v })} />
            <Counter label="Great Ones" tone="great" value={progress.greatOnes} onChange={(v) => updateProgress(animal.id, { greatOnes: v })} />
          </div>
          <textarea
            value={progress.notes}
            onChange={(e) => updateProgress(animal.id, { notes: e.target.value })}
            placeholder="Eigene Notiz, z. B. „Bester See im Nordwesten – 08:30 an der Südspitze“"
            rows={2}
            className="input mt-2 resize-y text-[12px]"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {animal.reserves.map((r) => (
              <Link
                key={r}
                to={`/reservate/${r}`}
                onClick={onClose}
                className="chip hover:border-brass/40 hover:text-brass-soft"
              >
                <MapPin size={9} /> {RESERVES_BY_ID[r]?.name ?? r}
                {greatOnesOfReserve(r).some((g) => g.id === animal.id) && <span className="text-brass">◆</span>}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </Modal>
  );
}
