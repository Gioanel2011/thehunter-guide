import { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { RESERVES } from "../data/reserves";
import { useApp } from "../store/AppStore";
import { cn, reserveClasses, compactClasses, greatOnesOfReserve } from "../lib/helpers";
import { ReserveCard } from "../components/ReserveCard";
import { EmptyState } from "../components/ui";

type KindFilter = "all" | "base" | "dlc";

export function ReservesPage() {
  const { favorites } = useApp();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<KindFilter>("all");
  const [onlyFav, setOnlyFav] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RESERVES.filter((r) => {
      if (kind !== "all" && r.kind !== kind) return false;
      if (onlyFav && !favorites.includes(r.id)) return false;
      if (!q) return true;
      const haystack = `${r.name} ${r.nameDe} ${r.country} ${r.region} ${r.biomes.join(" ")} ${(r.aliases ?? []).join(" ")}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [query, kind, onlyFav, favorites]);

  const baseCount = RESERVES.filter((r) => r.kind === "base").length;
  const goCount = RESERVES.reduce((n, r) => n + greatOnesOfReserve(r).length, 0);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label mb-1">Alle Reviere</div>
          <h1 className="font-display text-3xl text-slate-50">Reservate</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            {RESERVES.length} Karten von Hirschfelden bis Goodnight Ranch – mit vollständiger Tierliste, Klassenabdeckung,
            Trophäen-Schwellen und Live-Bedürfniszonen.
          </p>
        </div>
        <div className="flex gap-2 text-[10px] text-slate-500">
          <span className="chip">{baseCount} Basis</span>
          <span className="chip">{RESERVES.length - baseCount} DLC</span>
          <span className="chip border-brass/30 text-brass-soft">{goCount} Great-One-Vorkommen</span>
        </div>
      </header>

      <div className="card flex flex-wrap items-center gap-2 p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Reservat, Region oder Biom suchen …"
            className="input pl-9"
            aria-label="Reservate durchsuchen"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-ridge/60 bg-black/20 p-0.5">
          {(
            [
              { id: "all", label: "Alle" },
              { id: "base", label: "Basis" },
              { id: "dlc", label: "DLC" },
            ] as const
          ).map((k) => (
            <button
              key={k.id}
              onClick={() => setKind(k.id)}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition",
                kind === k.id ? "bg-white/10 text-slate-100" : "text-slate-500 hover:text-slate-300"
              )}
            >
              {k.label}
            </button>
          ))}
        </div>

        <button
          onClick={() => setOnlyFav((v) => !v)}
          className={cn("btn text-[11px]", onlyFav && "border-brass/40 text-brass")}
          title="Nur Favoriten"
        >
          <SlidersHorizontal size={13} /> Favoriten
        </button>
      </div>

      <div className="flex items-center justify-between text-[10.5px] text-slate-500">
        <span>{filtered.length} Reservate</span>
        <span className="hidden sm:inline">Klicke eine Karte für Tierliste, Uhrzeit-Simulator und Map-Pins</span>
      </div>

      {filtered.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((r) => (
            <div key={r.id} className="animate-in">
              <ReserveCard reserve={r} />
              <div className="mt-1 px-1 text-[9.5px] text-slate-600">Klassen {compactClasses(reserveClasses(r))}</div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="Kein Reservat gefunden" hint="Ändere den Suchbegriff oder den Filter." icon="⌖" />
      )}
    </div>
  );
}
