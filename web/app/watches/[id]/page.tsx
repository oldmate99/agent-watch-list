"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import SearchResults from "@/components/SearchResults";
import type { FeedbackReason, MatchMode, Product, Watch } from "@shared/types";
import { formatPriceCents } from "@/lib/price";

function lockKey(source: string, productId: string) {
  return `${source}:${productId}`;
}

export default function WatchDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [watch, setWatch] = useState<Watch | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const lockedKeys = useMemo(
    () => new Set(watch?.locks.map((l) => lockKey(l.source, l.product_id)) ?? []),
    [watch]
  );

  const loadWatch = useCallback(async () => {
    const res = await fetch(`/api/watches/${id}`);
    if (!res.ok) throw new Error("Watch not found");
    const { watch: w } = await res.json();
    setWatch(w);
    return w as Watch;
  }, [id]);

  const refreshSearch = useCallback(async (w: Watch) => {
    setSearching(true);
    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(w.search_query)}&matchMode=${w.match_mode}&userId=${w.user_id}`
      );
      const data = await res.json();
      setProducts(data.products ?? []);
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    loadWatch()
      .then((w) => refreshSearch(w))
      .catch(() => setError("Watch not found"))
      .finally(() => setLoading(false));
  }, [loadWatch, refreshSearch]);

  async function handleLock(product: Product) {
    const res = await fetch(`/api/watches/${id}/lock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product }),
    });
    const data = await res.json();
    if (data.watch) setWatch(data.watch);
  }

  async function handleUnlock(product: Product) {
    const res = await fetch(
      `/api/watches/${id}/lock?source=${product.source}&productId=${encodeURIComponent(product.product_id)}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    if (data.watch) setWatch(data.watch);
  }

  async function handleFeedback(product: Product, reason: FeedbackReason) {
    await fetch(`/api/watches/${id}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: watch?.user_id ?? "lance",
        source: product.source,
        product_id: product.product_id,
        reason,
      }),
    });
    setMessage(`Feedback recorded: ${reason.replace(/_/g, " ")}`);
  }

  async function handleScan() {
    setScanning(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch(`/api/watches/${id}/scan`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Scan failed");
      setWatch(data.watch);
      const alertCount = data.alerts?.length ?? 0;
      setMessage(
        alertCount > 0
          ? `Scan complete — ${alertCount} alert${alertCount !== 1 ? "s" : ""}`
          : "Scan complete — no new alerts"
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setScanning(false);
    }
  }

  async function handleMatchModeChange(mode: MatchMode) {
    if (!watch) return;
    const res = await fetch(`/api/watches/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ match_mode: mode }),
    });
    const data = await res.json();
    if (data.watch) {
      setWatch(data.watch);
      await refreshSearch(data.watch);
    }
  }

  if (loading) {
    return (
      <main className="max-w-5xl mx-auto px-4 py-10">
        <p className="text-slate-500">Loading…</p>
      </main>
    );
  }

  if (!watch) {
    return (
      <main className="max-w-5xl mx-auto px-4 py-10">
        <p className="text-red-600">{error ?? "Not found"}</p>
        <Link href="/" className="text-indigo-600 text-sm mt-4 inline-block">
          ← Back to watches
        </Link>
      </main>
    );
  }

  const recentAlerts = [...watch.alerts].reverse().slice(0, 10);

  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <Link href="/" className="text-sm text-indigo-600 hover:text-indigo-800 mb-4 inline-block">
        ← All watches
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{watch.title}</h1>
          <p className="text-slate-500 mt-1">{watch.search_query}</p>
          <p className="text-sm text-slate-400 mt-2">
            Baseline {formatPriceCents(watch.baseline_price_cents)} · {watch.locks.length} locked · alert at −
            {watch.alert_min_drop_pct}%
          </p>
        </div>
        <button
          type="button"
          onClick={handleScan}
          disabled={scanning || watch.locks.length === 0}
          className="shrink-0 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold px-5 py-2.5 rounded-xl text-sm"
        >
          {scanning ? "Scanning…" : "Run scan now"}
        </button>
      </div>

      {message && (
        <div className="mb-4 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-emerald-800 text-sm">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-700 text-sm">{error}</div>
      )}

      {watch.locks.length > 0 && (
        <section className="mb-10">
          <h2 className="text-lg font-semibold text-slate-800 mb-3">Locked listings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {watch.locks.map((lock) => (
              <div key={lockKey(lock.source, lock.product_id)} className="bg-white border border-indigo-100 rounded-xl p-4">
                <p className="text-xs font-semibold text-indigo-600 uppercase">{lock.source}</p>
                <p className="text-sm font-medium text-slate-800 line-clamp-2 mt-1">{lock.title}</p>
                <p className="text-lg font-bold text-indigo-600 mt-2">{lock.price_display}</p>
                <a
                  href={lock.affiliate_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-indigo-600 mt-2 inline-block"
                >
                  Open listing →
                </a>
              </div>
            ))}
          </div>
        </section>
      )}

      {recentAlerts.length > 0 && (
        <section className="mb-10">
          <h2 className="text-lg font-semibold text-slate-800 mb-3">Recent alerts</h2>
          <ul className="space-y-2">
            {recentAlerts.map((a) => (
              <li key={a.id} className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm">
                <span className="text-slate-400 text-xs">{new Date(a.created_at).toLocaleString()} · </span>
                {a.message}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-semibold text-slate-800">Marketplace results</h2>
          <div className="flex gap-2">
            {(["exact", "similar_ok", "dupe_hunt"] as MatchMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => handleMatchModeChange(mode)}
                className={`text-xs px-3 py-1.5 rounded-lg border ${
                  watch.match_mode === mode
                    ? "border-indigo-500 bg-indigo-50 text-indigo-800"
                    : "border-slate-200 text-slate-600"
                }`}
              >
                {mode.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        {searching ? (
          <p className="text-slate-500 text-sm">Refreshing results…</p>
        ) : (
          <SearchResults
            products={products}
            watchId={id}
            lockedKeys={lockedKeys}
            onLock={handleLock}
            onUnlock={handleUnlock}
            onFeedback={handleFeedback}
          />
        )}
      </section>
    </main>
  );
}
