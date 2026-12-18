/**
 * Xuất ván Vs Máy thành chữ để chủ game chép gửi (14/12): mỗi ván một khối, bộ bài hai bên, rồi các dòng thông báo
 * đánh số theo thứ tự xảy ra. Chỉ đọc lịch sử đã lưu, không đổi trận.
 */
import { exportStoredHistory, type MatchRecord } from "./match-history";
import { cardName } from "./collection";

const RESULT = { win: "Thắng", loss: "Thua", draw: "Hoà" } as const;

function stamp(at: number): string {
  const date = new Date(at);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(date.getDate())}/${two(date.getMonth() + 1)}/${date.getFullYear()} ${two(date.getHours())}:${two(date.getMinutes())}`;
}

function names(ids: readonly string[]): string {
  const counts = new Map<string, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts].map(([id, n]) => (n > 1 ? `${cardName(id)} x${n}` : cardName(id))).join(", ") || "(trống)";
}

export function matchText(match: MatchRecord, index: number): string {
  const head = [`=== Ván ${index} (${stamp(match.endedAt)}) · ${RESULT[match.result] ?? match.result}${match.machine ? ` · máy ${match.machine}` : ""} ===`];
  if (match.decks) {
    head.push(`Bộ bài bạn: quái ${names(match.decks.you.monsters)}; phép ${names(match.decks.you.spells)}`);
    head.push(`Bộ bài máy: quái ${names(match.decks.foe.monsters)}; phép ${names(match.decks.foe.spells)}`);
  }
  return [...head, ...match.log.map((line, i) => `${i + 1}. ${line.trim()}`)].join("\n");
}

/** Chữ của `count` ván Vs Máy gần nhất (cũ trước, mới sau; ván mới nhất nằm cuối danh sách đã lưu); null khi chưa có ván nào. */
export async function recentMatchesText(count = 3): Promise<string | null> {
  const pack = await exportStoredHistory();
  if (pack.status !== "ready") return null;
  const matches = (JSON.parse(pack.json) as { matches: MatchRecord[] }).matches;
  const recent = matches.slice(-count);
  if (!recent.length) return null;
  return recent.map((match, i) => matchText(match, i + 1)).join("\n\n");
}

/**
 * Chữ của đúng một ván Vs Máy. Mã ván của hồ sơ (`ProfileGame.mid`, từ `duel.mid`) khác mã lưu lịch sử (`MatchRecord.id`),
 * nên ghép theo giờ kết thúc: lấy ván lưu có `endedAt` gần `at` nhất, chỉ nhận khi lệch dưới 2 phút. null khi không thấy.
 */
export async function matchTextAt(at: number): Promise<string | null> {
  const pack = await exportStoredHistory();
  if (pack.status !== "ready") return null;
  const matches = (JSON.parse(pack.json) as { matches: MatchRecord[] }).matches;
  let best: MatchRecord | null = null;
  for (const match of matches) if (!best || Math.abs(match.endedAt - at) < Math.abs(best.endedAt - at)) best = match;
  return best && Math.abs(best.endedAt - at) < 120000 ? matchText(best, 1) : null;
}

/** Mã ván lưu và giờ kết thúc của ván Vs Máy khớp giờ `at` của hồ sơ (cùng cách ghép với `matchTextAt`); null khi không thấy. */
export async function matchRefAt(at: number): Promise<{ id: string; endedAt: number } | null> {
  const pack = await exportStoredHistory();
  if (pack.status !== "ready") return null;
  const matches = (JSON.parse(pack.json) as { matches: MatchRecord[] }).matches;
  let best: MatchRecord | null = null;
  for (const match of matches) if (!best || Math.abs(match.endedAt - at) < Math.abs(best.endedAt - at)) best = match;
  return best && Math.abs(best.endedAt - at) < 120000 ? { id: best.id, endedAt: best.endedAt } : null;
}
