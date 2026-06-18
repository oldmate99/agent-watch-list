import type { MatchLabel, MatchMode, Product } from "@shared/types";

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2);
}

function overlapScore(queryTokens: string[], titleTokens: string[]): number {
  if (queryTokens.length === 0 || titleTokens.length === 0) return 0;
  const titleSet = new Set(titleTokens);
  let hit = 0;
  for (const t of queryTokens) if (titleSet.has(t)) hit++;
  return hit / queryTokens.length;
}

export function classifyMatch(searchQuery: string, title: string, source: string): MatchLabel {
  const queryTokens = tokenize(searchQuery);
  const titleTokens = tokenize(title);
  const score = overlapScore(queryTokens, titleTokens);

  const brandCandidates = queryTokens.filter((t) => t.length > 3 && /^[a-z]/.test(t)).slice(0, 3);
  const hasBrand = brandCandidates.some((b) => title.toLowerCase().includes(b));

  if (score >= 0.55 && (hasBrand || queryTokens.length <= 4)) return "same";
  if (score >= 0.3) return "similar";

  // Temu often lists functional dupes with different titles
  if (source === "temu" && score >= 0.2) return "similar";

  return "uncertain";
}

export function labelProducts(searchQuery: string, products: Product[]): Product[] {
  return products.map((p) => ({
    ...p,
    match_label: classifyMatch(searchQuery, p.title, p.source),
  }));
}

export function filterForMatchMode(products: Product[], mode: MatchMode): Product[] {
  if (mode === "exact") return products.filter((p) => p.match_label === "same");
  if (mode === "dupe_hunt") return products.filter((p) => p.match_label !== "uncertain");
  return products.filter((p) => p.match_label !== "uncertain");
}

export function matchLabelDisplay(label: MatchLabel): string {
  switch (label) {
    case "same":
      return "Same item";
    case "similar":
      return "Similar";
    default:
      return "Uncertain";
  }
}
