/**
 * Gộp dữ liệu hai nơi (máy và máy chủ), hàm thuần. Nguyên tắc: khi không chắc thì giữ cả hai, thà dư còn hơn mất.
 * `base` là giá trị lần khớp gần nhất (không biết thì undefined).
 */
export const HISTORY_KEY = "clash-match-history";
export const MAIL_KEY = "clash-mail";
/** Khoá cần nhớ nguyên giá trị lần khớp trước để cộng trừ đúng phần mỗi bên đã đổi. */
export const COUNTED = ["clash-stars", "clash-owned", "clash-rentals"];
/** Khoá gộp được mà không cần biết giá trị gốc. */
export const MERGED = [HISTORY_KEY, MAIL_KEY, "clash-profile", "clash-deck-book"];
/** Lịch sử gửi lên tối đa chừng này ký tự. */
export const HISTORY_MAX = 800_000;

const json = <T>(text: string | undefined): T | undefined => {
  try {
    return text === undefined ? undefined : (JSON.parse(text) as T);
  } catch {
    return undefined;
  }
};

type Match = { id: string; endedAt: number; log?: string[]; events?: unknown[] };
type Book = { version: number; matches: Match[] };

/** Lịch sử trận: gộp theo mã trận, giữ 40 ván mới nhất. Ván trùng mã thì lấy bản nhiều chi tiết hơn. */
export function mergeHistory(a: string | undefined, b: string | undefined): string | undefined {
  const x = json<Book>(a);
  const y = json<Book>(b);
  if (!x?.matches) return y?.matches ? b : (a ?? b);
  if (!y?.matches) return a;
  const size = (m: Match) => (m.log?.length ?? 0) + (m.events?.length ?? 0);
  const all = new Map<string, Match>();
  for (const row of [...x.matches, ...y.matches]) {
    const old = all.get(row.id);
    if (!old || size(row) > size(old)) all.set(row.id, row);
  }
  return JSON.stringify({ version: x.version, matches: [...all.values()].sort((p, q) => p.endedAt - q.endedAt).slice(-40) });
}

/** Bản gửi đi của lịch sử: quá lớn thì bỏ chi tiết từ ván cũ nhất. Bản trên máy giữ nguyên. */
export function slimHistory(value: string, max = HISTORY_MAX): string {
  const book = json<Book>(value);
  if (value.length <= max || !book?.matches) return value;
  const rows = book.matches.map((m) => ({ ...m }));
  let size = value.length;
  for (const field of ["events", "log"] as const)
    for (const row of rows) {
      if (size <= max) break;
      size -= JSON.stringify(row[field] ?? []).length - 2;
      row[field] = [];
    }
  return JSON.stringify({ ...book, matches: rows });
}

type Letter = { got: number; read: boolean; claimed: boolean; gone: boolean };

/** Thư: đã đọc / đã nhận / đã xoá ở đâu cũng tính (quà không nhận được hai lần). */
export function mergeMail(a: string | undefined, b: string | undefined): string | undefined {
  const x = json<Record<string, Letter>>(a);
  const y = json<Record<string, Letter>>(b);
  if (!x) return y ? b : (a ?? b);
  if (!y) return a;
  const out: Record<string, Letter> = { ...y };
  for (const [id, mine] of Object.entries(x)) {
    const other = out[id];
    out[id] = other
      ? { got: Math.min(mine.got, other.got), read: mine.read || other.read, claimed: mine.claimed || other.claimed, gone: mine.gone || other.gone }
      : mine;
  }
  return JSON.stringify(out);
}

/** Danh sách lặp (mỗi phần tử một bản): số bản = bên kia + phần bên này đã đổi; không có gốc thì lấy bên nhiều hơn. */
function mergeList(mine: unknown[], theirs: unknown[], base: unknown[] | undefined): string {
  const count = (list: unknown[]) => {
    const map = new Map<string, number>();
    for (const one of list) map.set(JSON.stringify(one), (map.get(JSON.stringify(one)) ?? 0) + 1);
    return map;
  };
  const x = count(mine);
  const y = count(theirs);
  const z = base ? count(base) : undefined;
  const out: unknown[] = [];
  for (const key of new Set([...y.keys(), ...x.keys()])) {
    const n = z ? (y.get(key) ?? 0) + (x.get(key) ?? 0) - (z.get(key) ?? 0) : Math.max(x.get(key) ?? 0, y.get(key) ?? 0);
    for (let i = 0; i < n; i += 1) out.push(JSON.parse(key));
  }
  return JSON.stringify(out);
}

type Profile = { games: number; recent: Array<{ mid: string; at: number }> };

function mergeProfile(a: string, b: string): string {
  const x = json<Profile>(a);
  const y = json<Profile>(b);
  if (!x?.recent) return b;
  if (!y?.recent) return a;
  const all = new Map([...x.recent, ...y.recent].map((g) => [g.mid, g]));
  const top = x.games > y.games ? x : y;
  return JSON.stringify({ ...top, recent: [...all.values()].sort((p, q) => q.at - p.at).slice(0, 10) });
}

type Deck = { n: number; at?: number };
type DeckBook = { decks: Deck[]; active: number | null };

/** Bộ bài: gộp theo số bộ, bộ sửa sau thắng. */
function mergeDecks(mine: string, theirs: string): string {
  const x = json<DeckBook>(mine);
  const y = json<DeckBook>(theirs);
  if (!x?.decks) return theirs;
  if (!y?.decks) return mine;
  const all = new Map<number, Deck>(y.decks.map((d) => [d.n, d]));
  for (const d of x.decks) if (!all.has(d.n) || (d.at ?? 0) > (all.get(d.n)!.at ?? 0)) all.set(d.n, d);
  return JSON.stringify({ decks: [...all.values()].sort((p, q) => p.n - q.n), active: y.active ?? x.active });
}

/** Cả hai bên cùng đổi một khoá. Khoá không biết cách gộp thì lấy bản trên máy chủ. */
export function mergeKey(key: string, mine: string, theirs: string, base: string | undefined): string {
  if (key === HISTORY_KEY) return mergeHistory(mine, theirs)!;
  if (key === MAIL_KEY) return mergeMail(mine, theirs)!;
  if (key === "clash-profile") return mergeProfile(mine, theirs);
  if (key === "clash-deck-book") return mergeDecks(mine, theirs);
  if (key === "clash-stars") {
    const x = Number(mine) || 0;
    const y = Number(theirs) || 0;
    return String(base === undefined ? Math.max(x, y) : Math.max(0, y + x - (Number(base) || 0)));
  }
  if (COUNTED.includes(key)) {
    const x = json<unknown[]>(mine);
    const y = json<unknown[]>(theirs);
    if (Array.isArray(x) && Array.isArray(y)) return mergeList(x, y, json<unknown[]>(base));
  }
  return theirs;
}

/** FNV-1a, đủ để biết một khoá có đổi không. */
export function hashOf(value: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) h = Math.imul(h ^ value.charCodeAt(i), 0x01000193);
  return `${value.length}:${(h >>> 0).toString(36)}`;
}
