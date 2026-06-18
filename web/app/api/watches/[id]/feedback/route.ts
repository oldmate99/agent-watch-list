import { NextRequest, NextResponse } from "next/server";
import { addFeedback } from "@/lib/db";
import type { FeedbackReason, ProductSource } from "@shared/types";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const { id: watch_id } = await params;
  const body = await req.json();
  const { user_id = "lance", source, product_id, reason, note } = body as {
    user_id?: string;
    source: ProductSource;
    product_id: string;
    reason: FeedbackReason;
    note?: string;
  };

  if (!source || !product_id || !reason) {
    return NextResponse.json({ error: "source, product_id, and reason required" }, { status: 400 });
  }

  const event = addFeedback({ watch_id, user_id, source, product_id, reason, note });
  return NextResponse.json({ feedback: event });
}
