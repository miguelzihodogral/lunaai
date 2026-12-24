/** Format a timestamp in São Paulo (Brasília) time. */
const FMT = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const FMT_PRECISE = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export function formatBrasilia(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return FMT.format(new Date(iso)) + " (BRT)";
  } catch {
    return "—";
  }
}

/** Precise: DD/MM/AAAA HH:MM:SS (BRT) */
export function formatBrasiliaPrecise(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return FMT_PRECISE.format(new Date(iso)) + " (BRT)";
  } catch {
    return "—";
  }
}

export function isExpired(iso: string | null | undefined): boolean {
  if (!iso) return false;
  return new Date(iso).getTime() <= Date.now();
}

export function humanTimeLeft(iso: string | null | undefined): string {
  if (!iso) return "sem expiração";
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "expirado";
  const min = Math.floor(ms / 60000);
  if (min < 60) return `${min} min restantes`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h restantes`;
  const d = Math.floor(h / 24);
  return `${d} dia${d > 1 ? "s" : ""} restantes`;
}

/** Precise countdown: "2d 03h 45m 12s" */
export function preciseTimeLeft(iso: string | null | undefined): string {
  if (!iso) return "sem expiração";
  let ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "expirado";
  const d = Math.floor(ms / 86400000); ms -= d * 86400000;
  const h = Math.floor(ms / 3600000); ms -= h * 3600000;
  const m = Math.floor(ms / 60000); ms -= m * 60000;
  const s = Math.floor(ms / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  if (d > 0) return `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s`;
  if (h > 0) return `${pad(h)}h ${pad(m)}m ${pad(s)}s`;
  if (m > 0) return `${pad(m)}m ${pad(s)}s`;
  return `${s}s`;
}
