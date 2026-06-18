"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Watch } from "@shared/types";
import { formatPriceCents } from "@/lib/price";

const USER_ID = "lance";

export default function HomePage() {
  const [watches, setWatches] = useState<Watch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/watches?userId=${USER_ID}`)
      .then((r) => r.json())
      .then((d) => setWatches(d.watches ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Your watch list</h1>
        <p className="text-slate-600">
          Lock listings across Amazon, Walmart, eBay, and Temu — then re-scan for price drops.
        </p>
      </div>

      {loading ? (
        <p className="text-slate-500">Loading watches…</p>
      ) : watches.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <p className="text-slate-600 mb-4">No watches yet. Snap a photo or paste a search query to start.</p>
          <Link
            href="/watches/new"
            className="inline-block bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-5 py-2.5 rounded-xl transition-colors"
          >
            Create your first watch
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {watches.map((w) => (
            <li key={w.id}>
              <Link
                href={`/watches/${w.id}`}
                className="block bg-white border border-slate-200 rounded-2xl px-5 py-4 hover:border-indigo-300 hover:shadow-sm transition-all"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-semibold text-slate-900">{w.title}</h2>
                    <p className="text-sm text-slate-500 mt-1 line-clamp-1">{w.search_query}</p>
                    <p className="text-xs text-slate-400 mt-2">
                      {w.locks.length} locked · {w.match_mode.replace("_", " ")} · baseline{" "}
                      {formatPriceCents(w.baseline_price_cents)}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium px-2 py-1 rounded-full shrink-0 ${
                      w.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {w.status}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
