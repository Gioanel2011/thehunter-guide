import { memo } from "react";
import { ChevronRight, MapPin, NotebookPen, Star, Trophy } from "lucide-react";
import type { Animal } from "../types";
import { useApp } from "../store/AppStore";
import { RARITY_META, cn, fmtWeight } from "../lib/helpers";
import { ACTIVITY_META, activeTypesFor, windowsFor, windowContains } from "../lib/time";
import { AnimalPhoto } from "./AnimalPhoto";
import { ClassBadge, MedalBar } from "./ui";

export const AnimalCard = memo(function AnimalCard({
  animal,
  reserveId,
  time,
  onOpen,
  showReserves = false,
}: {
  animal: Animal;
  reserveId?: string;
  time: number;
  onOpen: (a: Animal) => void;
  showReserves?: boolean;
}) {
  const { getProgress, isFavorite, toggleFavorite, settings } = useApp();
  const progress = getProgress(animal.id);
  const favourite = isFavorite(animal.id);
  const zones = windowsFor(animal, reserveId);
  const active = activeTypesFor(animal, reserveId, time);
  const drink = zones.filter((z) => z.type === "drink");
  const drinkNow = drink.some((z) => windowContains(z, time));
  const counts = {
    common: animal.furs.filter((f) => f.rarity === "common").length,
    uncommon: animal.furs.filter((f) => f.rarity === "uncommon").length,
    rare: animal.furs.filter((f) => f.rarity === "rare").length,
    veryRare: animal.furs.filter((f) => f.rarity === "veryRare").length,
  };

  return (
    <article
      className={cn(
        "card card-hover group flex cursor-pointer flex-col p-3.5",
        active.length > 0 && "border-white/10"
      )}
      onClick={() => onOpen(animal)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(animal);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`${animal.nameDe} – Details öffnen`}
    >
      <div className="flex items-start gap-2.5">
        <div className="relative h-12 w-12 shrink-0">
          <div className="h-full w-full overflow-hidden rounded-lg border border-ridge/60 bg-black/30">
            <AnimalPhoto animal={animal} className="h-full w-full transition duration-300 group-hover:scale-[1.04]" />
          </div>
          <span className="absolute -bottom-1 -right-1">
            <ClassBadge cls={animal.ammoClass} size="sm" />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-1.5">
            <h3 className="truncate text-[15px] font-semibold leading-tight text-slate-100">{animal.nameDe}</h3>
            {animal.greatOne && (
              <span className="mt-0.5 shrink-0 rounded bg-gradient-to-r from-brass/25 to-brass/5 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-brass-soft ring-1 ring-inset ring-brass/30">
                Great One
              </span>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-slate-500">
            <span className="truncate">{animal.name}</span>
            <span className="h-0.5 w-0.5 shrink-0 rounded-full bg-slate-600" />
            <span className="shrink-0 whitespace-nowrap tabular-nums">
              Stufe {animal.maxLevel} · {animal.levelLabel}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(animal.id);
          }}
          className={cn(
            "grid h-7 w-7 shrink-0 place-items-center rounded-md border transition",
            favourite
              ? "border-brass/40 bg-brass/10 text-brass"
              : "border-transparent text-slate-600 hover:border-ridge/60 hover:text-slate-300"
          )}
          aria-label={favourite ? "Favorit entfernen" : "Als Favorit markieren"}
          title={favourite ? "Favorit entfernen" : "Favorit"}
        >
          <Star size={13} fill={favourite ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-slate-500">
        <span title="Maximalgewicht">
          <span className="text-slate-400">{fmtWeight(animal.maxWeight, settings.weightUnit)}</span> max.
        </span>
        {animal.greatOneWeight && (
          <span className="text-fuchsia-300/70" title="Maximalgewicht Great One">
            GO {fmtWeight(animal.greatOneWeight, settings.weightUnit)}
          </span>
        )}
        {showReserves && (
          <span className="ml-auto inline-flex items-center gap-1 text-slate-500">
            <MapPin size={10} /> {animal.reserves.length}
          </span>
        )}
      </div>

      <div className="mt-2.5">
        <MedalBar animal={animal} compact />
      </div>

      {/* Bedürfniszeiten */}
      <div className="mt-2.5 flex flex-wrap gap-1">
        {(["drink", "feed", "rest"] as const).map((type) => {
          const list = zones.filter((z) => z.type === type);
          if (!list.length) return null;
          const isNow = active.includes(type);
          const meta = ACTIVITY_META[type];
          return (
            <span
              key={type}
              className={cn(
                "inline-flex items-center gap-1 rounded border px-1 py-0.5 text-[9.5px] tabular-nums",
                isNow ? cn(meta.bg, meta.border, meta.text) : "border-ridge/50 text-slate-500"
              )}
              title={`${meta.label}: ${list.map((z) => `${z.from}–${z.to}`).join(", ")}`}
            >
              <span className={cn("h-1 w-1 rounded-full", isNow ? meta.dot : "bg-slate-600")} />
              {list[0].from}–{list[0].to}
            </span>
          );
        })}
        {drinkNow && (
          <span className="inline-flex items-center gap-1 rounded bg-drink/12 px-1 py-0.5 text-[9.5px] font-bold text-drink">
            ◆ jetzt trinken
          </span>
        )}
      </div>

      <div className="mt-2.5 flex items-center gap-2 border-t border-ridge/40 pt-2">
        <div className="flex items-center gap-1.5">
          {(["common", "uncommon", "rare", "veryRare"] as const).map((r) => (
            <span key={r} className="inline-flex items-center gap-0.5 text-[9px] tabular-nums text-slate-500" title={`${RARITY_META[r].label}: ${counts[r]}`}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: RARITY_META[r].color, opacity: counts[r] ? 1 : 0.3 }} />
              {counts[r]}
            </span>
          ))}
        </div>

        {progress.notes && (
          <span className="inline-flex items-center gap-1 text-[9px] text-moss/80" title={progress.notes}>
            <NotebookPen size={10} /> Notiz
          </span>
        )}

        <div className="ml-auto flex items-center gap-2 text-[9.5px] tabular-nums text-slate-500">
          <span title="Kills">✕ {progress.kills}</span>
          <span className={cn("inline-flex items-center gap-1", progress.diamonds > 0 && "text-brass")} title="Diamanten">
            <Trophy size={10} /> {progress.diamonds}
          </span>
          <ChevronRight size={13} className="text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-slate-400" />
        </div>
      </div>
    </article>
  );
});
