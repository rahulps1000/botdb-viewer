import {
  PAGE_SIZE,
  type Cell,
  type Column,
  type Row,
  type RowsQuery,
  type RowsResult,
} from "./api";

type DemoTable = { columns: Column[]; rows: Row[] };

const column = (name: string, type: string, primaryKey = false): Column => ({ name, type, primaryKey });
const rows = (count: number, make: (id: number) => Row) =>
  Array.from({ length: count }, (_, index) => make(index + 1));

const NAMES = ["Asha", "Marco", "Yuki", "Fatima", "Leo", "Ingrid", "Tariq", "Sofía", "Chen", "Olu"];
const LANGUAGES = ["en", "it", "ja", "ar", "pt"];
const ITEMS = ["Filter coffee", "Masala chai", "Lemon tart", "Oat cookie", "Iced matcha"];
const STATUSES = ["paid", "ready", "collected", "cancelled"];
const MESSAGES = [
  "/start",
  "Is the lemon tart still available?",
  "One filter coffee please, no sugar.\nI'll pick it up at 10.",
  "<b>Hello</b>, do you open on Sundays?",
  "/orders",
];
const START = 1_764_547_200;

/** A made-up café bot, in the same shape as the real API's data. */
const TABLES: Record<string, DemoTable> = {
  reviews: {
    columns: [column("id", "INTEGER", true), column("user_id", "INTEGER"), column("comment", "TEXT")],
    rows: [],
  },
  messages: {
    columns: [
      column("id", "INTEGER", true),
      column("user_id", "INTEGER"),
      column("text", "TEXT"),
      column("sent_at", "INTEGER"),
    ],
    rows: rows(240, (id) => ({
      id,
      user_id: (id * 7) % 64 || 64,
      text: MESSAGES[id % MESSAGES.length],
      sent_at: START + id * 1370,
    })),
  },
  orders: {
    columns: [
      column("id", "INTEGER", true),
      column("user_id", "INTEGER"),
      column("item", "TEXT"),
      column("quantity", "INTEGER"),
      column("price", "REAL"),
      column("status", "TEXT"),
      column("note", "TEXT"),
      column("created_at", "INTEGER"),
    ],
    rows: rows(132, (id) => ({
      id,
      user_id: (id * 11) % 64 || 64,
      item: ITEMS[id % ITEMS.length],
      quantity: (id % 3) + 1,
      price: 2.5 + (id % 5) * 0.75,
      status: STATUSES[id % STATUSES.length],
      note: id % 6 === 0 ? "Please leave it at the counter, I may be a few minutes late" : null,
      created_at: START + id * 5400,
    })),
  },
  settings: {
    columns: [column("key", "TEXT", true), column("value", "TEXT")],
    rows: [
      { key: "opening_hours", value: '{"mon-fri":"08:00-18:00","sat":"09:00-15:00"}' },
      { key: "welcome_message", value: "Welcome! Send /menu to see what's fresh today." },
    ],
  },
  users: {
    columns: [
      column("id", "INTEGER", true),
      column("first_name", "TEXT"),
      column("language", "TEXT"),
      column("is_admin", "INTEGER"),
      column("preferences", "TEXT"),
      column("photo", "BLOB"),
      column("joined_at", "INTEGER"),
    ],
    rows: rows(64, (id) => ({
      id,
      first_name: NAMES[id % NAMES.length],
      language: LANGUAGES[id % LANGUAGES.length],
      is_admin: id === 1 ? 1 : 0,
      preferences: id % 4 === 0 ? null : `{"reminders":${id % 2 === 0},"favourite":"${ITEMS[id % ITEMS.length]}"}`,
      photo: id % 3 === 0 ? `[binary, ${2048 + id * 37} bytes]` : null,
      joined_at: START - id * 86_400,
    })),
  },
};

export const DEMO_TABLES = Object.keys(TABLES).sort();

/** Orders values as SQLite does: NULL, then numbers, then text. */
function compareCells(a: Cell, b: Cell): number {
  const rank = (value: Cell) => (value === null ? 0 : typeof value === "string" ? 2 : 1);
  if (rank(a) !== rank(b)) return rank(a) - rank(b);
  if (a === null || b === null || a === b) return 0;
  return a < b ? -1 : 1;
}

export function getDemoRows({ table, page, search, sort }: RowsQuery): RowsResult {
  const { columns, rows } = TABLES[table];
  const text = search.toLowerCase();
  const found = rows.filter((row) =>
    Object.values(row).some((value) => value !== null && String(value).toLowerCase().includes(text)),
  );
  if (sort) {
    const direction = sort.direction === "asc" ? 1 : -1;
    found.sort((a, b) => direction * compareCells(a[sort.column], b[sort.column]));
  }
  const start = page * PAGE_SIZE;
  return {
    columns,
    rows: found.slice(start, start + PAGE_SIZE),
    hasMore: found.length > start + PAGE_SIZE,
    total: found.length,
  };
}
