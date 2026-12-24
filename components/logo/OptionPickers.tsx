import { memo } from "react";
import { Check } from "lucide-react";
import type { Option, PaletteOption } from "@/lib/logo-options";

type BaseProps = {
  label: string;
  hint?: string;
  className?: string;
};

const activeCard =
  "border-primary bg-primary/10 shadow-[0_0_0_1px_var(--color-primary)_inset,0_8px_24px_-12px_var(--color-primary)] text-foreground scale-[1.01]";
const idleCard =
  "border-border/70 bg-card/40 hover:border-primary/50 hover:bg-primary/5 hover:-translate-y-0.5 hover:shadow-soft";

/** Grid of selectable option cards (multi-select). */
export const OptionCardGrid = memo(function OptionCardGrid({
  label,
  hint,
  options,
  selected,
  onToggle,
}: BaseProps & {
  options: Option[];
  selected: string[];
  onToggle: (id: string) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <div className="flex items-center justify-between">
        <legend className="text-sm font-medium">{label}</legend>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {options.map((o) => {
          const active = selected.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              role="switch"
              aria-checked={active}
              onClick={() => onToggle(o.id)}
              className={[
                "relative text-left rounded-xl border p-3 min-h-[68px] transition-all duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                "active:scale-[0.98] touch-manipulation",
                active ? activeCard : idleCard,
              ].join(" ")}

            >
              {active && (
                <span
                  aria-hidden
                  className="absolute top-2 right-2 grid h-4 w-4 place-items-center rounded-full bg-brand-gradient text-primary-foreground animate-pop-in"
                >
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
              )}
              <div className="text-sm font-medium">{o.label}</div>
              {o.desc && <div className="text-xs text-muted-foreground mt-0.5">{o.desc}</div>}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
});

/** Multi-select palette swatches. */
export const PaletteGrid = memo(function PaletteGrid({
  label,
  hint,
  options,
  selected,
  onToggle,
}: BaseProps & {
  options: PaletteOption[];
  selected: string[];
  onToggle: (id: string) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <div className="flex items-center justify-between">
        <legend className="text-sm font-medium">{label}</legend>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {options.map((p) => {
          const active = selected.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              role="switch"
              aria-checked={active}
              onClick={() => onToggle(p.id)}
              className={[
                "relative flex items-center gap-3 rounded-xl border p-3 min-h-[56px] transition-all duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                "active:scale-[0.98] touch-manipulation",
                active ? activeCard : idleCard,
              ].join(" ")}

            >
              <div className="flex -space-x-1.5 shrink-0" aria-hidden>
                {p.colors.map((c) => (
                  <span
                    key={c}
                    className="w-5 h-5 rounded-full border-2 border-background shadow-sm"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <span className="text-sm font-medium truncate">{p.label}</span>
              {active && (
                <span
                  aria-hidden
                  className="ml-auto grid h-4 w-4 place-items-center rounded-full bg-brand-gradient text-primary-foreground animate-pop-in"
                >
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
});

/** Compact pill-style single-select. */
export const ChipSelect = memo(function ChipSelect({
  label,
  options,
  value,
  onChange,
}: BaseProps & {
  options: Option[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{label}</legend>
      <div role="radiogroup" className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const active = value === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(o.id)}
              className={[
                "px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium border transition-all duration-150 min-h-[36px]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                "active:scale-95 touch-manipulation",
                active
                  ? "border-transparent bg-brand-gradient text-primary-foreground shadow-glow"
                  : "border-border/70 bg-card/40 hover:border-primary/50 hover:text-foreground text-muted-foreground",
              ].join(" ")}

            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
});
