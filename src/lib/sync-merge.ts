/**
 * Gộp dữ liệu hai nơi (máy và máy chủ), hàm thuần. Nguyên tắc: khi không chắc thì giữ cả hai, thà dư còn hơn mất.
 * `base` là giá trị lần khớp gần nhất (không biết thì undefined). Dữ liệu vào có thể hỏng hoặc do máy lạ gửi: không
 * hàm nào ở đây được ném lỗi, vì một lỗi là tài khoản đó hết đồng bộ được.
 */
export const HISTORY_KEY = "clash-match-history";
export const MAIL_KEY = "clash-mail";
/** Lịch sử gửi lên tối đa chừng này ký tự. */
export const HISTORY_MAX = 800_000;
/** Khoá kho nhận. Máy lọc bằng đúng luật này: khoá kho không giữ mà máy tưởng đã gửi thì lần sau máy sẽ xoá theo. */
export const KEY_OK = /^clash-[\s\S]{1,120}$/;

type Row = Record<string, unknown>;
const isRow = (v: unknown): v is Row => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);

function json(text: string | undefined): unknown {
  try {
    return text === undefined ? undefined : JSON.parse(text);
  } catch {
    return undefined;
  }
}
const rowOf = (text: string | undefined): Row | undefined => {
  const raw = json(text);
  return isRow(raw) ? raw : undefined;
};
const listOf = (text: string | undefined): unknown[] | undefined => {
  const raw = json(text);
  return Array.isArray(raw) ? raw : undefined;
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// ---- Lịch sử trận, thư: gộp được mà không cần biết giá trị gốc ----

type Match = Row & { id: string; endedAt?: number; log?: unknown[]; events?: unknown[] };

function matchesOf(text: string | undefined): Match[] | undefined {
  const rows = rowOf(text)?.matches;
  return Array.isArray(rows) ? rows.filter((m): m is Match => isRow(m) && typeof m.id === "string") : undefined;
}
const isBoard = (e: unknown): e is Row => isRow(e) && Boolean(e.look || e.seen);
/** Bản chụp bàn cờ (`look`, `seen`) cũng là chi tiết: bản đã gọt phần này thua bản còn đủ. */
const detail = (m: Match) => (Array.isArray(m.log) ? m.log.length : 0) + (Array.isArray(m.events) ? m.events.length + m.events.filter(isBoard).length : 0);

/** Lịch sử trận: gộp theo mã trận, giữ 40 ván mới nhất. Ván trùng mã thì lấy bản nhiều chi tiết hơn (bằng nhau: `a`). */
export function mergeHistory(a: string | undefined, b: string | undefined): string | undefined {
  const x = matchesOf(a);
  const y = matchesOf(b);
  if (!x) return y ? b : (a ?? b);
  if (!y) return a;
  const all = new Map<string, Match>();
  for (const row of [...x, ...y]) {
    const old = all.get(row.id);
    if (!old || detail(row) > detail(old)) all.set(row.id, row);
  }
  const version = rowOf(a)!.version ?? rowOf(b)!.version ?? 1;
  return JSON.stringify({ version, matches: [...all.values()].sort((p, q) => num(p.endedAt) - num(q.endedAt) || (p.id < q.id ? -1 : 1)).slice(-40) });
}

/** Mọi ván của `mine` đều đã có ở `theirs` (chi tiết có thể đã bị gọt): không cần gửi lại. */
export function historyCovered(mine: string, theirs: string): boolean {
  const have = new Set((matchesOf(theirs) ?? []).map((m) => m.id));
  return (matchesOf(mine) ?? []).every((m) => have.has(m.id));
}

/** Lịch sử quá lớn thì bỏ chi tiết từ ván cũ nhất (bản chụp bàn cờ trước, rồi mới tới diễn biến); bản đầy đủ chỉ còn trên máy đã đánh. */
export function slimHistory(value: string, max = HISTORY_MAX): string {
  if (value.length <= max) return value;
  const book = rowOf(value);
  const rows = matchesOf(value)?.map((m) => ({ ...m }));
  if (!book || !rows) return value;
  let size = value.length;
  for (const row of rows) {
    if (size <= max) break;
    if (!Array.isArray(row.events) || !row.events.some(isBoard)) continue;
    const thin = row.events.map((e) => {
      if (!isBoard(e)) return e;
      const { look: _look, seen: _seen, ...rest } = e;
      return rest;
    });
    size -= JSON.stringify(row.events).length - JSON.stringify(thin).length;
    row.events = thin;
  }
  for (const field of ["events", "log"] as const)
    for (const row of rows) {
      if (size <= max) break;
      size -= JSON.stringify(row[field] ?? []).length - 2;
      row[field] = [];
    }
  return JSON.stringify({ ...book, matches: rows });
}

/** Thư: đã đọc / đã nhận / đã xoá ở đâu cũng tính (quà không nhận được hai lần). */
export function mergeMail(a: string | undefined, b: string | undefined): string | undefined {
  const x = rowOf(a);
  const y = rowOf(b);
  if (!x) return y ? b : (a ?? b);
  if (!y) return a;
  const out = new Map<string, unknown>();
  for (const id of new Set([...Object.keys(x), ...Object.keys(y)])) {
    const p = x[id];
    const q = y[id];
    if (!isRow(p) || !isRow(q)) {
      if (isRow(p) || isRow(q)) out.set(id, isRow(p) ? p : q);
      continue;
    }
    const got = [p.got, q.got].filter((t): t is number => typeof t === "number" && Number.isFinite(t));
    const either = (k: string) => Boolean(p[k]) || Boolean(q[k]);
    out.set(id, { got: got.length ? Math.min(...got) : 0, read: either("read"), claimed: either("claimed"), gone: either("gone") });
  }
  return JSON.stringify(Object.fromEntries(out));
}

// ---- Khoá cần biết giá trị gốc để cộng trừ đúng phần mỗi bên đã đổi ----

type Merge = (mine: string, theirs: string, base: string | undefined) => string;

/** Một số: bên kia + phần bên này đã đổi. Không có gốc thì lấy số lớn hơn. */
const sum = (mine: unknown, theirs: unknown, base: number | undefined) => (base === undefined ? Math.max(num(mine), num(theirs)) : Math.max(0, num(theirs) + num(mine) - base));

const count =
  (max: number): Merge =>
  (mine, theirs, base) =>
    String(Math.min(max, sum(Number(mine) || 0, Number(theirs) || 0, base === undefined ? undefined : Number(base) || 0)));

/** Danh sách: số bản = bên kia + phần bên này đã đổi; không có gốc thì lấy bên nhiều hơn. `once`: mỗi thứ một bản. */
const list =
  (once: boolean): Merge =>
  (mine, theirs, base) => {
    const x = listOf(mine);
    const y = listOf(theirs);
    if (!x || !y) return x ? mine : theirs;
    const tally = (rows: unknown[]) => {
      const map = new Map<string, number>();
      for (const one of rows) map.set(JSON.stringify(one), (map.get(JSON.stringify(one)) ?? 0) + 1);
      return map;
    };
    const [p, q] = [tally(x), tally(y)];
    const z = listOf(base) && tally(listOf(base)!);
    const out: unknown[] = [];
    for (const key of new Set([...q.keys(), ...p.keys()])) {
      const n = sum(p.get(key) ?? 0, q.get(key) ?? 0, z ? (z.get(key) ?? 0) : undefined);
      for (let i = 0; i < (once ? Math.min(1, n) : n); i += 1) out.push(JSON.parse(key));
    }
    return JSON.stringify(out);
  };

/** Danh sách chỉ thêm, không bớt (đã xem, đã nhận, đã học). */
const union: Merge = (mine, theirs) => {
  const x = listOf(mine);
  const y = listOf(theirs);
  if (!x || !y) return x ? mine : theirs;
  return JSON.stringify([...new Set([...y, ...x].map((one) => JSON.stringify(one)))].map((one) => JSON.parse(one) as unknown));
};

/** Bảng đếm {tên: số}. */
function counts(mine: unknown, theirs: unknown, base: unknown, known: boolean): Row {
  const [x, y, z] = [mine, theirs, base].map((v) => (isRow(v) ? v : {}));
  return Object.fromEntries([...new Set([...Object.keys(y!), ...Object.keys(x!)])].map((k) => [k, sum(x![k], y![k], known ? num(z![k]) : undefined)]));
}

/** Bọc phép gộp hai bảng: bảng hỏng thì lấy bảng còn đọc được. */
const rows =
  (merge: (x: Row, y: Row, z: Row | undefined) => Row): Merge =>
  (mine, theirs, base) => {
    const x = rowOf(mine);
    const y = rowOf(theirs);
    return x && y ? JSON.stringify(merge(x, y, rowOf(base))) : x ? mine : theirs;
  };

const habits = rows((x, y, z) => counts(x, y, z, Boolean(z)));

const hints = rows((x, y) => ({ n: counts(x.n, y.n, undefined, false), seen: { ...(isRow(x.seen) ? x.seen : {}), ...(isRow(y.seen) ? y.seen : {}) } }));

/** Hồ sơ: số trận cộng phần mỗi bên; chuỗi thắng theo bên có trận mới nhất, kỷ lục lấy cao hơn. */
const profile = rows((x, y, z) => {
  const recent = (row: Row) => (Array.isArray(row.recent) ? row.recent.filter(isRow) : []);
  const all = new Map<unknown, Row>();
  for (const game of [...recent(y), ...recent(x)]) if (!all.get(game.mid) || game.replay === true) all.set(game.mid, game);
  const games = [...all.values()].sort((p, q) => num(q.at) - num(p.at)).slice(0, 10);
  const last = (row: Row) => Math.max(0, ...recent(row).filter((g) => g.mode === "quick" || g.mode === "custom").map((g) => num(g.at)));
  const live = last(x) > last(y) ? x : y;
  const out: Row = { ...x, ...y, streak: live.streak, best: Math.max(num(x.best), num(y.best)) };
  for (const key of ["games", "wins", "turns", "turnGames"]) if (key in x || key in y) out[key] = sum(x[key], y[key], z ? num(z[key]) : undefined);
  for (const key of ["modes", "covers", "winsBy"]) if (key in x || key in y) out[key] = counts(x[key], y[key], z?.[key], Boolean(z));
  if (isRow(x.chain) || isRow(y.chain)) {
    const best = Math.max(...[x, y].map((row) => (isRow(row.chain) ? num(row.chain.best) : 0)));
    out.chain = { ...((live.chain ?? x.chain ?? y.chain) as Row), best };
  }
  return { ...out, recent: games };
});

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((one): one is string => typeof one === "string") : []);

/** Nhiệm vụ ngày: hai bên khác ngày thì lấy ngày sau. */
const day = rows((x, y, z) => {
  if (x.day !== y.day) return String(x.day) > String(y.day) ? x : y;
  // Gốc của ngày khác thì ngày này cả hai bên đều đếm từ 0.
  const from = (key: string) => (z ? (z.day === x.day ? num(z[key]) : 0) : undefined);
  return { ...y, played: sum(x.played, y.played, from("played")), pvp: sum(x.pvp, y.pvp, from("pvp")), claimed: [...new Set([...strings(y.claimed), ...strings(x.claimed)])] };
});

const WEEK = 7 * 24 * 3600 * 1000;
/** Nhiệm vụ tuần: hai tuần chồng lên nhau thì cộng tiến độ, tuần bắt đầu sớm hơn tính tiếp. */
const week = rows((x, y, z) => {
  if (Math.abs(num(x.start) - num(y.start)) >= WEEK) return num(x.start) > num(y.start) ? x : y;
  const from = z && (z.start === x.start || z.start === y.start) ? z : {};
  // Không có gốc mà cùng mốc bắt đầu: hai bên cùng một nguồn, không cộng chồng.
  const known = Boolean(z) || x.start !== y.start;
  return { ...y, start: Math.min(num(x.start), num(y.start)), done: counts(x.done, y.done, from.done, known), claims: counts(x.claims, y.claims, from.claims, known) };
});

/** Trận đã tính vào nhiệm vụ (kho nhiệm vụ giữ 40 mã). */
const mids = rows((x, y) => ({ ...y, mids: [...new Set([...strings(y.mids), ...strings(x.mids)])].slice(-80) }));

const appraisal = rows((x, y) =>
  Object.fromEntries(
    [...new Set([...Object.keys(y), ...Object.keys(x)])].map((id) => {
      const [p, q] = [x[id], y[id]].map((v) => (isRow(v) ? v : {}));
      const trials = [...new Set([...(Array.isArray(q!.trials) ? q!.trials : []), ...(Array.isArray(p!.trials) ? p!.trials : [])])];
      return [id, { ...p, ...q, quiz: Boolean(p!.quiz || q!.quiz), trials, paid: Boolean(p!.paid || q!.paid) }];
    }),
  ),
);

type Deck = Row & { n: number };
const decksOf = (row: Row | undefined): Deck[] => (Array.isArray(row?.decks) ? row.decks.filter((d): d is Deck => isRow(d) && Number.isInteger(d.n)) : []);
const cards = (d: Row) => [d.monsters, d.spells];

/**
 * Bộ bài: gộp theo số bộ, từng phần (tên, bìa, yêu thích, lá). Hai bên cùng xếp lại lá của một bộ, hoặc cùng tạo bộ mới
 * trùng số, thì giữ cả hai: bản kia thành một bộ thêm. Bộ một bên xoá mà bên kia không sửa thì xoá.
 */
const decks = rows((x, y, z) => {
  const known = Boolean(z);
  const at = (list: Deck[]) => new Map(list.map((d) => [d.n, d]));
  const [mine, theirs, base] = [at(decksOf(x)), at(decksOf(y)), at(decksOf(z))];
  const out: Deck[] = [];
  const spare: Deck[] = [];
  for (const n of new Set([...theirs.keys(), ...mine.keys()])) {
    const a = mine.get(n);
    const b = theirs.get(n);
    const o = base.get(n);
    if (!a || !b) {
      const left = (a ?? b)!;
      if (!known || !o || !same(left, o)) out.push(left);
    } else if (same(a, b)) out.push(b);
    else if (o || (!known && a.name === b.name)) {
      const newer = num(a.at) > num(b.at) ? a : b;
      // Từng phần: bên nào đổi so với gốc thì lấy bên đó; cả hai đổi thì lấy bên sửa sau.
      const pick = (part: (d: Row) => unknown) => (!o ? newer : same(part(a), part(o)) ? b : same(part(b), part(o)) ? a : newer);
      const made: Deck = { ...newer };
      for (const key of ["name", "fav", "cover", "coverSet", "at"]) {
        const from = key === "at" ? newer : pick((d) => d[key]);
        if (from[key] === undefined) delete made[key];
        else made[key] = from[key];
      }
      const kept = pick(cards);
      made.monsters = kept.monsters;
      made.spells = kept.spells;
      out.push(made);
      const other = kept === a ? b : a;
      if (o && !same(cards(a), cards(b)) && !same(cards(other), cards(o))) spare.push({ ...other, fav: undefined });
    } else {
      out.push(b);
      spare.push(a);
    }
  }
  const moved = new Map<number, number>();
  for (const row of spare) {
    if (out.some((d) => same(cards(d), cards(row)) && d.name === row.name)) continue;
    const n = Math.max(0, ...out.map((d) => d.n), ...mine.keys(), ...theirs.keys()) + 1;
    if (row === mine.get(row.n)) moved.set(row.n, n);
    out.push({ ...row, n });
  }
  // Bộ đang chọn: chỉ một bên đổi thì theo bên đó.
  const wanted = z && y.active === z.active ? (moved.get(Number(x.active)) ?? x.active) : (y.active ?? x.active);
  out.sort((p, q) => p.n - q.n);
  return { active: out.some((d) => d.n === wanted) ? wanted : (out[0]?.n ?? null), decks: out };
});

const RULES: Record<string, Merge> = {
  "clash-stars": count(Infinity),
  "clash-pack-pity": count(29),
  "clash-owned": list(false),
  "clash-rentals": list(false),
  "clash-fav-cards": list(true),
  "clash-album-seen": union,
  "clash-set-claimed": union,
  "clash-tutorials-done": union,
  "clash-taught-matches": union,
  "clash-missions-v3": day,
  "clash-missions-w1": week,
  "clash-missions-mids": mids,
  "clash-profile": profile,
  "clash-deck-book": decks,
  "clash-appraisal": appraisal,
  "clash-hints": hints,
  "clash-habits": habits,
};

/** Khoá phải nhớ nguyên giá trị lần khớp trước (sổ trên máy giữ cả chữ, không chỉ mã băm). */
export const TRACKED = new Set(Object.keys(RULES));
/** Khoá gộp được khi hai bên cùng đổi. */
export const canMerge = (key: string) => key === HISTORY_KEY || key === MAIL_KEY || TRACKED.has(key);

/** Cả hai bên cùng đổi một khoá. Khoá không biết cách gộp thì lấy bản trên máy chủ. `base` rỗng: lần khớp trước chưa có khoá này. */
export function mergeKey(key: string, mine: string, theirs: string, base: string | undefined): string {
  if (key === HISTORY_KEY) return mergeHistory(theirs, mine)!;
  if (key === MAIL_KEY) return mergeMail(theirs, mine)!;
  if (!TRACKED.has(key)) return theirs;
  const none = theirs.startsWith("{") ? "{}" : theirs.startsWith("[") ? "[]" : "0";
  return RULES[key]!(mine, theirs, base === "" ? none : base);
}

/** FNV-1a, đủ để biết một khoá có đổi không. */
export function hashOf(value: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) h = Math.imul(h ^ value.charCodeAt(i), 0x01000193);
  return `${value.length}:${(h >>> 0).toString(36)}`;
}
