import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Download, Grid3x3, List, Search, SlidersHorizontal, Sparkles, Trophy } from "lucide-react";
import { ANIMALS, ANIMALS_BY_ID } from "../data/animals";
import { RESERVES } from "../data/reserves";
import { useApp } from "../store/AppStore";
import {
  CLASS_LIST,
  RARITY_META,
  classTone,
  cn,
  fmtWeight,
} from "../lib/helpers";
import type { Animal, FurRarity, SortKey } from "../types";
import { AnimalCard } from "../components/AnimalCard";
import { AnimalDetail } from "../components/AnimalDetail";
import { AnimalPhoto } from "../components/AnimalPhoto";
import { ClassBadge, EmptyState, MedalBar } from "../components/ui";

export function AnimalsPage() {
  const [params, setParams] = useSearchParams();
  const { time, settings, getProgress } = useApp();
  const [query, setQuery] = useState("");
  const [classes, setClasses] = useState<number[]>([]);
  const [reserve, setReserve] = useState("");
  const [rarity, setRarity] = useState<FurRarity | "all">("all");
  const [greatOnly, setGreatOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("class");
  const [view, setView] = useState<"grid" | "table">("grid");
  const [selected, setSelected] = useState<Animal | null>(null);

  useEffect(() => {
    const tier = params.get("tier");
    if (tier && ANIMALS_BY_ID[tier]) setSelected(ANIMALS_BY_ID[tier]);
    const klasse = params.get("klasse");
    if (klasse) {
      const n = parseInt(klasse, 10);
      if (n >= 1 && n <= 9) setClasses([n]);
    }
    const reservat = params.get("reservat");
    if (reservat) setReserve(reservat);
    if (params.get("great") === "1") setGreatOnly(true);
  }, [params]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = ANIMALS.filter((a) => {
      if (classes.length && !classes.includes(a.ammoClass)) return false;
      if (reserve && !a.reserves.includes(reserve)) return false;
      if (greatOnly && !a.greatOne) return false;
      if (rarity !== "all" && !a.furs.some((f) => f.rarity === rarity)) return false;
      if (q && !`${a.name} ${a.nameDe}`.toLowerCase().includes(q)) return false;
      return true;
    });
    list = [...list].sort((a, b) => {
      if (sort === "name") return a.nameDe.localeCompare(b.nameDe);
      if (sort === "weight") return b.maxWeight - a.maxWeight;
      if (sort === "diamond") return b.scores.diamond - a.scores.diamond;
      return a.ammoClass - b.ammoClass || a.nameDe.localeCompare(b.nameDe);
    });
    return list;
  }, [query, classes, reserve, greatOnly, rarity, sort]);

  const closeDetail = () => {
    setSelected(null);
    if (params.has("tier")) {
      const next = new URLSearchParams(params);
      next.delete("tier");
      setParams(next, { replace: true });
    }
  };

  const toggleClass = (n: number) => {
    setClasses((prev) => (prev.includes(n) ? prev.filter((c) => c !== n) : [...prev, n].sort((a, b) => a - b)));
  };

  const activeFilters =
    classes.length > 0 || !!reserve || greatOnly || rarity !== "all" || !!query;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label mb-1">Globales Lexikon</div>
          <h1 className="font-display text-3xl text-slate-50">Tier-Lexikon</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            Alle {ANIMALS.length} Arten reservatübergreifend – mit Klassen, Trophäen-Schwellen, Bedürfniszeiten und
            Fellfarben. Filtere nach Klasse, Reservat oder Seltenheit.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className="chip border-brass/30 text-brass-soft">
            <Trophy size={10} /> {ANIMALS.filter((a) => a.greatOne).length} Great-One-Arten
          </span>
          <span className="chip">{ANIMALS.length} Arten</span>
        </div>
      </header>

      <div className="card space-y-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Deutsch oder englisch suchen, z. B. „Elch“ oder „Moose“ …"
              className="input pl-9"
              aria-label="Tiere durchsuchen"
            />
          </div>

          <select
            value={reserve}
            onChange={(e) => setReserve(e.target.value)}
            className="input h-9 w-auto min-w-[160px] py-0 text-[12px]"
            aria-label="Reservat filtern"
          >
            <option value="">Alle Reservate</option>
            {RESERVES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>

          <select
            value={rarity}
            onChange={(e) => setRarity(e.target.value as FurRarity | "all")}
            className="input h-9 w-auto min-w-[150px] py-0 text-[12px]"
            aria-label="Fell-Seltenheit filtern"
          >
            <option value="all">Alle Fellfarben</option>
            {(["common", "uncommon", "rare", "veryRare"] as const).map((r) => (
              <option key={r} value={r}>
                {RARITY_META[r].label}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="input h-9 w-auto py-0 text-[12px]"
            aria-label="Sortierung"
          >
            <option value="class">Klasse ↑</option>
            <option value="name">Name A–Z</option>
            <option value="weight">Gewicht ↓</option>
            <option value="diamond">Diamant-Score ↓</option>
          </select>

          <div className="flex items-center gap-0.5 rounded-lg border border-ridge/60 bg-black/20 p-0.5">
            <button
              className={cn("rounded p-1.5", view === "grid" ? "bg-white/10 text-slate-100" : "text-slate-500")}
              onClick={() => setView("grid")}
              aria-label="Kartenansicht"
            >
              <Grid3x3 size={14} />
            </button>
            <button
              className={cn("rounded p-1.5", view === "table" ? "bg-white/10 text-slate-100" : "text-slate-500")}
              onClick={() => setView("table")}
              aria-label="Tabellenansicht"
            >
              <List size={14} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="label mr-1">Klasse</span>
          {CLASS_LIST.map((n) => {
            const tone = classTone(n);
            const active = classes.includes(n);
            return (
              <button
                key={n}
                onClick={() => toggleClass(n)}
                className={cn(
                  "h-6 min-w-6 rounded-md border px-1.5 text-[11px] font-bold tabular-nums transition",
                  active ? "ring-1 ring-inset ring-white/25" : "opacity-65 hover:opacity-100"
                )}
                style={{ color: tone.color, borderColor: tone.border, background: tone.bg }}
              >
                {n}
              </button>
            );
          })}
          <button
            onClick={() => setGreatOnly((v) => !v)}
            className={cn("btn btn-sm ml-1 gap-1 text-[10px]", greatOnly && "border-brass/40 text-brass")}
          >
            <Sparkles size={11} /> Nur Great Ones
          </button>
          {activeFilters && (
            <button
              className="btn btn-ghost btn-sm text-[10px] text-slate-500"
              onClick={() => {
                setClasses([]);
                setReserve("");
                setRarity("all");
                setGreatOnly(false);
                setQuery("");
              }}
            >
              <SlidersHorizontal size={11} /> Filter löschen
            </button>
          )}
          <span className="ml-auto text-[10.5px] text-slate-500">{filtered.length} Treffer</span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Nichts gefunden" hint="Versuche einen anderen Suchbegriff oder setze die Filter zurück." icon="⌖" />
      ) : view === "grid" ? (
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((a) => (
            <AnimalCard key={a.id} animal={a} time={time} onOpen={setSelected} showReserves />
          ))}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left">
              <thead>
                <tr className="border-b border-ridge/60 bg-black/25 text-[9px] uppercase tracking-widest text-slate-500">
                  <th className="px-3 py-2 font-semibold">Tier</th>
                  <th className="px-2 py-2 text-center font-semibold">Klasse</th>
                  <th className="px-2 py-2 text-right font-semibold">Max. Gewicht</th>
                  <th className="px-2 py-2 font-semibold">Silber / Gold / Diamant</th>
                  <th className="px-2 py-2 text-center font-semibold">Trinken</th>
                  <th className="px-2 py-2 text-center font-semibold">Felle</th>
                  <th className="px-2 py-2 text-right font-semibold">Deine</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => {
                  const p = getProgress(a.id);
                  const drink = a.zones.filter((z) => z.type === "drink");
                  return (
                    <tr
                      key={a.id}
                      onClick={() => setSelected(a)}
                      className="cursor-pointer border-b border-ridge/30 text-[11.5px] transition hover:bg-white/[0.035]"
                    >
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-md border border-ridge/50 bg-black/30">
                            <AnimalPhoto animal={a} className="h-full w-full" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-100">{a.nameDe}</span>
                              {a.greatOne && <span className="text-[8px] font-bold text-brass">GO</span>}
                            </div>
                            <div className="text-[9.5px] text-slate-500">{a.name}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-2 text-center">
                        <ClassBadge cls={a.ammoClass} size="sm" />
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums text-slate-300">
                        {fmtWeight(a.maxWeight, settings.weightUnit)}
                      </td>
                      <td className="px-2 py-2">
                        <MedalBar animal={a} compact />
                      </td>
                      <td className="px-2 py-2 text-center text-[10px] tabular-nums text-sky-300/80">
                        {drink.length ? `${drink[0].from}–${drink[0].to}` : "–"}
                      </td>
                      <td className="px-2 py-2 text-center text-[10px] tabular-nums text-slate-400">{a.furs.length}</td>
                      <td className="px-2 py-2 text-right">
                        <span className="inline-flex items-center gap-2 text-[10px] tabular-nums text-slate-500">
                          <span title="Kills">✕{p.kills}</span>
                          <span className={cn("inline-flex items-center gap-0.5", p.diamonds > 0 && "text-brass")} title="Diamanten">
                            <Trophy size={9} />
                            {p.diamonds}
                          </span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-ridge/50 px-3 py-2 text-[10px] text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Download size={10} /> Tipp: Klicke eine Zeile für Details, Notizen und Fell-Checklisten.
            </span>
            <span>{filtered.length} Arten</span>
          </div>
        </div>
      )}

      <AnimalDetail animal={selected} time={time} onClose={closeDetail} />
    </div>
  );
}
