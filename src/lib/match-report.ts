import type { Duel } from "./duel";
import { journalTail, type JournalRow } from "./match-journal";

/**
 * Sao chép lịch sử trận (chủ game 12/12): một bấm chép lại cả trận để dán cho Claude tra lỗi. Chỉ đọc từ trận đang
 * chạy, không gửi đi đâu. Bỏ phần "mắt nhìn" (`look`) của từng sự kiện cho nhẹ: tra lỗi không cần các nước khác.
 */
/** Ghi chú giữ-lá (chủ game 19/12): chủ game giữ vào lá/ô, điền lỗi, bấm OK thì nằm đây, nhập vào báo cáo, xoá khi sang trận mới. */
export type MatchNoteKind = "bug" | "teach";
export type MatchNote = { kind: MatchNoteKind; at: string; where: string; text: string; turn: number; step: string; clock: number | null; events: number; board: unknown; state?: unknown; journal?: JournalRow[] };
let notes: MatchNote[] = [];
let notesMid: string | null = null;
/** Thế cờ tối thiểu lúc ghi (chủ game 22/12): máu, mana, sao, tay, kho, sân từng bên. */
function boardOf(duel: Duel) {
  return duel.players.map((player, side) => ({
    side,
    hp: player.hp,
    orb: player.orb,
    flask: player.flask,
    stars: player.stars,
    hand: player.hand,
    reserve: player.reserve.map((held) => held.id),
    field: player.field.map((mon) => (mon ? { id: mon.cardId, atk: mon.atk, def: mon.def, mdef: mon.mdef, hp: mon.hp } : null)),
  }));
}
/** Một ghi chú kèm thế cờ lúc này (không cất vào danh sách của trận). */
export function incidentNote(duel: Duel, text: string, where = "su-co", kind: MatchNoteKind = "bug"): MatchNote {
  // Ghi chú lỗi (chủ game 24/12): kèm nguyên trạng thái trận và nhật ký hiệu ứng, để `scripts/nap-van.mjs` nạp lại đúng thế cờ.
  const { events: _events, log: _log, ...rest } = duel;
  const full = kind === "bug" ? { state: structuredClone(rest), journal: journalTail(60) } : {};
  return { ...full, kind, at: new Date().toISOString(), where, text, turn: duel.turn, step: duel.step, clock: duel.clock ?? null, events: duel.events?.length ?? 0, board: boardOf(duel) };
}
export function addMatchNote(duel: Duel, where: string, text: string, kind: MatchNoteKind = "bug") {
  if (notesMid !== (duel.mid ?? "")) {
    notes = [];
    notesMid = duel.mid ?? "";
  }
  notes.push(incidentNote(duel, text, where, kind));
}
export function matchNoteCount(duel: Duel): number {
  return notesMid === (duel.mid ?? "") ? notes.length : 0;
}

// Cờ giao diện (busy, queue, ghost) do trang trận cập nhật, để bản chép ván cho biết vì sao máy đứng (báo lỗi nhỏ 19/12).
let ui: Record<string, boolean> = {};
export function setReportUi(next: Record<string, boolean>) {
  ui = next;
}

const ASK_KEYS = ["wileAsk", "dragonAsk", "rescueAsk", "hauntAsk", "hexAsk", "tutorAsk", "linkAsk", "mageAsk", "tradeAsk", "fogAsk", "birdAsk", "rhinoAsk", "trimAsk", "magnetAsk", "borrowAsk", "counterAsk", "fast", "parley", "pending", "hold", "reel", "wheel", "upkeep"] as const;

/** Tên các câu hỏi/trạng thái đang treo trong trận (để biết máy đứng chờ gì). */
function waiting(duel: Duel): string[] {
  const bag = duel as unknown as Record<string, unknown>;
  return ASK_KEYS.filter((key) => {
    const value = bag[key];
    return Array.isArray(value) ? value.length > 0 : Boolean(value);
  });
}

export function matchReport(duel: Duel): string {
  const sides = boardOf(duel);
  const events = (duel.events ?? []).map((row) => {
    const { look: _look, ...rest } = row;
    return rest;
  });
  const head = {
    mode: duel.mode,
    winner: duel.winner,
    turn: duel.turn,
    step: duel.step,
    clock: duel.clock ?? null,
    waiting: waiting(duel),
    ui,
    ua: typeof navigator === "undefined" ? "" : navigator.userAgent,
    at: new Date().toISOString(),
  };
  const mine = notesMid === (duel.mid ?? "") ? notes : [];
  const huongDan =
    "Đây là bản ghi một ván Clash of the Beasts do chủ game gửi. ghiChuDay: chủ game DẠY cách chơi, mỗi ghi chú giải thích vì sao đánh như vậy ở lượt (turn) / bước (step) đó, kèm thế cờ (board); hãy học theo cách nghĩ đó, chỗ nào không rõ thì hỏi lại chủ game. ghiChuLoi: lỗi game chủ game gặp, tách riêng để sửa, không dùng để học cách chơi; lưu file rồi chạy `node scripts/nap-van.mjs <file>` (state = trạng thái trận đầy đủ, journal = hiệu ứng, âm, cú lao, thông báo vừa chạy). events và log là diễn biến từng nước, now là thế cờ cuối ván.";
  return JSON.stringify({
    huongDan,
    head,
    ghiChuDay: mine.filter((note) => note.kind === "teach"),
    ghiChuLoi: mine.filter((note) => note.kind !== "teach"),
    now: sides,
    log: duel.log,
    events,
  });
}

export async function copyMatchReport(duel: Duel): Promise<boolean> {
  const text = matchReport(duel);
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}
