"use client";

import type { FeedbackReason, Product, ProductSource } from "@shared/types";

const SOURCE_CONFIG: Record<ProductSource, { label: string; bg: string; text: string }> = {
  temu: { label: "Temu", bg: "bg-orange-100", text: "text-orange-700" },
  amazon: { label: "Amazon", bg: "bg-yellow-100", text: "text-yellow-800" },
  walmart: { label: "Walmart", bg: "bg-blue-100", text: "text-blue-700" },
  ebay: { label: "eBay", bg: "bg-red-100", text: "text-red-700" },
};

const MATCH_BADGE: Record<string, string> = {
  same: "bg-emerald-100 text-emerald-800",
  similar: "bg-amber-100 text-amber-800",
  uncertain: "bg-slate-100 text-slate-600",
};

function matchLabelDisplay(label: string): string {
  switch (label) {
    case "same":
      return "Same item";
    case "similar":
      return "Similar";
    default:
      return "Uncertain";
  }
}

const FEEDBACK_OPTIONS: { value: FeedbackReason; label: string }[] = [
  { value: "good_match", label: "Good match" },
  { value: "wrong_product", label: "Wrong product" },
  { value: "wrong_match_type", label: "Wrong match type" },
  { value: "bad_source", label: "Bad source" },
  { value: "price_not_relevant", label: "Price not relevant" },
  { value: "stale_or_broken", label: "Stale / broken link" },
];

interface Props {
  product: Product;
  watchId?: string;
  locked?: boolean;
  onLock?: (product: Product) => void;
  onUnlock?: (product: Product) => void;
  onFeedback?: (product: Product, reason: FeedbackReason) => void;
}

export default function ProductCard({
  product,
  watchId,
  locked,
  onLock,
  onUnlock,
  onFeedback,
}: Props) {
  const src = SOURCE_CONFIG[product.source] ?? SOURCE_CONFIG.temu;
  const hasDiscount = product.market_price && product.market_price !== product.price;
  const label = product.match_label ?? "uncertain";

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col">
      <a href={product.affiliate_url} target="_blank" rel="noopener noreferrer" className="block bg-slate-50 relative">
        {product.thumbnail ? (
          <img
            src={product.thumbnail}
            alt={product.title}
            className="w-full h-44 object-contain p-3 hover:scale-105 transition-transform"
          />
        ) : (
          <div className="w-full h-44 flex items-center justify-center text-slate-300 text-4xl">🛍️</div>
        )}
        <span className={`absolute top-2 left-2 text-xs font-semibold px-2 py-0.5 rounded-full ${src.bg} ${src.text}`}>
          {src.label}
        </span>
        {product.match_label && (
          <span className={`absolute top-2 right-2 text-xs font-semibold px-2 py-0.5 rounded-full ${MATCH_BADGE[label]}`}>
            {matchLabelDisplay(label)}
          </span>
        )}
      </a>

      <div className="p-4 flex flex-col gap-3 flex-1">
        <h3 className="text-sm font-medium text-slate-800 line-clamp-2 leading-snug">{product.title}</h3>

        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="text-xl font-bold text-indigo-600">{product.price || "—"}</span>
          {hasDiscount && <span className="text-sm text-slate-400 line-through">{product.market_price}</span>}
        </div>

        <div className="flex flex-col gap-2 mt-auto">
          <a
            href={product.affiliate_url}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium text-sm py-2 rounded-xl transition-colors"
          >
            View listing →
          </a>

          {watchId && (
            <>
              {locked ? (
                <button
                  type="button"
                  onClick={() => onUnlock?.(product)}
                  className="text-sm font-medium text-red-600 hover:text-red-700 py-2 rounded-xl border border-red-200 hover:bg-red-50 transition-colors"
                >
                  Unlock
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onLock?.(product)}
                  className="text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 py-2 rounded-xl transition-colors"
                >
                  Lock this listing
                </button>
              )}

              {onFeedback && (
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const reason = e.target.value as FeedbackReason;
                    if (reason) {
                      onFeedback(product, reason);
                      e.target.value = "";
                    }
                  }}
                  className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 text-slate-600"
                >
                  <option value="">Flag result…</option>
                  {FEEDBACK_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
