import { isHexer } from "./fusion.ts";
import { HOOF_CARD, isToken, monsterCard, spellCard, starsOf, TOME, TOME_WORN } from "./catalog.ts";
import {
  aiAnswerAsk,
  apart,
  aiStep,
  setRescueTaste,
  setMachineLook,
  setFastOff,
  releaseFast,
  assignBlock,
  assignCover,
  attackFace,
  attackMonster,
  canGuardCover,
  canStand,
  canTargetFoe,
  canWall,
  confirmSwap,
  canDispatch,
  dispatchKnight,
  canAceDispatch,
  aceDispatch,
  aceDispatchTargets,
  chaosOffers,
  chaosEarly,
  chaosEarlyReady,
  digChoices,
  digGrave,
  chaosRite,
  chaosRiteReady,
  chaosSummon,
  CHAOS_MAGE,
  DARK_MAGE,
  FLOW_MISS_HP,
  GAIA,
  offerVow,
  vowBar,
  vowFeed,
  vowFeedPicks,
  vowFeedReady,
  confirmHats,
  aiHatPicks,
  swapRows,
  castSpell,
  MEMORY_CARD,
  memoryPicks,
  declareSkill,
  draw,
  endTurn,
  actedThisRound,
  fuse,
  fuseSet,
  setFusionsFor,
  noStrike,
  fuseField,
  fieldFusionsFor,
  guardCover,
  harpyLash,
  harpyOffer,
  harpyWard,
  passResponse,
  pullReel,
  pullWheel,
  settleReel,
  settleWheel,
  spreadHits,
  spiritWard,
  hatFree,
  uncapHat,
  spiritTargets,
  standFor,
  summon,
  summonVow,
  sanganPicking,
  sanganSummons,
  summonWithSangan,
  toggleStance,
  useSkill as fireSkill,
  visibleStats,
  vowCap,
  vowNeed,
  summonRa,
  raFeeds,
  godOffers,
  offerSets,
  vowOffers,
  godSkillReady,
  RA,
  OBELISK,
  OSIRIS,
  FACE_FEED,
  GOD_ALL,
  wallAlly,
  type Duel,
  type Slot,
  type FieldMon,
  type Side,
  knackOpen,
  dockReady,
  dockTargets,
  blockLockStrike,
  aiBlockLockPick,
  answerFog,
  answerMagnet,
  answerUpkeep,
  fogAllies,
  FOG_KING,
  HEX_ATK_CARD,
  CHANGE_CARD,
  changeAllies,
  changeFoes,
  hexAtkFoes,
  hexAtkMages,
  hoofRiders,
  hoofTargets,
  MAG_ALPHA,
  MAG_BETA,
  MAG_GRAMMA,
  magnetChoices,
  magnetFieldPicks,
  magnetFieldReady,
  magnetKickTargets,
  magnetPicking,
  SPIRIT_CARD,
  spiritAllies,
  spiritFoes,
  useMagnetField,
  fuseGatePicks,
  fuseGateReady,
  fuseRecipes,
  openFuseGate,
  VALK,
  VALK_SWAP_MAX,
  VALK_SWAP_SKILL,
  valkRowSlots,
  valkSwapReady,
  valkTargets,
  WIND,
  WITHER_CARD,
  witherPicks,
  DESPELL_CARD,
  despellPicks,
  UNFUSE_CARD,
  unfusePicks,
  despellWalls,
  WALLS,
  envLive,
  envPause,
  harmShift,
  magnetShown,
  harmSkill,
  SLIME,
  isGodId,
  REVIVE_CARD,
  reviveChoices,
  reviveCode,
  reviveReady,
  tomePicks,
} from "./duel.ts";
import { fieldBindsFor } from "./field-chips.ts";
import { comboGuide, type ComboGuide } from "./combo-guide.ts";
import { habitBonus, habitSig, rescueTaste, type HabitBook } from "./habit-book.ts";

/**
 * Bộ não của máy (đợt 1, chủ game 23/10): thay chuỗi luật viết tay bằng tìm kiếm. Mỗi lần đến lượt máy làm một việc:
 * liệt kê mọi nước đi hợp lệ lấy thẳng từ luật trận (triệu hồi, hiến tế, dung hợp, rút, kỹ năng, phép với từng mục
 * tiêu, tấn công), thử từng nước trên bản sao trận, giả lập đối thủ chặn đòn tốt nhất bằng các quái đang thấy trên
 * sân, chấm điểm thế trận, đi tiếp vài nước trong lượt (tìm theo chùm), rồi chọn nước đầu của đường tốt nhất.
 * Máy không đọc tay bài, xấp bài của người chơi; rút bài là điểm dừng của đường đi (không biết trước lá sẽ rút).
 * Máy luôn là bên 1; câu hỏi giữa trận (Đàm phán, hộp ma lực…) vẫn do aiAnswerAsk trả lời.
 */

const ME: Side = 1;
const FOE: Side = 0;
/** Chùm tìm kiếm: số đường giữ lại mỗi tầng, số tầng, và giới hạn thời gian mỗi lần nghĩ. */
const BEAM = 6;
const DEPTH = 4;
const BUDGET_MS = 450;

/**
 * Một nước đi dưới dạng mô tả (gửi được qua luồng riêng): luồng suy nghĩ chọn nước, trang trận chạy lại nước đó
 * bằng luật trận thật của máy người chơi.
 */
export type Act =
  | ["end"]
  | ["ask"]
  | ["old"]
  | ["pass"]
  | ["draw"]
  | ["summon", number, 0 | 1 | 2]
  | ["vow", number, 0 | 1 | 2, string]
  | ["ra", number, Slot, string]
  | ["sangan", string, number, Slot]
  | ["fuse", number, string, 0 | 1 | 2]
  | ["fuseSet", number, string, Slot]
  | ["fuseField", string, Slot]
  | ["spell", number, string | null, (string | null)?]
  | ["swap", number, string | null, string]
  | ["dispatch", string, string]
  | ["rite", string, string]
  | ["chaos", Slot]
  | ["gaia", string]
  | ["feed", number]
  | ["early", string, Slot, string | null]
  | ["dig", number, string]
  | ["skill", string, string | null, number, boolean, string | null]
  | ["declare", string, string | null, number]
  | ["stance", string]
  | ["face", string]
  | ["hit", string, string]
  | ["block", string, boolean]
  | ["cover", string, string]
  | ["ward"]
  | ["lash"]
  | ["wall", string]
  | ["guard", string]
  | ["stand", string]
  | ["spirit", string, string]
  | ["uncap", string, "front" | "back"]
  | ["field", number]
  | ["gate", string, string]
  | ["fog", number]
  | ["magnet", string, "front" | "back" | null]
  | ["upkeep", boolean];

export function runAct(state: Duel, act: Act): Duel {
  switch (act[0]) {
    case "end":
      return endTurn(state);
    case "ask":
      return aiAnswerAsk(state) ?? state;
    case "old":
      return aiStep(state);
    case "pass":
      return passResponse(state);
    case "draw":
      return draw(state);
    case "summon":
      return summon(state, act[1], act[2]);
    case "sangan":
      return summonWithSangan(state, act[1], act[2], act[3]);
    case "vow":
      return summonVow(state, act[1], act[2], act[3].split(","));
    case "ra":
      return summonRa(state, act[1], act[2], act[3].split(","));
    case "fuse":
      return fuse(state, act[1], act[2], act[3]);
    case "fuseSet":
      return fuseSet(state, act[1], act[2], act[3]);
    case "fuseField":
      return fuseField(state, act[1].split(","), act[2]);
    case "spell": {
      const cast = castSpell(state, act[1], act[2], false, act[3] ?? null);
      return cast.hatAsk ? confirmHats(cast, aiHatPicks(cast)) : cast;
    }
    case "swap": {
      const cast = castSpell(state, act[1], act[2]);
      return cast.swap?.locked ? confirmSwap(cast, cast.swap.locked, act[3]) : cast;
    }
    case "dispatch": {
      // Điều động (Hiệp sĩ hộ vệ): trả mana, rồi đổi quái bị nhắm với quái/lá dự bị đã chọn trong cùng một nước.
      // Hiệp sĩ át chủ bài: tự đổi chỗ với 1 đồng minh trên sân ("f:<uid>").
      const cast = canAceDispatch(state, act[1]) ? aceDispatch(state, act[1]) : dispatchKnight(state, act[1]);
      return cast.swap?.locked ? confirmSwap(cast, cast.swap.locked, act[2]) : cast;
    }
    case "rite":
      return chaosRite(state, act[1], act[2].split(","));
    case "chaos":
      return chaosSummon(state, ME, act[1]);
    case "gaia":
      return offerVow(state, act[1]);
    case "feed":
      return vowFeed(state, act[1]);
    case "early":
      return chaosEarly(state, ME, act[1], act[2], act[3]);
    case "dig":
      return digGrave(state, act[1], act[2]);
    case "skill":
      return blockLockStrike(state, act[1], aiBlockLockPick(state, act[1], act[2]), (s) => fireSkill(s, act[1], act[2], act[3], act[4], act[5]));
    case "declare":
      return blockLockStrike(state, act[1], aiBlockLockPick(state, act[1], act[2]), (s) => declareSkill(s, act[1], act[2], act[3]));
    case "stance":
      return toggleStance(state, act[1]);
    case "face":
      return blockLockStrike(state, act[1], aiBlockLockPick(state, act[1], null), (s) => attackFace(s, act[1]));
    case "hit":
      return blockLockStrike(state, act[1], aiBlockLockPick(state, act[1], act[2]), (s) => attackMonster(s, act[1], act[2]));
    case "block":
      return assignBlock(state, act[1], act[2]);
    case "cover":
      return assignCover(state, act[1], act[2]);
    case "ward":
      return harpyWard(state);
    case "lash":
      return harpyLash(state);
    case "wall":
      return wallAlly(state, act[1]);
    case "guard":
      return guardCover(state, act[1]);
    case "stand":
      return standFor(state, act[1]);
    case "spirit":
      return spiritWard(state, act[1], act[2]);
    case "uncap":
      return uncapHat(state, ME, act[1], act[2]);
    case "field":
      return useMagnetField(state, ME, act[1]);
    case "gate":
      return openFuseGate(state, ME, act[1], act[2]);
    case "fog":
      return answerFog(state, act[1]);
    case "magnet":
      return answerMagnet(state, act[1], act[2]);
    case "upkeep":
      return answerUpkeep(state, act[1]);
  }
}

/** `bonus`: điểm thói quen cộng dồn của đường đi; `last`: nước vừa đi (theo lá), để chấm chuỗi hai nước. */
type Line = { first: Act; now: Duel; score: number; stop: boolean; bonus: number; last: string | null };

/* ── Sổ thói quen (habit-book.ts): nước người chơi hay chọn được cộng điểm nhỏ có trần ── */

let book: HabitBook | null = null;

/** Trang trận (luồng chính) và luồng suy nghĩ đặt sổ trước khi máy nghĩ. null = không học. */
export function setHabitBook(next: HabitBook | null) {
  book = next;
  // Cứu bồ do aiAnswerAsk (duel.ts) trả lời: đưa thiên hướng từ sổ sang đó.
  setRescueTaste(next ? (cardId) => rescueTaste(next, cardId) : null);
}

/** Tên một nước của máy theo lá, đọc trên trận ngay trước nước đó. */
export function actSig(state: Duel, act: Act): string | null {
  const me = state.players[ME];
  const monOf = (uid: string) => me.field.find((mon) => mon?.uid === uid)?.cardId ?? null;
  switch (act[0]) {
    case "summon":
    case "vow":
      return habitSig("summon", me.reserve[act[1]]?.id);
    case "fuse":
    case "fuseSet":
      return habitSig("fuse", me.reserve[act[1]]?.id);
    case "fuseField":
      return habitSig("fuse", monOf(act[1].split(",")[0] ?? ""));
    case "spell":
    case "swap":
      return habitSig("spell", me.hand[act[1]]);
    case "skill":
    case "declare":
      return habitSig("skill", monOf(act[1]), act[3]);
    case "rite":
      return habitSig("skill", DARK_MAGE);
    case "dig":
      return habitSig("spell", me.hand[act[1]]);
    case "face":
      return habitSig("attack-face", monOf(act[1]));
    case "hit":
      return habitSig("attack-monster", monOf(act[1]));
    default:
      return null;
  }
}

/** Nước học được gần nhất của máy trong lượt chung đang chạy (để nối chuỗi với nước kế). */
function lastOwnSig(state: Duel): string | null {
  const events = state.events ?? [];
  const clock = state.clock;
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const row = events[i]!;
    if (clock !== undefined && row.clock !== undefined && row.clock !== clock) return null;
    if (row.actor !== ME || row.auto === true || !row.ok) continue;
    if (row.kind === "end-turn") return null;
    const sig = habitSig(row.kind, row.cardId, row.skill);
    if (sig) return sig;
  }
  return null;
}

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/** A state that differs in play from the one before (not only a line in the log). */
/** Giống hệt về nội dung (dừng sớm ở chỗ cùng tham chiếu, nên rẻ): luật trận đôi khi dựng lại sân y nguyên khi từ chối một nước. */
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  return keys.every((key) => same(left[key], right[key]));
}

function moved(prev: Duel, next: Duel): boolean {
  if (next === prev) return false;
  return (
    !same(next.players, prev.players) ||
    next.step !== prev.step ||
    next.pending !== prev.pending ||
    next.turn !== prev.turn ||
    next.hold !== prev.hold ||
    next.winner !== prev.winner ||
    next.swap !== prev.swap ||
    next.hatAsk !== prev.hatAsk ||
    next.parley !== prev.parley ||
    next.reel !== prev.reel ||
    next.wheel !== prev.wheel ||
    Boolean(next.upkeep) !== Boolean(prev.upkeep) ||
    next.recall !== prev.recall ||
    next.legs !== prev.legs ||
    next.gemCap !== prev.gemCap ||
    next.gemWarn !== prev.gemWarn ||
    next.preyAsk !== prev.preyAsk ||
    next.fast !== prev.fast ||
    next.birdAsk !== prev.birdAsk ||
    next.rhinoAsk !== prev.rhinoAsk ||
    next.wileAsk !== prev.wileAsk ||
    next.dragonAsk !== prev.dragonAsk ||
    next.rescueAsk !== prev.rescueAsk ||
    next.hauntAsk !== prev.hauntAsk ||
    next.tutorAsk !== prev.tutorAsk ||
    next.linkAsk !== prev.linkAsk ||
    next.mageAsk !== prev.mageAsk ||
    next.trimAsk !== prev.trimAsk ||
    next.sanganAsk !== prev.sanganAsk ||
    next.clockAsk !== prev.clockAsk ||
    next.plumeAsk !== prev.plumeAsk ||
    next.lurkAsk !== prev.lurkAsk ||
    next.fogAsk !== prev.fogAsk ||
    next.magnetAsk !== prev.magnetAsk ||
    next.borrowAsk !== prev.borrowAsk ||
    next.hexAsk !== prev.hexAsk ||
    next.tradeAsk !== prev.tradeAsk
  );
}

function live(field: Array<FieldMon | null>): FieldMon[] {
  return field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0));
}

/* ── Chấm điểm thế trận, nhìn từ phía máy ── */

function life(hp: number): number {
  // Máu thấp đáng giá hơn: mất 1 máu khi còn 3 tệ hơn khi còn 15.
  const h = Math.max(0, hp);
  return h * 2.4 + Math.min(h, 6) * 2.2;
}

const GOD_BONUS = 25;
/** Bí kíp ma thuật đang chờ trên quái: ngang giá 1 lá trên tay, nên chỉ `tomeStep` mới khiến máy dùng lá. */
const TOME_WORTH = 2;
const DIG_CARD = "ke-dao-mo";
/** Liên hoàn hắc thuật (1 mana, 3 đợt 3 sát thương phép mỗi lượt, gần như hạ 1 quái mỗi lượt) đáng hơn chỉ số 2/0/0/5 trên lá Nhà ảo thuật hỗn mang (ước lượng). */
const CHAOS_BONUS = 12;

/** Điểm Nhà ảo thuật hỗn mang khi xuống sân (dùng để chấm Vùng hỗn mang đang đếm). */
function chaosWorth(): number {
  const card = monsterCard(CHAOS_MAGE);
  if (!card) return 0;
  return 3 + starsOf(card) * 1.4 + card.atk * 1.3 + card.hp * 1.05 + card.def * 0.9 + card.mdef * 0.6 + CHAOS_BONUS;
}

/**
 * Gaia đang băng qua hỗn mang (Hiến tế): công và phòng ngự về 0, hết đường thì thành Chiến binh huyền thoại đầy máu, mỗi quái
 * đã hiến +1 công +1 phòng ngự +1 máu và hồi 1 máu mỗi cuối lượt; Chiến sư (+3 công +2 thủ +2 thủ phép trong chiến đấu) tính nửa.
 * Phần hơn so với hiện tại được tính dần theo số lượt còn lại (ước lượng).
 */
function legendWorth(mon: FieldMon): number {
  const card = monsterCard("chien-binh-huyen-thoai");
  if (!card) return 0;
  const fed = mon.fed ?? 0;
  return 3 + starsOf(card) * 1.4 + (card.atk + fed + 1.5) * 1.3 + (card.hp + fed) * 1.05 + (card.def + fed + 1) * 0.9 + (card.mdef + fed + 1) * 0.6 + fed * 0.8;
}

function monValue(mon: FieldMon, allies: Array<FieldMon | null>): number {
  const s = visibleStats(mon, allies);
  const card = monsterCard(mon.cardId);
  // Quái token (không sao: Mũ, Tế lễ, Chân kén, linh hồn bị đánh cắp) tính 0 sao (chủ game 19/12).
  const stars = isToken(mon) ? 0 : starsOf(card);
  let v = 3 + stars * 1.4 + Math.max(0, s.atk) * 1.3 + Math.max(0, mon.hp) * 1.05 + Math.max(0, s.def) * 0.9 + Math.max(0, s.mdef) * 0.6;
  if (mon.stun > 0) v -= 1.5 + s.atk * 0.4;
  if ((mon.chain ?? 0) > 0) v -= 1 + s.atk * 0.3;
  // Quái gốc bị Đánh cắp linh hồn: bị trói chân (không đánh, không chặn) tới khi linh hồn trở về.
  if (mon.reft) v -= 1 + s.atk * 0.3;
  // Gươm ánh sáng cấm tấn công (vẫn chặn được): máy phải thấy lợi thì mới chịu dùng lá, và thấy hại khi chính mình bị cấm.
  if ((mon.gag ?? 0) > 0 && !noStrike(mon.cardId)) v -= 1 + Math.max(0, s.atk) * 0.1 * Math.min(5, mon.gag ?? 0);
  // Bí kíp ma thuật đang chờ skill kế tiếp: chỉ đáng giá khi quái đó còn ra skill được, nên máy giữ lá tới đúng lúc.
  if (mon.tome && !mon.dim && mon.stun === 0) v += TOME_WORTH;
  // Hồi sinh quái thú: quái chỉ ở lại vài lượt nên đáng giá theo số lượt còn lại.
  if (mon.revive) v *= Math.min(0.85, 0.25 + 0.2 * mon.revive);
  if (mon.copy) v *= 0.8;
  // Ảo thần (Ra, Obelisk, Osiris): miễn phép sát thương, trục xuất, vô hiệu và tự dọn bất lợi, nên đáng hơn chỉ số trên lá
  // (đủ để máy chịu hiến 4 quái yếu triệu hồi thần).
  if (GOD_ALL.has(mon.cardId) && mon.hp > 0) v += GOD_BONUS;
  if (mon.cardId === CHAOS_MAGE) v += CHAOS_BONUS;
  const path = mon.path ?? 0;
  if (mon.cardId === GAIA && path > 0 && mon.hp > 0) v += Math.max(0, legendWorth(mon) - v) * Math.max(0, 1 - 0.1 * path);
  return v;
}

/** The damage the side can bring on the other player next turn, after the other side's untapped blockers. */
function threat(state: Duel, side: Side): number {
  const hitters = live(state.players[side].field).filter((mon) => mon.stun === 0 && (mon.chain ?? 0) === 0 && !(mon.gag ?? 0) && !mon.reft && !noStrike(mon.cardId));
  const atk = hitters.map((mon) => Math.max(0, visibleStats(mon, state.players[side].field).atk)).sort((a, b) => b - a);
  const walls = live(state.players[(1 - side) as Side].field).filter((mon) => !mon.noBlock && mon.stun === 0 && !mon.reft).length;
  return atk.slice(walls).reduce((sum, n) => sum + n, 0);
}

export function judge(state: Duel, me: Side = ME): number {
  if (state.winner === me) return 1e6;
  if (state.winner !== null) return -1e6;
  const foe = (1 - me) as Side;
  const P = state.players[me];
  const F = state.players[foe];
  let score = life(P.hp) - life(F.hp);
  score += live(P.field).reduce((sum, mon) => sum + monValue(mon, P.field), 0);
  score -= live(F.field).reduce((sum, mon) => sum + monValue(mon, F.field), 0);
  score += P.reserve.length * 2.2 + P.hand.length * 2 - F.reserve.length * 2.2 - F.hand.length * 2;
  // Kẻ đào mộ chỉ là lá đi lấy lá khác từ mộ đối thủ: đáng nửa lá, để máy chịu dùng nó (lá lấy về đáng 1 lá đủ).
  score -= P.hand.filter((id) => id === DIG_CARD).length * 1;
  score += P.stars * 2.5 - F.stars * 2.5;
  score += Math.min(3, P.orb) * 0.5 + Math.min(2, P.flask) * 0.4;
  // Bào mòn sinh mệnh đang trên sân: sớm muộn đối thủ bỏ cả tay, nên đáng giá theo số lá trên tay họ (máy mới thấy lá này có lợi).
  const wither = (own: typeof P, other: typeof P) => (own.wither == null ? 0 : 1.5 + Math.min(7, other.hand.length + other.reserve.length) * 1.3);
  score += wither(P, F) - wither(F, P);
  // Gương của các linh hồn (lá của bên nào cũng vậy): quái của bên nào vào mộ thì bên kia mất máu, nên gương có lợi cho bên
  // đang có nhiều quái trên sân hơn (nhiều quái có thể chết hơn). Mỗi lá tính riêng.
  const mirrors = (P.soulMirror ? 1 : 0) + (F.soulMirror ? 1 : 0);
  if (mirrors) score += mirrors * 0.9 * (live(P.field).length - live(F.field).length);
  // Phá giải phép thuật (C1e): máy chỉ thấy lợi khi gỡ được thứ đang cản mình, nên chỉ trừ điểm tường thành và môi trường
  // còn tác dụng của đối thủ, và bất lợi trên quái của chính máy (ngoài choáng/xích đã tính trong monValue). Ước lượng.
  // Bào mòn sinh mệnh và Gương của các linh hồn đã có điểm riêng ở trên (gương lợi/hại tuỳ số quái hai bên), không trừ thêm.
  score -= despellWalls(F).filter((wall) => wall !== "wither" && wall !== "souls").length * 3;
  // Mỗi môi trường còn chạy của đối thủ tính riêng (lá chỉ tạm dừng 1 môi trường mỗi lần); Vùng hỗn mang đã tính ở `chaos` dưới.
  if (envLive(F)) score -= 3;
  if (magnetShown(F) && !envPause(F, "magnet")) score -= 3;
  score -= live(P.field).filter((mon) => harmShift(mon)).length * 2.5;
  // Vùng hỗn mang đang đếm (Nghi thức): Nhà ảo thuật hỗn mang chắc chắn xuống sân, đáng giá dần theo số lượt còn lại;
  // về 0 thì vẫn kém hơn quái đã đứng trên sân một chút, để máy gọi nó xuống ngay.
  // Bị Phá giải phép thuật tạm dừng thì bộ đếm đứng thêm bấy nhiêu lượt: tính như còn xa hơn.
  const chaos = (own: typeof P) => (own.chaos ? chaosWorth() * Math.max(0, 0.95 - 0.04 * (own.chaos.left + envPause(own, "chaos"))) : 0);
  score += chaos(P) - chaos(F);
  // Đòn kết liễu của đối thủ ở lượt sau, và của máy.
  const danger = threat(state, foe);
  if (danger >= P.hp) score -= 60;
  else score -= danger * 0.6;
  const reach = threat(state, me);
  if (reach >= F.hp) score += 25;
  return score;
}

/* ── Giả lập cho tới lúc trận yên (cửa sổ phản ứng đóng, câu hỏi đã trả lời) ── */

function askOf(state: Duel): Side | null {
  const sangan = sanganPicking(state);
  if (sangan) return sangan.side;
  if (state.recall) return state.recall.side;
  if (state.trimAsk?.length) return state.trimAsk[0]!.side;
  if (state.gemCap != null) return state.gemCap;
  if (state.gemWarn != null) return state.gemWarn;
  if (state.parley && state.step === "main") return null;
  if (state.swap) return state.swap.side;
  if (state.hatAsk) return state.hatAsk.side;
  if (state.lurkAsk) return state.lurkAsk.side;
  if (state.clockAsk) return state.clockAsk.side;
  if (state.upkeep || state.legs || state.preyAsk || state.plumeAsk) return state.turn;
  return null;
}

/**
 * Đòn đang chờ có thể bị quái hàng trước của bên `side` lao ra chặn (luật 6 ô 28/10): đòn đánh hay skill nhắm người chơi, hoặc nhắm quái
 * hàng sau. Chỉ lọc nhanh cho đỡ thử thừa; được chặn hay không vẫn do `assignBlock` quyết định.
 */
function blockable(state: Duel, side: Side): boolean {
  const pending = state.pending;
  if (!pending || !state.hold || state.hold.blocker || state.turn === side) return false;
  if (pending.kind === "face") return true;
  const aim = pending.kind === "melee" ? pending.defender : pending.kind === "beam" || pending.kind === "gnaw-skill" ? pending.target : undefined;
  if (aim === undefined) return false;
  // Skill trúng nhiều mục tiêu thì chặn từng nhánh (`assignCover`), không chặn cả đòn.
  if ((spreadHits(state)?.length ?? 0) >= 2) return false;
  if (aim === null) return true;
  const mon = state.players[side].field.find((unit) => unit?.uid === aim);
  // Slime hồi sinh (Thế mạng) chặn thay được cả cho quái hàng trước.
  return Boolean(mon && (mon.row === "back" || state.players[side].field.some((unit) => unit?.cardId === SLIME)));
}

/** Đối thủ (bên 0) chặn đòn bằng quái tốt nhất đang thấy trên sân, hoặc không chặn. */
function foeReply(state: Duel, budget: number): Duel {
  if (blockable(state, FOE)) {
    const blockers = live(state.players[FOE].field).filter((mon) => !mon.dim && mon.stun === 0 && !mon.noBlock && !(mon.path ?? 0));
    let best = passResponse(state);
    let worst = judge(quiet(best, budget - 1));
    for (const mon of blockers) {
      const tried = assignBlock(state, mon.uid);
      if (!moved(state, tried)) continue;
      const value = judge(quiet(tried, budget - 1));
      if (value < worst) {
        worst = value;
        best = tried;
      }
    }
    return best;
  }
  return passResponse(state);
}

/** Runs the match on (both sides passing, the machine answering its own questions) until it rests. */
export function quiet(state: Duel, budget = 2): Duel {
  let s = state;
  for (let i = 0; i < 60; i += 1) {
    if (s.winner !== null) return s;
    if (s.fast) {
      s = releaseFast(s);
      continue;
    }
    if (s.reel) {
      const next = s.reel.phase === "wait" ? pullReel(s) : settleReel(s);
      if (!moved(s, next) && next.reel === s.reel) return s;
      s = next;
      continue;
    }
    // The time wheel turns once the chain is over (chủ game 30/10): pulled and landed in one go here.
    if (s.wheel) {
      const next = settleWheel(pullWheel(s));
      if (next.wheel === s.wheel) return s;
      s = next;
      continue;
    }
    const ask = askOf(s);
    if (ask === FOE) return s;
    // Bảng Hút/Đẩy của máy trong lúc thử nước: chọn theo đường combo nam châm (nếu có), để máy thấy được cả chuỗi.
    const guided = guidedMagnet(s);
    if (guided && moved(s, guided)) {
      s = guided;
      continue;
    }
    const answered = aiAnswerAsk(s);
    if (answered && answered !== s && moved(s, answered)) {
      s = answered;
      continue;
    }
    if (s.step === "respond" && s.hold) {
      const next = s.hold.priority === FOE && budget > 0 ? foeReply(s, budget) : passResponse(s);
      if (!moved(s, next)) return s;
      s = next;
      continue;
    }
    return s;
  }
  return s;
}

/* ── Combo của chủ game (18/12): bước đúng đường combo được cộng điểm, máy đi trọn chuỗi thay vì từng nước rời ── */

/** Điểm thưởng cho mỗi bước đúng đường combo: đủ thắng một nước "ngang điểm" khác, không đủ để bỏ đòn kết liễu. */
const COMBO_STEP = 3;
const MAGNETS = [MAG_ALPHA, MAG_BETA, MAG_GRAMMA];

const guideMemo = new WeakMap<Duel, ComboGuide>();
function guideOf(state: Duel): ComboGuide {
  let guide = guideMemo.get(state);
  if (!guide) {
    guide = comboGuide(state, ME);
    guideMemo.set(state, guide);
  }
  return guide;
}

/**
 * Combo nam châm (`docs/nam-cham-combo.md`): mở bằng Gramma hoặc Alpha (hướng dẫn trong game chỉ bắt đầu khi đã có
 * 1 lá trên sân, máy thì cần biết cả bước mở), rồi theo `comboGuide` như glow xanh ngọc của người chơi.
 */
function comboStep(state: Duel, act: Act): number {
  const me = state.players[ME];
  if (!me.magnet || state.turn !== ME) return 0;
  const guide = guideOf(state);
  switch (act[0]) {
    case "summon": {
      if (guide.hand.includes(act[1])) return COMBO_STEP;
      const id = me.reserve[act[1]]?.id;
      if (id !== MAG_GRAMMA && id !== MAG_ALPHA) return 0;
      const has = (want: string) => me.field.some((mon) => mon?.cardId === want) || me.reserve.some((held) => held.id === want) || me.monsterDeck.some((held) => held.id === want) || (me.spent ?? []).includes(want);
      const opening = !me.field.some((mon) => mon && MAGNETS.includes(mon.cardId)) && MAGNETS.every(has);
      // Mở bằng Gramma (xong trong 1 lượt khi có Từ trường), Alpha là đường thứ hai.
      return opening ? (id === MAG_GRAMMA ? COMBO_STEP : COMBO_STEP * 0.7) : 0;
    }
    case "field":
      return guide.field && guide.fieldPick === act[1] ? COMBO_STEP : 0;
    case "skill":
      return guide.units.includes(act[1]) ? COMBO_STEP : 0;
    default:
      return 0;
  }
}

/**
 * Bí kíp ma thuật 0 mana nhưng nhường lượt, nên nhìn từng nước thì máy luôn thấy ra skill trước là lợi hơn rồi bỏ quên lá. Quái được
 * nhắm mà ra được ngay skill sát thương (đủ mana, đang được tấn công) có lợi thì điểm của lá = lợi của skill đó + phần cộng thêm.
 */
const TOME_STEP = 4;
function tomeStep(state: Duel, act: Act): number {
  if (act[0] !== "spell" || !act[2]) return 0;
  const me = state.players[ME];
  const id = me.hand[act[1]];
  if ((id !== TOME && id !== TOME_WORN) || !canTargetFoe(state) || me.attackLock > 0) return 0;
  const mon = live(me.field).find((unit) => unit.uid === act[2]);
  if (!mon || mon.dim || mon.stun > 0 || mon.tome || (mon.chain ?? 0) > 0 || (mon.gag ?? 0) > 0) return 0;
  const shots: Move[] = [];
  skillMoves(state, mon, shots);
  const before = judge(state);
  const gains = shots.flatMap(({ act: shot, s }) => ((shot[0] === "declare" || shot[0] === "skill") && harmSkill(mon.cardId, shot[3]) ? [judge(quiet(s)) - before] : []));
  const gain = Math.max(0, ...gains);
  return gain > 0 ? gain + TOME_STEP : 0;
}

/** Lựa chọn Hút/Đẩy theo đường combo; null khi bảng không phải của máy hay không có đường. */
function guidedMagnet(state: Duel): Duel | null {
  if (magnetPicking(state)?.side !== ME) return null;
  const pick = guideOf(state).pick;
  return pick ? answerMagnet(state, pick) : null;
}

/* ── Liệt kê nước đi ── */

type Move = { act: Act; s: Duel; leaf?: boolean };

function tryMove(list: Move[], state: Duel, act: Act, leaf = false) {
  const next = runAct(state, act);
  // A swap still waiting for its second monster is a refused pick, not a move.
  if ((act[0] === "swap" || act[0] === "dispatch") && next.swap) return;
  if (moved(state, next) && next.winner !== FOE) list.push({ act, s: next, leaf });
}

/** The skills a monster offers, as the buttons on the field do (field-chips) plus the cards with their own buttons. */
function skillMoves(state: Duel, mon: FieldMon, list: Move[]) {
  const me = state.players[ME];
  const foes = live(state.players[FOE].field);
  const allies = live(me.field);
  const card = monsterCard(mon.cardId);
  if (!card) return;
  const room = me.field.filter((unit) => !unit).length;
  const aims: number[] = [];
  const selfs: number[] = [];
  const declares: number[] = [];
  for (const chip of fieldBindsFor(card.id, {
    cardId: card.id,
    orb: me.orb,
    level: mon.level ?? 1,
    hp: mon.hp,
    stored: mon.stored ?? 0,
    skillText: card.skill ?? "",
    afford: (cost) => me.orb >= cost,
    aim: (index) => aims.push(index),
    cast: (index) => selfs.push(index),
    declare: (index) => declares.push(index),
    spent: [...(mon.shed ?? []), ...(mon.mult ? ["mult"] : []), ...(mon.coatOn ? ["coat"] : [])],
    room,
  })) chip.go();
  const id = card.id;
  if (id === "ga-he-dang-so") {
    if (me.orb >= 1) selfs.push(0);
    if (mon.charge >= 2) aims.push(1);
  }
  if (id === "mat-xanh-huy-diet" && !mon.gaze && me.orb >= 1) selfs.push(0);
  if (id === "nu-chua-dieu-nhan-hoan-my") {
    selfs.push(0);
    if (!mon.bolt && me.orb >= 1) selfs.push(2);
  }
  if (id === "my-dieu-nhan" || id === "nu-chua-dieu-nhan") {
    const spent = new Set(mon.shed ?? []);
    if (!spent.has("gust") && me.orb >= (id === "nu-chua-dieu-nhan" ? 0 : 1)) selfs.push(0);
    // Mê hoặc của Harpie Lady (chủ game 25/11): quái địch rồi 1 quái đồng minh khác của cô.
    if (id === "my-dieu-nhan" && !spent.has("charm")) {
      for (const foe of foes) for (const ally of allies) if (ally.uid !== mon.uid) tryMove(list, state, ["skill", mon.uid, ally.uid, 1, true, foe.uid]);
    }
  }
  // Ra: Hiến tế tăng cường nhắm 1 đồng minh khác (không phải quái địch); Hợp nhất sinh mệnh và Phượng hoàng bất tử đi đường thường.
  if (id === RA) {
    const at = aims.indexOf(0);
    if (at >= 0) aims.splice(at, 1);
    for (const ally of raFeeds(state, ME, mon.uid, false)) tryMove(list, state, ["skill", mon.uid, ally, 0, true, null]);
  }
  // Obelisk: hiến quái yếu nhất cho Cú đấm (1) hoặc Nguồn năng lượng (2).
  if (id === OBELISK) {
    const offers = godOffers(state, ME, mon.uid)
      .map((uid) => allies.find((unit) => unit.uid === uid))
      .filter((unit): unit is FieldMon => Boolean(unit))
      .sort((a, b) => a.atk + a.hp - (b.atk + b.hp));
    for (const index of [0, 1]) {
      const need = index === 1 ? 2 : 1;
      if (!godSkillReady(state, mon.uid, index) || offers.length < need) continue;
      tryMove(list, state, ["skill", mon.uid, null, index, false, offers.slice(0, need).map((unit) => unit.uid).join(",")]);
    }
  }
  if (id === "phu-thuy-thoi-gian" && me.orb >= 2 && me.hp > FLOW_MISS_HP) tryMove(list, state, ["skill", mon.uid, null, 2, true, null]);
  if (id === "rong-boc-trung") tryMove(list, state, ["stance", mon.uid]);
  if (id === "ken-ngai" && (mon.level ?? 0) >= 4 && (mon.level ?? 0) <= 5) selfs.push(1);
  if (id === "may-quay-thuong" && me.orb >= 1) aims.push(1);
  // Lắp ghép của Robot mini (nút riêng ở trang trận, không có trong fieldBindsFor): gắn vào từng Long thần hoàn trên sân.
  if (id === "robot-mini" && dockReady(state, mon.uid)) {
    for (const dragon of dockTargets(state, mon.uid)) tryMove(list, state, ["skill", mon.uid, dragon, 1, true, null]);
  }
  // Hai lượt chọn của nữ chúa điểu nhân: quái đối thủ rồi quái của ta.
  if ((id === "nu-chua-dieu-nhan" && mon.lure) || id === "nu-chua-dieu-nhan-hoan-my") {
    for (const foe of foes) for (const ally of allies) tryMove(list, state, ["skill", mon.uid, ally.uid, 3, true, foe.uid]);
  }
  // Nổi gió còn thổi được lá tường thành của đối thủ (Gương phòng hộ, Giải thoát linh hồn, Bào mòn sinh mệnh, Mượn xác hoàn hồn,
  // Gương của các linh hồn).
  if (id === WIND && aims.length) {
    // Danh sách tường chung `WALLS` (mọi tường thành, lá tường thêm sau tự có).
    for (const extra of WALLS.map((def) => def.shot)) {
      const act: Act = ["skill", mon.uid, null, 0, true, extra];
      const next = runAct(state, act);
      // Chỉ tính khi Nổi gió thật sự vào chuỗi (đối thủ có đúng lá tường đó), không phải một lần từ chối.
      if (next.pending !== state.pending && next.winner !== FOE) list.push({ act, s: next });
    }
  }
  for (const index of selfs) tryMove(list, state, ["skill", mon.uid, null, index, false, null]);
  for (const index of declares) tryMove(list, state, ["declare", mon.uid, null, index]);
  const shot = id !== "mo-voi-ma-mut" && id !== "yeu-tinh-chuc-phuc";
  const allySkill = id === "yeu-tinh-chuc-phuc" || id === "thien-than-be-nho";
  for (const index of aims) {
    // Phủ sương mù (Vua sương mù) và Kích điện (Beta, chủ game 16/12) nhắm đồng minh của chính máy, không phải quái địch.
    if (id === FOG_KING || id === MAG_BETA) {
      const aims = id === FOG_KING ? fogAllies(state, ME, mon.uid) : magnetKickTargets(state, ME, mon.uid);
      for (const ally of aims) tryMove(list, state, ["declare", mon.uid, ally, index]);
      continue;
    }
    if (allySkill) {
      for (const ally of allies) {
        if (ally.uid === mon.uid && id !== "thien-than-be-nho") continue;
        tryMove(list, state, ["skill", mon.uid, ally.uid, index, true, null]);
      }
      continue;
    }
    const fire = (target: string | null): Act => (shot ? ["declare", mon.uid, target, index] : ["skill", mon.uid, target, index, true, null]);
    for (const foe of foes) tryMove(list, state, fire(foe.uid));
    if (faceSkill(id, index)) tryMove(list, state, fire(null));
  }
}

function faceSkill(id: string, index: number) {
  return (
    isHexer(id) ||
    id === "mat-do-tan-pha" ||
    id === "may-nem-bom-hinh-nhen" ||
    id === "ma-dao-si" ||
    id === "rong-ac-ma" ||
    id === "rong-con" ||
    id === "rong-ngan-tuoi" ||
    id === "con-thinh-no-cua-hai-vuong" ||
    (id === "rong-phun-hoa-cau" && index === 1) ||
    (id === OSIRIS && index === 2) ||
    (id === "ga-he-dang-so" && index === 1) ||
    (id === "may-quay-thuong" && index === 1)
  );
}

/** Hoán đổi đặt trận vào bước chọn quái: thử đổi quái bị nhắm với từng quái hoặc lá dự bị còn lại. */
function finishSwap(cast: Duel, list: Move[], base: Duel, index: number, target: string | null) {
  const swap = cast.swap;
  if (!swap || swap.side !== ME || !swap.locked) return;
  // Only the monsters and bench cards the rule lets in (chủ game 06/11: a refused pick froze the duel).
  const tokens = swapRows(cast.players[ME]).filter((token) => token !== swap.locked);
  for (const token of tokens) tryMove(list, base, ["swap", index, target, token]);
}

/** Lá phép đã thật sự được dùng: lá rời tay, hoặc có phép/câu hỏi mới đang chờ (không phải chỉ một lần từ chối mà luật trận
 *  tự chạy việc cuối lượt như tạo lá Vó ngựa, Hắc pháp sư). */
function spellUsed(state: Duel, next: Duel, cardId: string): boolean {
  const count = (hand: string[]) => hand.filter((id) => id === cardId).length;
  if (count(next.players[ME].hand) < count(state.players[ME].hand)) return true;
  if (next.players[ME].orb !== state.players[ME].orb || next.players.some((player, at) => player.hp !== state.players[at].hp)) return true;
  // Phép 0 mana đánh trúng quái (Vó ngựa hạ mục tiêu rồi tự tạo lá mới cùng tên): sân đổi là đã dùng.
  const board = (duel: Duel) => duel.players.map((player) => player.field.map((mon) => (mon ? `${mon.uid}:${mon.hp}:${mon.dim ? 1 : 0}` : "")).join(",")).join("|");
  if (board(next) !== board(state)) return true;
  return next.pending !== state.pending || next.swap !== state.swap || next.hatAsk !== state.hatAsk || next.fogAsk !== state.fogAsk || next.hexAsk !== state.hexAsk || next.tradeAsk !== state.tradeAsk;
}

/** Lá bỏ đi rẻ nhất cho Bào mòn sinh mệnh: lá ít sao/ít mana nhất trên tay (máy không bỏ lá mạnh để đổi lấy bộ đếm). */
function cheapDrops(state: Duel, picks: string[]): string[] {
  const me = state.players[ME];
  const worth = (pick: string) => {
    const [zone, at] = pick.split(":");
    const id = zone === "r" ? me.reserve[Number(at)]?.id : me.hand[Number(at)];
    if (!id) return 99;
    const mon = monsterCard(id);
    return mon ? starsOf(mon) : (spellCard(id)?.gems ?? 0) + 0.5;
  };
  return [...picks].sort((a, b) => worth(a) - worth(b)).slice(0, 2);
}

/** Số quái trong mộ máy thử cho mỗi lần Hồi sinh quái thú (mạnh nhất trước). */
const REVIVE_TRY = 4;

/** Mã chọn của Hồi sinh quái thú: quái mạnh nhất trong hai mộ. Bỏ lá có Ảo thần của Ra (phải chọn thêm vật tế). */
function reviveMoves(state: Duel): string[] {
  if (!reviveReady(state, ME)) return [];
  const worth = (id: string) => {
    const card = monsterCard(id);
    return card ? starsOf(card) * 1.4 + card.atk * 1.3 + card.hp * 1.05 + card.def * 0.9 + card.mdef * 0.6 : 0;
  };
  const best = new Map<string, string>();
  for (const pick of reviveChoices(state, state.step === "respond")) if (!isGodId(pick.cardId) && !best.has(pick.cardId)) best.set(pick.cardId, reviveCode({ ...pick, slot: null }));
  return [...best].sort(([a], [b]) => worth(b) - worth(a)).slice(0, REVIVE_TRY).map(([, code]) => code);
}

function spellMoves(state: Duel, list: Move[]) {
  const me = state.players[ME];
  const targets = [null, ...live(state.players[ME].field).map((mon) => mon.uid), ...live(state.players[FOE].field).map((mon) => mon.uid)];
  const seen = new Set<string>();
  me.hand.forEach((id, index) => {
    if (seen.has(id) || !spellCard(id)) return;
    seen.add(id);
    // Lá cần chọn thêm quái nguồn (chủ game 15/12, máy học dùng): Linh thể (đồng minh hy sinh), Hắc thuật công kích (Phù Thuỷ
    // Áo Đen), Vó ngựa huỷ diệt (Gaia); Bào mòn sinh mệnh nhận lá bỏ đi thay mục tiêu.
    const pairs: Array<[string | null, string | null]> =
      id === SPIRIT_CARD
        ? spiritAllies(state, ME).flatMap((ally) => spiritFoes(state, ME).map((foe): [string | null, string | null] => [foe, ally]))
        : id === HEX_ATK_CARD
          ? hexAtkMages(state, ME).flatMap((mage) => hexAtkFoes(state, ME).map((foe): [string | null, string | null] => [foe, mage]))
          : id === HOOF_CARD
            ? hoofRiders(state, ME).flatMap((rider) => hoofTargets(state, ME).map((foe): [string | null, string | null] => [foe, rider.uid]))
            : id === CHANGE_CARD
              ? // Thay đổi trái tim (C1a): mọi cặp đồng minh × kẻ địch 2 sao trở xuống; máy chấm điểm như mọi nước.
                changeAllies(state, ME).flatMap((ally) => changeFoes(state, ME).map((foe): [string | null, string | null] => [foe, ally]))
            : id === WITHER_CARD
              ? cheapDrops(state, witherPicks(state, ME, index)).map((drop): [string | null, string | null] => [drop, null])
              : id === DESPELL_CARD
                ? despellPicks(state, ME).map((pick): [string | null, string | null] => [pick, null])
              : id === REVIVE_CARD
                ? reviveMoves(state).map((code): [string | null, string | null] => [code, null])
              : id === TOME || id === TOME_WORN
                ? tomePicks(state, ME).map((uid): [string | null, string | null] => [uid, null])
              : id === UNFUSE_CARD
                ? // Giải trừ hợp nhất: thử từng lựa chọn (tiêu diệt quái dung hợp / gỡ buff ngoài), điểm thế trận quyết định.
                  unfusePicks(state, ME).map((pick): [string | null, string | null] => [pick, null])
                : // Hoán đổi only swaps the machine's own monster, so a monster of the other side is never its target.
                // Gương ký ức: mục tiêu là id lá quái trong mộ; máy chấm điểm như mọi nước, không có lợi thì giữ lá trên tay.
                (id === MEMORY_CARD ? memoryPicks(state, ME) : id === "hoan-doi" ? targets.filter((uid) => uid === null || live(state.players[ME].field).some((mon) => mon.uid === uid)) : targets).map((target): [string | null, string | null] => [target, null]);
    for (const [target, source] of pairs) {
      const next = castSpell(state, index, target, false, source);
      if (next.swap) finishSwap(next, list, state, index, target);
      else if (moved(state, next) && next.winner !== FOE && spellUsed(state, next, id)) list.push({ act: source ? ["spell", index, target, source] : ["spell", index, target], s: next });
    }
  });
}

/** Hút của Từ trường: đưa từng loại chiến binh nam châm trong mộ lên tay (mỗi loại một nước, điểm quyết định). */
function fieldMoves(state: Duel, list: Move[]) {
  if (!magnetFieldReady(state, ME)) return;
  const spent = state.players[ME].spent ?? [];
  const kinds = new Set<string>();
  for (const at of magnetFieldPicks(state, ME)) {
    if (kinds.has(spent[at]!)) continue;
    kinds.add(spent[at]!);
    tryMove(list, state, ["field", at]);
  }
}

/**
 * Mở cổng của Cổng dung hợp: máy chọn loại lá đáng rút nhất trong mọi nhóm mở được (`gateWorth`), rồi để điểm thế trận quyết định có
 * đáng 1 mana và lượt hành động không.
 */
function gateMoves(state: Duel, list: Move[]) {
  if (!fuseGateReady(state, ME)) return;
  let best: { pick: string; id: string; worth: number } | null = null;
  const seen = new Set<string>();
  for (const { pick, draws } of fuseGatePicks(state, ME)) {
    for (const { id } of draws) {
      if (seen.has(id)) continue;
      seen.add(id);
      const worth = gateWorth(state, id);
      if (!best || worth > best.worth) best = { pick, id, worth };
    }
  }
  if (best) tryMove(list, state, ["gate", best.pick, best.id]);
}

/** Giá trị của lá nguyên liệu `id` nếu lên tay máy: ghép được ngay ra quái dung hợp nào (cộng thêm quái ra), đủ sao triệu hồi, chỉ số. */
function gateWorth(state: Duel, id: string): number {
  const body = (cardId: string) => {
    const card = monsterCard(cardId);
    return card ? starsOf(card) * 1.4 + card.atk * 1.3 + card.hp * 1.05 + card.def * 0.9 + card.mdef * 0.6 : 0;
  };
  const me = state.players[ME];
  const have = [...me.reserve.map((held) => held.id), ...live(me.field).map((mon) => mon.cardId)];
  const enough = (materials: readonly string[], pool: string[]) => {
    const left = [...pool];
    return materials.every((mat) => {
      const at = left.indexOf(mat);
      if (at >= 0) left.splice(at, 1);
      return at >= 0;
    });
  };
  let fused = 0;
  for (const row of fuseRecipes()) {
    if (!row.materials.includes(id) || !enough(row.materials, [id, ...have])) continue;
    // Đã đủ nguyên liệu từ trước thì lá này không mở thêm đường mới, chỉ tính nửa; quái ra còn thiếu sao thì giảm dần.
    const short = Math.max(0, starsOf(monsterCard(row.result)) - 1 - me.stars);
    fused = Math.max(fused, (body(row.result) + 5) / (enough(row.materials, have) ? 2 : 1) / (1 + short));
  }
  return body(id) - 2 * Math.max(0, starsOf(monsterCard(id)) - me.stars) + 2 * fused;
}

/**
 * Các nút riêng ngoài thanh skill (play.tsx): Nghi thức của Phù Thuỷ Áo Đen (hiến 2 quái 1–3 sao, máy thử các cặp rẻ nhất),
 * gọi Nhà ảo thuật hỗn mang khi Vùng hỗn mang về 0 (hàng trước/sau), Hiến tế của Gaia và hiến quái 1 sao qua Vùng hỗn mang.
 */
function riteMoves(state: Duel, list: Move[]) {
  const me = state.players[ME];
  for (const mon of live(me.field)) {
    if (mon.cardId === DARK_MAGE && chaosRiteReady(state, mon.uid)) {
      const seen = new Set<string>();
      const worth = (token: string) => {
        if (token.startsWith("f:")) {
          const unit = me.field.find((cell) => cell?.uid === token.slice(2));
          return unit ? monValue(unit, me.field) : 99;
        }
        return 2.2 + starsOf(monsterCard(me.reserve[Number(token.slice(2))]?.id ?? ""));
      };
      const offers = chaosOffers(state, ME, mon.uid)
        .filter((token) => {
          if (!token.startsWith("r:")) return true;
          const id = me.reserve[Number(token.slice(2))]?.id ?? "";
          if (seen.has(id)) return false;
          seen.add(id);
          return true;
        })
        .sort((a, b) => worth(a) - worth(b))
        .slice(0, 6);
      for (let i = 0; i < offers.length; i += 1) {
        for (let j = i + 1; j < offers.length; j += 1) tryMove(list, state, ["rite", mon.uid, `${offers[i]},${offers[j]}`]);
      }
    }
    if (mon.cardId === GAIA && !mon.dim && !(mon.path ?? 0) && !vowBar(state, ME)) tryMove(list, state, ["gaia", mon.uid]);
  }
  // Hiến tế thêm (Vùng hỗn mang ở số 1 vừa chớp hồng): Nhà ảo thuật hỗn mang xuống sớm + Liên hoàn hắc thuật 0 mana.
  if (chaosEarlyReady(state, ME)) {
    const open = (from: number, to: number) => me.field.findIndex((cell, at) => at >= from && at < to && !cell && (me.locked?.[at] ?? 0) === 0);
    const slot = [open(0, 3), open(3, 6)].find((at) => at >= 0);
    if (slot !== undefined) {
      const worth = (token: string) => {
        if (!token.startsWith("f:")) return 2.2;
        const unit = me.field.find((cell) => cell?.uid === token.slice(2));
        return unit ? monValue(unit, me.field) : 99;
      };
      const offers = chaosOffers(state, ME).sort((a, b) => worth(a) - worth(b)).slice(0, 2);
      const foes = live(state.players[FOE].field);
      for (const offer of offers) {
        if (!foes.length) tryMove(list, state, ["early", offer, slot as Slot, null]);
        for (const foe of foes) tryMove(list, state, ["early", offer, slot as Slot, foe.uid]);
      }
    }
  }
  // Kẻ đào mộ: lấy 1 lá đã rời sân của đối thủ. Máy thử quái mạnh nhất và phép tốn nhiều mana nhất (điểm thế trận không
  // phân biệt lá trên tay mạnh hay yếu).
  me.hand.forEach((id, index) => {
    if (id !== DIG_CARD || me.hand.indexOf(id) !== index) return;
    const rows = digChoices(state, ME);
    const power = (row: { id: string; kind: string }) => {
      const mon = monsterCard(row.id);
      if (mon) return starsOf(mon) * 10 + mon.atk + mon.hp;
      return (spellCard(row.id)?.gems ?? 0) * 10;
    };
    const best = (kind: string) => rows.filter((row) => row.kind === kind).sort((a, b) => power(b) - power(a))[0];
    for (const row of [best("monster"), best("spell")]) if (row) tryMove(list, state, ["dig", index, row.id]);
  });
  if (me.chaos?.left === 0 && !state.pending && !envPause(me, "chaos")) {
    const open = (from: number, to: number) => me.field.findIndex((cell, at) => at >= from && at < to && !cell && (me.locked?.[at] ?? 0) === 0);
    for (const at of [open(0, 3), open(3, 6)]) if (at >= 0) tryMove(list, state, ["chaos", at as Slot]);
  }
  valkMoves(state, list);
  if (vowFeedReady(state, ME)) {
    const ids = new Set<string>();
    for (const at of vowFeedPicks(state, ME)) {
      const id = me.reserve[at]?.id ?? "";
      if (ids.has(id)) continue;
      ids.add(id);
      tryMove(list, state, ["feed", at]);
    }
  }
}

/** Số quái địch mạnh nhất máy thử với Hoán vị từ trường của Valkyrion (giữ số nước trong ngân sách thời gian). */
const VALK_TRY = 3;

/**
 * Hoán vị từ trường của Valkyrion (nút riêng ở trang trận, 1 mana, không tính hành động, mỗi lượt chung 1 lần): máy thử từng
 * quái địch mạnh nhất với Về tay / Đổi hàng, rồi từng cặp (tối đa 2 kẻ, mỗi kẻ chọn riêng). Điểm thế trận quyết định nước nào đáng đi.
 */
function valkMoves(state: Duel, list: Move[]) {
  const me = state.players[ME];
  const them = state.players[FOE];
  for (const mon of live(me.field)) {
    if (mon.cardId !== VALK || !valkSwapReady(state, mon.uid)) continue;
    const foes = valkTargets(state, ME)
      .map((uid) => them.field.find((unit) => unit?.uid === uid))
      .filter((unit): unit is FieldMon => Boolean(unit))
      .sort((a, b) => monValue(b, them.field) - monValue(a, them.field))
      .slice(0, VALK_TRY);
    // Cách làm được của từng quái: Về tay (trừ Ảo thần), Đổi hàng (hàng kia còn ô trống).
    const ways = foes.map((foe) => [...(GOD_ALL.has(foe.cardId) ? [] : [`${foe.uid}=hand`]), ...(valkRowSlots(state, FOE, foe.uid).length ? [`${foe.uid}=row`] : [])]);
    const fire = (parts: string[]) => tryMove(list, state, ["skill", mon.uid, null, VALK_SWAP_SKILL, false, parts.join(",")]);
    for (const own of ways) for (const way of own) fire([way]);
    if (VALK_SWAP_MAX < 2) continue;
    for (let i = 0; i < ways.length; i += 1) {
      for (let j = i + 1; j < ways.length; j += 1) for (const a of ways[i]!) for (const b of ways[j]!) fire([a, b]);
    }
  }
}

/** Mọi nhóm vật tế hợp lệ của máy để triệu hồi lá cần `need` quái thú (điểm theo sao), nhóm yếu nhất trước. */
function cheapSets(state: Duel, tokens: string[], need: number, weight: (uid: string) => number): string[][] {
  const total = (set: string[]) => set.reduce((sum, uid) => sum + weight(uid), 0);
  return offerSets(state, ME, tokens, need).sort((a, b) => total(a) - total(b) || a.length - b.length);
}

/** Mọi nước đi của máy ở bước chính của lượt mình. */
export function mainMoves(state: Duel): Move[] {
  const list: Move[] = [];
  const me = state.players[ME];
  if (me.draws < 1 && !me.drawLock) {
    tryMove(list, state, ["draw"], true);
  }
  const free = me.field.findIndex((mon, at) => !mon && (me.locked?.[at] ?? 0) === 0);
  const own = live(me.field);
  const ids = new Set<string>();
  me.reserve.forEach((held, index) => {
    if (ids.has(held.id)) return;
    ids.add(held.id);
    if (free >= 0) tryMove(list, state, ["summon", index, free as 0 | 1 | 2]);
    // Ảo thần (Ra, Obelisk, Osiris): bắt buộc hiến đủ 4 điểm theo sao (chủ game 22/12). Máy thử vài nhóm yếu nhất và ít con
    // nhất (với Ra: thêm nhóm mạnh nhất, có/không hiến người chơi); điểm quyết định nước nào đáng đi.
    const must = vowNeed(held.id, held.saved?.level ?? 1);
    if (must > 0) {
      const weight = (uid: string) => {
        const mon = own.find((unit) => unit.uid === uid);
        return mon ? mon.atk + mon.hp + mon.def + mon.mdef : 0;
      };
      const all = cheapSets(state, vowOffers(state, ME, held.id), must, weight);
      const pick = (sets: string[][]) => {
        const few = [...sets].sort((a, b) => a.length - b.length)[0];
        return [...new Set([sets[0], sets[1], few, held.id === RA ? sets.at(-1) : undefined])].filter((set): set is string[] => Boolean(set));
      };
      const groups = [pick(all.filter((set) => !set.includes(FACE_FEED))), pick(all.filter((set) => set.includes(FACE_FEED)))];
      for (const set of groups.flat()) {
        const slot = (free >= 0 ? free : me.field.findIndex((unit) => unit && set.includes(unit.uid))) as Slot;
        tryMove(list, state, held.id === RA ? ["ra", index, slot, set.join(",")] : ["vow", index, slot as 0 | 1 | 2, set.join(",")]);
      }
      return;
    }
    if (vowCap(held.id, held.saved?.level ?? 1) > 0) {
      for (const uid of vowOffers(state, ME, held.id)) {
        const slot = (free >= 0 ? free : me.field.findIndex((unit) => unit?.uid === uid)) as 0 | 1 | 2;
        tryMove(list, state, ["vow", index, slot, uid]);
      }
    }
    for (const mon of own) {
      // Quái đã hành động không dung hợp được (chủ game 27/12).
      if (actedThisRound(state, mon.uid)) continue;
      const slot = me.field.findIndex((unit) => unit?.uid === mon.uid) as 0 | 1 | 2;
      tryMove(list, state, ["fuse", index, mon.uid, slot]);
    }
    // Dung hợp từ lá giống nhau (Khổng lồ, chủ game 18/11): mỗi cách (2 lá / 3 lá) là một nước đi, chấm điểm như mọi nước khác.
    for (const way of setFusionsFor(state, ME, index)) {
      const at = way.mats.flatMap((mat) => (mat.from === "field" ? [me.field.findIndex((unit) => unit?.uid === mat.uid)] : []));
      const slot = at.find((n) => n >= 0) ?? free;
      if (slot >= 0) tryMove(list, state, ["fuseSet", index, way.result, slot as Slot]);
    }
  });
  // Dung hợp trên sân (chủ game 18/12): mọi nguyên liệu đã đứng trên sân, tốn thêm 1 mana; mỗi bộ nguyên liệu thử một lần.
  const fieldWays = new Set<string>();
  for (const mon of own) {
    for (const way of fieldFusionsFor(state, ME, mon.uid)) {
      const key = `${[...way.uids].sort().join(",")}:${way.result}`;
      if (fieldWays.has(key)) continue;
      fieldWays.add(key);
      const slot = way.uids.map((uid) => me.field.findIndex((unit) => unit?.uid === uid)).find((at) => at >= 0) ?? free;
      if (slot >= 0) tryMove(list, state, ["fuseField", way.uids.join(","), slot as Slot]);
    }
  }
  spellMoves(state, list);
  fieldMoves(state, list);
  gateMoves(state, list);
  riteMoves(state, list);
  // Nhảy ra / Huỷ mũ (Mũ ảo thuật): không tốn hành động, máy thử cả hai hàng rồi để điểm quyết định.
  for (const mon of me.field) {
    if (!mon || !hatFree(state, ME, mon.uid)) continue;
    tryMove(list, state, ["uncap", mon.uid, "front"]);
    tryMove(list, state, ["uncap", mon.uid, "back"]);
  }
  const ready = own.filter((mon) => (!mon.dim || knackOpen(mon)) && mon.stun === 0 && !(mon.chain ?? 0) && !(mon.path ?? 0));
  for (const mon of ready) skillMoves(state, mon, list);
  for (const mon of own) {
    for (const { index, slots } of sanganSummons(state, mon.uid)) {
      const front = slots.find((slot) => slot < 3);
      const back = slots.find((slot) => slot >= 3);
      if (front !== undefined) tryMove(list, state, ["sangan", mon.uid, index, front]);
      if (back !== undefined) tryMove(list, state, ["sangan", mon.uid, index, back]);
    }
  }
  if (canTargetFoe(state) && me.attackLock === 0) {
    for (const mon of ready) {
      if ((mon.gag ?? 0) > 0 || noStrike(mon.cardId)) continue;
      tryMove(list, state, ["face", mon.uid]);
      for (const foe of live(state.players[FOE].field)) tryMove(list, state, ["hit", mon.uid, foe.uid]);
    }
  }
  return list;
}

/** Mọi cách máy đáp lại khi đang giữ quyền phản ứng. */
export function answerMoves(state: Duel): Move[] {
  const list: Move[] = [];
  tryMove(list, state, ["pass"]);
  tryMove(list, state, ["old"]);
  const plume = harpyOffer(state, ME);
  if (plume === "armor") tryMove(list, state, ["ward"]);
  if (plume === "lash") tryMove(list, state, ["lash"]);
  const me = state.players[ME];
  const own = live(me.field);
  if (blockable(state, ME)) {
    for (const mon of own) {
      tryMove(list, state, ["block", mon.uid, false]);
      if (mon.cardId === "chien-si-gam-nham") tryMove(list, state, ["block", mon.uid, true]);
    }
  }
  // Chặn từng nhánh (chủ game 29/10): against a skill landing on several, a front-row monster it does not land on
  // stands in front of the branch to a back-row monster or to the machine. For now the machine covers one branch at
  // most ("máy tạm chặn tối đa 1 nhánh").
  if (state.turn === FOE && state.hold && !state.hold.covers?.length) {
    const hits = spreadHits(state);
    if (hits && hits.length >= 2) {
      const branches = hits.filter((hit) => hit === `face:${ME}` || own.some((mon) => mon.uid === hit && mon.row === "back"));
      for (const mon of own) {
        if (mon.row === "back" || hits.includes(mon.uid)) continue;
        for (const branch of branches) tryMove(list, state, ["cover", mon.uid, branch]);
      }
    }
  }
  for (const mon of own) {
    if (canWall(state, mon.uid)) tryMove(list, state, ["wall", mon.uid]);
    if (canGuardCover(state, mon.uid)) tryMove(list, state, ["guard", mon.uid]);
    if (canStand(state, mon.uid)) tryMove(list, state, ["stand", mon.uid]);
    for (const aim of spiritTargets(state, mon.uid)) tryMove(list, state, ["spirit", mon.uid, aim]);
    // Điều động: thử đổi quái bị nhắm với từng quái/lá dự bị luật cho phép (một trong hai phải là hiệp sĩ).
    if (canDispatch(state, mon.uid)) {
      const locked = dispatchKnight(state, mon.uid).swap?.locked;
      if (locked) for (const token of swapRows(me).filter((t) => t !== locked)) tryMove(list, state, ["dispatch", mon.uid, token]);
    }
    if (canAceDispatch(state, mon.uid)) for (const ally of aceDispatchTargets(state, mon.uid)) tryMove(list, state, ["dispatch", mon.uid, `f:${ally}`]);
  }
  spellMoves(state, list);
  fieldMoves(state, list);
  return list;
}

/* ── Nhìn trước đòn đáp của đối thủ ── */

/** Số nước đầu tốt nhất được soi thêm đòn đáp, phần điểm lấy theo đòn đáp nặng nhất, và thời gian tối đa cho việc soi. */
const REPLY_LINES = 6;
const REPLY_WEIGHT = 0.6;
const REPLY_MS = 220;

/** Máy chặn đòn đánh thẳng mặt bằng quái tốt nhất, hoặc chịu đòn. */
function ownBlock(state: Duel): number {
  let best = judge(quiet(state, 0));
  if (state.hold?.priority !== ME || !blockable(state, ME)) return best;
  for (const mon of live(state.players[ME].field)) {
    if (mon.dim || mon.stun > 0 || mon.noBlock || (mon.path ?? 0) > 0) continue;
    const tried = assignBlock(state, mon.uid);
    if (moved(state, tried)) best = Math.max(best, judge(quiet(tried, 0)));
  }
  return best;
}

/**
 * Hai bên thay nhau đi từng nước, nên ngay sau nước của máy là một đòn của đối thủ. Điểm thế trận sau đòn nặng nhất mà quái đang ngửa
 * trên sân đối thủ làm được (đánh thường, kỹ năng gây sát thương), không đọc tay bài hay xấp bài của họ.
 */
function afterReply(line: Duel, until: number): number {
  const start = line.turn === ME && line.step === "main" ? quiet(endTurn(line), 0) : line;
  const still = judge(start);
  if (start.winner !== null || start.turn !== FOE || start.step !== "main") return still;
  let worst = still;
  const mine = live(start.players[ME].field);
  const see = (next: Duel) => {
    if (next !== start && moved(start, next)) worst = Math.min(worst, ownBlock(next));
  };
  for (const foe of live(start.players[FOE].field)) {
    if (now() >= until) break;
    if (foe.dim || foe.stun > 0 || (foe.chain ?? 0) > 0 || (foe.gag ?? 0) > 0 || foe.reft) continue;
    const skills = [0, 1, 2, 3].filter((index) => harmSkill(foe.cardId, index));
    for (const mon of mine) {
      if (!noStrike(foe.cardId)) see(attackMonster(start, foe.uid, mon.uid));
      for (const index of skills) see(declareSkill(start, foe.uid, mon.uid, index));
    }
    if (!noStrike(foe.cardId)) see(attackFace(start, foe.uid));
    for (const index of skills) see(declareSkill(start, foe.uid, null, index));
  }
  return worst;
}

/* ── Tìm đường ── */

/** Tìm theo chùm trong lượt của máy: giữ BEAM đường tốt nhất, đi tối đa DEPTH nước. Trả về nước đầu tốt nhất. */
function planTurn(state: Duel, deadline: number): Act {
  const base = judge(quiet(state));
  const start = book ? lastOwnSig(state) : null;
  let frontier: Line[] = [];
  // Đường tốt nhất của từng nước đầu, để soi thêm đòn đáp của đối thủ ở cuối.
  const firsts = new Map<Act, Line>();
  const keep = (line: Line) => {
    if (line.score > (firsts.get(line.first)?.score ?? -Infinity)) firsts.set(line.first, line);
  };
  const grow = (parent: { first: Act | null; bonus: number; last: string | null }, at: Duel, move: Move): Line => {
    const settled = quiet(move.s);
    const sig = book ? actSig(at, move.act) : null;
    const bonus = parent.bonus + habitBonus(book, sig, parent.last) + comboStep(at, move.act) + tomeStep(at, move.act);
    return {
      first: parent.first ?? move.act,
      now: settled,
      score: judge(settled) + bonus,
      stop: Boolean(move.leaf) || settled.turn !== ME || settled.winner !== null,
      bonus,
      last: sig ?? parent.last,
    };
  };
  for (const move of mainMoves(state)) {
    const line = grow({ first: null, bonus: 0, last: start }, state, move);
    keep(line);
    frontier.push(line);
  }
  for (let depth = 1; depth < DEPTH && now() < deadline; depth += 1) {
    const open = frontier.filter((line) => !line.stop && line.now.step === "main" && line.now.turn === ME && askOf(line.now) === null);
    open.sort((a, b) => b.score - a.score);
    const next: Line[] = [];
    for (const line of open.slice(0, BEAM)) {
      if (now() >= deadline) break;
      for (const move of mainMoves(line.now)) {
        const child = grow(line, line.now, move);
        keep(child);
        next.push(child);
      }
    }
    frontier = next;
  }
  const top = [...firsts.values()].sort((a, b) => b.score - a.score);
  if (!top.length) return ["end"];
  // Thắng ngay thì đi luôn, khỏi soi.
  if (top[0]!.now.winner === ME) return top[0]!.first;
  const until = now() + REPLY_MS;
  const weigh = (score: number, at: Duel) => {
    const settled = judge(at);
    return score + REPLY_WEIGHT * (afterReply(at, until) - settled);
  };
  let pick: Act = ["end"];
  let most = weigh(base, quiet(state)) + 0.05;
  for (const line of top.slice(0, REPLY_LINES)) {
    // Hết giờ soi thì thôi: nước soi dở trông đẹp hơn thật.
    if (line !== top[0] && now() >= until) break;
    const score = weigh(line.score, line.now);
    if (score > most) {
      most = score;
      pick = line.first;
    }
  }
  return pick;
}

function planAnswer(state: Duel): Act {
  let best: { act: Act; score: number } | null = null;
  for (const move of answerMoves(state)) {
    const score = judge(quiet(move.s)) + habitBonus(book, book ? actSig(state, move.act) : null, null);
    if (!best || score > best.score) best = { act: move.act, score };
  }
  return best?.act ?? ["pass"];
}

/** Điểm tốt nhất máy đạt được từ thế này nếu còn đi tiếp trong lượt (một nước), để so hai cách trả lời có tốn mana. */
function bestAfter(state: Duel): number {
  const settled = quiet(state);
  let best = judge(settled);
  if (settled.turn !== ME || settled.step !== "main" || settled.winner !== null || askOf(settled) !== null) return best;
  for (const move of mainMoves(settled)) best = Math.max(best, judge(quiet(move.s)));
  return best;
}

/**
 * Câu hỏi máy chọn bằng chấm điểm thay vì ngẫu nhiên (chủ game 15/12): lá mới của Phủ sương mù, chiến binh nam châm của Hút,
 * Đẩy, Kích điện, Hoán vị từ trường (kèm hàng đặt), và trả duy trì (Slime hồi sinh, Triệu hồi ác ma) chỉ khi giữ quái có lợi
 * hơn dùng mana vào việc khác trong lượt.
 */
function pickAsk(state: Duel): Act | null {
  let acts: Act[] = [];
  let ahead = false;
  if (state.fogAsk?.side === ME) acts = state.fogAsk.picks.map((at): Act => ["fog", at]);
  else if (magnetPicking(state)?.side === ME) {
    // Hoán vị từ trường (đẩy về tay / đổi hàng quái địch): không có hàng đặt.
    acts = magnetChoices(state).flatMap((choice): Act[] =>
      choice.verb === "hand" || choice.verb === "row"
        ? [["magnet", choice.code, null]]
        : [
            ["magnet", choice.code, "front"],
            ["magnet", choice.code, "back"],
          ],
    );
    // Đường combo nam châm: chỉ xét lá combo (hàng đặt vẫn chấm điểm).
    const pick = guideOf(state).pick;
    const combo = pick ? acts.filter((act) => act[1] === pick) : [];
    if (combo.length) acts = combo;
  } else if (state.upkeep && state.turn === ME && state.step === "main" && !state.legs && state.gemCap == null && state.gemWarn == null && !state.preyAsk) {
    acts = [["upkeep", true], ["upkeep", false]];
    ahead = true;
  }
  if (acts.length < 2) return acts[0] ?? null;
  let best: { act: Act; score: number } | null = null;
  for (const act of acts) {
    const next = runAct(state, act);
    if (!moved(state, next)) continue;
    const score = ahead ? bestAfter(next) : judge(quiet(next));
    if (!best || score > best.score) best = { act, score };
  }
  return best?.act ?? null;
}

/** Nước máy (bên 1) chọn lúc này; null khi không tới lượt máy. */
export function brainChoose(state: Duel, budgetMs = BUDGET_MS): Act | null {
  // Máy thử nước thì không chụp nước của máy (chỉ nước thật, chạy ở `runAct` sau đó, mới chụp).
  const was = setMachineLook(false);
  // Thử nước thì hiệu ứng siêu tốc nổ ngay, để máy thấy kết quả; nước thật chạy ở `runAct` mới nằm chờ OK.
  const wasFast = setFastOff(true);
  try {
    // Chạy trong `apart` như dự báo hàng chờ: không chụp bảng lựa chọn của người chơi cho mỗi nước thử (đo 28/12: việc chụp đó ăn
    // 65-80% thời gian nghĩ), và các sổ tạm của trận thật không bị nước thử làm lẫn.
    return apart(null, () => chooseCore(state, budgetMs)).value;
  } finally {
    setMachineLook(was);
    setFastOff(wasFast);
  }
}

function chooseCore(state: Duel, budgetMs: number): Act | null {
  // Hiệu ứng siêu tốc đang chờ người chơi bấm OK (`fast`): máy đợi.
  if (state.mode !== "ai" || state.winner !== null || state.reel || state.wheel || state.fast) return null;
  const picked = pickAsk(state);
  if (picked) return picked;
  if (aiAnswerAsk(state)) return ["ask"];
  // Giảo hoạt / tiến hoá của Harpie Lady, bỏ lá dư của người chơi: chờ họ chọn.
  if (state.wileAsk?.length || state.dragonAsk?.length || state.rescueAsk?.length || state.hauntAsk?.length || state.hexAsk || state.tutorAsk || state.linkAsk || state.mageAsk || state.tradeAsk || state.fogAsk || state.birdAsk || state.rhinoAsk || state.trimAsk?.length || sanganPicking(state) || magnetPicking(state)) return null;
  if (state.step === "respond" && state.hold?.priority === ME) return planAnswer(state);
  if (state.turn !== ME || state.step !== "main") return null;
  return planTurn(state, now() + budgetMs);
}

/** Một việc của máy (bên 1), cùng chỗ gọi với aiStep cũ. */
export function brainStep(state: Duel, budgetMs = BUDGET_MS): Duel {
  const act = brainChoose(state, budgetMs);
  return act ? runAct(state, act) : state;
}
