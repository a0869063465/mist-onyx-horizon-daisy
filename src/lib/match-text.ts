/**
 * Xuất ván Vs Máy thành chữ để chủ game chép gửi (14/12): mỗi ván một khối, bộ bài hai bên, rồi các dòng thông báo
 * đánh số theo thứ tự xảy ra. Chỉ đọc lịch sử đã lưu, không đổi trận.
 */
import { exportStoredHistory, type LookMon, type MatchEvent, type MatchRecord } from "./match-history";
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
  return [...head, ...match.log.map((line, i) => `${i + 1}. ${line.trim()}`), ...movesText(match.events), ...reportJson(match)].join("\n");
}

/** Khối JSON y như nút "Sao chép lịch sử trận" giữa trận (`matchReport`): head, log, events đầy đủ, bỏ `look` cho nhẹ. */
function reportJson(match: MatchRecord): string[] {
  const events = match.events.map((row) => {
    const { look: _look, ...rest } = row;
    return rest;
  });
  const head = { mode: match.mode, winner: match.winner, machine: match.machine ?? null, startedAt: match.startedAt, endedAt: match.endedAt };
  return ["", "--- Dữ liệu ván (JSON, như nút chép giữa trận) ---", JSON.stringify({ head, decks: match.decks, log: match.log, events })];
}

const KIND: Record<string, string> = {
  draw: "Rút bài",
  summon: "Triệu hồi",
  "attack-monster": "Đánh quái",
  "attack-face": "Đánh thẳng",
  skill: "Skill",
  spell: "Phép",
  block: "Chặn",
  pass: "Bỏ qua",
  "end-turn": "Kết thúc lượt",
  fuse: "Dung hợp",
  cover: "Che chắn",
  wall: "Tường thành",
};

function moveName(row: { actor: 0 | 1; kind: string; cardId: string | null; target: MatchEvent["target"]; skill?: number }): string {
  const what = [KIND[row.kind] ?? row.kind];
  if (row.cardId) what.push(cardName(row.cardId) + (row.kind === "skill" && row.skill !== undefined ? ` #${row.skill + 1}` : ""));
  if (row.target?.kind === "face") what.push(row.actor === 1 ? "→ bạn" : "→ máy");
  else if (row.target?.kind === "monster" && row.target.cardId) what.push(`→ ${cardName(row.target.cardId)}`);
  return what.join(" ");
}

/** Quái trên sân (công/thủ/thủ phép/máu), ô 4-6 là hàng sau; bỏ ô trống. */
function sideText(side: ReadonlyArray<LookMon | null>): string {
  const mons = side.flatMap((mon, slot) => (mon ? [`${cardName(mon.cardId)} ${mon.atk}/${mon.def}/${mon.mdef}/${mon.hp}${slot >= 3 ? " [sau]" : ""}${mon.stun ? " [khoá]" : ""}`] : []));
  return mons.join(", ") || "(trống)";
}

/**
 * Nước đi kèm bàn cờ (18/12, để chủ game chép gửi Claude phân tích): nước của máy kèm tay bài/kho/sân của máy lúc đó,
 * nước của bạn kèm các lá đang dùng được mà không chọn. Ván cũ chưa có bản chụp thì không in mục này.
 */
function movesText(events: readonly MatchEvent[]): string[] {
  const lines: string[] = [];
  for (const row of events) {
    if (row.seen) {
      const seen = row.seen;
      lines.push(`${row.n}. Máy ${moveName(row)} | tay: ${names(seen.hand)} | kho: ${names(seen.reserve)} | mana ${seen.orb}+${seen.flask} | sao ${seen.stars} | sân máy: ${sideText(seen.field[1])} | sân bạn: ${sideText(seen.field[0])}`);
    } else if (row.look) {
      const chosen = row.look.options.find((option) => option.id === row.look!.pick);
      const idle = [...new Set(row.look.options.flatMap((option) => (option.cardId && option.cardId !== chosen?.cardId && option.kind !== "draw" && option.kind !== "pass" && option.kind !== "end-turn" ? [`${KIND[option.kind] ?? option.kind} ${cardName(option.cardId)}`] : [])))];
      lines.push(`${row.n}. Bạn ${moveName(row)}${idle.length ? ` | sáng mà không dùng: ${idle.join(", ")}` : ""}`);
    }
  }
  return lines.length ? ["", "--- Nước đi kèm bàn cờ ---", ...lines] : [];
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
