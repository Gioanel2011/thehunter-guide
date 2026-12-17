import { Pause, Play, Sunrise, Sun, Moon, CloudSun } from "lucide-react";
import type { Animal } from "../types";
import { useApp } from "../store/AppStore";
import { QUICK_TIMES, dayPhase, minutesToTime, timeToPercent, windowsFor, windowContains } from "../lib/time";
import { cn } from "../lib/helpers";

function PhaseIcon({ minute }: { minute: number }) {
  if (minute < 5 * 60 || minute >= 21 * 60) return <Moon size={14} />;
  if (minute < 8 * 60) return <Sunrise size={14} />;
  if (minute < 17 * 60) return <Sun size={14} />;
  return <CloudSun size={14} />;
}

export function TimeSlider({
  value,
  onChange,
  animals = [],
  reserveId,
  compact = false,
}: {
  value: number;
  onChange: (minute: number) => void;
  animals?: Animal[];
  reserveId?: string;
  compact?: boolean;
}) {
  const { settings, updateSettings } = useApp();
  const step = settings.timeStep || 15;

  const activeDrink = animals.filter((a) => windowsFor(a, reserveId).some((z) => z.type === "drink" && windowContains(z, value))).length;
  const activeFeed = animals.filter((a) => windowsFor(a, reserveId).some((z) => z.type === "feed" && windowContains(z, value))).length;
  const activeRest = animals.filter((a) => windowsFor(a, reserveId).some((z) => z.type === "rest" && windowContains(z, value))).length;

  return (
    <div className={cn("card overflow-hidden", compact ? "p-3" : "p-4 sm:p-5")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl border border-brass/25 bg-gradient-to-br from-brass/15 to-transparent text-brass-soft">
            <PhaseIcon minute={value} />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl leading-none tabular-nums text-slate-50">{minutesToTime(value)}</span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{dayPhase(value)}</span>
            </div>
            <div className="mt-1 text-[10px] text-slate-500">
              In-Game-Uhrzeit · {settings.timeStep}-Minuten-Schritte
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 text-[10px] sm:flex">
            <span className="chip border-drink/30 bg-drink/10 text-drink">{activeDrink} trinken</span>
            <span className="chip border-feed/30 bg-feed/10 text-feed">{activeFeed} fressen</span>
            <span className="chip border-rest/30 bg-rest/10 text-rest">{activeRest} ruhen</span>
          </div>
          <button
            className={cn("btn", settings.timeLapse && "btn-primary")}
            onClick={() => updateSettings({ timeLapse: !settings.timeLapse })}
            title="Zeitraffer starten (1 Sekunde ≈ 20 Spielminuten)"
          >
            {settings.timeLapse ? <Pause size={13} /> : <Play size={13} />}
            {settings.timeLapse ? "Stop" : "Zeitraffer"}
          </button>
        </div>
      </div>

      {/* time bar */}
      <div className={cn("relative", compact ? "mt-3" : "mt-5")}>
        <div className="relative h-11 overflow-hidden rounded-xl border border-ridge/70 shadow-inner">
          <div className="absolute inset-0" style={{ background: "linear-gradient(90deg,#0a1526 0%,#0c1a2b 18%,#2a2b3f 28%,#6b4a45 34%,#5d7a86 44%,#4d7885 55%,#5d7a86 66%,#7a5142 74%,#33283b 82%,#0b1626 100%)" }} />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),transparent_40%,rgba(0,0,0,0.35))]" />
          {/* hour ticks */}
          {Array.from({ length: 13 }, (_, i) => i * 2).map((h) => (
            <div
              key={h}
              className="absolute inset-y-0 w-px bg-white/15"
              style={{ left: `${(h / 24) * 100}%` }}
            >
              <span className="absolute bottom-0.5 left-1 text-[8px] font-medium tabular-nums text-white/55">
                {String(h).padStart(2, "0")}
              </span>
            </div>
          ))}
          {/* active thumb line */}
          <div className="absolute inset-y-0 w-0.5 bg-brass shadow-[0_0_12px_2px_rgba(217,173,98,0.55)]" style={{ left: `${timeToPercent(value)}%` }} />
          <input
            type="range"
            min={0}
            max={1439}
            step={step}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent opacity-0"
            aria-label="In-Game-Uhrzeit"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {QUICK_TIMES.map((q) => {
            const minutes = parseInt(q.time.slice(0, 2), 10) * 60 + parseInt(q.time.slice(3), 10);
            const isActive = Math.abs(minutes - value) < step;
            return (
              <button
                key={q.time}
                onClick={() => onChange(minutes)}
                className={cn(
                  "rounded-md border px-2 py-1 text-[10.5px] font-semibold transition",
                  isActive
                    ? "border-brass/45 bg-brass/12 text-brass-soft"
                    : "border-ridge/60 bg-white/[0.02] text-slate-400 hover:border-ridge hover:text-slate-200"
                )}
              >
                {q.label}
                <span className="ml-1.5 tabular-nums opacity-60">{q.time}</span>
              </button>
            );
          })}
          <div className="ml-auto hidden items-center gap-1.5 sm:flex">
            {[5, 15, 30, 60].map((s) => (
              <button
                key={s}
                onClick={() => updateSettings({ timeStep: s })}
                className={cn(
                  "rounded border px-1.5 py-0.5 text-[9px] font-bold tabular-nums",
                  step === s ? "border-brass/40 text-brass-soft" : "border-ridge/50 text-slate-500 hover:text-slate-300"
                )}
                title={`Schrittweite ${s} Minuten`}
              >
                {s}′
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
