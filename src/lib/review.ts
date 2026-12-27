import { answerGemCap, answerGemWarn, attackFace, attackMonster, castSpell, confirmSwap, createDuel, declareSkill, endTurn, passResponse, releaseFast, testGrant, type Duel, type Player } from "./duel.ts";
import { brainStep } from "./brain.ts";
import type { ReviewCase, ReviewFoeMove } from "./review-cases.ts";

/** Bộ lá đệm trong xấp bài: đủ để rút, không có cổng hay môi trường nào tự lên sân. */
const FILL = { monsters: Array<string>(16).fill("kizuran"), spells: Array<string>(8).fill("huy-diet") };

export function buildReview(row: ReviewCase): Duel {
  let state = createDuel(FILL, "test");
  for (const side of [0, 1] as const) {
    const seat = side === 0 ? row.you : row.foe;
    const field: Player["field"] = [null, null, null, null, null, null];
    for (const [slot, unit] of Object.entries(seat.field ?? {})) {
      const [id, stats] = typeof unit === "string" ? [unit, {}] : unit;
      const clear = [...state.players] as Duel["players"];
      clear[side] = { ...clear[side], field: [null, null, null, null, null, null] };
      state = testGrant({ ...state, players: clear }, side, id, true);
      const mon = state.players[side].field[0];
      if (!mon) throw new Error(`Duyệt ${row.id}: không có quái ${id}`);
      field[Number(slot)] = { ...mon, dim: false, ...(Number(slot) >= 3 ? { row: "back" as const } : {}), ...stats };
    }
    const players = [...state.players] as Duel["players"];
    const reserve = (seat.monsters ?? []).map((id) => testGrant({ ...state, players }, side, id, false).players[side].reserve.at(-1)!);
    const spells = seat.spells ?? [];
    players[side] = { ...players[side], hp: seat.hp ?? 20, orb: seat.orb ?? 3, flask: seat.flask ?? 0, stars: seat.stars ?? 3, starGems: 0, field, reserve, hand: spells, tolls: spells.map(() => false), draws: 1, turns: 4 };
    state = { ...state, players };
  }
  return { ...state, mode: "ai", turn: row.turn, round: row.turn, clock: 4, step: "main", opening: false, opener: null, handCap: true, log: [], events: [], live: "", stepNo: 0 };
}

/** Đối thủ đi theo kịch bản. `next` null là đang chờ chủ game; `used` là đã đi một nước trong kịch bản. */
export function reviewFoe(state: Duel, move: ReviewFoeMove | undefined): { next: Duel | null; used: boolean } {
  const plain = (next: Duel | null) => ({ next, used: false });
  if (state.winner !== null || state.step === "over") return plain(null);
  if (state.fast) return plain(state.fast.by === 1 ? releaseFast(state) : null);
  const answers = move?.do === "swap" || move?.do === "spell";
  if (state.step === "respond") {
    if (state.hold?.priority !== 1 || state.hold.stage) return plain(null);
    const next = move && answers ? play(state, move) : null;
    return next ? { next, used: true } : plain(passResponse(state));
  }
  if (state.step !== "main" || state.turn !== 1 || state.upkeep) return plain(null);
  if (state.gemWarn === 1) return plain(answerGemWarn(state));
  if (state.gemCap === 1) return plain(answerGemCap(state, false));
  const next = move && !answers ? play(state, move) : null;
  if (next) return { next, used: true };
  // Câu hỏi luật bắt đối thủ trả lời (Trả đòn, chọn lá…) thì máy trả lời như thường.
  if (state.counterAsk) return plain(brainStep(state, 200));
  return plain(endTurn(state));
}

function play(state: Duel, move: ReviewFoeMove): Duel | null {
  const mine = state.players[1].field;
  const yours = state.players[0].field;
  const done = (next: Duel) => (next.players !== state.players || next.pending !== state.pending || next.step !== state.step ? next : null);
  if (move.do === "attack" || move.do === "skill") {
    const from = mine[move.from];
    const to = move.to === "face" ? null : yours[move.to];
    if (!from || (move.to !== "face" && !to)) return null;
    if (move.do === "skill") return done(declareSkill(state, from.uid, to?.uid ?? null, move.index ?? 0));
    return done(to ? attackMonster(state, from.uid, to.uid) : attackFace(state, from.uid));
  }
  const id = move.do === "swap" ? "hoan-doi" : move.id;
  const at = state.players[1].hand.indexOf(id);
  if (at < 0) return null;
  if (move.do === "spell") return done(castSpell(state, at, move.to === undefined ? null : yours[move.to]?.uid ?? mine[move.to]?.uid ?? null, false, move.source ?? null));
  const asked = castSpell(state, at);
  const first = asked.swap?.locked;
  const second = move.hand !== undefined ? `r:${move.hand}` : `f:${mine[move.field ?? 0]?.uid}`;
  return asked.swap && first ? done(confirmSwap(asked, first, second)) : null;
}
