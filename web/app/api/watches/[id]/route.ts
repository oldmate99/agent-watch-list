import { NextRequest, NextResponse } from "next/server";
import { getWatch, saveWatch } from "@/lib/db";
import type { MatchMode } from "@shared/types";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const watch = getWatch(id);
  if (!watch) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ watch });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const watch = getWatch(id);
  if (!watch) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const patch: Partial<typeof watch> = {};

  if (body.match_mode) patch.match_mode = body.match_mode as MatchMode;
  if (body.status) patch.status = body.status;
  if (typeof body.alert_min_drop_pct === "number") patch.alert_min_drop_pct = body.alert_min_drop_pct;
  if (body.title) patch.title = body.title;

  const updated = { ...watch, ...patch };
  saveWatch(updated);
  return NextResponse.json({ watch: updated });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const { readDb, writeDb } = await import("@/lib/db");
  const db = readDb();
  const before = db.watches.length;
  db.watches = db.watches.filter((w) => w.id !== id);
  if (db.watches.length === before) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  writeDb(db);
  return NextResponse.json({ ok: true });
}
