import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Crosshair, Search, ShieldCheck } from "lucide-react";
import { ANIMALS } from "../data/animals";
import { CLASS_GUIDES, CLASS_BY_NUMBER, WEAPONS, type Weapon } from "../data/weapons";
import { WEAPON_IMAGES } from "../data/media";
import { classTone, cn } from "../lib/helpers";
import { ClassBadge, Modal } from "../components/ui";

function WeaponImage({ weapon, className }: { weapon: Weapon; className?: string }) {
  const src = WEAPON_IMAGES[weapon.id];
  if (!src) {
    return (
      <div className={cn("grid place-items-center", className)}>
        <Crosshair size={16} className="text-slate-600" />
      </div>
    );
  }
  return (
    <img
      src={`${import.meta.env.BASE_URL}${src}`}
      alt={weapon.name}
      loading="lazy"
      decoding="async"
      className={cn("object-contain", className)}
    />
  );
}

export function WeaponsPage() {
  const [params, setParams] = useSearchParams();
  const [type, setType] = useState<string>("alle");
  const [query, setQuery] = useState("");
  const [cls, setCls] = useState<number | null>(null);
  const [selected, setSelected] = useState<Weapon | null>(
    () => WEAPONS.find((w) => w.id === params.get("waffe")) ?? null
  );

  const waffeParam = params.get("waffe");
  useEffect(() => {
    if (!waffeParam) return;
    const weapon = WEAPONS.find((w) => w.id === waffeParam);
    if (weapon) setSelected(weapon);
  }, [waffeParam]);

  const closeModal = () => {
    setSelected(null);
    if (params.has("waffe")) {
      const next = new URLSearchParams(params);
      next.delete("waffe");
      setParams(next, { replace: true });
    }
  };

  const types = ["alle", ...new Set(WEAPONS.map((w) => w.type))];

  const weapons = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WEAPONS.filter((w) => {
      if (type !== "alle" && w.type !== type) return false;
      if (cls && !(cls >= w.minClass && cls <= w.maxClass)) return false;
      if (q && !`${w.name} ${w.ammo} ${w.note}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [type, query, cls]);

  const suitable = selected
    ? ANIMALS.filter((a) => a.ammoClass >= selected.minClass && a.ammoClass <= selected.maxClass)
    : [];

  return (
    <div className="space-y-6">
      <header>
        <div className="label mb-1">Ausrüstung</div>
        <h1 className="font-display text-3xl text-slate-50">Waffen & Munition</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-400">
          Klassen 1–9 mit Empfehlungen: Welche Waffe du für welches Wild brauchst – und welche Klassen deine Map
          tatsächlich abdeckt.
        </p>
      </header>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {CLASS_GUIDES.map((c) => {
          const tone = classTone(c.cls);
          const species = ANIMALS.filter((a) => a.ammoClass === c.cls);
          return (
            <section
              key={c.cls}
              id={`klasse-${c.cls}`}
              className={cn(
                "card scroll-mt-20 p-4 transition",
                cls === c.cls && "ring-1 ring-inset ring-white/15"
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border font-display text-lg font-semibold tabular-nums"
                  style={{ color: tone.color, borderColor: tone.border, background: tone.bg }}
                >
                  {c.cls}
                </span>
                <div className="min-w-0">
                  <div className="label mb-0.5">Klasse {c.cls}</div>
                  <h2 className="text-[15px] font-semibold leading-tight text-slate-100">{c.title}</h2>
                  <div className="mt-0.5 text-[10.5px] text-slate-500">{c.ammo}</div>
                </div>
                <button
                  className="btn btn-ghost btn-sm ml-auto shrink-0 px-1.5 text-slate-500"
                  onClick={() => {
                    setCls(cls === c.cls ? null : c.cls);
                    document.getElementById("waffenliste")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  title="Passende Waffen anzeigen"
                >
                  <Crosshair size={12} />
                </button>
              </div>

              <p className="mt-2.5 text-[11px] leading-relaxed text-slate-400">
                <span className="font-semibold text-slate-300">Ziele: </span>
                {c.targets}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">{c.tactic}</p>

              <div className="mt-2.5 flex flex-wrap gap-1">
                {species.slice(0, 6).map((a) => (
                  <Link key={a.id} to={`/tiere?tier=${a.id}`} className="chip hover:border-ridge hover:text-slate-200">
                    {a.nameDe}
                  </Link>
                ))}
                {species.length > 6 && (
                  <Link
                    to={`/tiere?klasse=${c.cls}`}
                    className="chip border-transparent text-slate-500 hover:text-brass-soft"
                  >
                    +{species.length - 6} mehr
                  </Link>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <section id="waffenliste" className="scroll-mt-20">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="label mb-0.5">Datenbank</div>
            <h2 className="text-xl font-semibold text-slate-100">Waffen nach Klasse</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {cls && (
              <button className="chip border-brass/40 text-brass-soft" onClick={() => setCls(null)}>
                Klasse {cls} ×
              </button>
            )}
            <span className="text-[10.5px] text-slate-500">{weapons.length} Waffen</span>
          </div>
        </div>

        <div className="card mb-3 flex flex-wrap items-center gap-2 p-2.5">
          <div className="relative min-w-[180px] flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Waffe oder Kaliber suchen …"
              className="input h-8 pl-9 text-[12px]"
              aria-label="Waffen durchsuchen"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {types.map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={cn(
                  "rounded-md border px-2 py-1 text-[10px] font-semibold transition",
                  type === t
                    ? "border-brass/40 bg-brass/10 text-brass-soft"
                    : "border-ridge/50 text-slate-500 hover:text-slate-300"
                )}
              >
                {t === "alle" ? "Alle" : t}
              </button>
            ))}
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-ridge/60 bg-black/25 text-[9px] uppercase tracking-widest text-slate-500">
                  <th className="px-3 py-2 font-semibold">Waffe</th>
                  <th className="px-2 py-2 font-semibold">Typ</th>
                  <th className="px-2 py-2 font-semibold">Kaliber / Munition</th>
                  <th className="px-2 py-2 font-semibold">Klassen</th>
                  <th className="px-2 py-2 font-semibold">Einsatz</th>
                </tr>
              </thead>
              <tbody>
                {weapons.map((w) => {
                  const tone = classTone(w.maxClass);
                  return (
                    <tr
                      key={w.id}
                      onClick={() => setSelected(w)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelected(w);
                        }
                      }}
                      tabIndex={0}
                      title={`${w.name} – Details öffnen`}
                      className="cursor-pointer border-b border-ridge/30 text-[11.5px] outline-none transition hover:bg-white/[0.03] focus-visible:bg-white/[0.04]"
                    >
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2.5">
                          <div className="h-10 w-20 shrink-0 overflow-hidden rounded-md border border-ridge/50 bg-gradient-to-br from-white/[0.11] to-white/[0.03]">
                            <WeaponImage weapon={w} className="h-full w-full px-0.5" />
                          </div>
                          <span className="font-semibold text-slate-100">{w.name}</span>
                        </div>
                      </td>
                      <td className="px-2 py-2 text-slate-400">{w.type}</td>
                      <td className="px-2 py-2 text-slate-400">{w.ammo}</td>
                      <td className="px-2 py-2">
                        <span
                          className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-bold tabular-nums"
                          style={{ color: tone.color, borderColor: tone.border, background: tone.bg }}
                        >
                          {w.minClass === w.maxClass ? w.minClass : `${w.minClass}–${w.maxClass}`}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-slate-500">{w.note}</td>
                    </tr>
                  );
                })}
                {weapons.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center text-[11px] text-slate-500">
                      Keine Waffe passt zu den Filtern.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="grid gap-3 lg:grid-cols-3">
        <div className="card border-moss/25 p-4">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-100">
            <ShieldCheck size={14} className="text-moss" /> Harvest-Check
          </div>
          <ul className="space-y-1.5 text-[11px] leading-relaxed text-slate-400">
            <li>• Richtige Munitionsklasse verwenden – sonst wird die Trophäe abgewertet.</li>
            <li>• Maximal zwei Schüsse auf dasselbe Tier.</li>
            <li>• Trophäenorgan (Kopf/Antler) nicht beschädigen.</li>
            <li>• Tödlicher Treffer auf Herz/Lunge anstreben.</li>
          </ul>
        </div>
        <div className="card p-4">
          <div className="mb-2 text-[11px] font-semibold text-slate-100">Klassen-Kurzreferenz</div>
          <div className="grid grid-cols-3 gap-1.5">
            {CLASS_GUIDES.map((c) => (
              <button
                key={c.cls}
                onClick={() => {
                  setCls(c.cls);
                  document.getElementById("waffenliste")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="rounded-lg border border-ridge/50 bg-black/20 px-2 py-1.5 text-left transition hover:border-ridge"
              >
                <ClassBadge cls={c.cls} size="sm" />
                <div className="mt-1 truncate text-[9.5px] text-slate-400">{c.title.split(" ")[0]}</div>
              </button>
            ))}
          </div>
        </div>
        <div className="card p-4">
          <div className="mb-2 text-[11px] font-semibold text-slate-100">Welche Klasse deckt deine Map ab?</div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Öffne ein Reservat – dort steht die Klassenabdeckung direkt im Header. Für einen Rundumblick:
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            {[3, 5, 7, 9].map((n) => {
              const info = CLASS_BY_NUMBER[n];
              return (
                <Link
                  key={n}
                  to={`/tiere?klasse=${n}`}
                  className="chip hover:border-brass/40 hover:text-brass-soft"
                  title={info?.targets}
                >
                  Klasse {n} <ArrowRight size={9} />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {selected && (
        <Modal
          open={!!selected}
          onClose={closeModal}
          wide
          eyebrow={`${selected.type} · ${selected.ammo}`}
          title={selected.name}
          footer={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                to={`/tiere?klasse=${selected.minClass}`}
                className="btn btn-ghost text-[11px] text-slate-400"
                onClick={closeModal}
              >
                Klasse {selected.minClass} im Tier-Lexikon <ArrowRight size={12} />
              </Link>
              <span className="text-[10px] text-slate-600">Waffenrender: Community-Wiki</span>
            </div>
          }
        >
          <div className="space-y-4">
            <div className="relative -mx-5 -mt-4 mb-4 h-44 overflow-hidden border-b border-ridge/60 bg-[radial-gradient(circle_at_50%_45%,rgba(111,174,131,0.18),transparent_62%)] sm:h-60">
              <WeaponImage
                weapon={selected}
                className="h-full w-full p-6 drop-shadow-[0_12px_28px_rgba(0,0,0,0.5)] sm:p-8"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-panel/70 via-transparent to-transparent" />
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <div className="rounded-xl border border-ridge/60 bg-black/20 p-3">
                <div className="label">Typ</div>
                <div className="mt-1 text-sm font-semibold text-slate-100">{selected.type}</div>
              </div>
              <div className="rounded-xl border border-ridge/60 bg-black/20 p-3">
                <div className="label">Munition</div>
                <div className="mt-1 text-[13px] font-semibold leading-snug text-slate-100">{selected.ammo}</div>
              </div>
              <div className="col-span-2 rounded-xl border border-ridge/60 bg-black/20 p-3 sm:col-span-1">
                <div className="label">Klassen</div>
                <div className="mt-1 flex items-center gap-1.5">
                  <ClassBadge cls={selected.minClass} />
                  {selected.minClass !== selected.maxClass && (
                    <>
                      <span className="text-slate-600">–</span>
                      <ClassBadge cls={selected.maxClass} />
                    </>
                  )}
                </div>
              </div>
            </div>

            <p className="text-[12.5px] leading-relaxed text-slate-300">{selected.note}</p>

            {suitable.length > 0 && (
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="label mb-0">Passende Tierarten</div>
                  <span className="text-[10px] tabular-nums text-slate-600">
                    {suitable.length} {suitable.length === 1 ? "Art" : "Arten"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {suitable.slice(0, 10).map((a) => (
                    <Link
                      key={a.id}
                      to={`/tiere?tier=${a.id}`}
                      className="chip hover:border-ridge hover:text-slate-200"
                      onClick={closeModal}
                    >
                      {a.nameDe}
                    </Link>
                  ))}
                  {suitable.length > 10 && (
                    <Link
                      to={`/tiere?klasse=${selected.maxClass}`}
                      className="chip border-transparent text-slate-500 hover:text-brass-soft"
                      onClick={closeModal}
                    >
                      +{suitable.length - 10} mehr
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
