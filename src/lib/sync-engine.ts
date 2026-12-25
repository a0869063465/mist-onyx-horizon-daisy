/**
 * Một lượt đồng bộ, không dính tới trình duyệt (bài thử chạy nhiều máy giả). Sổ nhớ mã băm từng khoá ở lần khớp gần nhất,
 * giá trị gốc của các khoá phải cộng trừ, và các lần gửi chưa biết kết quả.
 */
import { canMerge, hashOf, HISTORY_KEY, historyCovered, MAIL_KEY, mergeHistory, mergeKey, mergeMail, slimHistory, TRACKED } from "./sync-merge.ts";

export type Data = Record<string, string>;
/** Một lần gửi chưa biết tới nơi chưa: chỉ nhớ mã băm và giá trị các khoá phải cộng trừ, không nhớ cả gói (đầy bộ nhớ máy). */
type Sent = { id: string; base: Record<string, string>; vals: Data; del: string[] };
export type Meta = {
  user: string;
  rev: number;
  base: Record<string, string>;
  vals?: Data;
  /** Máy đăng nhập sẵn từ trước khi có đồng bộ, chưa khớp với kho lần nào. */
  fresh?: boolean;
  /** Mã riêng của máy này, để kho nhớ lần gửi cuối của từng máy. */
  dev?: string;
  /** Các lần gửi cùng ở `rev` này mà chưa nhận được trả lời. Nhiều nhất một lần trong số đó đã tới nơi. */
  sent?: Sent[];
  /** Đang ghi dở bản của kho vào máy (`to`: mã băm từng khoá sẽ ghi, null = xoá). Còn lại đây nghĩa là trang bị tắt giữa chừng. */
  plan?: Omit<Sent, "id"> & { to: Record<string, string | null> };
};
export type Push = { rev: number; set: Data; del: string[]; id: string };
/** `last`: lần gửi cuối của chính máy này mà kho đã nhận. */
export type Pushed = { ok: true; rev: number; fix?: Data } | { ok: false; rev: number; data: Data; last?: string | null };
export type Io = {
  read(): Data;
  write(key: string, value: string | undefined): void;
  loadMeta(): Meta;
  saveMeta(meta: Meta): void;
  /** null = không gửi được (mất mạng, hết phiên, đổi tài khoản giữa chừng). */
  send(push: Push): Promise<Pushed | null>;
  /** Vừa ghi xong bản của kho vào máy: màn đang mở phải đọc lại NGAY, trước khi chờ lượt gửi kế. */
  adopted?(): void;
};

/** Quá chừng này lần gửi chưa rõ kết quả thì hỏi kho trước, không gửi thêm. */
const MAX_SENT = 30;

/** Ghi nhận: kho đang có đúng các giá trị này. */
function agree(meta: Meta, set: Data, del: string[] = []) {
  meta.vals ??= {};
  for (const [k, v] of Object.entries(set)) {
    meta.base[k] = hashOf(v);
    if (TRACKED.has(k)) meta.vals[k] = v;
  }
  for (const k of del) {
    delete meta.base[k];
    delete meta.vals[k];
  }
}

export function changes(meta: Meta, now: Data) {
  const set: Data = {};
  for (const [k, v] of Object.entries(now)) if (meta.base[k] !== hashOf(v)) set[k] = v;
  const del = Object.keys(meta.base).filter((k) => !(k in now));
  return { set, del };
}

const bookOf = (set: Data, del: string[] = []): Omit<Sent, "id"> => ({
  base: Object.fromEntries(Object.entries(set).map(([k, v]) => [k, hashOf(v)])),
  vals: Object.fromEntries(Object.entries(set).filter(([k]) => TRACKED.has(k))),
  del,
});

/** Như `agree` nhưng từ sổ đã nhớ. `only`: chỉ các khoá này. */
function agreeBook(meta: Meta, book: Omit<Sent, "id">, only = (_key: string) => true) {
  agree(meta, {}, book.del.filter(only));
  for (const k of Object.keys(book.base).filter(only)) {
    meta.base[k] = book.base[k]!;
    if (book.vals[k] !== undefined) meta.vals![k] = book.vals[k];
  }
}

/** Trang bị tắt lúc đang ghi bản của kho: khoá nào đã ghi xong thì nhận, để không cộng trừ lại. Gọi ngay khi mở trang. */
export function recover(io: Io) {
  const meta = io.loadMeta();
  if (!meta.plan) return;
  const now = io.read();
  const { plan } = meta;
  agreeBook(meta, plan, (k) => plan.to[k] === (now[k] === undefined ? null : hashOf(now[k])));
  delete meta.plan;
  io.saveMeta(meta);
}

const short = () => Math.random().toString(36).slice(2, 12);
const stamp = (meta: Meta) => JSON.stringify([meta.user, meta.rev, meta.dev ?? null, (meta.sent ?? []).map((one) => one.id)]);

export async function syncRun(io: Io, newId: () => string = short): Promise<boolean> {
  recover(io);
  const meta = io.loadMeta();
  meta.fresh ??= meta.rev === 0 && Object.keys(meta.base).length === 0;
  meta.dev ??= newId();
  for (let turn = 0; turn < 5; turn += 1) {
    const pending = (meta.sent ??= []);
    const ask = pending.length >= MAX_SENT;
    const { set, del } = ask ? { set: {}, del: [] } : changes(meta, io.read());
    let id = `${meta.dev}.${newId()}`;
    if (Object.keys(set).length || del.length) {
      const book = bookOf(set, del);
      const twin = pending.find((one) => JSON.stringify([one.base, one.del]) === JSON.stringify([book.base, del]));
      // Gửi lại đúng gói cũ thì dùng lại mã cũ. Nhớ lần gửi trước khi gửi, để mất câu trả lời vẫn biết kho đã nhận chưa.
      if (twin) id = twin.id;
      else pending.push({ id, ...book });
    }
    try {
      io.saveMeta(meta);
    } catch {
      const book = io.read()[HISTORY_KEY];
      if (book === undefined || !put(io, HISTORY_KEY, slimHistory(book, Math.floor(book.length / 2)))) return false;
      io.saveMeta(meta);
    }
    const mark = stamp(meta);
    const wire = set[HISTORY_KEY] === undefined ? set : { ...set, [HISTORY_KEY]: slimHistory(set[HISTORY_KEY]) };
    const res = await io.send({ rev: meta.rev, set: wire, del, id });
    if (!res) return false;
    // Trong lúc chờ, tab khác đã đồng bộ (trình duyệt không có khoá chung) hoặc đã đăng nhập lại: bỏ lượt này.
    if (stamp(io.loadMeta()) !== mark) return false;

    if (res.ok) {
      if (ask) {
        // Kho vẫn ở bản cũ: các lần gửi trước đều chưa tới.
        meta.sent = [];
        continue;
      }
      agree(meta, set, del);
      // Kho giữ thêm thứ máy này chưa có (lịch sử, thư): lấy về.
      const now = io.read();
      for (const [k, theirs] of Object.entries(res.fix ?? {})) {
        const next = k === HISTORY_KEY ? mergeHistory(now[k], theirs) : k === MAIL_KEY ? mergeMail(now[k], theirs) : theirs;
        // Máy đầy bộ nhớ thì thôi: kho vẫn giữ đủ. Máy vừa đổi thêm trong lúc chờ thì để lượt sau gửi tiếp.
        if (next !== undefined && put(io, k, next)) agree(meta, { [k]: now[k] === set[k] ? (io.read()[k] ?? next) : theirs });
      }
      meta.rev = res.rev;
      meta.sent = [];
      delete meta.fresh;
      io.saveMeta(meta);
      return true;
    }

    // Lần gửi trước thật ra đã tới nơi (mất câu trả lời): coi phần đó là đã khớp.
    const landed = pending.find((one) => one.id === res.last);
    if (landed) agreeBook(meta, landed);
    // `rev` đã qua nên không lần gửi cũ nào còn vào được nữa; giữ lại thì lượt sau sẽ tính phần đó hai lần.
    meta.sent = [];
    if (!adopt(io, meta, res)) return false;
    io.adopted?.();
  }
  return false;
}

/** Kho có bản mới hơn: gộp vào máy. false khi máy không ghi nổi (không nhận `rev` mới, để khỏi đẩy bản cũ đè lên kho). */
function adopt(io: Io, meta: Meta, res: Extract<Pushed, { ok: false }>): boolean {
  const now = io.read(); // đọc lại: trong lúc chờ người chơi có thể đã đổi tiếp
  // Kho chưa ai ghi từ lúc lấy gói đăng xuất cũ, mà máy chưa có sổ: máy đang chơi là bản đúng.
  const deviceWins = meta.fresh === true && res.rev === 1;
  const plan = new Map<string, string | undefined>();
  /** Khoá đã khớp nội dung với kho dù chữ khác nhau (lịch sử trên máy còn đủ chi tiết). */
  const settled: Data = {};
  for (const key of new Set([...Object.keys(res.data), ...Object.keys(meta.base)])) {
    const theirs = res.data[key];
    const mine = now[key];
    const base = meta.base[key];
    // Hai bên bằng nhau mà cùng khác gốc: mỗi bên tự đổi một phần bằng nhau (cùng thắng 2 sao), vẫn phải cộng cả hai.
    const twice = TRACKED.has(key) && (base !== undefined || !meta.fresh) && mine !== undefined && hashOf(mine) !== base;
    if (mine === theirs && !twice) continue;
    if (theirs !== undefined && mine !== undefined && (key === HISTORY_KEY || key === MAIL_KEY)) {
      // Luôn gộp, kể cả khi chỉ kho đổi: bản của kho có thể đã bị gọt chi tiết.
      const both = key === HISTORY_KEY ? mergeHistory(mine, theirs)! : mergeKey(key, mine, theirs, undefined);
      if (both !== mine) plan.set(key, both);
      if (key === HISTORY_KEY && historyCovered(mine, theirs)) settled[key] = both;
      continue;
    }
    if (theirs !== undefined && hashOf(theirs) === base) continue; // kho không đổi
    let next: string | undefined;
    if (theirs === undefined) {
      if (base === undefined || mine === undefined || hashOf(mine) !== base) continue; // máy đã sửa: giữ bản sửa
    } else if (mine === undefined || (base !== undefined && hashOf(mine) === base)) {
      next = theirs; // chỉ kho đổi, hoặc máy đã xoá mà kho đã sửa
    } else if (deviceWins || (meta.fresh && !canMerge(key))) {
      continue; // máy chưa có sổ: khoá không gộp được thì giữ bản đang chơi trên máy
    } else next = mergeKey(key, mine, theirs, meta.vals?.[key] ?? (base === undefined && !meta.fresh ? "" : undefined));
    plan.set(key, next);
  }

  // Nhớ trước sẽ ghi gì, ghi hết, rồi mới nhận `rev` mới. Không ghi đủ thì trả lại như cũ.
  const theirs = Object.fromEntries([...plan.keys()].filter((k) => k in res.data).map((k) => [k, res.data[k]!]));
  const to = Object.fromEntries([...plan].map(([k, v]) => [k, v === undefined ? null : hashOf(v)]));
  if (plan.size) meta.plan = { ...bookOf(theirs, [...plan.keys()].filter((k) => !(k in res.data))), to };
  try {
    io.saveMeta(meta);
  } catch {
    return false;
  }
  const done: string[] = [];
  const undo = () => {
    if (!done.reverse().every((key) => put(io, key, now[key]))) return false;
    // Đã trả lại đủ thì bỏ ghi chú "đang ghi dở": để lại thì người chơi đổi ra đúng giá trị đó sẽ bị coi là bản của kho.
    try {
      const kept = io.loadMeta();
      delete kept.plan;
      io.saveMeta(kept);
    } catch {
      // Còn ghi chú: `recover` sẽ xem lại.
    }
    return false;
  };
  for (const [key, value] of plan) {
    if (!put(io, key, value)) return undo();
    done.push(key);
  }
  if (settled[HISTORY_KEY] !== undefined) settled[HISTORY_KEY] = io.read()[HISTORY_KEY] ?? settled[HISTORY_KEY];
  delete meta.plan;
  meta.base = {};
  meta.vals = {};
  agree(meta, { ...res.data, ...settled });
  meta.rev = res.rev;
  meta.sent = [];
  delete meta.fresh;
  try {
    io.saveMeta(meta);
  } catch {
    return undo();
  }
  return true;
}

/** Ghi một khoá; máy đầy thì gọt chi tiết các ván cũ trong lịch sử (kho và máy khác vẫn còn) rồi thử lại. */
function put(io: Io, key: string, value: string | undefined): boolean {
  const write = (k: string, v: string | undefined) => {
    try {
      io.write(k, v);
      return true;
    } catch {
      return false;
    }
  };
  if (write(key, value)) return true;
  const book = key === HISTORY_KEY ? value : io.read()[HISTORY_KEY];
  if (book === undefined) return false;
  for (const part of [0.5, 0.2, 0]) {
    const slim = slimHistory(book, Math.floor(book.length * part));
    if (write(HISTORY_KEY, slim) && (key === HISTORY_KEY || write(key, value))) return true;
  }
  return false;
}
