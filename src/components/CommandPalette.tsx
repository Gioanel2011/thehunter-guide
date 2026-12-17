import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, Compass, Crosshair, Search, Sparkles, Trophy } from "lucide-react";
import { searchAll } from "../lib/helpers";
import { ANIMALS, ANIMALS_BY_ID } from "../data/animals";
import { cn } from "../lib/helpers";
import { AnimalPhoto } from "./AnimalPhoto";
import type { SearchResult } from "../lib/helpers";

const ICONS = {
  reserve: Compass,
  animal: BookOpen,
  class: Crosshair,
  page: Sparkles,
};

const LABELS: Record<SearchResult["kind"], string> = {
  reserve: "Reservat",
  animal: "Tier",
  class: "Klasse",
  page: "Seite",
};

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const results = useMemo(() => {
    if (!query.trim()) {
      const picks = ["whitetail-deer", "red-deer", "moose", "eurasian-lynx"];
      const animals = picks
        .map((id) => ANIMALS.find((a) => a.id === id))
        .filter(Boolean)
        .map<SearchResult>((a) => ({
          kind: "animal",
          id: a!.id,
          title: a!.nameDe,
          subtitle: `${a!.name} · Klasse ${a!.ammoClass}`,
          href: `/tiere?tier=${a!.id}`,
        }));
      return [
        ...animals,
        { kind: "page" as const, id: "reserves", title: "Alle Reservate", subtitle: "20 Karten", href: "/reservate" },
        { kind: "page" as const, id: "assistant", title: "Jagd-Assistent", subtitle: "Welche Waffe für …?", href: "/assistent" },
        { kind: "page" as const, id: "challenge", title: "Challenge-Duell", subtitle: "1 gegen 1 mit Zielkarten", href: "/challenge" },
        { kind: "page" as const, id: "controls", title: "Tastenkürzel", subtitle: "Spiel & App", href: "/tastenkuerzel" },
        { kind: "page" as const, id: "tracker", title: "Trophäen-Tracker", subtitle: "Dein Fortschritt", href: "/tracker" },
      ];
    }
    return searchAll(query, 18);
  }, [query]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      const t = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((i) => Math.min(i + 1, results.length - 1));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
      }
      if (e.key === "Enter" && results[active]) {
        e.preventDefault();
        navigate(results[active].href);
        onClose();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, results, active, navigate, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center px-3 pt-[10dvh] sm:pt-[14dvh]">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Globale Suche"
        className="animate-pop relative w-full max-w-xl overflow-hidden rounded-2xl border border-ridge/80 bg-panel shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b border-ridge/60 px-4">
          <Search size={17} className="text-brass/80" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tier, Reservat oder Klasse suchen …"
            className="h-12 flex-1 bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
            aria-label="Suchbegriff"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd className="rounded border border-ridge/80 px-1.5 py-0.5 text-[9px] text-slate-500">ESC</kbd>
        </div>

        <div className="max-h-[55dvh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-slate-500">
              Keine Treffer für „{query}“.
              <div className="mt-1 text-xs text-slate-600">Versuche es mit „Elch“, „Sundarpatan“ oder „Klasse 7“.</div>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="label px-2 pb-1 pt-2">{query ? "Treffer" : "Vorschläge"}</div>
              {results.map((r, i) => {
                const Icon = ICONS[r.kind];
                const animal = r.kind === "animal" ? ANIMALS_BY_ID[r.id] : undefined;
                return (
                  <button
                    key={`${r.kind}-${r.id}`}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => {
                      navigate(r.href);
                      onClose();
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition",
                      i === active ? "bg-brass/12 ring-1 ring-inset ring-brass/25" : "hover:bg-white/[0.04]"
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-lg border border-ridge/60 bg-black/25",
                        r.kind === "reserve" && "text-moss",
                        r.kind === "animal" && "text-brass-soft",
                        r.kind === "class" && "text-sky-300",
                        r.kind === "page" && "text-slate-300"
                      )}
                    >
                      {animal ? <AnimalPhoto animal={animal} className="h-full w-full" /> : <Icon size={15} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-slate-100">{r.title}</span>
                        <span className="shrink-0 rounded border border-ridge/60 px-1 py-0.5 text-[8px] uppercase tracking-wide text-slate-500">
                          {LABELS[r.kind]}
                        </span>
                      </span>
                      <span className="block truncate text-[11px] text-slate-500">{r.subtitle}</span>
                    </span>
                    <ArrowRight size={14} className="shrink-0 text-slate-600" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 border-t border-ridge/60 bg-black/20 px-4 py-2 text-[10px] text-slate-600">
          <span className="flex items-center gap-1">
            <Trophy size={11} className="text-brass/60" /> {ANIMALS.length} Arten · 20 Reservate
          </span>
          <span className="ml-auto">↑↓ navigieren · Enter öffnen</span>
        </div>
      </div>
    </div>
  );
}
