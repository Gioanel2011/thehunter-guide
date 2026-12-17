import { Droplets, Leaf, Moon } from "lucide-react";
import type { ActivityType, Animal } from "../types";
import { ACTIVITY_META, activeTypesFor } from "../lib/time";
import { classTone, cn } from "../lib/helpers";

const ICONS: Record<ActivityType, typeof Droplets> = {
  drink: Droplets,
  feed: Leaf,
  rest: Moon,
};

export function ActivityBoard({
  animals,
  reserveId,
  time,
  onSelect,
}: {
  animals: Animal[];
  reserveId: string;
  time: number;
  onSelect: (animal: Animal) => void;
}) {
  const groups: Record<ActivityType, Animal[]> = { drink: [], feed: [], rest: [] };
  for (const a of animals) {
    for (const type of activeTypesFor(a, reserveId, time)) groups[type].push(a);
  }

  return (
    <div className="grid gap-3 md:grid-cols-3">
      {(["drink", "feed", "rest"] as ActivityType[]).map((type) => {
        const meta = ACTIVITY_META[type];
        const Icon = ICONS[type];
        const list = groups[type].sort((a, b) => a.ammoClass - b.ammoClass || a.nameDe.localeCompare(b.nameDe));
        return (
          <div key={type} className={cn("card overflow-hidden border", meta.border)}>
            <div className={cn("flex items-center gap-2 border-b px-3.5 py-2.5", meta.bg, meta.border)}>
              <Icon size={15} className={meta.color} />
              <span className={cn("text-xs font-bold uppercase tracking-[0.12em]", meta.color)}>{meta.label}</span>
              <span className={cn("ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums", meta.bg, meta.color)}>
                {list.length}
              </span>
            </div>
            <div className="flex min-h-[76px] flex-wrap gap-1.5 p-3">
              {list.length === 0 ? (
                <p className="w-full py-4 text-center text-[11px] text-slate-600">Gerade keine Aktivität</p>
              ) : (
                list.map((a) => {
                  const tone = classTone(a.ammoClass);
                  return (
                    <button
                      key={a.id}
                      onClick={() => onSelect(a)}
                      className="group inline-flex items-center gap-1.5 rounded-md border border-ridge/60 bg-white/[0.025] py-1 pl-1 pr-2 text-left transition hover:border-ridge hover:bg-white/[0.06]"
                      title={`${a.name} öffnen`}
                    >
                      <span
                        className="grid h-4 min-w-4 place-items-center rounded text-[9px] font-bold"
                        style={{ color: tone.color, background: tone.bg }}
                      >
                        {a.ammoClass}
                      </span>
                      <span className="max-w-[150px] truncate text-[11.5px] font-medium text-slate-200 group-hover:text-white">
                        {a.nameDe}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
