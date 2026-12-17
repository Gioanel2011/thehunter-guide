import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Clock3, Compass, Droplets, Moon, Sparkles, UtensilsCrossed } from "lucide-react";
import type { Animal, Reserve } from "../types";
import { cn, fmtScore } from "../lib/helpers";
import { ACTIVITY_META, minutesToTime } from "../lib/time";
import { occurrencesForGreatOne, uniqueGreatOneVariants, zoneRowsFor } from "../lib/greatOnes";

const TYPE_META: Record<string, { label: string; icon: typeof Droplets; className: string }> = {
  drink: { label: "Trinken", icon: Droplets, className: "bg-drink/12 text-drink border-drink/30" },
  feed: { label: "Fressen", icon: UtensilsCrossed, className: "bg-feed/12 text-feed border-feed/30" },
  rest: { label: "Ruhen", icon: Moon, className: "bg-rest/12 text-rest border-rest/30" },
};

function ZoneRows({ animal, reserveId, time }: { animal: Animal; reserveId?: string; time?: number }) {
  const rows = zoneRowsFor(animal, reserveId, time);
  if (!rows.length) return <p className="text-[10px] text-slate-500">Keine Bedürfniszeiten hinterlegt.</p>;
  const grouped: Record<string, typeof rows> = { drink: [], feed: [], rest: [] };
  for (const row of rows) grouped[row.type].push(row);

  return (
    <div className="space-y-1.5">
      {(["drink", "feed", "rest"] as const).map((type) => {
        const meta = TYPE_META[type];
        const Icon = meta.icon;
        const list = grouped[type];
        if (!list.length) return null;
        return (
          <div key={type} className="flex flex-wrap items-center gap-1.5">
            <span className={cn("inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider", meta.className)}>
              <Icon size={10} /> {meta.label}
            </span>
            {list.map((row, i) => (
              <span
                key={`${row.from}-${row.to}-${i}`}
                title={`${row.type === "drink" ? "Trinken" : row.type === "feed" ? "Fressen" : "Ruhen"} ${row.from}–${row.to}${row.isPrimaryDrink ? " · Haupt-Trinkfenster" : ""}${row.activeNow ? " · gerade aktiv" : ""}`}
                className={cn(
                  "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9.5px] tabular-nums",
                  row.isPrimaryDrink
                    ? "border-brass/50 bg-brass/10 font-bold text-brass-soft"
                    : row.activeNow
                      ? "border-white/25 bg-white/[0.07] text-slate-100"
                      : "border-ridge/60 text-slate-400"
                )}
              >
                {row.from}–{row.to}
                {row.isPrimaryDrink && <span className="text-[8px] uppercase">Haupt</span>}
                {row.activeNow && <span className="h-1.5 w-1.5 rounded-full bg-moss" />}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export function GreatOneGuide({
  animal,
  reserves,
  time,
}: {
  animal: Animal;
  reserves: Reserve[];
  time: number;
}) {
  const occurrences = useMemo(
    () => occurrencesForGreatOne(animal, reserves, time),
    [animal, reserves, time]
  );
  const variants = uniqueGreatOneVariants(animal);
  if (!animal.greatOne) return null;

  const activeOccurrences = occurrences.filter((o) => o.activeTypes.includes("drink"));

  return (
    <section className="rounded-xl border border-fuchsia-400/25 bg-fuchsia-400/[0.04] p-3">
      <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-fuchsia-200">
            <Sparkles size={12} /> Great-One-Vorkommen
          </div>
          <p className="mt-1 max-w-xl text-[10.5px] leading-relaxed text-slate-400">
            Ein Great One kann an denselben Zonen und Zeiten wie die normale Art erscheinen – die untenstehenden
            Fenster zeigen, wann die Art normalerweise dort unterwegs ist.
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          {variants.slice(0, 4).map((variant) => (
            <span key={variant} className="rounded border border-fuchsia-300/25 bg-fuchsia-300/10 px-1.5 py-0.5 text-[9px] font-semibold text-fuchsia-100">
              {variant}
            </span>
          ))}
          {variants.length > 4 && (
            <span className="rounded border border-ridge px-1.5 py-0.5 text-[9px] text-slate-400">
              +{variants.length - 4} weitere
            </span>
          )}
        </div>
      </div>

      {animal.scores.greatOne ? (
        <p className="mb-2 text-[10.5px] text-slate-400">
          Great-One-Score:{" "}
          <span className="font-semibold tabular-nums text-fuchsia-200">{fmtScore(animal.scores.greatOne)}</span>
        </p>
      ) : null}

      {activeOccurrences.length > 0 && (
        <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-drink/25 bg-drink/10 px-2 py-1.5 text-[10px] font-semibold text-drink">
          <Clock3 size={11} />
          Um {minutesToTime(time)} Uhr gerade am Trinken: {activeOccurrences.map((o) => o.reserve.name).join(", ")}
        </div>
      )}

      <div className="space-y-2">
        {occurrences.map((occurrence) => (
          <div key={occurrence.reserve.id} className="rounded-lg border border-ridge/60 bg-black/20 p-2.5">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
              <Link
                to={`/reservate/${occurrence.reserve.id}`}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-100 hover:text-brass-soft"
              >
                <Compass size={11} className="text-brass/80" /> {occurrence.reserve.name}
              </Link>
              <span className="text-[9px] uppercase tracking-wider text-slate-500">
                {occurrence.reserve.region} · {occurrence.reserve.country}
              </span>
            </div>
            <ZoneRows animal={animal} reserveId={occurrence.reserve.id} time={time} />
            {occurrence.activeTypes.length > 0 && (
              <div className="mt-1.5 text-[9px] text-slate-500">
                Aktuell ({minutesToTime(time)}):{" "}
                {occurrence.activeTypes
                  .map((t) => ACTIVITY_META[t as keyof typeof ACTIVITY_META]?.label ?? t)
                  .join(", ")}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
