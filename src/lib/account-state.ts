/**
 * Kho dữ liệu người chơi trên máy chủ (23/12): web và APK cùng đọc ghi. Chỉ chạy trên máy chủ.
 * Luật nhận quà, thư, bộ bài không chép lại: `onData` cho các hàm sẵn có của web chạy trên dữ liệu của tài khoản.
 */
import type { Sql } from "./db";

export type Data = Record<string, string>;
export type State = { rev: number; data: Data };
export const STATE_MAX = 3_500_000;
const KEY_OK = /^clash-[a-z0-9-]{1,60}$/;

function parse(text: string | null | undefined): Data {
  try {
    const raw = JSON.parse(text || "{}") as Record<string, unknown>;
    return Object.fromEntries(Object.entries(raw).filter(([k, v]) => KEY_OK.test(k) && typeof v === "string")) as Data;
  } catch {
    return {};
  }
}

/** Dòng đang có; chưa có thì null. */
export async function peekState(sql: Sql, name: string): Promise<State | null> {
  const [row] = await sql<{ rev: number; data: string }>`select rev, data from clash_account_state where name_key = ${name}`;
  return row ? { rev: Number(row.rev), data: parse(row.data) } : null;
}

/** Dòng của tài khoản; lần đầu lấy từ gói đã cất lúc đăng xuất. */
export async function readState(sql: Sql, name: string, now = Date.now()): Promise<State> {
  const found = await peekState(sql, name);
  if (found) return found;
  const [account] = await sql<{ data: string | null }>`select data from clash_accounts where name_key = ${name}`;
  await sql`insert into clash_account_state (name_key, rev, data, updated_at)
    values (${name}, 1, ${JSON.stringify(parse(account?.data))}, ${now}) on conflict (name_key) do nothing`;
  return (await peekState(sql, name))!;
}

/** Ghi khi kho vẫn ở `rev`. Trả rev mới, hoặc null nếu đã có người ghi trước. */
export async function writeState(sql: Sql, name: string, rev: number, data: Data, now = Date.now()): Promise<number | null> {
  const text = JSON.stringify(data);
  if (text.length > STATE_MAX) throw new Error("du-lieu-qua-lon");
  const rows = await sql<{ rev: number }>`update clash_account_state set rev = rev + 1, data = ${text}, updated_at = ${now}
    where name_key = ${name} and rev = ${rev} returning rev`;
  return rows[0] ? Number(rows[0].rev) : null;
}

export type Push = { rev: number; set: Data; del: string[] };
export type Pushed = { ok: true; rev: number } | { ok: false; rev: number; data: Data };

/** Máy web gửi phần đã đổi. Máy đang cũ hơn kho thì không ghi, gửi lại cả kho để máy gộp. */
export async function pushState(sql: Sql, name: string, push: Push): Promise<Pushed> {
  const now = await readState(sql, name);
  if (push.rev !== now.rev) return { ok: false, rev: now.rev, data: now.data };
  const set = parse(JSON.stringify(push.set ?? {}));
  const del = Array.isArray(push.del) ? push.del.filter((k) => typeof k === "string") : [];
  if (!Object.keys(set).length && !del.length) return { ok: true, rev: now.rev };
  const data = { ...now.data, ...set };
  for (const key of del) delete data[key];
  const rev = await writeState(sql, name, now.rev, data);
  if (rev !== null) return { ok: true, rev };
  const later = await readState(sql, name);
  return { ok: false, rev: later.rev, data: later.data };
}

/**
 * Chạy `work` (đồng bộ, không await) với `localStorage` là dữ liệu của tài khoản. Vì không có await ở giữa,
 * yêu cầu khác không chen vào được.
 */
export function onData<T>(data: Data, work: () => T): { out: T; data: Data } {
  const map = new Map(Object.entries(data));
  const fake = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, String(v)),
    removeItem: (k: string) => void map.delete(k),
    key: (i: number) => [...map.keys()][i] ?? null,
    clear: () => map.clear(),
    get length() {
      return map.size;
    },
  };
  const before = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { value: fake, configurable: true, writable: true });
  try {
    return { out: work(), data: Object.fromEntries(map) };
  } finally {
    if (before) Object.defineProperty(globalThis, "localStorage", before);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  }
}

/** Làm một việc đổi dữ liệu rồi ghi; vướng máy khác ghi trước thì làm lại trên bản mới. */
export async function change<T>(sql: Sql, name: string, work: () => T): Promise<T> {
  for (let i = 0; i < 4; i += 1) {
    const now = await readState(sql, name);
    const made = onData(now.data, work);
    if (JSON.stringify(made.data) === JSON.stringify(now.data)) return made.out;
    if ((await writeState(sql, name, now.rev, made.data)) !== null) return made.out;
  }
  throw new Error("ban-ghi");
}
