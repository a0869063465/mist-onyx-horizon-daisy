/** Gói ván dạy máy (chủ game 27/12): mọi ván đã đánh dấu, nguyên bản, thành một tệp JSON; nạp vào dự án bằng `scripts/day-may.mjs`. */
import { storedMatches, type MatchRecord } from "./match-history.ts";
import { loadProfile, type DeckLite, type ProfileGame } from "./profile.ts";
import { taughtIds } from "./taught.ts";
import { hasLooks, keepTaught, taughtRecords } from "./taught-vault.ts";

export const PACK_KIND = "goi-day-may";

const GUIDE =
  "Gói ván dạy máy Clash of the Beasts do chủ game gửi. Nạp vào dự án: node scripts/day-may.mjs nap <tệp này>. " +
  "matches: mỗi ván gồm decks (bộ bài hai bên), log, events; events[].look là bàn cờ và các nước đi được trước nước của người chơi (bên 0), events[].seen là bàn cờ trước nước của máy (bên 1).";

export type TaughtPack = { loai: typeof PACK_KIND; phienBan: 1; huongDan: string; luc: string; soVan: number; vanMatChiTiet: string[]; vanKhongCon: string[]; matches: MatchRecord[] };

/** Ván lưu trước 27/12 không có bộ bài (lỗi `openingDecks`): lấy ở hồ sơ, ghép theo giờ kết thúc như `matchTextAt`. */
function withDecks(match: MatchRecord, games: readonly ProfileGame[]): MatchRecord {
  if (match.decks) return match;
  const game = games.find((one) => one.mode === "ai" && one.mine && one.foe && Math.abs(one.at - match.endedAt) < 120_000);
  if (!game) return match;
  const plain = (deck: DeckLite) => ({ monsters: [...deck.monsters], spells: [...deck.spells] });
  return { ...match, decks: { you: plain(game.mine!), foe: plain(game.foe!) } };
}

export function packOf(ids: ReadonlySet<string>, records: readonly MatchRecord[], now = new Date()): TaughtPack {
  const matches = records.filter((match) => ids.has(match.id));
  const have = new Set(matches.map((match) => match.id));
  return {
    loai: PACK_KIND,
    phienBan: 1,
    huongDan: GUIDE,
    luc: now.toISOString(),
    soVan: matches.length,
    vanMatChiTiet: matches.filter((match) => !hasLooks(match)).map((match) => match.id),
    vanKhongCon: [...ids].filter((id) => !have.has(id)),
    matches,
  };
}

/** Lịch sử trên máy, ván nào đã đánh dấu thì cất vào kho (kèm bộ bài nếu hồ sơ còn). `failed`: số ván không cất được. */
export async function gatherTaught(): Promise<{ matches: MatchRecord[]; failed: number }> {
  const games = loadProfile().recent;
  const matches = (await storedMatches()).map((match) => withDecks(match, games));
  return { matches, failed: await keepTaught(matches) };
}

export async function makeTaughtPack(): Promise<TaughtPack> {
  const { matches } = await gatherTaught();
  return packOf(taughtIds(), await taughtRecords(matches));
}
