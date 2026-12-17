import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import type { ActivityType, Animal, FurVariant, MedalRank } from "../types";
import { ACTIVITY_META } from "../lib/time";
import { RARITY_META, classTone, cn, fmtScore, fmtWeight } from "../lib/helpers";

/* ---------------- Class badge ---------------- */

export function ClassBadge({ cls, size = "md" }: { cls: number; size?: "sm" | "md" | "lg" }) {
  const tone = classTone(cls);
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-md border font-bold tabular-nums",
        size === "sm" && "h-5 min-w-5 px-1 text-[10px]",
        size === "md" && "h-6 min-w-6 px-1.5 text-[11px]",
        size === "lg" && "h-9 min-w-9 px-2 text-sm"
      )}
      style={{ color: tone.color, background: tone.bg, borderColor: tone.border }}
      title={`Munitionsklasse ${cls}`}
    >
      {cls}
    </span>
  );
}

/* ---------------- Activity ---------------- */

export function ActivityPill({ type, active = false }: { type: ActivityType; active?: boolean }) {
  const meta = ACTIVITY_META[type];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
        active ? cn(meta.bg, meta.border, meta.text) : "border-ridge/60 bg-white/[0.02] text-slate-500"
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", active ? meta.dot : "bg-slate-600")} />
      {meta.label}
    </span>
  );
}

export function ActivityDot({ type }: { type: ActivityType }) {
  const meta = ACTIVITY_META[type];
  return <span className={cn("inline-block h-2 w-2 rounded-full", meta.dot)} title={meta.label} />;
}

/* ---------------- Fur ---------------- */

export function FurChip({
  fur,
  collected,
  onClick,
  compact = false,
}: {
  fur: FurVariant;
  collected?: boolean;
  onClick?: () => void;
  compact?: boolean;
}) {
  const meta = RARITY_META[fur.rarity];
  const Tag = onClick ? "button" : "span";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      title={`${meta.label}${fur.chance ? ` · ca. ${fur.chance} %` : ""}${collected ? " · gesammelt" : ""}`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium transition",
        onClick && "cursor-pointer hover:brightness-125",
        collected ? "opacity-100" : "opacity-90"
      )}
      style={{
        borderColor: `color-mix(in srgb, ${meta.color} ${collected ? 60 : 22}%, transparent)`,
        background: `color-mix(in srgb, ${meta.color} ${collected ? 22 : 7}%, transparent)`,
        color: collected ? "#fff" : "#cbd4ce",
      }}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: meta.color }} />
      <span className="truncate">{fur.name}</span>
      {collected && <span className="text-[9px] opacity-80">✓</span>}
      {!compact && fur.chance !== undefined && (
        <span className="text-[9px] tabular-nums opacity-55">{fur.chance < 1 ? fur.chance.toFixed(2) : fur.chance.toFixed(1)}%</span>
      )}
    </Tag>
  );
}

export function RarityLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {(["common", "uncommon", "rare", "veryRare"] as const).map((r) => (
        <span key={r} className="inline-flex items-center gap-1.5 text-[10px] text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: RARITY_META[r].color }} />
          {RARITY_META[r].label}
        </span>
      ))}
    </div>
  );
}

/* ---------------- Medals ---------------- */

export function MedalBar({ animal, compact = false }: { animal: Animal; compact?: boolean }) {
  const medals: { rank: MedalRank; label: string; value?: number }[] = [
    { rank: "silver", label: "Silber", value: animal.scores.silver },
    { rank: "gold", label: "Gold", value: animal.scores.gold },
    { rank: "diamond", label: "Diamant", value: animal.scores.diamond },
  ];
  return (
    <div className={cn("grid gap-1", compact ? "grid-cols-3" : "grid-cols-3")}>
      {medals.map(({ rank, label, value }) => (
        <div
          key={rank}
          className={cn(
            "relative overflow-hidden rounded-lg border px-2 py-1.5",
            rank === "diamond"
              ? "border-brass/45 bg-gradient-to-b from-brass/18 to-brass/5"
              : "border-ridge/70 bg-white/[0.02]"
          )}
        >
          <div
            className={cn(
              "text-[9px] font-bold uppercase tracking-[0.12em]",
              rank === "silver" && "text-slate-400",
              rank === "gold" && "text-amber-300/80",
              rank === "diamond" && "text-brass-soft"
            )}
          >
            {label}
          </div>
          <div
            className={cn(
              "font-display tabular-nums leading-tight",
              rank === "diamond" ? "text-brass-soft" : "text-slate-200",
              compact ? "text-[15px]" : "text-base"
            )}
          >
            {fmtScore(value)}
          </div>
          {rank === "diamond" && <span className="absolute -right-2 -top-2 text-2xl opacity-10">◆</span>}
        </div>
      ))}
    </div>
  );
}

/* ---------------- Layout helpers ---------------- */

export function SectionTitle({
  eyebrow,
  title,
  action,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <div className="label mb-1">{eyebrow}</div>}
        <h2 className="text-xl font-semibold text-slate-100 sm:text-2xl">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-400">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stat({
  value,
  label,
  hint,
  accent = false,
}: {
  value: ReactNode;
  label: string;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div className="card px-4 py-3">
      <div className={cn("font-display text-2xl leading-none", accent ? "text-brass-soft" : "text-slate-100")}>{value}</div>
      <div className="mt-1.5 text-[11px] font-semibold text-slate-300">{label}</div>
      {hint && <div className="mt-0.5 text-[10px] text-slate-500">{hint}</div>}
    </div>
  );
}

export function EmptyState({ title, hint, icon }: { title: string; hint?: string; icon?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <div className="text-3xl opacity-40">{icon ?? "⌖"}</div>
      <div className="font-display text-lg text-slate-200">{title}</div>
      {hint && <p className="max-w-sm text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

/* ---------------- Modal ---------------- */

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  children,
  wide = false,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  eyebrow?: string;
  children: ReactNode;
  wide?: boolean;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "animate-pop relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-ridge/80 bg-panel shadow-2xl sm:rounded-2xl",
          wide ? "sm:max-w-4xl" : "sm:max-w-2xl"
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-ridge/60 px-5 py-4">
          <div>
            {eyebrow && <div className="label mb-1">{eyebrow}</div>}
            <div className="font-display text-lg text-slate-100 sm:text-xl">{title}</div>
          </div>
          <button className="btn btn-ghost -mr-2 -mt-1 p-2" onClick={onClose} aria-label="Schließen">
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="border-t border-ridge/60 bg-black/20 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------------- Counter ---------------- */

export function Counter({
  value,
  onChange,
  label,
  tone = "default",
}: {
  value: number;
  onChange: (next: number) => void;
  label: string;
  tone?: "default" | "silver" | "gold" | "diamond" | "great";
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-ridge/60 bg-black/20 px-2 py-1.5">
      <span
        className={cn(
          "text-[10px] font-bold uppercase tracking-wide",
          tone === "silver" && "text-slate-200",
          tone === "gold" && "text-amber-300",
          tone === "diamond" && "text-brass",
          tone === "great" && "text-fuchsia-300",
          tone === "default" && "text-slate-400"
        )}
      >
        {label}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="grid h-5 w-5 place-items-center rounded border border-ridge/70 text-xs text-slate-300 hover:bg-white/5"
          onClick={() => onChange(Math.max(0, value - 1))}
          aria-label={`${label} verringern`}
        >
          −
        </button>
        <input
          type="number"
          min={0}
          value={value}
          onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
          className="w-9 appearance-none bg-transparent text-center text-sm font-semibold tabular-nums text-slate-100 outline-none [&::-webkit-inner-spin-button]:appearance-none"
          aria-label={label}
        />
        <button
          type="button"
          className="grid h-5 w-5 place-items-center rounded border border-ridge/70 text-xs text-slate-300 hover:bg-white/5"
          onClick={() => onChange(value + 1)}
          aria-label={`${label} erhöhen`}
        >
          +
        </button>
      </div>
    </div>
  );
}

export function WeightLabel({ animal, unit }: { animal: Animal; unit: "kg" | "lb" }) {
  return (
    <span className="tabular-nums text-slate-300">
      {fmtWeight(animal.maxWeight, unit)}
      {animal.greatOne && animal.greatOneWeight ? (
        <span className="text-slate-500"> · GO {fmtWeight(animal.greatOneWeight, unit)}</span>
      ) : null}
    </span>
  );
}
