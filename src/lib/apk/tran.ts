/**
 * Một trận Vs Máy của APK Godot: mở trận, nhận một nước của người chơi, cho máy đi đến khi lại chờ người chơi.
 * Chuyển từ `maychu/src` của repo clash-of-the-beasts-godot; chỉ gọi hàm luật, không viết lại luật.
 */
import * as D from "@/lib/duel";
import { brainStep } from "@/lib/brain";
import { copyCap, deckLegal, DEFAULT_DECK, monsterCard, spellCard } from "@/lib/catalog";
import { pickMachine } from "@/lib/machines";
import { type OpeningDecks } from "@/lib/match-history";
import { apply, legalMoves, ownerOf, type Duel, type Move } from "./nuoc-di.ts";
import { viewOf } from "./xem.ts";

export type Deck = { monsters: string[]; spells: string[] };
export type Match = {
  id: string;
  buoc: number;
  state: Duel;
  moves: Move[];
  /** Tài khoản đang chơi (nếu APK đã đăng nhập) và thông tin để ghi lịch sử khi hết trận. */
  acc?: string;
  start?: number;
  machine?: string;
  decks?: OpeningDecks | null;
};

const FOE = 1;

/** Bộ bài điện thoại gửi lên: đúng lá, đúng số bản, đủ số lá theo `catalog.ts`. Không hợp lệ thì null. */
export function readDeck(raw: unknown): Deck | null {
  const deck = raw as Partial<Deck> | null;
  const list = (ids: unknown, known: (id: string) => unknown) =>
    Array.isArray(ids) && ids.every((id) => typeof id === "string" && known(id)) ? (ids as string[]) : null;
  const monsters = list(deck?.monsters, monsterCard);
  const spells = list(deck?.spells, spellCard);
  if (!monsters || !spells || !deckLegal(monsters.length, spells.length)) return null;
  const all = [...monsters, ...spells];
  return all.every((id) => all.filter((other) => other === id).length <= copyCap(id)) ? { monsters, spells } : null;
}

/** Bên máy đang bị hỏi câu gì không (cùng thứ tự với trang trận của bản web). */
function machineAsked(s: Duel): boolean {
  const bird = s.birdAsk ? (s.birdAsk.side ?? (ownerOf(s, s.birdAsk.uid) as D.Side)) : null;
  const side =
    D.sanganPicking(s)?.side ?? s.trimAsk?.[0]?.side ?? s.wileAsk?.[0]?.side ?? s.dragonAsk?.[0]?.side ?? s.rescueAsk?.[0]?.side ??
    s.hauntAsk?.[0]?.side ?? s.hexAsk?.side ?? s.tutorAsk?.side ?? s.linkAsk?.side ?? s.mageAsk?.side ??
    (s.tradeAsk ? (s.tradeAsk.picks[0] == null ? 0 : s.tradeAsk.picks[1] == null ? 1 : null) : null) ??
    s.fogAsk?.side ?? D.magnetPicking(s)?.side ?? s.borrowAsk?.side ?? bird ?? s.rhinoAsk?.side ?? null;
  return side === FOE;
}

/** Một việc tự chạy (của máy); trả lại đúng `s` khi đang chờ người chơi. */
function auto(s: Duel): Duel {
  if (s.winner !== null) return s;
  if (s.opener && !s.opener.done[FOE]) return D.openerSwap(s, FOE, D.aiOpenerPick(s.players[FOE]));
  if (s.opener && !s.opener.done[0]) return s;
  if (s.fast) return s.fast.by === FOE ? D.releaseFast(s) : s;
  if (s.reel) return ownerOf(s, s.reel.uid) === FOE ? (s.reel.phase === "wait" ? D.pullReel(s) : D.settleReel(s)) : s;
  if (s.wheel) return ownerOf(s, s.wheel.uid) === FOE ? (s.wheel.sector === null ? D.pullWheel(s) : D.settleWheel(s)) : s;
  if (s.hold?.stage) return s.turn === FOE ? D.confirmStage(s) : s;
  const asked = machineAsked(s);
  const answers = s.step === "respond" && s.hold?.priority === FOE;
  const main = s.step === "main" && (s.turn === FOE || (s.parley != null && D.parleyPicker(s) === FOE));
  if (!asked && !answers && !main) return s;
  const next = brainStep(s, 300);
  if (next !== s) return next;
  // Như bản web: máy không ra được nước nào thì bỏ qua / hết lượt, không đứng im.
  if (asked) return s;
  if (s.turn === FOE && s.step === "main") return D.endTurn(s);
  return answers ? D.passResponse(s) : s;
}

/** Cho máy chạy đến khi lại tới người chơi; trả về mọi trạng thái đi qua để điện thoại diễn lần lượt. */
function run(match: Match, first: Duel | null): Duel[] {
  const path: Duel[] = first ? [first] : [];
  let s = first ?? match.state;
  for (let i = 0; i < 200; i += 1) {
    const next = auto(s);
    if (next === s) break;
    path.push(next);
    s = next;
  }
  match.state = s;
  match.moves = legalMoves(s);
  match.buoc += 1;
  return path;
}

export function reply(match: Match, path: Duel[] = []) {
  return {
    phienBan: 1,
    luat: process.env.VERCEL_GIT_COMMIT_SHA ?? "",
    tran: match.id,
    buoc: match.buoc,
    ben: 0,
    dienBien: path.slice(0, -1).map(viewOf),
    hienTai: viewOf(match.state),
    nuocDi: match.moves.map((act, ma) => ({ ma, act })),
  };
}

/** Bộ bài hai bên lúc mở trận, cho lịch sử. */
function decksOf(state: Duel): OpeningDecks {
  const of = (p: Duel["players"][number]) => ({
    monsters: [...p.reserve, ...p.monsterDeck].map((card) => card.id),
    spells: [...(p.env ? [p.env] : []), ...p.hand, ...p.spellDeck],
  });
  return { you: of(state.players[0]), foe: of(state.players[1]) };
}

export function newMatch(id: string, deck: Deck = DEFAULT_DECK) {
  const machine = pickMachine();
  const state = D.createDuel(deck, "ai", machine);
  const match: Match = { id, buoc: 0, state, moves: [], start: Date.now(), machine: typeof machine === "string" ? machine : machine.id, decks: decksOf(state) };
  const path = run(match, null);
  return { match, body: reply(match, path) };
}

export function play(match: Match, ma: number) {
  const move = match.moves[ma];
  if (!move) return null;
  const path = run(match, apply(match.state, move));
  return reply(match, path);
}
