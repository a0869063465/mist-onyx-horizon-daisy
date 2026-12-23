/**
 * Kho dữ liệu người chơi trên máy chủ (23/12): web và APK cùng đọc ghi. Chỉ chạy trên máy chủ.
 * Luật nhận quà, thư, bộ bài không chép lại: `onData` cho các hàm sẵn có của web chạy trên dữ liệu của tài khoản.
 */
import type { Sql } from "./db";
import type { Push, Pushed } from "./sync-engine.ts";
import { COUNTED, HISTORY_KEY, MAIL_KEY, mergeHistory, MERGED, mergeKey, mergeMail } from "./sync-merge.ts";

export type Data = Record<string, string>;
export type State = { rev: number; data: Data };
export const STATE_MAX = 3_500_000;
// Mọi khoá `clash-*` máy gửi đều phải giữ: lọc mất khoá nào là máy sẽ tưởng kho đã xoá khoá đó.
const KEY_OK = /^clash-[\s\S]{1,120}$/;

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
export async function writeState(sql: Sql, name: string, rev: number, data: Data, now = Date.now(), pushId: string | null = null): Promise<number | null> {
  const text = JSON.stringify(data);
  if (text.length > STATE_MAX) throw new Error("du-lieu-qua-lon");
  const rows = await sql<{ rev: number }>`update clash_account_state set rev = rev + 1, backup = data, data = ${text}, updated_at = ${now}, push_id = coalesce(${pushId}, push_id)
    where name_key = ${name} and rev = ${rev} returning rev`;
  return rows[0] ? Number(rows[0].rev) : null;
}

export type { Push, Pushed };

async function conflict(sql: Sql, name: string): Promise<Pushed> {
  const state = await readState(sql, name);
  const [row] = await sql<{ push_id: string | null }>`select push_id from clash_account_state where name_key = ${name}`;
  return { ok: false, rev: state.rev, data: state.data, last: row?.push_id ?? null };
}

/** Máy web gửi phần đã đổi. Máy đang cũ hơn kho thì không ghi, gửi lại cả kho để máy gộp. */
export async function pushState(sql: Sql, name: string, push: Push): Promise<Pushed> {
  const now = await readState(sql, name);
  if (push.rev !== now.rev) return conflict(sql, name);
  const set = parse(JSON.stringify(push.set ?? {}));
  // Lịch sử trận và thư không bao giờ bị máy ghi mất: gộp với bản đang cất.
  const fix: Data = {};
  for (const [key, merge] of [[HISTORY_KEY, mergeHistory], [MAIL_KEY, mergeMail]] as const) {
    if (set[key] === undefined || now.data[key] === undefined) continue;
    const both = merge(set[key], now.data[key])!;
    if (both !== set[key]) fix[key] = set[key] = both;
  }
  const del = Array.isArray(push.del) ? push.del.filter((k) => typeof k === "string" && k !== HISTORY_KEY && k !== MAIL_KEY) : [];
  if (!Object.keys(set).length && !del.length) return { ok: true, rev: now.rev };
  const data = { ...now.data, ...set };
  for (const key of del) delete data[key];
  const rev = await writeState(sql, name, now.rev, data, Date.now(), typeof push.id === "string" ? push.id.slice(0, 60) : null);
  return rev === null ? conflict(sql, name) : { ok: true, rev, fix };
}

/**
 * Gói đăng xuất (trang cũ chưa tải lại, hay bản web trước khi có đồng bộ) mang thay đổi mà kho chưa có: gộp vào, không
 * bỏ. Trang mới đã đồng bộ trước khi đăng xuất nên gói trùng với kho, không đổi gì.
 */
export async function foldBundle(sql: Sql, name: string, bundle: string | null): Promise<void> {
  const incoming = parse(bundle);
  for (let i = 0; i < 4; i += 1) {
    const now = await peekState(sql, name);
    if (!now) return; // chưa có kho: gói sẽ thành kho ở lần đọc đầu
    const data = { ...now.data };
    for (const [key, value] of Object.entries(incoming)) {
      const old = data[key];
      data[key] = old !== undefined && (MERGED.includes(key) || COUNTED.includes(key)) ? mergeKey(key, value, old, undefined) : value;
    }
    if (Object.entries(data).every(([k, v]) => now.data[k] === v)) return;
    if ((await writeState(sql, name, now.rev, data)) !== null) return;
  }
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
