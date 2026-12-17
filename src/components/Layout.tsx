import { useEffect, useMemo, useState, type ComponentProps } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BookOpen,
  ChevronRight,
  Compass,
  Crosshair,
  Database,
  Bot,
  Download,
  Globe2,
  Home,
  Keyboard,
  Menu,
  MessageCircle,
  Search,
  Settings,
  Swords,
  Target,
  Trophy,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useApp } from "../store/AppStore";
import { useAuth } from "../store/AuthStore";
import { cn } from "../lib/helpers";
import { minutesToTime, dayPhase } from "../lib/time";
import { CommandPalette } from "./CommandPalette";

const NAV = [
  { to: "/", label: "Startseite", icon: Home, end: true },
  { to: "/ueberblick", label: "Überblick", icon: Compass, end: true },
  { to: "/reservate", label: "Reservate", icon: MapIcon },
  { to: "/tiere", label: "Tier-Lexikon", icon: BookOpen },
  { to: "/waffen", label: "Waffen & Munition", icon: Crosshair },
  { to: "/assistent", label: "Jagd-Assistent", icon: Bot },
  { to: "/challenge", label: "Challenge", icon: Swords },
  { to: "/online", label: "Online-Duell", icon: Globe2 },
  { to: "/tastenkuerzel", label: "Tastenkürzel", icon: Keyboard },
  { to: "/tracker", label: "Trophäen-Tracker", icon: Trophy },
  { to: "/freunde", label: "Freunde", icon: Users },
  { to: "/chat", label: "Chat", icon: MessageCircle },
  { to: "/konto", label: "Konto", icon: UserRound },
  { to: "/download", label: "Download", icon: Download },
  { to: "/einstellungen", label: "Einstellungen", icon: Settings },
];

function MapIcon(props: ComponentProps<typeof Compass>) {
  return <Compass {...props} />;
}

function useCommandShortcut(onOpen: () => void) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpen();
        return;
      }
      if (e.key === "/" && !typing) {
        e.preventDefault();
        onOpen();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onOpen]);
}

export function Layout() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const location = useLocation();
  const { stats, time, settings } = useApp();
  const { status, profile } = useAuth();

  useCommandShortcut(() => setPaletteOpen(true));

  useEffect(() => {
    setNavOpen(false);
    setPaletteOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const clock = useMemo(() => `${minutesToTime(time)} · ${dayPhase(time)}`, [time]);

  return (
    <div className="relative z-10 min-h-dvh">
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      {/* mobile drawer */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity lg:hidden",
          navOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={() => setNavOpen(false)}
        aria-hidden
      />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-ridge/60 bg-bark/95 backdrop-blur-xl transition-transform duration-200 lg:translate-x-0",
          navOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <SidebarContent
          stats={stats}
          onNavigate={() => setNavOpen(false)}
          onClose={() => setNavOpen(false)}
          onSearch={() => {
            setNavOpen(false);
            setPaletteOpen(true);
          }}
        />
      </aside>

      <div className="lg:pl-[280px]">
        <header className="sticky top-0 z-30 border-b border-ridge/50 bg-abyss/80 backdrop-blur-xl">
          <div className="flex h-14 items-center gap-2 px-3 sm:px-5">
            <button
              className="btn btn-ghost p-2 lg:hidden"
              onClick={() => setNavOpen(true)}
              aria-label="Navigation öffnen"
            >
              <Menu size={19} />
            </button>

            <button
              onClick={() => setPaletteOpen(true)}
              className="group flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-ridge/70 bg-black/25 px-3 text-left text-xs text-slate-500 transition hover:border-ridge hover:text-slate-300 sm:max-w-md"
            >
              <Search size={15} className="shrink-0" />
              <span className="truncate">Tiere, Reservate, Klassen durchsuchen …</span>
              <kbd className="ml-auto hidden shrink-0 rounded border border-ridge/80 px-1.5 py-0.5 text-[9px] font-semibold text-slate-500 sm:block">
                Ctrl K
              </kbd>
            </button>

            <div className="ml-auto flex shrink-0 items-center gap-2">
              <div
                className="hidden items-center gap-2 rounded-lg border border-ridge/60 bg-white/[0.02] px-2.5 py-1.5 text-[11px] tabular-nums text-slate-300 sm:flex"
                title="Aktuelle In-Game-Uhrzeit (gespeichert)"
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brass/50" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-brass" />
                </span>
                {clock}
              </div>
              <Link to="/tracker" className="btn btn-ghost gap-2 px-2.5" title="Trophäen-Tracker">
                <Trophy size={16} className="text-brass" />
                <span className="text-[11px] font-bold tabular-nums text-slate-200">{stats.diamonds}</span>
                <span className="hidden text-[10px] text-slate-500 sm:inline">Diamanten</span>
              </Link>
              <Link
                to={status === "signed-in" ? "/konto" : "/login"}
                className="btn btn-ghost gap-2 px-2.5"
                title={status === "signed-in" ? "Dein Konto" : "Mit Discord anmelden"}
              >
                {status === "signed-in" && profile ? (
                  <>
                    <span
                      className="grid h-5 w-5 place-items-center rounded-full border border-white/20 text-[10px] font-bold text-black/80"
                      style={{ background: profile.color }}
                    >
                      {profile.display_name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="hidden max-w-[110px] truncate text-[11px] text-slate-300 sm:inline">
                      {profile.display_name}
                    </span>
                  </>
                ) : (
                  <>
                    <UserRound size={16} className="text-slate-400" />
                    <span className="hidden text-[11px] text-slate-400 sm:inline">Anmelden</span>
                  </>
                )}
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-3 pb-24 pt-5 sm:px-5 lg:px-7 lg:pb-12">
          <Outlet />
        </main>

        <footer className="border-t border-ridge/40 px-5 py-6 text-center text-[10px] text-slate-600">
          TheHunter Field Guide · persönliches Offline-Nachschlagewerk · Daten:
          Community-Wiki &amp; eigene Einträge ·{" "}
          <Link to="/download" className="text-brass-soft/80 underline-offset-2 hover:text-brass hover:underline">
            Download &amp; Installation
          </Link>
          {settings.hunterName ? ` · Jäger: ${settings.hunterName}` : ""}
        </footer>
      </div>
    </div>
  );
}

function SidebarContent({
  stats,
  onNavigate,
  onClose,
  onSearch,
}: {
  stats: { diamonds: number; greatOnes: number; kills: number; furs: number };
  onNavigate: () => void;
  onClose: () => void;
  onSearch: () => void;
}) {
  return (
    <>
      <div className="flex items-center gap-3 px-5 pb-4 pt-5">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex min-w-0 items-center gap-3"
          title="Zur Startseite"
        >
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-brass/30 bg-gradient-to-br from-brass/25 to-forest/20 shadow-inner">
            <Target size={19} className="text-brass-soft" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-[15px] font-semibold leading-tight text-slate-100">
              TheHunter <span className="text-brass-soft">Field Guide</span>
            </div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Call of the Wild</div>
          </div>
        </Link>
        <button className="btn btn-ghost ml-auto p-1.5 lg:hidden" onClick={onClose} aria-label="Schließen">
          <X size={16} />
        </button>
      </div>

      <div className="px-4">
        <button
          onClick={onSearch}
          className="flex w-full items-center gap-2 rounded-lg border border-ridge/70 bg-black/25 px-3 py-2 text-left text-xs text-slate-400 transition hover:border-brass/40 hover:text-slate-200"
        >
          <Search size={14} />
          Schnellsuche
          <span className="ml-auto rounded border border-ridge/70 px-1.5 py-0.5 text-[9px] text-slate-500">/</span>
        </button>
      </div>

      <nav className="mt-5 flex-1 space-y-0.5 overflow-y-auto px-3">
        <div className="label px-3 pb-2">Navigation</div>
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) => cn("nav-link", isActive && "active")}
            >
              <Icon size={16} className="shrink-0" />
              <span className="truncate">{item.label}</span>
              <ChevronRight size={13} className="ml-auto opacity-25" />
            </NavLink>
          );
        })}

        <div className="label px-3 pb-2 pt-5">Schnellzugriff</div>
        <NavLink to="/reservate/hirschfelden" onClick={onNavigate} className="nav-link py-1.5 pl-4 text-[13px]">
          <span className="h-1 w-1 rounded-full bg-moss/70" /> Hirschfelden
        </NavLink>
        <NavLink to="/reservate/layton" onClick={onNavigate} className="nav-link py-1.5 pl-4 text-[13px]">
          <span className="h-1 w-1 rounded-full bg-moss/70" /> Layton Lake
        </NavLink>
        <NavLink to="/reservate/sundarpatan" onClick={onNavigate} className="nav-link py-1.5 pl-4 text-[13px]">
          <span className="h-1 w-1 rounded-full bg-moss/70" /> Sundarpatan
        </NavLink>
        <NavLink to="/reservate/askiy" onClick={onNavigate} className="nav-link py-1.5 pl-4 text-[13px]">
          <span className="h-1 w-1 rounded-full bg-moss/70" /> Askiy Ridge
        </NavLink>
      </nav>

      <div className="mx-3 mb-3 rounded-xl border border-ridge/60 bg-black/25 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="label">Deine Jagd</span>
          <Trophy size={13} className="text-brass/70" />
        </div>
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-lg bg-white/[0.03] px-2 py-1.5">
            <div className="font-display text-lg leading-none text-brass-soft tabular-nums">{stats.diamonds}</div>
            <div className="mt-1 text-[9px] uppercase tracking-wide text-slate-500">Diamanten</div>
          </div>
          <div className="rounded-lg bg-white/[0.03] px-2 py-1.5">
            <div className="font-display text-lg leading-none text-fuchsia-200 tabular-nums">{stats.greatOnes}</div>
            <div className="mt-1 text-[9px] uppercase tracking-wide text-slate-500">Great Ones</div>
          </div>
          <div className="rounded-lg bg-white/[0.03] px-2 py-1.5">
            <div className="font-display text-sm leading-none text-slate-200 tabular-nums">{stats.kills}</div>
            <div className="mt-1 text-[9px] uppercase tracking-wide text-slate-500">Kills</div>
          </div>
          <div className="rounded-lg bg-white/[0.03] px-2 py-1.5">
            <div className="font-display text-sm leading-none text-slate-200 tabular-nums">{stats.furs}</div>
            <div className="mt-1 text-[9px] uppercase tracking-wide text-slate-500">Fellfarben</div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-ridge/50 px-5 py-3 text-[10px] text-slate-600">
        <Database size={12} className="text-moss/70" />
        100 % offline · lokal gespeichert
        <span className="ml-auto tabular-nums">v1.0</span>
      </div>
    </>
  );
}
