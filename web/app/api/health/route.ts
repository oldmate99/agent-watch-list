import { NextResponse } from "next/server";
import { parsebotConfigured } from "@/lib/marketplaces";

export async function GET() {
  return NextResponse.json({
    ok: true,
    parsebot: parsebotConfigured(),
    anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
  });
}
