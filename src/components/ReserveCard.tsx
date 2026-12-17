import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, MapPin, Star, Trophy } from "lucide-react";
import type { Reserve } from "../types";
import { useApp } from "../store/AppStore";
import { animalsOfReserve, classTone, cn, compactClasses, reserveClasses } from "../lib/helpers";
import { RESERVE_MAPS } from "../data/media";

/** Eigene Karte > gebündelte Wiki-Karte > public/maps/<id>.jpg */
export function mapSources(reserve: Reserve): string[] {
  const base = import.meta.env.BASE_URL;
  const bundled = RESERVE_MAPS[reserve.id]?.src;
  return [
    ...new Set(
      [
        reserve.mapFile ? `${base}maps/${reserve.mapFile}` : null,
        bundled ? `${base}${bundled}` : null,
        `${base}maps/${reserve.id}.jpg`,
      ].filter((src): src is string => !!src)
    ),
  ];
}

export function MapThumb({
  reserve,
  className,
  label = true,
}: {
  reserve: Reserve;
  className?: string;
  label?: boolean;
}) {
  const sources = mapSources(reserve);
  const [failedSrcs, setFailedSrcs] = useState<string[]>([]);
  const seed = reserve.id.split("").reduce((n, c) => n + c.charCodeAt(0), 0);
  const src = sources.find((s) => !failedSrcs.includes(s));
  const failed = !src;

  return (
    <div className={cn("relative overflow-hidden bg-[#0c1512]", className)}>
      {!failed ? (
        <img
          key={src}
          src={src}
          alt={`Karte ${reserve.name}`}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrcs((prev) => [...prev, src])}
          className="h-full w-full object-cover"
        />
      ) : (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(63,122,87,0.35),transparent_55%),radial-gradient(circle_at_75%_75%,rgba(217,173,98,0.14),transparent_50%),linear-gradient(160deg,#132019,#0a1210)]" />
          <svg viewBox="0 0 200 120" className="absolute inset-0 h-full w-full opacity-40" aria-hidden>
            {Array.from({ length: 5 }, (_, i) => (
              <path
                key={i}
                d={`M-10 ${18 + i * 20 + (seed % 7)} C ${40 + (seed % 10)} ${4 + i * 22}, ${90 - (seed % 12)} ${50 + i * 14}, ${170 + (seed % 20)} ${28 + i * 18}`}
                fill="none"
                stroke="#6fae83"
                strokeWidth="0.6"
              />
            ))}
            {Array.from({ length: 3 }, (_, i) => (
              <circle key={i} cx={60 + (seed % 80) + i * 22} cy={40 + ((seed * 3) % 40) + i * 10} r={14 + i * 7} fill="none" stroke="#6fae83" strokeWidth="0.4" />
            ))}
          </svg>
          {label && (
            <div className="absolute inset-0 flex items-end p-2.5">
              <span className="rounded bg-black/35 px-1.5 py-0.5 text-[9px] uppercase tracking-widest text-slate-300/80 backdrop-blur-sm">
                {reserve.region}
              </span>
            </div>
          )}
        </>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
    </div>
  );
}

export function ReserveCard({ reserve }: { reserve: Reserve }) {
  const { isFavorite, toggleFavorite, stats } = useApp();
  const classes = reserveClasses(reserve);
  const animals = animalsOfReserve(reserve);
  const greatOnes = animals.filter((a) => a.greatOne).length;
  const fav = isFavorite(reserve.id);
  void stats;

  return (
    <Link
      to={`/reservate/${reserve.id}`}
      className="card card-hover group flex flex-col overflow-hidden"
    >
      <div className="relative">
        <MapThumb reserve={reserve} className="h-32 sm:h-36" />
        <button
          onClick={(e) => {
            e.preventDefault();
            toggleFavorite(reserve.id);
          }}
          className={cn(
            "absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-md border backdrop-blur transition",
            fav
              ? "border-brass/50 bg-black/50 text-brass"
              : "border-white/10 bg-black/30 text-slate-300/70 hover:text-white"
          )}
          aria-label={fav ? "Reservat aus Favoriten entfernen" : "Reservat merken"}
        >
          <Star size={13} fill={fav ? "currentColor" : "none"} />
        </button>
        <div className="absolute left-2 top-2 flex gap-1">
          <span className="rounded bg-black/45 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-200 backdrop-blur">
            {reserve.kind === "base" ? "Basis" : "DLC"}
          </span>
          <span className="rounded bg-black/45 px-1.5 py-0.5 text-[9px] font-semibold tabular-nums text-slate-300 backdrop-blur">
            {reserve.release}
          </span>
        </div>
        {greatOnes > 0 && (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded bg-black/45 px-1.5 py-0.5 text-[9px] font-bold text-brass-soft backdrop-blur">
            <Trophy size={9} /> {greatOnes} GO
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-semibold text-slate-100 group-hover:text-white">{reserve.name}</h3>
            <div className="mt-0.5 flex items-center gap-1 text-[10.5px] text-slate-500">
              <MapPin size={9} />
              <span className="truncate">
                {reserve.region} · {reserve.country}
              </span>
            </div>
            {reserve.aliases?.length ? (
              <div className="mt-0.5 truncate text-[9.5px] text-slate-600">{reserve.aliases[0]}</div>
            ) : null}
          </div>
          <ArrowUpRight size={14} className="mt-1 shrink-0 text-slate-600 transition group-hover:text-brass" />
        </div>

        <p className="mt-2 line-clamp-2 text-[11.5px] leading-relaxed text-slate-400">{reserve.description}</p>

        <div className="mt-3 flex flex-wrap items-center gap-1">
          {classes.map((c) => {
            const tone = classTone(c);
            return (
              <span
                key={c}
                className="grid h-4 min-w-4 place-items-center rounded text-[9px] font-bold"
                style={{ color: tone.color, background: tone.bg }}
                title={`Klasse ${c}`}
              >
                {c}
              </span>
            );
          })}
          <span className="ml-auto text-[9.5px] tabular-nums text-slate-500">{reserve.animalIds.length} Arten</span>
        </div>
        <div className="mt-1.5 text-[9.5px] text-slate-600">Klassen {compactClasses(classes)}</div>
      </div>
    </Link>
  );
}
