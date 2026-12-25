/**
 * Kho dữ liệu người chơi trên máy chủ (23/12): web và APK cùng đọc ghi. Chỉ chạy trên máy chủ.
 * Luật nhận quà, thư, bộ bài không chép lại: `onData` cho các hàm sẵn có của web chạy trên dữ liệu của tài khoản.
 */
import type { Sql } from "./db";
import type { Push, Pushed } from "./sync-engine.ts";
import { canMerge, HISTORY_KEY, KEY_OK, MAIL_KEY, mergeHistory, mergeKey, mergeMail, slimHistory } from "./sync-merge.ts";

export type Data = Record<string, string>;
/** `sent`: lần gửi cuối kho đã nhận của từng máy web (cột `push_id`, JSON {máy: mã}). */
export type State = { rev: number; data: Data; sent: Record<string, string> };
/** Kho tối đa (ký tự). Vercel chặn câu trả lời quá 4,5 MB: kho to hơn mức này là tài khoản đó hết đăng nhập được. */
export const STATE_MAX = 2_400_000;
/** Số máy web được nhớ lần gửi cuối. */
const DEVICES = 40;
const PUSH_ID = /^([a-z0-9]{1,24})\.[a-z0-9]{1,24}$/;

/** Cờ "đã chuyển sang bộ bài Khởi đầu" (`deck.ts` startOver). Thiếu cờ này thì lần đọc bộ bài đầu tiên XOÁ sạch lá sở hữu. */
const STARTER_KEY = "clash-starter-v1";

function parse(text: string | null | undefined): Data {
  try {
    const raw = JSON.parse(text || "{}") as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).filter(([k, v]) => KEY_OK.test(k) && typeof v === "string")) as Data;
  } catch {
    return {};
  }
}

const parseSent = (text: string | null): Record<string, string> =>
  Object.fromEntries(Object.entries(text?.startsWith("{") ? (JSON.parse(text) as Record<string, unknown>) : {}).filter(([, v]) => typeof v === "string")) as Record<string, string>;

/** Dòng đang có; chưa có thì null. */
export async function peekState(sql: Sql, name: string): Promise<State | null> {
  const [row] = await sql<{ rev: number; data: string; push_id: string | null }>`select rev, data, push_id from clash_account_state where name_key = ${name}`;
  // Tài khoản có từ sau bộ bài Khởi đầu nên cờ luôn đúng; thiếu là vì APK dùng kho trước khi web gửi lên lần nào.
  return row ? { rev: Number(row.rev), data: { [STARTER_KEY]: "1", ...parse(row.data) }, sent: parseSent(row.push_id) } : null;
}

/** Dòng của tài khoản; lần đầu lấy từ gói đã cất lúc đăng xuất. */
export async function readState(sql: Sql, name: string, now = Date.now()): Promise<State> {
  const found = await peekState(sql, name);
  if (found) return found;
  const [account] = await sql<{ data: string | null }>`select data from clash_accounts where name_key = ${name}`;
  await sql`insert into clash_account_state (name_key, rev, data, updated_at)
    values (${name}, 1, ${JSON.stringify(trim(parse(account?.data)))}, ${now}) on conflict (name_key) do nothing`;
  return (await peekState(sql, name))!;
}

/** Lịch sử trong kho luôn được gọt: gộp nhiều máy thì chi tiết cộng dồn, không gọt là kho phình tới mức không ghi được nữa. */
function trim(data: Data): Data {
  const book = data[HISTORY_KEY];
  return book === undefined ? data : { ...data, [HISTORY_KEY]: slimHistory(book) };
}

/** Ghi khi kho vẫn ở `rev`. Trả rev mới, hoặc null nếu đã có người ghi trước. */
export async function writeState(sql: Sql, name: string, rev: number, data: Data, now = Date.now(), sent: Record<string, string> | null = null): Promise<number | null> {
  const text = JSON.stringify(trim(data));
  if (text.length > STATE_MAX) throw new Error("du-lieu-qua-lon");
  const rows = await sql<{ rev: number }>`update clash_account_state set rev = rev + 1, backup = data, data = ${text}, updated_at = ${now},
      push_id = coalesce(${sent && JSON.stringify(sent)}, push_id)
    where name_key = ${name} and rev = ${rev} returning rev`;
  return rows[0] ? Number(rows[0].rev) : null;
}

export type { Push, Pushed };

/** Máy web gửi phần đã đổi. Máy đang cũ hơn kho thì không ghi, gửi lại cả kho để máy gộp. */
export async function pushState(sql: Sql, name: string, push: Push): Promise<Pushed> {
  const [, device] = PUSH_ID.exec(typeof push.id === "string" ? push.id : "") ?? [];
  const behind = (state: State): Pushed => ({ ok: false, rev: state.rev, data: state.data, last: (device && Object.hasOwn(state.sent, device) && state.sent[device]) || null });
  const now = await readState(sql, name);
  if (push.rev !== now.rev) return behind(now);
  const set = parse(JSON.stringify(push.set ?? {}));
  // Lịch sử trận và thư không bao giờ bị máy ghi mất: gộp với bản đang cất.
  const fix: Data = {};
  for (const [key, merge] of [[HISTORY_KEY, mergeHistory], [MAIL_KEY, mergeMail]] as const) {
    if (set[key] === undefined || now.data[key] === undefined) continue;
    const both = merge(now.data[key], set[key])!;
    if (both !== set[key]) fix[key] = set[key] = both;
  }
  const del = Array.isArray(push.del) ? push.del.filter((k) => typeof k === "string" && k !== HISTORY_KEY && k !== MAIL_KEY && k !== STARTER_KEY) : [];
  const data = trim({ ...now.data, ...set });
  for (const key of del) delete data[key];
  const keys = Object.keys(data);
  // Không đổi gì thì không tăng `rev` (máy khác khỏi phải tải lại cả kho).
  if (keys.length === Object.keys(now.data).length && keys.every((k) => data[k] === now.data[k])) return { ok: true, rev: now.rev, fix };
  let sent: Record<string, string> | null = null;
  if (device) {
    const { [device]: _old, ...others } = now.sent;
    sent = Object.fromEntries([...Object.entries(others).slice(1 - DEVICES), [device, push.id]]);
  }
  const rev = await writeState(sql, name, now.rev, data, Date.now(), sent);
  return rev === null ? behind(await readState(sql, name)) : { ok: true, rev, fix };
}

/**
 * Gói đăng xuất (trang cũ chưa tải lại, hay bản web trước khi có đồng bộ) mang thay đổi mà kho chưa có: gộp vào, không
 * bỏ. Không gộp được thì ném lỗi, để máy không dọn dữ liệu.
 */
export async function foldBundle(sql: Sql, name: string, bundle: string | null): Promise<void> {
  const incoming = parse(bundle);
  for (let i = 0; i < 8; i += 1) {
    const now = await peekState(sql, name);
    if (!now) return; // chưa có kho: gói sẽ thành kho ở lần đọc đầu
    const data = { ...now.data };
    for (const [key, value] of Object.entries(incoming)) {
      const old = data[key];
      data[key] = old !== undefined && canMerge(key) ? mergeKey(key, value, old, undefined) : value;
    }
    if (Object.entries(data).every(([k, v]) => now.data[k] === v)) return;
    if ((await writeState(sql, name, now.rev, data)) !== null) return;
  }
  throw new Error("ban-ghi");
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
  for (let i = 0; i < 8; i += 1) {
    const now = await readState(sql, name);
    const made = onData(now.data, work);
    if (JSON.stringify(made.data) === JSON.stringify(now.data)) return made.out;
    if ((await writeState(sql, name, now.rev, made.data)) !== null) return made.out;
  }
  throw new Error("ban-ghi");
}
