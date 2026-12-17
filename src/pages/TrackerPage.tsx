import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  Download,
  FileUp,
  NotebookPen,
  Search,
  Star,
  Target,
  Trash2,
  Trophy,
  Upload,
} from "lucide-react";
import type { Animal } from "../types";
import { ANIMALS } from "../data/animals";
import { RESERVES } from "../data/reserves";
import { useApp } from "../store/AppStore";
import { cn, fmtWeight, greatOnesOfReserve } from "../lib/helpers";
import { AnimalDetail } from "../components/AnimalDetail";
import { AnimalPhoto } from "../components/AnimalPhoto";
import { ClassBadge, EmptyState, Stat } from "../components/ui";

type Mode = "all" | "silver" | "gold" | "diamonds" | "greatones" | "furs" | "notes";

const MODES: { id: Mode; label: string }[] = [
  { id: "all", label: "Alle Arten" },
  { id: "silver", label: "Silber" },
  { id: "gold", label: "Gold" },
  { id: "diamonds", label: "Diamanten" },
  { id: "greatones", label: "Great Ones" },
  { id: "furs", label: "Fellfarben" },
  { id: "notes", label: "Notizen" },
];

export function TrackerPage() {
  const { getProgress, updateProgress, toggleDiamondDone, toggleGreatOneDone, stats, time, exportData, importData } = useApp();
  const [mode, setMode] = useState<Mode>("all");
  const [query, setQuery] = useState("");
  const [reserve, setReserve] = useState("");
  const [onlyTracked, setOnlyTracked] = useState(false);
  const [selected, setSelected] = useState<Animal | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; message: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = ANIMALS.filter((a) => {
      const p = getProgress(a.id);
      if (reserve && !a.reserves.includes(reserve)) return false;
      if (q && !`${a.name} ${a.nameDe}`.toLowerCase().includes(q)) return false;
      if (onlyTracked && !(p.kills || p.silvers || p.golds || p.diamonds || p.greatOnes || p.notes || p.furs.length || p.silverDone || p.goldDone || p.diamondDone || p.greatOneDone)) {
        return false;
      }
      if (mode === "silver" && !(p.silverDone || p.silvers > 0)) return false;
      if (mode === "gold" && !(p.goldDone || p.golds > 0)) return false;
      if (mode === "diamonds" && !(p.diamondDone || p.diamonds > 0)) return false;
      if (mode === "greatones" && !(a.greatOne && (p.greatOneDone || p.greatOnes > 0))) return false;
      if (mode === "furs" && p.furs.length === 0) return false;
      if (mode === "notes" && !p.notes) return false;
      return true;
    });
    return list.sort((a, b) => {
      const pa = getProgress(a.id);
      const pb = getProgress(b.id);
      const ta = pa.kills + pa.silvers + pa.golds + pa.diamonds + pa.greatOnes + pa.furs.length + (pa.notes ? 1 : 0);
      const tb = pb.kills + pb.silvers + pb.golds + pb.diamonds + pb.greatOnes + pb.furs.length + (pb.notes ? 1 : 0);
      if (ta !== tb) return tb - ta;
      return a.ammoClass - b.ammoClass || a.nameDe.localeCompare(b.nameDe);
    });
  }, [mode, query, reserve, onlyTracked, getProgress]);

  const totalFursPossible = useMemo(() => ANIMALS.reduce((n, a) => n + a.furs.length, 0), []);
  const goSpecies = ANIMALS.filter((a) => a.greatOne).length;

  const download = () => {
    const blob = new Blob([exportData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `thehunter-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast({ ok: true, message: "Backup heruntergeladen." });
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const result = importData(text);
    setToast(result);
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label mb-1">Deine Trophäen</div>
          <h1 className="font-display text-3xl text-slate-50">Trophäen-Tracker</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            Silber-, Gold- und Diamant-Checkliste, Great Ones, Fellfarben und persönliche Notizen – automatisch in
            deinem Browser gespeichert. Kein Konto, kein Server.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button className="btn" onClick={download}>
            <Download size={14} /> Backup
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> Import
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </div>
      </header>

      {toast && (
        <div
          className={cn(
            "flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px]",
            toast.ok ? "border-moss/40 bg-moss/10 text-moss" : "border-rose-500/40 bg-rose-500/10 text-rose-300"
          )}
        >
          <FileUp size={13} />
          {toast.message}
          <button className="ml-auto text-slate-500 hover:text-slate-300" onClick={() => setToast(null)}>
            ×
          </button>
        </div>
      )}

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <Stat value={stats.silvers} label="Silber" hint="erfasste Abschüsse" />
        <Stat value={stats.golds} label="Gold" hint="erfasste Abschüsse" accent={stats.golds > 0} />
        <Stat value={stats.diamonds} label="Diamanten" hint="erfasste Abschüsse" accent />
        <Stat value={`${stats.silverSpecies}/${ANIMALS.length}`} label="Silber-Arten" hint="Checkliste" />
        <Stat value={`${stats.goldSpecies}/${ANIMALS.length}`} label="Gold-Arten" hint="Checkliste" />
        <Stat value={`${stats.diamondSpecies}/${ANIMALS.length}`} label="Diamant-Arten" hint="Checkliste" />
        <Stat value={`${stats.greatOneSpecies}/${goSpecies}`} label="Great Ones" hint="Arten abgehakt" accent={stats.greatOneSpecies > 0} />
        <Stat value={stats.kills} label="Kills" hint="alle Arten" />
        <Stat value={`${stats.furs}/${totalFursPossible}`} label="Fellfarben" hint="gesammelt" />
        <Stat value={stats.tracked} label="Arten erfasst" hint="mit Einträgen" />
      </section>

      <div className="card space-y-2.5 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={cn(
                "rounded-md border px-2.5 py-1.5 text-[11px] font-semibold transition",
                mode === m.id
                  ? "border-brass/40 bg-brass/10 text-brass-soft"
                  : "border-ridge/50 text-slate-500 hover:text-slate-300"
              )}
            >
              {m.label}
            </button>
          ))}
          <span className="ml-auto text-[10.5px] text-slate-500">{rows.length} Arten</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Art suchen …"
              className="input h-8 pl-9 text-[12px]"
              aria-label="Tracker durchsuchen"
            />
          </div>

          <select
            value={reserve}
            onChange={(e) => setReserve(e.target.value)}
            className="input h-8 w-auto min-w-[150px] py-0 text-[11.5px]"
            aria-label="Reservat filtern"
          >
            <option value="">Alle Reservate</option>
            {RESERVES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => setOnlyTracked((v) => !v)}
            className={cn("btn btn-sm text-[10px]", onlyTracked && "border-brass/40 text-brass")}
          >
            <Star size={11} /> Nur erfasste
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title={mode === "all" ? "Noch keine Einträge" : "Keine Treffer in dieser Ansicht"}
          hint={
            mode === "silver"
              ? "Hake bei einem Tier die Silber-Checkbox ab oder trage einen Silber-Zähler ein."
              : mode === "gold"
                ? "Hake bei einem Tier die Gold-Checkbox ab oder trage einen Gold-Zähler ein."
                : mode === "diamonds"
                  ? "Hake bei einem Tier die Diamant-Checkbox ab oder trage einen Diamanten-Zähler ein."
                  : "Öffne ein Tier und starte mit Kills, Fellfarben oder einer Notiz."
          }
          icon="◆"
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] border-collapse text-left">
              <thead>
                <tr className="border-b border-ridge/60 bg-black/25 text-[9px] uppercase tracking-widest text-slate-500">
                  <th className="w-24 px-2 py-2 text-center font-semibold" title="Silber, Gold und Diamant pro Art abhaken">
                    Medaillen
                  </th>
                  <th className="px-2 py-2 font-semibold">Tier</th>
                  <th className="px-2 py-2 font-semibold">Reservate</th>
                  <th className="px-2 py-2 text-center font-semibold">Kills</th>
                  <th className="px-2 py-2 text-center font-semibold">Silber</th>
                  <th className="px-2 py-2 text-center font-semibold">Gold</th>
                  <th className="px-2 py-2 text-center font-semibold">Diamanten</th>
                  <th className="px-2 py-2 text-center font-semibold">Great Ones</th>
                  <th className="px-2 py-2 font-semibold">Felle</th>
                  <th className="px-2 py-2 text-center font-semibold">Notiz</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => {
                  const p = getProgress(a.id);
                  return (
                    <tr key={a.id} className="border-b border-ridge/25 text-[11.5px] transition hover:bg-white/[0.03]">
                      <td className="px-2 py-2">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => updateProgress(a.id, { silverDone: !p.silverDone })}
                            className={cn(
                              "grid h-5 w-5 place-items-center rounded border text-[8px] font-black transition",
                              p.silverDone
                                ? "border-slate-300/70 bg-slate-300/20 text-slate-100"
                                : "border-ridge/70 text-transparent hover:border-slate-300/50"
                            )}
                            aria-label={`${a.nameDe}: Silber ${p.silverDone ? "abwählen" : "abhaken"}`}
                            title="Silber"
                          >
                            <Check size={11} strokeWidth={3} />
                          </button>
                          <button
                            onClick={() => updateProgress(a.id, { goldDone: !p.goldDone })}
                            className={cn(
                              "grid h-5 w-5 place-items-center rounded border text-[8px] font-black transition",
                              p.goldDone
                                ? "border-amber-300/70 bg-amber-300/20 text-amber-200"
                                : "border-ridge/70 text-transparent hover:border-amber-300/50"
                            )}
                            aria-label={`${a.nameDe}: Gold ${p.goldDone ? "abwählen" : "abhaken"}`}
                            title="Gold"
                          >
                            <Check size={11} strokeWidth={3} />
                          </button>
                          <button
                            onClick={() => toggleDiamondDone(a.id)}
                            className={cn(
                              "grid h-5 w-5 place-items-center rounded border transition",
                              p.diamondDone
                                ? "border-brass/60 bg-brass/20 text-brass"
                                : "border-ridge/70 text-transparent hover:border-brass/40"
                            )}
                            aria-label={`${a.nameDe}: Diamant ${p.diamondDone ? "abwählen" : "abhaken"}`}
                            title="Diamant"
                          >
                            <Check size={11} strokeWidth={3} />
                          </button>
                        </div>
                      </td>
                      <td className="px-2 py-2">
                        <button className="flex items-center gap-2 text-left" onClick={() => setSelected(a)}>
                          <div className="h-8 w-8 shrink-0 overflow-hidden rounded-md border border-ridge/50 bg-black/30">
                            <AnimalPhoto animal={a} className="h-full w-full" />
                          </div>
                          <ClassBadge cls={a.ammoClass} size="sm" />
                          <span className="min-w-0">
                            <span className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-100">{a.nameDe}</span>
                              {a.greatOne && (
                                <span className="rounded bg-brass/15 px-1 text-[7.5px] font-bold uppercase text-brass-soft">
                                  GO
                                </span>
                              )}
                            </span>
                            <span className="block truncate text-[9.5px] text-slate-500">
                              {a.name} · {fmtWeight(a.maxWeight)} max.
                            </span>
                          </span>
                        </button>
                      </td>
                      <td className="max-w-[150px] px-2 py-2">
                        <span className="block truncate text-[10px] text-slate-500">
                          {a.reserves.map((r) => RESERVES.find((x) => x.id === r)?.name).filter(Boolean).join(", ")}
                        </span>
                      </td>
                      <td className="px-2 py-2">
                        <InlineCounter value={p.kills} onChange={(v) => updateProgress(a.id, { kills: v })} />
                      </td>
                      <td className="px-2 py-2">
                        <InlineCounter value={p.silvers} tone="silver" onChange={(v) => updateProgress(a.id, { silvers: v })} />
                      </td>
                      <td className="px-2 py-2">
                        <InlineCounter value={p.golds} tone="gold" onChange={(v) => updateProgress(a.id, { golds: v })} />
                      </td>
                      <td className="px-2 py-2">
                        <InlineCounter
                          value={p.diamonds}
                          tone="diamond"
                          onChange={(v) => updateProgress(a.id, { diamonds: v })}
                        />
                      </td>
                      <td className="px-2 py-2 text-center">
                        {a.greatOne ? (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => toggleGreatOneDone(a.id)}
                              className={cn(
                                "grid h-5 w-5 place-items-center rounded border transition",
                                p.greatOneDone
                                  ? "border-fuchsia-400/60 bg-fuchsia-400/20 text-fuchsia-200"
                                  : "border-ridge/70 text-transparent hover:border-fuchsia-400/40"
                              )}
                              aria-label={`${a.nameDe}: Great One ${p.greatOneDone ? "abwählen" : "abhaken"}`}
                            >
                              <Check size={12} strokeWidth={3} />
                            </button>
                            <InlineCounter value={p.greatOnes} onChange={(v) => updateProgress(a.id, { greatOnes: v })} />
                          </div>
                        ) : (
                          <span className="text-[9px] text-slate-700">–</span>
                        )}
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] tabular-nums text-slate-400">
                            {p.furs.length}/{a.furs.length}
                          </span>
                          <div className="h-1 w-14 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-moss to-brass"
                              style={{ width: `${a.furs.length ? (p.furs.length / a.furs.length) * 100 : 0}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-2 text-center">
                        <button
                          onClick={() => setSelected(a)}
                          className={cn("rounded p-1", p.notes ? "text-moss" : "text-slate-600 hover:text-slate-400")}
                          aria-label={`Notiz zu ${a.nameDe}`}
                          title={p.notes || "Notiz hinzufügen"}
                        >
                          <NotebookPen size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ridge/50 px-3 py-2 text-[10px] text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Target size={10} /> Silber-/Gold-/Diamant-Häkchen = persönlich abgehakt · Zähler = tatsächliche Abschüsse
            </span>
            <span className="inline-flex items-center gap-1">
              <Trash2 size={10} /> Daten bleiben lokal – regelmäßig Backup ziehen.
            </span>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="card p-4">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-100">
            <Trophy size={14} className="text-brass" /> Nächste Ziele
          </div>
          <div className="space-y-1.5">
            {ANIMALS.filter((a) => a.greatOne && !getProgress(a.id).greatOneDone)
              .slice(0, 4)
              .map((a) => (
                <button key={a.id} onClick={() => setSelected(a)} className="flex w-full items-center gap-2 text-left">
                  <span className="text-[9px] text-slate-600">◆</span>
                  <span className="text-[11px] text-slate-300">{a.nameDe}</span>
                  <span className="ml-auto text-[9px] text-slate-600">
                    {greatOnesOfReserve(a.reserves[0]).length} GO im Revier
                  </span>
                </button>
              ))}
          </div>
        </div>
        <div className="card p-4">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-100">
            <Link to="/reservate" className="inline-flex items-center gap-1 hover:text-brass-soft">
              Reservate öffnen
            </Link>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Im Reservat siehst du live, welche Arten gerade trinken, fressen oder ruhen – und kannst deine Kills direkt
            an der Tierkarte zählen.
          </p>
        </div>
      </div>

      <AnimalDetail animal={selected} time={time} onClose={() => setSelected(null)} />
    </div>
  );
}

function InlineCounter({
  value,
  onChange,
  tone,
}: {
  value: number;
  onChange: (v: number) => void;
  tone?: "silver" | "gold" | "diamond";
}) {
  return (
    <div className="flex items-center justify-center gap-1">
      <button
        className="grid h-4 w-4 place-items-center rounded border border-ridge/60 text-[10px] text-slate-500 hover:text-slate-200"
        onClick={() => onChange(Math.max(0, value - 1))}
        aria-label="verringern"
      >
        −
      </button>
      <span
        className={cn(
          "w-6 text-center text-[11px] font-semibold tabular-nums",
          tone === "silver" && value > 0 ? "text-slate-100" : tone === "gold" && value > 0 ? "text-amber-300" : tone === "diamond" && value > 0 ? "text-brass" : "text-slate-300"
        )}
      >
        {value}
      </span>
      <button
        className="grid h-4 w-4 place-items-center rounded border border-ridge/60 text-[10px] text-slate-500 hover:text-slate-200"
        onClick={() => onChange(value + 1)}
        aria-label="erhöhen"
      >
        +
      </button>
    </div>
  );
}
