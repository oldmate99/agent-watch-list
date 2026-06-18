# Agent Watch List — MVP Plan

## Goal

Validate **scanning quality** for user-flagged items (not the whole internet): identify → search 4 marketplaces → lock → re-scan → detect price change. Dogfood with household users before Hermes/cron automation.

## Borrowed from temu-comparison

| Module | Source | Role |
|--------|--------|------|
| `lib/marketplaces.ts` | temu-comparison/web | Parse.bot search for Amazon, Walmart, eBay, Temu |
| `lib/openai.ts` | temu-comparison/web | Claude Haiku photo → `search_query` |
| `shared/types.ts` | extended | Product + Watch + Feedback |
| `components/ImageUpload.tsx` | copied | Photo capture |
| `/api/identify`, `/api/search` | copied | Discovery pipeline |

## New in agent-watch-list

| Module | Role |
|--------|------|
| `lib/db.ts` | JSON persistence (watches, locks, snapshots, feedback, prefs) |
| `lib/price.ts` | Parse `$12.99` → cents for deltas |
| `lib/match.ts` | Label offers SAME / SIMILAR / UNCERTAIN vs query |
| `lib/watch-scan.ts` | Re-fetch locked offers + optional full search |
| Watch API + UI | CRUD, lock, feedback, scan |

## User flows

### 1. Create watch

1. Upload photo **or** enter text query
2. Identify (if photo) → search all enabled sources
3. Set match mode, alert threshold, duration, enabled sources
4. Review results — **Lock** per source or **Flag** with reason
5. Save watch

### 2. Re-scan (validation loop)

- From watch detail: **Run scan now**
- Refresh locked `product_id` via re-search + title fuzzy match
- Append snapshot; compute % change vs baseline and last scan
- Surface alerts when rules fire

### 3. Feedback (curate prefs)

Fixed reasons:

- `wrong_product`
- `wrong_match_type` (similar when wanted exact)
- `bad_source` → blocks source for user
- `price_not_relevant`
- `stale_or_broken`
- `good_match`

## Match modes

| Mode | Alerts include |
|------|----------------|
| `exact` | Locked same-SAME offers only |
| `similar_ok` | SAME + SIMILAR (labeled) |
| `dupe_hunt` | Favor cheapest similar; Temu-style dupes OK |

## Validation metrics (gold set = your real shopping list)

- L1: query usability after identify
- L2: hit@5 per source on day 0
- L3: lock survival over 7 days
- L4: price delta accuracy (click-through check)

## Risks

- **Parse.bot** — third-party scraper; adapter interface for future official APIs
- **Similar vs exact** — user setting + feedback required (USB cable lesson)

## Out of scope (MVP)

- Hermes / Telegram
- Automated server cron (manual "scan now" button)
- Auto-buy
- UCP / Shopify catalog adapters

## Next after MVP

- Scheduled scans (node-cron or OS scheduler hitting `/api/cron/scans`)
- Weekly digest email
- Second marketplace adapter for redundancy
