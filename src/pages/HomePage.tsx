import { Link, Navigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Compass,
  Crosshair,
  Download,
  Globe2,
  MessageCircle,
  Monitor,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Target,
  Trophy,
  WifiOff,
} from "lucide-react";
import { ANIMALS } from "../data/animals";
import { RESERVES } from "../data/reserves";
import { AnimalPhoto } from "../components/AnimalPhoto";
import { ClassBadge } from "../components/ui";

/** In der Desktop-App (app://) direkt in die App springen statt zur Startseite. */
const IS_DESKTOP_APP = window.location.protocol === "app:";

const PREVIEW_IDS = ["red-deer", "moose", "gray-wolf", "black-bear", "jaguar", "wild-boar", "fallow-deer", "red-fox"];

const FEATURES = [
  {
    icon: Compass,
    title: "Reservate & Karten",
    text: "Alle 20 Reviere von Hirschfelden bis Intisuyu – mit Karten, Regionen, Tieren, Bedürfniszeiten und Revier-Tipps.",
  },
  {
    icon: BookOpen,
    title: "Tier-Lexikon",
    text: "131 Tierarten mit Munitionsklasse, Maximalgewicht, Tierstufe, Silber-/Gold-/Diamant-Schwellen, Great-One-Varianten und Fellfarben.",
  },
  {
    icon: Crosshair,
    title: "Waffen & Munition",
    text: "Die passende Waffe für jede Klasse von 1 bis 9 – mit Zielarten, Taktik und durchsuchbarer Waffendatenbank.",
  },
  {
    icon: Trophy,
    title: "Trophäen-Tracker",
    text: "Erfasse Kills, Diamanten, Great Ones und Fellfarben. Mit Notizen, Diamant-Checkliste, Filtern und Backup.",
  },
  {
    icon: Bot,
    title: "Jagd-Assistent",
    text: "Der Offline-Assistent beantwortet Fragen wie „Welche Waffe für Rothirsch?“ oder „Was ist gerade in Hirschfelden aktiv?“ – direkt aus den lokalen Daten.",
  },
  {
    icon: Globe2,
    title: "Online-Duell & Lobbys",
    text: "Erstelle öffentliche Lobbys mit Beitrittscode oder lade Freunde ein – und tragt eure Erlegungen live in der Runde ein.",
  },
  {
    icon: MessageCircle,
    title: "Freunde & Chat",
    text: "Mit Discord anmelden, Freundescodes austauschen und privat schreiben – mit automatischer Maskierung von Schimpfwörtern.",
  },
  {
    icon: WifiOff,
    title: "Offline & PWA",
    text: "Läuft komplett ohne Internet. Auf Android als App auf den Startbildschirm legen, auf Windows als Desktop-App installieren oder portabel starten.",
  },
] as const;

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function HomePage() {
  if (IS_DESKTOP_APP) return <Navigate to="/ueberblick" replace />;

  const greatOnes = ANIMALS.filter((a) => a.greatOne);
  const preview = PREVIEW_IDS.map((id) => ANIMALS.find((a) => a.id === id)).filter(
    (a): a is (typeof ANIMALS)[number] => !!a
  );

  return (
    <div className="relative z-10 min-h-dvh">
      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-ridge/50 bg-abyss/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-brass/30 bg-gradient-to-br from-brass/25 to-forest/20 shadow-inner">
              <Target size={19} className="text-brass-soft" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-[15px] font-semibold leading-tight text-slate-100">
                TheHunter <span className="text-brass-soft">Field Guide</span>
              </span>
              <span className="block text-[10px] uppercase tracking-[0.18em] text-slate-500">
                Call of the Wild
              </span>
            </span>
          </Link>

          <nav className="ml-auto hidden items-center gap-1 md:flex">
            <button className="btn btn-ghost text-[12px] text-slate-300" onClick={() => scrollTo("funktionen")}>
              Funktionen
            </button>
            <button className="btn btn-ghost text-[12px] text-slate-300" onClick={() => scrollTo("vorschau")}>
              Vorschau
            </button>
            <Link to="/download" className="btn btn-ghost text-[12px] text-slate-300">
              Download
            </Link>
            <Link to="/login" className="btn btn-ghost text-[12px] text-slate-300">
              Anmelden
            </Link>
          </nav>

          <Link to="/ueberblick" className="btn btn-primary ml-auto md:ml-2">
            App öffnen <ArrowRight size={14} />
          </Link>
        </div>
      </header>

      <main>
        {/* HERO */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-10 pt-10 sm:px-6 sm:pt-16">
          <div className="relative overflow-hidden rounded-3xl border border-ridge/60 bg-panel/60 px-5 py-9 sm:px-10 sm:py-14">
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brass/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 -left-10 h-80 w-80 rounded-full bg-forest/15 blur-3xl" />
            <div className="relative">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brass/25 bg-brass/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-brass-soft">
                <Sparkles size={11} /> Offline-Feldhandbuch · {RESERVES.length} Reservate · {ANIMALS.length} Tierarten
              </div>
              <h1 className="max-w-3xl text-balance font-display text-4xl leading-[1.05] text-slate-50 sm:text-[56px]">
                Jede Spur. Jede Zone.
                <span className="block text-brass-soft">Jede Trophäe.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-slate-400">
                <span className="font-semibold text-slate-200">TheHunter Field Guide</span> ist dein kostenloses
                Nachschlagewerk und Jagd-Tracker für <span className="text-slate-200">theHunter: Call of the Wild</span>{" "}
                – mit allen Reservaten, Tierarten, Waffenklassen, Bedürfniszeiten und Fellfarben. Läuft im Browser, als
                Android-App (PWA) und als Windows-Programm. Komplett offline, blitzschnell und auch ohne Konto nutzbar.
              </p>

              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link to="/ueberblick" className="btn btn-primary px-4 py-2.5 text-[13px]">
                  <Compass size={16} /> App öffnen
                </Link>
                <Link to="/download" className="btn px-4 py-2.5 text-[13px]">
                  <Download size={16} /> Herunterladen
                </Link>
                <button className="btn btn-ghost px-4 py-2.5 text-[13px] text-slate-300" onClick={() => scrollTo("funktionen")}>
                  Funktionen ansehen <ArrowRight size={14} />
                </button>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { value: RESERVES.length, label: "Reservate", hint: "Basis & DLC" },
                  { value: ANIMALS.length, label: "Tierarten", hint: "global durchsuchbar" },
                  { value: greatOnes.length, label: "Great Ones", hint: "Fabled-Arten", accent: true },
                  { value: "100 %", label: "Offline", hint: "ohne Konto nutzbar", accent: true },
                ].map((s) => (
                  <div key={s.label} className="card px-4 py-3">
                    <div
                      className={
                        "font-display text-2xl leading-none " + (s.accent ? "text-brass-soft" : "text-slate-100")
                      }
                    >
                      {s.value}
                    </div>
                    <div className="mt-1.5 text-[11px] font-semibold text-slate-300">{s.label}</div>
                    <div className="mt-0.5 text-[10px] text-slate-500">{s.hint}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section id="funktionen" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-10 sm:px-6 sm:py-14">
          <div className="mb-6">
            <div className="label mb-1">Funktionen</div>
            <h2 className="text-2xl font-semibold text-slate-100 sm:text-3xl">Alles, was du für die Jagd brauchst</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
              Vom ersten Blick auf die Karte bis zur Diamond-Trophäe: Der Field Guide bündelt Wissen, Planung und
              Fortschritt an einem Ort – als Einzelspieler-Assistent oder gemeinsam im Online-Duell.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card card-hover flex flex-col p-4">
                  <span className="mb-3 grid h-10 w-10 place-items-center rounded-xl border border-brass/25 bg-brass/10 text-brass">
                    <Icon size={19} />
                  </span>
                  <h3 className="text-[15px] font-semibold text-slate-100">{f.title}</h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-slate-400">{f.text}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* VORSCHAU */}
        <section id="vorschau" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-10 sm:px-6 sm:py-14">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="label mb-1">Einblick</div>
              <h2 className="text-2xl font-semibold text-slate-100 sm:text-3xl">Great Ones &amp; Tier-Lexikon</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
                Ein kleiner Ausblick in den Guide: Tierfotos, Munitionsklassen, Maximalgewichte und Fellfarben – für
                jede Art im Spiel.
              </p>
            </div>
            <Link to="/ueberblick" className="btn btn-sm text-[11px] text-brass/90">
              Ganzes Lexikon <ArrowRight size={12} />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {preview.map((a) => (
              <div key={a.id} className="card card-hover overflow-hidden">
                <div className="relative aspect-[4/3] overflow-hidden bg-black/30">
                  <AnimalPhoto animal={a} className="h-full w-full" />
                  <div className="absolute left-2 top-2">
                    <ClassBadge cls={a.ammoClass} size="sm" />
                  </div>
                  {a.greatOne && (
                    <span className="absolute right-2 top-2 rounded-full border border-fuchsia-300/30 bg-black/60 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-fuchsia-200">
                      Great One
                    </span>
                  )}
                </div>
                <div className="p-3">
                  <div className="truncate text-[13px] font-semibold text-slate-100">{a.nameDe}</div>
                  <div className="truncate text-[10px] text-slate-500">{a.name}</div>
                  <div className="mt-1 text-[10px] text-slate-500">
                    bis {a.maxWeight} kg · {a.reserves.length} Reservate
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* DOWNLOAD-BAND */}
        <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="relative overflow-hidden rounded-3xl border border-brass/25 bg-gradient-to-br from-panel-2 via-panel to-bark px-5 py-8 sm:px-10 sm:py-10">
            <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-brass/10 blur-3xl" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center">
              <div className="flex-1">
                <div className="label mb-1">Kostenlos · Windows &amp; Android</div>
                <h2 className="font-display text-2xl text-slate-50 sm:text-3xl">Hol dir die Field Guide auf dein Gerät</h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
                  Als Windows-Programm mit Installer oder als portable Einzeldatei – oder direkt im Browser starten
                  und auf dem Android-Smartphone als App auf den Startbildschirm legen. Kein Konto nötig, alle
                  Online-Funktionen sind optional.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="chip">
                    <Monitor size={10} /> Windows 10 / 11
                  </span>
                  <span className="chip">
                    <Smartphone size={10} /> Android (PWA)
                  </span>
                  <span className="chip">
                    <Globe2 size={10} /> Browser
                  </span>
                  <span className="chip">
                    <CheckCircle2 size={10} /> 0 € · kostenlos
                  </span>
                </div>
              </div>
              <div className="flex w-full flex-col gap-2 lg:w-64">
                <Link to="/download" className="btn btn-primary w-full justify-center py-2.5">
                  <Download size={16} /> Zum Download
                </Link>
                <Link to="/ueberblick" className="btn w-full justify-center py-2.5">
                  <Compass size={16} /> Im Browser starten
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-ridge/40 px-4 py-8 sm:px-6">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-brass/30 bg-gradient-to-br from-brass/25 to-forest/20">
              <Target size={16} className="text-brass-soft" />
            </span>
            <div>
              <div className="font-display text-sm font-semibold text-slate-200">
                TheHunter <span className="text-brass-soft">Field Guide</span>
              </div>
              <p className="mt-1 max-w-lg text-[11px] leading-relaxed text-slate-500">
                Privates, nicht kommerzielles Fan-Projekt und steht in keiner Verbindung zu Expansive Worlds oder
                Avalanche Studios. theHunter: Call of the Wild ist eine Marke seiner jeweiligen Rechteinhaber.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1 text-[12px]">
            <Link to="/ueberblick" className="btn btn-ghost text-slate-400">
              App öffnen
            </Link>
            <Link to="/download" className="btn btn-ghost text-slate-400">
              Download
            </Link>
            <Link to="/login" className="btn btn-ghost text-slate-400">
              Anmelden
            </Link>
          </div>
        </div>
        <div className="mx-auto mt-6 flex w-full max-w-6xl items-center gap-2 text-[10px] text-slate-600">
          <ShieldAlert size={12} className="text-amber-300/70" />
          Version 1.0.0 · Daten: Community-Wiki &amp; eigene Einträge · Läuft komplett offline
        </div>
      </footer>
    </div>
  );
}
