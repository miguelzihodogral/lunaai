export type Option = { id: string; label: string; desc?: string };
export type PaletteOption = Option & { colors: string[] };

export const STYLES: Option[] = [
  { id: "minimalist", label: "Minimalista", desc: "Linhas limpas" },
  { id: "modern", label: "Moderno", desc: "Geométrico" },
  { id: "playful", label: "Divertido", desc: "Amigável" },
  { id: "elegant", label: "Elegante", desc: "Sofisticado" },
  { id: "bold", label: "Impactante", desc: "Forte" },
  { id: "vintage", label: "Vintage", desc: "Retrô" },
  { id: "futuristic", label: "Futurista", desc: "Tech" },
  { id: "handcrafted", label: "Artesanal", desc: "Manual" },
  { id: "luxury", label: "Luxo", desc: "Premium" },
  { id: "geometric", label: "Geométrico", desc: "Formas" },
  { id: "organic", label: "Orgânico", desc: "Fluido" },
  { id: "grunge", label: "Grunge", desc: "Urbano" },
];

export const PALETTES: PaletteOption[] = [
  { id: "mono", label: "P&B", colors: ["#000", "#fff"] },
  { id: "blue", label: "Azul", colors: ["#1e3a8a", "#3b82f6"] },
  { id: "warm", label: "Quente", colors: ["#dc2626", "#f59e0b"] },
  { id: "nature", label: "Natureza", colors: ["#166534", "#84cc16"] },
  { id: "pastel", label: "Pastel", colors: ["#f9a8d4", "#a5b4fc"] },
  { id: "vibrant", label: "Vibrante", colors: ["#7c3aed", "#ec4899"] },
  { id: "earth", label: "Terrosa", colors: ["#78350f", "#d97706"] },
  { id: "dark", label: "Escura", colors: ["#0f172a", "#64748b"] },
  { id: "gold", label: "Dourada", colors: ["#b45309", "#fbbf24"] },
  { id: "neon", label: "Neon", colors: ["#22d3ee", "#f0abfc"] },
  { id: "ocean", label: "Oceano", colors: ["#0e7490", "#67e8f9"] },
  { id: "sunset", label: "Pôr do sol", colors: ["#be185d", "#fb923c"] },
];

export const TYPES: Option[] = [
  { id: "wordmark", label: "Wordmark" },
  { id: "icon", label: "Ícone + Texto" },
  { id: "emblem", label: "Emblema" },
  { id: "abstract", label: "Abstrato" },
  { id: "lettermark", label: "Lettermark" },
  { id: "mascot", label: "Mascote" },
  { id: "monogram", label: "Monograma" },
  { id: "badge", label: "Selo" },
];

export const AUDIENCES: Option[] = [
  { id: "geral", label: "Geral" },
  { id: "jovem", label: "Jovem" },
  { id: "corporativo", label: "Corporativo" },
  { id: "infantil", label: "Infantil" },
  { id: "premium", label: "Premium" },
  { id: "criativo", label: "Criativo" },
];

export const MOODS: Option[] = [
  { id: "confiavel", label: "Confiável" },
  { id: "divertido", label: "Divertido" },
  { id: "sofisticado", label: "Sofisticado" },
  { id: "energetico", label: "Enérgico" },
  { id: "calmo", label: "Calmo" },
  { id: "ousado", label: "Ousado" },
];

export const VARIATION_PROMPTS = [
  "versão principal, composição centralizada",
  "variação alternativa com layout diferente",
  "abordagem mais criativa e ousada",
  "versão minimalista e simplificada",
];

/** Toggle an id in a multi-select array, keeping at least one selection. */
export function toggleId(arr: string[], id: string): string[] {
  if (arr.includes(id)) return arr.length > 1 ? arr.filter((x) => x !== id) : arr;
  return [...arr, id];
}

/** Join labels of selected ids with " + ", or a fallback when none. */
export function joinLabels(source: Option[], ids: string[], fallback = "livre"): string {
  const labels = ids
    .map((id) => source.find((o) => o.id === id)?.label)
    .filter((l): l is string => Boolean(l));
  return labels.length ? labels.join(" + ") : fallback;
}
