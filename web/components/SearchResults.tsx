import type { Product } from "@shared/types";
import ProductCard from "./ProductCard";

interface Props {
  products: Product[];
  watchId?: string;
  lockedKeys?: Set<string>;
  onLock?: (product: Product) => void;
  onUnlock?: (product: Product) => void;
  onFeedback?: (product: Product, reason: import("@shared/types").FeedbackReason) => void;
}

function lockKey(p: Product) {
  return `${p.source}:${p.product_id}`;
}

export default function SearchResults({
  products,
  watchId,
  lockedKeys,
  onLock,
  onUnlock,
  onFeedback,
}: Props) {
  if (products.length === 0) {
    return (
      <div className="text-center py-12 text-slate-400">
        <div className="text-4xl mb-3">🔍</div>
        <p>No matches for this watch and match mode. Try &ldquo;Similar OK&rdquo; or &ldquo;Dupe hunt&rdquo;.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {products.map((product) => (
        <ProductCard
          key={lockKey(product)}
          product={product}
          watchId={watchId}
          locked={lockedKeys?.has(lockKey(product))}
          onLock={onLock}
          onUnlock={onUnlock}
          onFeedback={onFeedback}
        />
      ))}
    </div>
  );
}
