import { NextRequest, NextResponse } from "next/server";
import { enabledSourcesForUser } from "@/lib/db";
import { filterForMatchMode, labelProducts } from "@/lib/match";
import { searchMarketplaces } from "@/lib/marketplaces";
import type { MatchMode, ProductSource } from "@shared/types";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q");
  const userId = req.nextUrl.searchParams.get("userId") ?? "lance";
  const matchMode = (req.nextUrl.searchParams.get("matchMode") ?? "similar_ok") as MatchMode;

  if (!q) {
    return NextResponse.json({ error: "Missing query param ?q=" }, { status: 400 });
  }

  if (!process.env.PARSEBOT_API_KEY) {
    return NextResponse.json({ error: "PARSEBOT_API_KEY not configured" }, { status: 500 });
  }

  const sourcesParam = req.nextUrl.searchParams.get("sources");
  const requested = sourcesParam
    ? (sourcesParam.split(",").filter(Boolean) as ProductSource[])
    : undefined;

  const sources = enabledSourcesForUser(userId, requested);
  const { products: raw, errors } = await searchMarketplaces(q, sources, 5);
  const labeled = labelProducts(q, raw);
  const filtered = filterForMatchMode(labeled, matchMode);

  return NextResponse.json({
    products: filtered,
    all_products: labeled,
    query: q,
    sources,
    errors: Object.keys(errors).length ? errors : undefined,
  });
}
