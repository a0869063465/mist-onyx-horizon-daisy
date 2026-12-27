/**
 * Sổ thói quen (chủ game 16/12): máy học bắt chước người chơi theo tình huống. Đọc các nước người chơi (bên 0) tự chọn
 * trong lịch sử ván Vs Máy đã xong, ghi theo từng lá:
 * - `uni`: mỗi nước (vd `skill:robot-mini:1` = Lắp ghép) người chơi chọn bao nhiêu lần, trên số lần nước đó có thể chọn
 *   (đọc từ `look.options` của ván mới; ván cũ không có thì coi như mỗi lần chọn là một lần có thể chọn);
 * - `bi`: chuỗi hai nước liền nhau trong cùng một lượt chung (vd triệu hồi Robot mini rồi triệu hồi Long thần hoàn);
 * - Cứu bồ: lá người chơi chọn trên số lần lá đó được mời, ghi trong `uni` với tên `rescue:<lá>` (không vào chuỗi `bi`).
 * Bộ não (brain.ts) cộng một điểm nhỏ có trần cho nước giống thói quen; tìm kiếm vẫn chấm hậu quả nên máy không đi bừa.
 * Chỉ đọc, không gửi đi đâu. Luồng suy nghĩ (worker) không đọc được bộ nhớ trình duyệt nên sổ được gửi kèm mỗi lần hỏi.
 */

import { BASE_BOOK } from "./base-book.ts";
import { historyMark, loadMatchHistory, type MatchEvent, type MatchRecord } from "./match-history.ts";
import { loadTaught, taughtLessons, taughtVersion } from "./taught-vault.ts";
import { taughtIds } from "./taught.ts";

export type HabitCount = { pick: number; seen: number };
export type HabitBook = {
  games: number;
  uni: Record<string, HabitCount>;
  bi: Record<string, Record<string, number>>;
  /** Số lần mỗi nước có nước kế trong cùng lượt (mẫu số của `bi`). */
  lead: Record<string, number>;
};

/** Trọng số điểm cộng (thang `judge`: một quái thường đáng 10–20 điểm). */
export const HABIT_UNI = 2.5;
export const HABIT_BI = 5;
export const HABIT_CAP = 6;

const LEARN_KINDS = new Set(["summon", "fuse", "skill", "spell", "attack-face", "attack-monster"]);

export function emptyBook(): HabitBook {
  return { games: 0, uni: {}, bi: {}, lead: {} };
}

/** Tên một nước theo lá: loại nước + lá (+ số thứ tự skill). Không theo uid nên dùng được giữa các ván. */
export function habitSig(kind: string, cardId: string | null | undefined, skill?: number | null): string | null {
  if (!cardId || !LEARN_KINDS.has(kind)) return null;
  if (kind === "skill") return `skill:${cardId}:${skill ?? 0}`;
  return `${kind}:${cardId}`;
}

function eventSig(event: MatchEvent): string | null {
  return habitSig(event.kind, event.cardId, event.skill);
}

/** Tên nước của một lựa chọn trong `look.options` (id skill có dạng `skill:<uid>:<số>:<đích>`). */
function optionSig(option: { id: string; kind: string; cardId: string | null }): string | null {
  if (option.kind === "skill") {
    const parts = option.id.split(":");
    const index = Number(parts[parts.length - 2]);
    return habitSig("skill", option.cardId, Number.isFinite(index) ? index : 0);
  }
  return habitSig(option.kind, option.cardId);
}

function chosen(event: MatchEvent | null | undefined): event is MatchEvent {
  return Boolean(event && typeof event === "object" && event.actor === 0 && event.ok === true && event.auto !== true);
}

export function learnBook(matches: readonly unknown[]): HabitBook {
  const book = emptyBook();
  if (!Array.isArray(matches)) return book;
  for (const item of matches) {
    const events = (item as Partial<MatchRecord> | null)?.events;
    if (!Array.isArray(events)) continue;
    book.games += 1;
    let prev: { sig: string; clock: number } | null = null;
    for (const event of events) {
      if (!chosen(event)) continue;
      // Cứu bồ là câu trả lời giữa trận, không phải một nước trong lượt: đếm riêng, không cắt chuỗi `bi`.
      if (event.kind === "rescue") {
        if (!event.cardId) continue;
        const offered = new Set([...(event.offer ?? []), event.cardId]);
        for (const id of offered) (book.uni[`rescue:${id}`] ??= { pick: 0, seen: 0 }).seen += 1;
        book.uni[`rescue:${event.cardId}`]!.pick += 1;
        continue;
      }
      const sig = eventSig(event);
      if (event.look?.options?.length) {
        const offered = new Set<string>();
        for (const option of event.look.options) {
          const other = optionSig(option);
          if (other) offered.add(other);
        }
        if (sig) offered.add(sig);
        for (const other of offered) (book.uni[other] ??= { pick: 0, seen: 0 }).seen += 1;
      } else if (sig) {
        (book.uni[sig] ??= { pick: 0, seen: 0 }).seen += 1;
      }
      if (sig) book.uni[sig]!.pick += 1;
      // Lượt kết thúc hoặc nước không học được thì cắt chuỗi.
      if (event.kind === "end-turn" || !sig) {
        if (event.kind === "end-turn") prev = null;
        continue;
      }
      const clock = typeof event.clock === "number" ? event.clock : null;
      if (prev && clock !== null && prev.clock === clock) {
        const row = (book.bi[prev.sig] ??= {});
        row[sig] = (row[sig] ?? 0) + 1;
        book.lead[prev.sig] = (book.lead[prev.sig] ?? 0) + 1;
      }
      prev = clock === null ? null : { sig, clock };
    }
  }
  return book;
}

/** Cộng nhiều sổ: bằng đúng sổ học một lần từ tất cả các ván đó. */
export function mergeBooks(books: readonly HabitBook[]): HabitBook {
  const out = emptyBook();
  for (const book of books) {
    out.games += book.games;
    for (const [sig, count] of Object.entries(book.uni)) {
      const row = (out.uni[sig] ??= { pick: 0, seen: 0 });
      row.pick += count.pick;
      row.seen += count.seen;
    }
    for (const [first, nexts] of Object.entries(book.bi)) {
      const row = (out.bi[first] ??= {});
      for (const [next, n] of Object.entries(nexts)) row[next] = (row[next] ?? 0) + n;
    }
    for (const [sig, n] of Object.entries(book.lead)) out.lead[sig] = (out.lead[sig] ?? 0) + n;
  }
  return out;
}

/** Sổ nền của dự án (`base-book.ts`) cộng ván trên máy; ván đã có trong nền thì không đếm lần nữa. */
export function learnWithBase(matches: readonly { id: string }[], base: Record<string, HabitBook> = BASE_BOOK): HabitBook {
  const taught = Object.values(base);
  if (!taught.length) return learnBook(matches);
  return mergeBooks([...taught, learnBook(matches.filter((match) => !Object.hasOwn(base, match.id)))]);
}

/** Điểm cộng cho nước `sig` khi nước trước đó của máy trong cùng lượt là `prev`. 0 khi chưa đủ mẫu. */
export function habitBonus(book: HabitBook | null, sig: string | null, prev: string | null): number {
  if (!book || !sig) return 0;
  let bonus = 0;
  const count = book.uni[sig];
  if (count && count.pick > 0) {
    const rate = count.pick / Math.max(count.seen, count.pick, 1);
    bonus += HABIT_UNI * rate * Math.min(1, count.pick / 3);
  }
  if (prev) {
    const lead = book.lead[prev] ?? 0;
    const pair = book.bi[prev]?.[sig] ?? 0;
    if (lead >= 2 && pair > 0) bonus += HABIT_BI * (pair / lead) * Math.min(1, pair / 2);
  }
  return Math.min(HABIT_CAP, bonus);
}

/**
 * Thiên hướng Cứu bồ của lá `cardId`, 0..1: tỉ lệ người chơi chọn lá đó khi được mời, cần ít nhất 2 lần chọn mới đủ tin
 * (1 lần chỉ tính một nửa). 0 khi chưa có mẫu.
 */
export function rescueTaste(book: HabitBook | null, cardId: string): number {
  const count = book?.uni[`rescue:${cardId}`];
  if (!count || count.pick <= 0) return 0;
  return (count.pick / Math.max(count.seen, count.pick, 1)) * Math.min(1, count.pick / 2);
}

/* Sổ của trang trận: xem lại lịch sử tối đa mỗi 2 phút, và chỉ học lại khi lịch sử hoặc dấu dạy máy thật sự đổi. */
const BOOK_TTL_MS = 120_000;
let cached: { at: number; book: HabitBook; history: string | null; marks: string } | null = null;

/** Xoá bản nhớ tạm để lần sau đọc lại (sau khi đổi dấu dạy máy). */
export function resetBook() {
  cached = null;
}

export function currentBook(): HabitBook {
  const at = Date.now();
  const vault = taughtVersion();
  if (cached && at - cached.at < BOOK_TTL_MS && cached.marks.startsWith(`${vault}|`)) return cached.book;
  let book = emptyBook();
  let history: string | null = null;
  let marks = `${vault}|`;
  try {
    const taught = taughtIds();
    history = historyMark();
    marks = `${vault}|${[...taught].join()}`;
    if (cached && cached.history === history && cached.marks === marks) {
      cached.at = at;
      return cached.book;
    }
    // Ván dạy máy nằm ở kho riêng; nạp xong thì `taughtVersion` đổi và sổ được đọc lại.
    void loadTaught();
    // Chủ game đánh dấu ván dạy máy (18/12): có dấu thì chỉ học từ các ván đó, chưa dấu ván nào thì học mọi ván.
    const all = loadMatchHistory();
    const picked = taughtLessons(all);
    book = learnWithBase(picked.length ? picked : all);
  } catch {
    book = emptyBook();
  }
  cached = { at, book, history, marks };
  return book;
}
