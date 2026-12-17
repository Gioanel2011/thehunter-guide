import { useState, type ReactNode } from "react";
import {
  Backpack,
  Crosshair,
  Footprints,
  Info,
  Keyboard,
  Map as MapIcon,
  Search,
  X,
} from "lucide-react";
import {
  APP_CONTROLS,
  APP_CONTROL_COUNT,
  GAME_CONTROLS,
  GAME_CONTROL_COUNT,
  type ControlGroup,
  type ControlGroupIcon,
  type ControlItem,
} from "../data/controls";
import { cn } from "../lib/helpers";
import { EmptyState } from "../components/ui";

type Mode = "all" | "game" | "app";
type Tone = "game" | "app";

const ICONS: Record<ControlGroupIcon, typeof Keyboard> = {
  movement: Footprints,
  combat: Crosshair,
  tools: Backpack,
  devices: MapIcon,
  app: Keyboard,
};

const MODES: { id: Mode; label: string }[] = [
  { id: "all", label: `Alle (${GAME_CONTROL_COUNT + APP_CONTROL_COUNT})` },
  { id: "game", label: `Spiel (${GAME_CONTROL_COUNT})` },
  { id: "app", label: `App (${APP_CONTROL_COUNT})` },
];

function KeyCap({ children, tone }: { children: ReactNode; tone: Tone }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-7 min-w-7 items-center justify-center whitespace-nowrap rounded-md border px-2 font-sans text-[11px] font-semibold shadow-[0_2px_0_0_rgba(0,0,0,0.45)]",
        tone === "app"
          ? "border-brass/35 bg-brass/10 text-brass-soft"
          : "border-ridge/80 bg-[#0b1210] text-slate-200"
      )}
    >
      {children}
    </kbd>
  );
}

function ComboChips({ item, tone }: { item: ControlItem; tone: Tone }) {
  const separated = item.combos.length > 1 && item.combos.some((c) => c.length > 1);
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
      {item.combos.map((combo, ci) => (
        <span key={ci} className="inline-flex items-center gap-1">
          {ci > 0 && separated && <span className="mr-0.5 text-[10px] text-slate-600">oder</span>}
          {combo.map((key, ki) => (
            <span key={ki} className="inline-flex items-center gap-1">
              {ki > 0 && <span className="text-[10px] text-slate-600">+</span>}
              <KeyCap tone={tone}>{key}</KeyCap>
            </span>
          ))}
        </span>
      ))}
    </div>
  );
}

function GroupCard({ group, tone }: { group: ControlGroup; tone: Tone }) {
  const Icon = ICONS[group.icon];
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center gap-2.5 border-b border-ridge/60 bg-black/20 px-4 py-3">
        <span
          className={cn(
            "grid h-8 w-8 shrink-0 place-items-center rounded-lg border",
            tone === "app"
              ? "border-brass/30 bg-brass/10 text-brass-soft"
              : "border-ridge/60 bg-black/25 text-moss"
          )}
        >
          <Icon size={15} />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-100">{group.title}</h3>
          {group.description && <p className="truncate text-[10.5px] text-slate-500">{group.description}</p>}
        </div>
        <span className="ml-auto shrink-0 text-[10px] tabular-nums text-slate-600">{group.items.length}</span>
      </div>
      <div className="divide-y divide-ridge/30">
        {group.items.map((item, i) => (
          <div
            key={`${item.label}-${i}`}
            className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-4"
          >
            <div className="flex shrink-0 items-center sm:w-40">
              <ComboChips item={item} tone={tone} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-medium leading-snug text-slate-100">{item.label}</div>
              {item.note && <div className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{item.note}</div>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function filterGroups(groups: ControlGroup[], q: string): ControlGroup[] {
  if (!q) return groups;
  return groups
    .map((g) => ({
      ...g,
      items: g.items.filter((it) =>
        `${it.label} ${it.note ?? ""} ${it.combos.flat().join(" ")}`.toLowerCase().includes(q)
      ),
    }))
    .filter((g) => g.items.length > 0);
}

export function ControlsPage() {
  const [mode, setMode] = useState<Mode>("all");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const showGame = mode !== "app";
  const showApp = mode !== "game";
  const gameGroups = showGame ? filterGroups(GAME_CONTROLS, q) : [];
  const appGroups = showApp ? filterGroups(APP_CONTROLS, q) : [];
  const nothing = gameGroups.length === 0 && appGroups.length === 0;

  return (
    <div className="space-y-5">
      <header>
        <div className="label mb-1">Referenz</div>
        <h1 className="font-display text-3xl text-slate-50">Tastenkürzel</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-400">
          Alle Standard-Tasten für den PC plus die Kürzel dieser App – zum schnellen Nachschlagen beim Spielen.
        </p>
      </header>

      <div className="card flex flex-wrap items-center gap-2 p-2.5">
        <div className="relative min-w-[200px] flex-1">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Taste oder Aktion suchen, z. B. Karte, Ducken, Shift …"
            className="input h-8 pl-9 pr-8 text-[12px]"
            aria-label="Tastenkürzel durchsuchen"
            spellCheck={false}
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 grid h-5 w-5 -translate-y-1/2 place-items-center rounded text-slate-500 hover:bg-white/5 hover:text-slate-200"
              aria-label="Suche leeren"
            >
              <X size={12} />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition",
                mode === m.id
                  ? "border-brass/40 bg-brass/15 text-brass-soft"
                  : "border-ridge/60 text-slate-400 hover:border-ridge hover:text-slate-200"
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {showGame && (
        <div className="flex items-start gap-2.5 rounded-xl border border-ridge/60 bg-white/[0.02] px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-400">
          <Info size={14} className="mt-0.5 shrink-0 text-moss" />
          <p>
            <span className="font-semibold text-slate-200">PC-Standardbelegung.</span> Im Spiel kannst du alle Tasten
            unter Einstellungen → Tastenbelegung ändern. Konsole und Controller haben eine eigene Belegung.
          </p>
        </div>
      )}

      {nothing ? (
        <EmptyState
          title="Keine Treffer"
          hint={`Keine Taste oder Aktion passt zu „${query}“.`}
          icon={<Search size={18} />}
        />
      ) : null}

      {showGame && gameGroups.length > 0 && (
        <section>
          <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="label mb-0.5">Im Spiel</div>
              <h2 className="text-lg font-semibold text-slate-100">theHunter: Call of the Wild</h2>
            </div>
            <span className="text-[10.5px] text-slate-500">
              {gameGroups.reduce((n, g) => n + g.items.length, 0)} von {GAME_CONTROL_COUNT} Belegungen
            </span>
          </div>
          <div className="grid gap-3 xl:grid-cols-2">
            {gameGroups.map((g) => (
              <GroupCard key={g.id} group={g} tone="game" />
            ))}
          </div>
        </section>
      )}

      {showApp && appGroups.length > 0 && (
        <section>
          <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="label mb-0.5">In dieser App</div>
              <h2 className="text-lg font-semibold text-slate-100">Suche, Dialoge & Fokus</h2>
            </div>
            <span className="text-[10.5px] text-slate-500">
              {appGroups.reduce((n, g) => n + g.items.length, 0)} von {APP_CONTROL_COUNT} Kürzeln
            </span>
          </div>
          <div className="grid gap-3">
            {appGroups.map((g) => (
              <GroupCard key={g.id} group={g} tone="app" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
