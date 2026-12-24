import { useEffect, useState } from "react";
import { KeyRound, Infinity as InfinityIcon } from "lucide-react";
import { formatBrasiliaPrecise, preciseTimeLeft } from "@/lib/brasilia";

const LABELS: Record<string, string> = {
  test: "Teste",
  weekly: "Semanal",
  monthly: "Mensal",
  quarterly: "Trimestral",
  lifetime: "Vitalícia",
  admin: "Administrador",
};

export function AccessBanner({
  expiresAt,
  keyType,
  lifetime,
}: {
  expiresAt: string | null;
  keyType: string | null;
  lifetime: boolean;
}) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (lifetime || !expiresAt) return;
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [expiresAt, lifetime]);

  const label = keyType ? LABELS[keyType] ?? keyType : "Conta";

  if (lifetime) {
    return (
      <div className="w-full bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-b border-primary/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-2 flex items-center gap-2 text-xs sm:text-sm">
          <InfinityIcon className="w-4 h-4 text-primary shrink-0" />
          <span className="font-semibold text-primary">{label}</span>
          <span className="text-muted-foreground">· Acesso vitalício sem expiração</span>
        </div>
      </div>
    );
  }

  if (!expiresAt) return null;
  const remainingMs = new Date(expiresAt).getTime() - Date.now();
  const critical = remainingMs < 60 * 60 * 1000;

  return (
    <div
      className={`w-full border-b ${
        critical
          ? "bg-destructive/10 border-destructive/30"
          : "bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-primary/20"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm">
        <KeyRound className={`w-4 h-4 shrink-0 ${critical ? "text-destructive" : "text-primary"}`} />
        <span className={`font-semibold ${critical ? "text-destructive" : "text-primary"}`}>
          {label}
        </span>
        <span className="text-muted-foreground">expira em</span>
        <span className={`font-mono font-semibold tabular-nums ${critical ? "text-destructive" : "text-foreground"}`}>
          {preciseTimeLeft(expiresAt)}
        </span>
        <span className="text-muted-foreground">
          ({formatBrasiliaPrecise(expiresAt)})
        </span>
      </div>
    </div>
  );
}
