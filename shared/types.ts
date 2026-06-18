export type ProductSource = "temu" | "amazon" | "walmart" | "ebay";

export type MatchMode = "exact" | "similar_ok" | "dupe_hunt";

export type MatchLabel = "same" | "similar" | "uncertain";

export type FeedbackReason =
  | "wrong_product"
  | "wrong_match_type"
  | "bad_source"
  | "bad_merchant"
  | "price_not_relevant"
  | "stale_or_broken"
  | "good_match";

export interface Product {
  product_id: string;
  title: string;
  price: string;
  thumbnail: string;
  source: ProductSource;
  affiliate_url: string;
  market_price?: string;
  discount_percent?: number;
  rating?: number;
  review_count?: number | string;
  sold_count?: number | string;
  match_label?: MatchLabel;
}

export interface IdentifyResult {
  search_query: string;
  category: string;
  description: string;
}

export interface UserPreferences {
  user_id: string;
  display_name: string;
  blocked_sources: ProductSource[];
  default_match_mode: MatchMode;
  alert_min_drop_pct: number;
}

export interface LockedOffer {
  source: ProductSource;
  product_id: string;
  title: string;
  affiliate_url: string;
  thumbnail: string;
  price_cents: number | null;
  price_display: string;
  match_label: MatchLabel;
  locked_at: string;
}

export interface PriceSnapshot {
  id: string;
  watch_id: string;
  scanned_at: string;
  source: ProductSource;
  product_id: string;
  title: string;
  price_cents: number | null;
  price_display: string;
  affiliate_url: string;
  found: boolean;
}

export interface WatchAlert {
  id: string;
  watch_id: string;
  created_at: string;
  message: string;
  kind: "price_drop" | "back_in_stock" | "new_listing" | "scan_note";
}

export interface FeedbackEvent {
  id: string;
  watch_id: string;
  user_id: string;
  source: ProductSource;
  product_id: string;
  reason: FeedbackReason;
  note?: string;
  created_at: string;
}

export interface Watch {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  expires_at: string | null;
  status: "active" | "paused" | "expired";

  anchor_type: "visual" | "text";
  search_query: string;
  identify?: IdentifyResult;

  match_mode: MatchMode;
  enabled_sources: ProductSource[];
  alert_min_drop_pct: number;

  baseline_price_cents: number | null;
  locks: LockedOffer[];
  snapshots: PriceSnapshot[];
  alerts: WatchAlert[];
}

export interface Database {
  users: UserPreferences[];
  watches: Watch[];
  feedback: FeedbackEvent[];
}
