import { NextRequest, NextResponse } from "next/server";
import { getWatch, saveWatch } from "@/lib/db";
import { computeBaselineFromLocks, productToLock } from "@/lib/watch-scan";
import type { Product } from "@shared/types";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const watch = getWatch(id);
  if (!watch) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { product } = (await req.json()) as { product: Product };
  if (!product?.source || !product?.product_id) {
    return NextResponse.json({ error: "product required" }, { status: 400 });
  }

  const existing = watch.locks.find(
    (l) => l.source === product.source && l.product_id === product.product_id
  );
  if (existing) {
    return NextResponse.json({ watch, message: "Already locked" });
  }

  const lock = productToLock(product);
  const locks = [...watch.locks, lock];
  const updated = {
    ...watch,
    locks,
    baseline_price_cents: computeBaselineFromLocks(locks),
  };
  saveWatch(updated);
  return NextResponse.json({ watch: updated });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const watch = getWatch(id);
  if (!watch) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const source = req.nextUrl.searchParams.get("source");
  const productId = req.nextUrl.searchParams.get("productId");
  if (!source || !productId) {
    return NextResponse.json({ error: "source and productId required" }, { status: 400 });
  }

  const locks = watch.locks.filter((l) => !(l.source === source && l.product_id === productId));
  const updated = {
    ...watch,
    locks,
    baseline_price_cents: computeBaselineFromLocks(locks),
  };
  saveWatch(updated);
  return NextResponse.json({ watch: updated });
}
