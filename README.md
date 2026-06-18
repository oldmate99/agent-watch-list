# agent-watch-list

Snap a product photo (or enter a search query), lock the listings you care about across **Amazon, Walmart, eBay, and Temu**, then re-scan on a schedule and get alerts when prices move.

Forked conceptually from [temu-comparison](https://github.com/oldmate99/temu-comparison) — same Parse.bot marketplace adapters and Claude vision identify — extended with **watches, locks, snapshots, and user feedback**.

## MVP scope (household validation)

- Photo or text → identify → multi-marketplace search
- **Match mode:** exact / similar OK / dupe hunt
- Lock offers per source; flag bad results with fixed reasons
- Manual or API **re-scan** → price snapshots → deal alerts
- JSON file store (`data/db.json`) — no Hermes yet

See [docs/plans/mvp.plan.md](docs/plans/mvp.plan.md) for design and validation metrics.

## Quick start

```bash
cd web
cp .env.local.example .env.local   # ANTHROPIC_API_KEY + PARSEBOT_API_KEY
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Environment

| Variable | Purpose |
|----------|---------|
| `ANTHROPIC_API_KEY` | Vision identify (Claude Haiku) |
| `PARSEBOT_API_KEY` | Amazon, Walmart, eBay, Temu search |
| `NEXT_PUBLIC_TEMU_AFFILIATE_CODE` | Optional Temu affiliate links |

## Structure

```
agent-watch-list/
├── shared/types.ts      # Watch, feedback, product types
├── docs/plans/          # MVP design
└── web/                 # Next.js app
    ├── lib/             # marketplaces, db, watch scan logic
    └── app/             # UI + API routes
```

## Branching

- `main` — repo shell + docs
- `feature/mvp` — watch list MVP (active development)
