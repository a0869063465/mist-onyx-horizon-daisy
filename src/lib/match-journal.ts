/**
 * Nhật ký máy trong trận (chủ game 24/12): hiệu ứng, âm, cú lao đã chạy và thông báo đã hiện (gồm lúc game từ chối thao tác),
 * để bản chép ván tự nói được "đã thấy gì". Chỉ nằm trong bộ nhớ, không gửi đi đâu.
 */
export type JournalKind = "hieu-ung" | "am" | "lao" | "thong-bao";
export type JournalRow = { t: number; kind: JournalKind; what: string };

const KEEP = 150;
let rows: JournalRow[] = [];

export function journal(kind: JournalKind, what: string) {
  rows.push({ t: Date.now(), kind, what });
  if (rows.length > KEEP) rows.splice(0, rows.length - KEEP);
}

/** Các dòng gần nhất; `t` = số giây trước lúc gọi (âm). */
export function journalTail(n = KEEP): Array<{ t: number; kind: JournalKind; what: string }> {
  const now = Date.now();
  return rows.slice(-n).map((row) => ({ t: Math.round((row.t - now) / 100) / 10, kind: row.kind, what: row.what }));
}
