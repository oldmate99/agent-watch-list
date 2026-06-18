import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type {
  Database,
  FeedbackEvent,
  FeedbackReason,
  MatchMode,
  ProductSource,
  UserPreferences,
  Watch,
} from "@shared/types";

const DATA_DIR = path.join(process.cwd(), "..", "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

const DEFAULT_USERS: UserPreferences[] = [
  {
    user_id: "lance",
    display_name: "Lance",
    blocked_sources: [],
    default_match_mode: "similar_ok",
    alert_min_drop_pct: 10,
  },
  {
    user_id: "sarah",
    display_name: "Sarah",
    blocked_sources: [],
    default_match_mode: "similar_ok",
    alert_min_drop_pct: 10,
  },
];

function emptyDb(): Database {
  return { users: DEFAULT_USERS, watches: [], feedback: [] };
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function readDb(): Database {
  ensureDataDir();
  if (!fs.existsSync(DB_PATH)) {
    const db = emptyDb();
    writeDb(db);
    return db;
  }
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  return JSON.parse(raw) as Database;
}

export function writeDb(db: Database) {
  ensureDataDir();
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

export function getUser(userId: string): UserPreferences | undefined {
  return readDb().users.find((u) => u.user_id === userId);
}

export function updateUserPrefs(userId: string, patch: Partial<UserPreferences>): UserPreferences {
  const db = readDb();
  const idx = db.users.findIndex((u) => u.user_id === userId);
  if (idx === -1) throw new Error(`Unknown user: ${userId}`);
  db.users[idx] = { ...db.users[idx], ...patch };
  writeDb(db);
  return db.users[idx];
}

export function listWatches(userId?: string): Watch[] {
  const watches = readDb().watches;
  if (!userId) return watches;
  return watches.filter((w) => w.user_id === userId);
}

export function getWatch(id: string): Watch | undefined {
  return readDb().watches.find((w) => w.id === id);
}

export function saveWatch(watch: Watch): Watch {
  const db = readDb();
  const idx = db.watches.findIndex((w) => w.id === watch.id);
  if (idx === -1) db.watches.push(watch);
  else db.watches[idx] = watch;
  writeDb(db);
  return watch;
}

export function addFeedback(event: Omit<FeedbackEvent, "id" | "created_at">): FeedbackEvent {
  const db = readDb();
  const full: FeedbackEvent = {
    ...event,
    id: randomUUID(),
    created_at: new Date().toISOString(),
  };
  db.feedback.push(full);

  if (event.reason === "bad_source") {
    const userIdx = db.users.findIndex((u) => u.user_id === event.user_id);
    if (userIdx !== -1 && !db.users[userIdx].blocked_sources.includes(event.source)) {
      db.users[userIdx].blocked_sources.push(event.source);
    }
  }

  writeDb(db);
  return full;
}

export function enabledSourcesForUser(userId: string, requested?: ProductSource[]): ProductSource[] {
  const user = getUser(userId);
  const all: ProductSource[] = ["amazon", "walmart", "ebay", "temu"];
  const base = requested?.length ? requested : all;
  const blocked = new Set(user?.blocked_sources ?? []);
  return base.filter((s) => !blocked.has(s));
}

export function defaultMatchModeForUser(userId: string): MatchMode {
  return getUser(userId)?.default_match_mode ?? "similar_ok";
}

export function defaultAlertPctForUser(userId: string): number {
  return getUser(userId)?.alert_min_drop_pct ?? 10;
}
