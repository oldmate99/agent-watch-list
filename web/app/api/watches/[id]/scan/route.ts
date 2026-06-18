import { NextRequest, NextResponse } from "next/server";
import { runWatchScan } from "@/lib/watch-scan";

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const result = await runWatchScan(id);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Scan failed";
    const status = message === "Watch not found" ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
