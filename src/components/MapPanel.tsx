import { useRef, useState, type MouseEvent } from "react";
import { Check, MapPin, Tent, Trash2, Trees, X } from "lucide-react";
import type { PinKind, Reserve } from "../types";
import { useApp } from "../store/AppStore";
import { cn } from "../lib/helpers";
import { RESERVE_MAPS } from "../data/media";
import { MapThumb, mapSources } from "./ReserveCard";

const PIN_META: Record<PinKind, { label: string; color: string; icon: typeof MapPin }> = {
  tent: { label: "Zelt", color: "#d9ad62", icon: Tent },
  stand: { label: "Hochstand", color: "#7fb7d9", icon: Trees },
  hotspot: { label: "Hotspot", color: "#6fae83", icon: MapPin },
  custom: { label: "Eigener Pin", color: "#e489d8", icon: MapPin },
};

export function MapPanel({ reserve }: { reserve: Reserve }) {
  const { pins, addPin, removePin, updatePin, clearPins } = useApp();
  const [mode, setMode] = useState<PinKind | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [failedSrcs, setFailedSrcs] = useState<string[]>([]);
  const areaRef = useRef<HTMLDivElement>(null);
  const list = pins[reserve.id] ?? [];
  const map = RESERVE_MAPS[reserve.id];
  const sources = mapSources(reserve);
  const src = sources.find((s) => !failedSrcs.includes(s));

  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!mode || !areaRef.current) return;
    const rect = areaRef.current.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    const id = `pin-${Date.now()}`;
    addPin(reserve.id, {
      id,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      label: `${PIN_META[mode].label} ${list.filter((p) => p.kind === mode).length + 1}`,
      kind: mode,
    });
    setMode(null);
  };

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ridge/60 px-4 py-3">
        <div>
          <div className="label mb-0.5">Deine Karte</div>
          <h2 className="text-sm font-semibold text-slate-100">Map-Pins & Hotspots</h2>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(PIN_META) as PinKind[]).map((kind) => {
            const meta = PIN_META[kind];
            const Icon = meta.icon;
            const active = mode === kind;
            return (
              <button
                key={kind}
                onClick={() => setMode(active ? null : kind)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold transition",
                  active
                    ? "border-white/30 bg-white/10 text-white"
                    : "border-ridge/60 text-slate-400 hover:border-ridge hover:text-slate-200"
                )}
                style={active ? { borderColor: `${meta.color}88`, color: meta.color } : undefined}
                title={`${meta.label}-Pin setzen`}
              >
                <Icon size={11} /> {meta.label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        ref={areaRef}
        onClick={handleClick}
        style={
          map
            ? {
                aspectRatio: `${map.width} / ${map.height}`,
                maxWidth: `calc(72vh * ${map.width / map.height})`,
              }
            : { maxWidth: "calc(72vh * 1.7778)" }
        }
        className={cn(
          "relative mx-auto w-full select-none overflow-hidden bg-[#0b1210]",
          !map && "aspect-[16/9]",
          mode && "cursor-crosshair"
        )}
      >
        {src ? (
          <img
            key={src}
            src={src}
            alt={`Karte von ${reserve.name}`}
            onError={() => setFailedSrcs((prev) => [...prev, src])}
            className="h-full w-full object-contain"
            draggable={false}
          />
        ) : (
          <MapThumb reserve={reserve} className="h-full w-full" label={false} />
        )}

        {mode && (
          <div className="pointer-events-none absolute inset-0 z-10 bg-black/20">
            <div className="absolute left-1/2 top-2 -translate-x-1/2 rounded-md bg-black/70 px-2 py-1 text-[10px] text-slate-200">
              Klicke auf die Karte, um „{PIN_META[mode].label}“ zu platzieren
            </div>
          </div>
        )}

        {list.map((pin) => {
          const meta = PIN_META[pin.kind];
          return (
            <div
              key={pin.id}
              className="absolute z-20 -translate-x-1/2 -translate-y-full"
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setEditing(editing === pin.id ? null : pin.id)}
                className="group flex flex-col items-center"
                title={pin.label}
              >
                <span
                  className="rounded-md border px-1.5 py-0.5 text-[9px] font-bold shadow-lg backdrop-blur"
                  style={{ borderColor: `${meta.color}88`, background: `${meta.color}22`, color: meta.color }}
                >
                  {pin.label}
                </span>
                <span
                  className="mt-0.5 grid h-4 w-4 place-items-center rounded-full border shadow"
                  style={{ borderColor: meta.color, background: `${meta.color}44` }}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
                </span>
              </button>

              {editing === pin.id && (
                <div className="absolute left-1/2 top-full z-30 mt-1 w-48 -translate-x-1/2 rounded-lg border border-ridge bg-panel p-2 shadow-xl">
                  <input
                    autoFocus
                    value={pin.label}
                    onChange={(e) => updatePin(reserve.id, pin.id, { label: e.target.value })}
                    className="input h-7 py-0 text-[11px]"
                    onClick={(e) => e.stopPropagation()}
                  />
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-[9px] text-slate-500">
                      {pin.x.toFixed(0)}% / {pin.y.toFixed(0)}%
                    </span>
                    <div className="flex gap-1">
                      <button className="btn btn-sm" onClick={() => setEditing(null)} aria-label="Fertig">
                        <Check size={11} />
                      </button>
                      <button
                        className="btn btn-sm text-rose-300"
                        onClick={() => {
                          removePin(reserve.id, pin.id);
                          setEditing(null);
                        }}
                        aria-label="Pin löschen"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-ridge/60 px-4 py-2.5">
        {list.length ? (
          <div className="flex flex-wrap gap-1">
            {list.map((p) => (
              <span key={p.id} className="chip gap-1">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: PIN_META[p.kind].color }} />
                {p.label}
                <button
                  className="ml-0.5 text-slate-500 hover:text-rose-300"
                  onClick={() => removePin(reserve.id, p.id)}
                  aria-label={`${p.label} löschen`}
                >
                  <X size={9} />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-[10.5px] text-slate-500">
            Noch keine Pins. Wähle einen Pin-Typ und klicke auf die Karte.
          </p>
        )}
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-[9.5px] text-slate-600 sm:inline">
            Eigenes Bild: public/maps/{reserve.id}.jpg
          </span>
          {list.length > 0 && (
            <button className="btn btn-ghost btn-sm text-slate-500 hover:text-rose-300" onClick={() => clearPins(reserve.id)}>
              <Trash2 size={11} /> Alle löschen
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
