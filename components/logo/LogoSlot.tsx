import { memo } from "react";
import { Button } from "@/components/ui/button";
import { AlertCircle, Check, Download, ImageIcon, Loader2, RefreshCw, Save } from "lucide-react";

export type LogoSlotState = {
  status: "idle" | "loading" | "done" | "error";
  url?: string;
  error?: string;
  saved?: boolean;
  savedId?: string;
};

type Props = {
  slot: LogoSlotState;
  index: number;
  onSave: (index: number) => void;
  onDownload: (url: string, index: number) => void;
  onRetry?: (index: number) => void;
};

/** One of the 4 output tiles for a generated logo. */
function LogoSlotImpl({ slot, index, onSave, onDownload, onRetry }: Props) {
  const label = `Opção ${index + 1}`;
  return (
    <div
      className={[
        "group relative aspect-square overflow-hidden rounded-2xl border transition-all duration-300",
        "border-border/70 bg-card/60 backdrop-blur-sm animate-in-up",
        slot.status === "done" && "shadow-soft hover:shadow-glow hover:-translate-y-1 hover:scale-[1.015]",
        slot.status === "loading" && "border-primary/50 shadow-glow",
        slot.status === "error" && "border-destructive/40",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ animationDelay: `${index * 80}ms` }}
      aria-label={label}
      aria-busy={slot.status === "loading"}
    >
      {/* Top-left index chip */}
      <span
        aria-hidden
        className="absolute left-3 top-3 z-20 rounded-full bg-background/70 backdrop-blur px-2 py-0.5 text-[10px] font-medium tracking-wide text-muted-foreground border border-border/60"
      >
        {label}
      </span>

      {/* IDLE */}
      {slot.status === "idle" && (
        <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center animate-fade-in">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-gradient/10 border border-border/60">
            <ImageIcon className="h-6 w-6 text-muted-foreground" aria-hidden />
          </div>
          <div>
            <div className="text-sm font-medium text-foreground/90">{label}</div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Aguardando geração
            </p>
          </div>
        </div>
      )}

      {/* ERROR */}
      {slot.status === "error" && !slot.url && (
        <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center animate-fade-in">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-destructive/15 border border-destructive/40">
            <AlertCircle className="h-5 w-5 text-destructive" aria-hidden />
          </div>
          <div className="space-y-1">
            <div className="text-sm font-medium text-destructive">Não foi possível gerar</div>
            <p className="text-xs text-muted-foreground line-clamp-2">
              {slot.error ?? "Erro desconhecido"}
            </p>
          </div>
          {onRetry && (
            <Button size="sm" variant="outline" onClick={() => onRetry(index)} className="mt-1">
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Tentar de novo
            </Button>
          )}
        </div>
      )}

      {/* LOADING skeleton (no image yet) */}
      {slot.status === "loading" && !slot.url && (
        <>
          <div className="absolute inset-0 skeleton-shimmer opacity-40" aria-hidden />
          <div className="relative z-10 flex h-full flex-col items-center justify-center gap-3">
            <Loader2 className="h-7 w-7 animate-spin text-primary" aria-hidden />
            <span className="text-xs text-muted-foreground animate-pulse">Criando magia…</span>
          </div>
        </>
      )}

      {/* IMAGE (may still be streaming) */}
      {slot.url && (
        <>
          <img
            src={slot.url}
            alt={`Logo ${label}`}
            className={[
              "h-full w-full bg-white object-contain transition-all duration-500",
              slot.status === "done"
                ? "blur-0 scale-100"
                : "blur-2xl scale-105",
            ].join(" ")}
          />

          {slot.status === "loading" && (
            <div className="absolute inset-x-0 bottom-0 h-1 bg-brand-gradient animate-pulse" aria-hidden />
          )}

          {slot.status === "done" && (
            <div
              className={[
                "absolute inset-x-3 bottom-3 z-10 flex items-center justify-between gap-2 rounded-xl",
                "border border-border/70 bg-background/85 backdrop-blur-md p-1.5",
                "translate-y-1 opacity-0 transition-all duration-200",
                "group-hover:translate-y-0 group-hover:opacity-100",
                "focus-within:translate-y-0 focus-within:opacity-100",
                "sm:opacity-0 opacity-100", // always visible on mobile
              ].join(" ")}
            >
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onSave(index)}
                disabled={slot.saved}
                className="flex-1 gap-1.5"
              >
                {slot.saved ? (
                  <>
                    <Check className="w-4 h-4 text-primary animate-pop-in" /> Salvo
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" /> Salvar
                  </>
                )}
              </Button>
              <Button
                size="sm"
                onClick={() => onDownload(slot.url!, index)}
                className="flex-1 gap-1.5 bg-brand-gradient text-primary-foreground hover:brightness-110"
              >
                <Download className="w-4 h-4" /> Baixar
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export const LogoSlot = memo(LogoSlotImpl);
