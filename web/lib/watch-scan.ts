import { randomUUID } from "crypto";
import type { LockedOffer, PriceSnapshot, Watch, WatchAlert } from "@shared/types";
import { getWatch, saveWatch } from "./db";
import { refreshLockedOffer } from "./marketplaces";
import { formatPriceCents, lowestCents, parsePriceCents, pctChange } from "./price";

export interface ScanResult {
  watch: Watch;
  alerts: WatchAlert[];
  notes: string[];
}

export async function runWatchScan(watchId: string): Promise<ScanResult> {
  const watch = getWatch(watchId);
  if (!watch) throw new Error("Watch not found");

  const scannedAt = new Date().toISOString();
  const newSnapshots: PriceSnapshot[] = [];
  const alerts: WatchAlert[] = [];
  const notes: string[] = [];

  if (watch.locks.length === 0) {
    notes.push("No locked offers — lock listings before scanning for price changes.");
    return { watch, alerts, notes };
  }

  for (const lock of watch.locks) {
    let product = null;
    try {
      product = await refreshLockedOffer(watch.search_query, lock.source, lock);
    } catch (err) {
      notes.push(`${lock.source}: refresh failed (${err instanceof Error ? err.message : "error"})`);
    }

    const snapshot: PriceSnapshot = {
      id: randomUUID(),
      watch_id: watch.id,
      scanned_at: scannedAt,
      source: lock.source,
      product_id: lock.product_id,
      title: product?.title ?? lock.title,
      price_cents: parsePriceCents(product?.price ?? lock.price_display),
      price_display: product?.price ?? lock.price_display,
      affiliate_url: product?.affiliate_url ?? lock.affiliate_url,
      found: Boolean(product),
    };
    newSnapshots.push(snapshot);

    if (!product) {
      alerts.push({
        id: randomUUID(),
        watch_id: watch.id,
        created_at: scannedAt,
        kind: "scan_note",
        message: `${lock.source}: could not re-find locked listing "${lock.title.slice(0, 60)}…"`,
      });
      continue;
    }

    const prevCents = lock.price_cents;
    const nowCents = snapshot.price_cents;
    const drop = pctChange(prevCents, nowCents);

    if (drop != null && drop <= -watch.alert_min_drop_pct) {
      alerts.push({
        id: randomUUID(),
        watch_id: watch.id,
        created_at: scannedAt,
        kind: "price_drop",
        message: `${lock.source}: ${formatPriceCents(prevCents)} → ${formatPriceCents(nowCents)} (${drop.toFixed(1)}%)`,
      });
    }
  }

  const baseline = watch.baseline_price_cents;
  const currentLow = lowestCents(newSnapshots.map((s) => s.price_cents));
  const baselineDrop = pctChange(baseline, currentLow);
  if (baseline != null && baselineDrop != null && baselineDrop <= -watch.alert_min_drop_pct) {
    alerts.push({
      id: randomUUID(),
      watch_id: watch.id,
      created_at: scannedAt,
      kind: "price_drop",
      message: `Watch baseline ${formatPriceCents(baseline)} → best locked ${formatPriceCents(currentLow)} (${baselineDrop.toFixed(1)}%)`,
    });
  }

  const updatedLocks: LockedOffer[] = watch.locks.map((lock) => {
    const snap = newSnapshots.find((s) => s.source === lock.source && s.product_id === lock.product_id);
    if (!snap || !snap.found) return lock;
    return {
      ...lock,
      title: snap.title,
      price_cents: snap.price_cents,
      price_display: snap.price_display,
      affiliate_url: snap.affiliate_url,
    };
  });

  const updated: Watch = {
    ...watch,
    locks: updatedLocks,
    snapshots: [...watch.snapshots, ...newSnapshots],
    alerts: [...watch.alerts, ...alerts],
  };

  saveWatch(updated);
  return { watch: updated, alerts, notes };
}

export function productToLock(
  product: {
    source: LockedOffer["source"];
    product_id: string;
    title: string;
    price: string;
    affiliate_url: string;
    thumbnail: string;
    match_label?: LockedOffer["match_label"];
  }
): LockedOffer {
  return {
    source: product.source,
    product_id: product.product_id,
    title: product.title,
    affiliate_url: product.affiliate_url,
    thumbnail: product.thumbnail,
    price_cents: parsePriceCents(product.price),
    price_display: product.price,
    match_label: product.match_label ?? "uncertain",
    locked_at: new Date().toISOString(),
  };
}

export function computeBaselineFromLocks(locks: LockedOffer[]): number | null {
  return lowestCents(locks.map((l) => l.price_cents));
}
