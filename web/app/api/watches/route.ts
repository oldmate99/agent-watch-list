import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import {
  defaultAlertPctForUser,
  defaultMatchModeForUser,
  enabledSourcesForUser,
  listWatches,
  saveWatch,
} from "@/lib/db";
import type { IdentifyResult, MatchMode, ProductSource, Watch } from "@shared/types";

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get("userId") ?? undefined;
  const watches = listWatches(userId ?? undefined);
  return NextResponse.json({ watches });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      user_id = "lance",
      title,
      search_query,
      identify,
      anchor_type = "text",
      match_mode,
      enabled_sources,
      alert_min_drop_pct,
    } = body as {
      user_id?: string;
      title: string;
      search_query: string;
      identify?: IdentifyResult;
      anchor_type?: "visual" | "text";
      match_mode?: MatchMode;
      enabled_sources?: ProductSource[];
      alert_min_drop_pct?: number;
    };

    if (!title?.trim() || !search_query?.trim()) {
      return NextResponse.json({ error: "title and search_query required" }, { status: 400 });
    }

    const watch: Watch = {
      id: randomUUID(),
      user_id,
      title: title.trim(),
      created_at: new Date().toISOString(),
      expires_at: null,
      status: "active",
      anchor_type,
      search_query: search_query.trim(),
      identify,
      match_mode: match_mode ?? defaultMatchModeForUser(user_id),
      enabled_sources: enabledSourcesForUser(user_id, enabled_sources),
      alert_min_drop_pct: alert_min_drop_pct ?? defaultAlertPctForUser(user_id),
      baseline_price_cents: null,
      locks: [],
      snapshots: [],
      alerts: [],
    };

    saveWatch(watch);
    return NextResponse.json({ watch }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
