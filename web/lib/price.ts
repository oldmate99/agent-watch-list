/** Parse display price strings to integer cents (USD-focused MVP). */

export function parsePriceCents(display: string | undefined | null): number | null {
  if (!display) return null;
  const cleaned = display.replace(/[^0-9.,]/g, "").replace(",", "");
  const value = parseFloat(cleaned);
  if (isNaN(value) || value <= 0) return null;
  return Math.round(value * 100);
}

export function formatPriceCents(cents: number | null): string {
  if (cents == null) return "—";
  return `$${(cents / 100).toFixed(2)}`;
}

export function pctChange(from: number | null, to: number | null): number | null {
  if (from == null || to == null || from <= 0) return null;
  return ((to - from) / from) * 100;
}

export function lowestCents(values: (number | null)[]): number | null {
  const nums = values.filter((v): v is number => v != null);
  if (nums.length === 0) return null;
  return Math.min(...nums);
}
