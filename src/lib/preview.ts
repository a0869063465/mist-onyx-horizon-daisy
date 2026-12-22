import { castName, confirmStage, lurking, passResponse, pickCounter, pullReel, pullWheel, releaseFast, settleReel, settleWheel, visibleStats, watchSwords, withLuck, withSeed, type Duel, type FieldMon, type LuckKind, type LuckRoll, type Side } from "@/lib/duel";
import { isStill, monsterCard, spellCard } from "@/lib/catalog";
import { SEA_KINDS } from "@/lib/env-kinds";

/**
 * Con mắt của hàng chờ (chủ game 28/10): bàn sau khi xác nhận, tính như đối thủ không phản ứng. Một hành động còn
 * ngẫu nhiên chưa quay (chưa xác nhận) được thử với nhiều lần quay; chỗ nào các lần quay không giống nhau thì không
 * chắc, nên chỉ hiện phần chắc chắn.
 */
const SEEDS = [11, 23, 37, 53, 71, 97];

/** On from here as if nobody answers: the side holding the reply passes, a forced Trả đòn strikes back as a plain blow. */
export function settle(state: Duel): Duel {
  let s = state;
  for (let i = 0; i < 24; i += 1) {
    if (s.winner !== null) return s;
    let next = s;
    if (s.fast) next = releaseFast(s);
    else if (s.counterAsk) next = pickCounter(s, "phys");
    else if (s.step === "respond" && s.hold && !s.hold.stage) next = passResponse(s);
    if (next === s || (next.step === s.step && next.pending === s.pending && next.hold?.priority === s.hold?.priority && next.counterAsk === s.counterAsk && next.fast === s.fast)) return next;
    s = next;
  }
  return s;
}

/**
 * The match after the viewer's queue goes through unanswered, once per roll. `act`: one action of the viewer not yet
 * confirmed (its rolls are still to come). `answer`: the viewer's answers, already on this screen; the other side passes.
 */
export function queueRuns(state: Duel, kind: "act" | "answer", viewer: Side): Duel[] {
  if (kind === "act") return SEEDS.map((seed) => settle(confirmStage(state, seed)));
  const handed = state.step === "respond" && state.hold && state.hold.priority === viewer ? { ...state, hold: { ...state.hold, priority: (1 - viewer) as Side, passed: [false, false] as [boolean, boolean] } } : state;
  return [settle(handed)];
}

/** What a monster shows of itself, to tell whether an action touched it (a blow, a curse, poison, wetness…). */
function touch(mon: FieldMon | null | undefined): string {
  if (!mon || mon.hp <= 0) return "x";
  return [
    mon.hp,
    mon.maxHp,
    mon.atk,
    mon.def,
    mon.mdef,
    mon.stun,
    mon.chain ?? 0,
    mon.curse ? 1 : 0,
    mon.wet ?? 0,
    mon.poison ? `${mon.poison.stacks}/${mon.poison.left}` : "",
    mon.hex ? mon.hex.left : 0,
    mon.noBlock ? 1 : 0,
    mon.vulnerable ?? 0,
  ].join(",");
}

function findMon(state: Duel, uid: string): FieldMon | null {
  for (const player of state.players) {
    const mon = player.field.find((unit) => unit?.uid === uid);
    if (mon) return mon;
  }
  return null;
}

function sideOfUid(state: Duel, uid: string): Side | null {
  if (state.players[0].field.some((mon) => mon?.uid === uid)) return 0;
  if (state.players[1].field.some((mon) => mon?.uid === uid)) return 1;
  return null;
}

/**
 * The side a skill is aimed at and what it is aimed at ("face:N" a player), for a waiting action that can land on
 * more than one: a skill, a skill at a player, Sừng lôi phá's strike that spreads. Null for anything else.
 */
function aimOf(state: Duel): { side: Side; aim: string | null } | null {
  const pending = state.pending;
  if (!pending) return null;
  if (pending.kind === "beam" || pending.kind === "gnaw-skill") {
    if ("back" in pending && pending.back) return null;
    const caster = sideOfUid(state, pending.caster);
    if (caster === null) return null;
    const side = (1 - caster) as Side;
    return { side, aim: pending.target ?? null };
  }
  if (pending.kind === "face" && pending.skill) {
    const side = (1 - state.turn) as Side;
    return { side, aim: `face:${side}` };
  }
  if (pending.kind === "melee" && findMon(state, pending.attacker)?.horn === "splash") return { side: (1 - state.turn) as Side, aim: pending.defender };
  return null;
}

/**
 * Whom an action landed on, from the match before and after it (what it touched; a chosen target it did not touch is
 * not counted, so a roll that may miss it does not show a branch to it). "spin": whom it hits is drawn later (Thương
 * quản long's reel); null: it has not landed (nothing to tell).
 */
function struck(before: Duel, after: Duel, side: Side): string[] | "spin" | null {
  if (after.reel && !before.reel) {
    // Cò quay: its barrels and whom they hit are rolled with the action's seed, so they are known once it is
    // confirmed; the reel is run to its end to see them.
    const done = after.reel.kind === "gun" && after.reel.phase === "spin" ? settleReel(after) : null;
    return done && !done.reel ? struck(before, done, side) : "spin";
  }
  if (after === before || (after.step === "respond" && after.pending === before.pending)) return null;
  const hits = new Set<string>();
  const record = after.skill && after.skill !== before.skill ? after.skill.hits : undefined;
  for (const hit of record ?? []) hits.add(hit);
  for (const mon of before.players[side].field) {
    if (mon && mon.hp > 0 && touch(mon) !== touch(findMon(after, mon.uid))) hits.add(mon.uid);
  }
  if (after.players[side].hp !== before.players[side].hp) hits.add(`face:${side}`);
  return [...hits].sort();
}

/**
 * Dòng chảy đợt 2 (chủ game 29/10): whom a skill that can land on more than one lands on, so its light runs to a fork
 * in front of their row and splits there. `hits`: monsters (uid) and players ("face:N") as far as they are known;
 * `random`: its roll decides whom; `known`: the roll is made (confirmed and landed in the rules), else only what
 * every roll hits is in `hits`; `side`: the side it is aimed at.
 */
export type Reach = { side: Side; hits: string[]; random: boolean; known: boolean };

const ROLLS = [11, 23, 37, 53];

export function reachOf(state: Duel): Reach | null {
  if (state.step !== "respond" || !state.hold || !state.pending) return null;
  const aimed = aimOf(state);
  if (!aimed) return null;
  // Whom it lands on with nobody in front of it: a blocker takes the branch it stands in front of (a monster covering
  // one branch takes that branch, chủ game 29/10).
  const open: Duel = { ...state, hold: { ...state.hold, blocker: null, blockerSkill: false, covers: undefined } };
  const run = (seed: number) => {
    try {
      return struck(open, passResponse(confirmStage({ ...open, hold: { ...open.hold!, stage: true } }, seed)), aimed.side);
    } catch {
      return null;
    }
  };
  const spinning: Reach = { side: aimed.side, hits: [], random: true, known: false };
  if (state.hold.stage) {
    const rolls = ROLLS.map(run);
    if (rolls.some((roll) => roll === "spin")) return spinning;
    const sets = rolls.filter((roll): roll is string[] => Array.isArray(roll));
    if (sets.length < rolls.length) return null;
    const same = sets.every((roll) => roll.join("|") === sets[0].join("|"));
    if (same) return { side: aimed.side, hits: sets[0], random: false, known: true };
    // Before its roll only what every roll hits is sure.
    return { side: aimed.side, hits: sets[0].filter((hit) => sets.every((roll) => roll.includes(hit))), random: true, known: false };
  }
  const seed = state.hold.seed ?? 0;
  const real = run(seed);
  if (real === "spin") return spinning;
  if (!real) return null;
  // Random when another roll would land elsewhere.
  const random = ROLLS.filter((roll) => roll !== seed).some((roll) => {
    const other = run(roll);
    return !Array.isArray(other) || other.join("|") !== real.join("|");
  });
  return { side: aimed.side, hits: real, random, known: true };
}

/**
 * Con mắt tương lai làm lại (chủ game 16/12): bấm mắt thì hàng chờ chạy thật trên BẢN SAO của trận (đối thủ không phản
 * ứng), từng bước, để trang trận chạy đủ hiệu ứng, âm và thông báo rồi bỏ bản sao; trận thật không đổi.
 * - Bước có ít biến (2 đến 5 kết quả khác nhau, như Phù thuỷ thời gian, Máy quay thưởng) cứ chạy, bốc một kết quả
 *   ngẫu nhiên MỚI mỗi lần xem (có thể khác lúc chạy thật); tên chỗ ngẫu nhiên ghi vào `rolls` để hiện icon biến.
 * - Bước có quá nhiều biến (từ `FORE_MANY` kết quả) thì dừng ngay trước bước đó (`stop` "many").
 * - Bước làm lộ thông tin ẩn (quái úp/quái trong mũ/quái Biển sâu của đối thủ bị chạm, lá rời bộ bài, lá trên tay đối
 *   thủ bị lấy đi) thì dừng ngay trước bước đó (`stop` "hidden"): quái ẩn vẫn úp, không lộ gì.
 */
export const FORE_MANY = 6;
/** Số lần thử mỗi bước để đếm số kết quả khác nhau. */
const FORE_TRIES = 12;
/** Số bước tối đa (như `settle`). */
const FORE_STEPS = 24;

export type ForeRoll = { name: string; at: string | null; outcomes: number };
export type ForeRun = {
  /** Trận sau mỗi bước, theo thứ tự (không gồm trận đầu). */
  steps: Duel[];
  /** Trận cuối cùng được xem (bằng trận đầu khi dừng ngay bước đầu). */
  final: Duel;
  /** Các dòng thông báo mới, cho bảng tổng kết cuối xem trước. */
  lines: string[];
  /** Các chỗ ngẫu nhiên ít biến đã bốc (tên skill/lá), cho icon biến "X, Y". */
  rolls: ForeRoll[];
  /** Vì sao dừng sớm: "many" quá nhiều biến, "hidden" sắp lộ thông tin ẩn; null là chạy hết hàng chờ. */
  stop: "many" | "hidden" | null;
};

/** Quái này của `side` đang ẩn với bên kia (úp, trong mũ, Biển sâu chưa lộ). */
function veiled(state: Duel, side: Side, mon: FieldMon): boolean {
  const player = state.players[side];
  return lurking(mon) || Boolean(mon.capped) || Boolean(player.sea && !mon.cage && !mon.shown && SEA_KINDS.includes(mon.cardId));
}

/** Lá các bên đang cầm (quái dự bị + phép), đếm theo id. */
function heldCount(state: Duel, side: Side): Map<string, number> {
  const count = new Map<string, number>();
  const player = state.players[side];
  for (const id of [...player.reserve.map((pile) => pile.id), ...player.hand]) count.set(id, (count.get(id) ?? 0) + 1);
  return count;
}

/** Bước `before` → `after` có làm `viewer` biết điều đang ẩn không. */
export function revealsHidden(before: Duel, after: Duel, viewer: Side): boolean {
  const foe = (1 - viewer) as Side;
  for (const mon of before.players[foe].field) {
    if (!mon || !veiled(before, foe, mon)) continue;
    const now = findMon(after, mon.uid);
    if (!now || !veiled(after, foe, now) || touch(mon) !== touch(now)) return true;
  }
  for (const side of [0, 1] as const) {
    const was = before.players[side];
    const is = after.players[side];
    if (is.monsterDeck.length < was.monsterDeck.length || is.spellDeck.length < was.spellDeck.length) return true;
  }
  const had = heldCount(before, foe);
  const has = heldCount(after, foe);
  for (const [id, n] of had) if ((has.get(id) ?? 0) < n) return true;
  return false;
}

/** Kết quả một bước như người xem thấy (bỏ mầm quay, thứ tự bộ bài, sự kiện), để đếm số kết quả khác nhau. */
function outcomeKey(after: Duel, baseLog: number): string {
  return JSON.stringify(after, (key, value) => {
    if (key === "seed" || key === "events" || key === "mid") return undefined;
    if ((key === "monsterDeck" || key === "spellDeck" || key === "order") && Array.isArray(value)) return value.length;
    if (key === "log" && Array.isArray(value)) return value.slice(baseLog);
    return value;
  });
}

/** Tên chỗ ngẫu nhiên của bước sắp chạy: skill, lá phép hoặc quái ra đòn đang chờ. */
function rollOf(state: Duel): ForeRoll | null {
  const mon = (uid: string) => findMon(state, uid);
  const spinner = state.wheel ? mon(state.wheel.uid) : state.reel ? mon(state.reel.uid) : null;
  if (spinner) {
    const name = state.wheel ? castName(spinner.cardId, state.wheel.index) : (monsterCard(spinner.cardId)?.name ?? spinner.cardId);
    return { name, at: spinner.uid, outcomes: 0 };
  }
  const pending = state.pending;
  if (!pending) return null;
  if (pending.kind === "beam" || pending.kind === "gnaw-skill") {
    const caster = mon(pending.caster);
    return caster ? { name: castName(caster.cardId, pending.index), at: caster.uid, outcomes: 0 } : null;
  }
  if (pending.kind === "spell") return { name: spellCard(pending.cardId)?.name ?? pending.cardId, at: pending.source ?? null, outcomes: 0 };
  if (pending.kind === "lash") return null;
  const attacker = mon(pending.attacker);
  return attacker ? { name: monsterCard(attacker.cardId)?.name ?? attacker.cardId, at: attacker.uid, outcomes: 0 } : null;
}

/** Một bước của hàng chờ (như một vòng của `settle`) với mầm `seed`: mọi lần quay trong bước đều theo mầm này. */
function foreStep(state: Duel, seed: number): Duel {
  return withSeed(seed, () => {
    // Vòng quay thời gian (Phù thuỷ thời gian) và Cò quay chờ trang trận quay: xem trước quay luôn trong bước này.
    if (state.wheel) return settleWheel(pullWheel(state));
    if (state.reel) return settleReel(state.reel.phase === "wait" ? pullReel(state) : state);
    // Hiệu ứng siêu tốc đang chờ OK (chủ game 22/12): chạy nó.
    if (state.fast) return releaseFast(state);
    if (state.counterAsk) return pickCounter(state, "phys");
    if (state.step === "respond" && state.hold && !state.hold.stage) return passResponse({ ...state, hold: { ...state.hold, seed } });
    return state;
  });
}

function stuck(s: Duel, next: Duel): boolean {
  if (next === s) return true;
  if (next.wheel !== s.wheel || next.reel !== s.reel || next.log.length !== s.log.length) return false;
  return next.step === s.step && next.pending === s.pending && next.hold?.priority === s.hold?.priority && next.counterAsk === s.counterAsk && next.fast === s.fast;
}

const freshSeed = () => Math.floor(Math.random() * 2147483646) + 1;

/**
 * Xem trước hàng chờ trên bản sao (chủ game 16/12). `kind`: "act" = hành động của `viewer` đang chờ xác nhận; "answer" =
 * các câu trả lời của `viewer` đã xếp, đối thủ bỏ qua; "pass" = không xếp gì, `viewer` để hành động đang chờ đi qua.
 * Không đổi `state`; mỗi lần gọi bốc kết quả ngẫu nhiên mới.
 */
export function foreRun(state: Duel, kind: "act" | "answer" | "pass", viewer: Side): ForeRun {
  let start: Duel = state;
  if (kind === "act") start = confirmStage(state, freshSeed());
  else if (kind === "answer" && state.step === "respond" && state.hold && state.hold.priority === viewer) {
    start = { ...state, hold: { ...state.hold, priority: (1 - viewer) as Side, passed: [false, false] } };
  }
  const baseLog = state.log.length;
  const steps: Duel[] = [];
  const rolls: ForeRoll[] = [];
  let stop: ForeRun["stop"] = null;
  let s = start;
  for (let i = 0; i < FORE_STEPS && s.winner === null; i += 1) {
    const tries: Duel[] = [];
    for (let t = 0; t < FORE_TRIES; t += 1) {
      try {
        tries.push(foreStep(s, freshSeed()));
      } catch {
        // Một lần thử lỗi: bỏ qua lần đó.
      }
    }
    if (!tries.length || tries.every((next) => stuck(s, next))) break;
    if (tries.some((next) => revealsHidden(s, next, viewer))) {
      stop = "hidden";
      break;
    }
    const keys = new Set(tries.map((next) => outcomeKey(next, s.log.length)));
    if (keys.size >= FORE_MANY) {
      stop = "many";
      break;
    }
    const next = tries[Math.floor(Math.random() * tries.length)]!;
    if (keys.size > 1) {
      const roll = rollOf(s);
      rolls.push({ name: roll?.name ?? "", at: roll?.at ?? null, outcomes: keys.size });
    }
    if (stuck(s, next)) break;
    steps.push(next);
    s = next;
  }
  const final = steps.length ? steps[steps.length - 1]! : start;
  return { steps, final, lines: final.log.slice(baseLog), rolls, stop };
}

/**
 * Báo trước kết quả hàng chờ (Gc6, chủ game 19/12; thay con mắt xem trước): lúc một đòn đánh tay, skill hay phép đã vào
 * hàng chờ, giao diện hiện sẵn kết quả trên từng mục tiêu ngay khi flow chạy, không đợi OK. Hàng chờ chạy trên BẢN SAO
 * như không ai phản ứng thêm (`settle`, cả vòng quay/Cò quay), với nhiều mầm quay; mục tiêu nào kết quả khác nhau giữa
 * các mầm là ngẫu nhiên (`sure` false), không hiện số. Quái ẩn của đối thủ (úp, trong mũ, Biển sâu) không lộ gì
 * (`hidden`). Không đổi `state`.
 */
export type ForecastStatus =
  | "stun" | "chain" | "gag" | "bleed" | "vulnerable" | "curse" | "poison" | "erode" | "blaze" | "scent" | "haunt" | "dusk"
  | "nullMdef" | "wet" | "hex" | "stone" | "noBlock" | "disarm" | "reft" | "seized" | "aged" | "thunder" | "glass" | "blockLock" | "rune";

/** Khống chế và bất lợi trên quái, theo đúng khoá trong `FieldMon` (0 = không có; số lớn hơn = nặng/lâu hơn). */
const STATUS_READ: Array<[ForecastStatus, (mon: FieldMon) => number]> = [
  ["stun", (mon) => mon.stun],
  ["chain", (mon) => mon.chain ?? 0],
  ["gag", (mon) => mon.gag ?? 0],
  ["bleed", (mon) => mon.bleed],
  ["vulnerable", (mon) => mon.vulnerable],
  ["curse", (mon) => (mon.curse ? 1 : 0)],
  ["poison", (mon) => mon.poison?.stacks ?? 0],
  ["erode", (mon) => (mon.erode ? (mon.erode.layers?.length ?? 1) : 0)],
  ["blaze", (mon) => (mon.blaze ? 1 : 0)],
  ["scent", (mon) => (mon.scent ? 1 : 0)],
  ["haunt", (mon) => (mon.haunt ? 1 : 0)],
  ["dusk", (mon) => (mon.dusk ? 1 : 0)],
  ["nullMdef", (mon) => mon.nullMdef ?? 0],
  ["wet", (mon) => (mon.wet && mon.wet < 90 ? mon.wet : 0)],
  ["hex", (mon) => mon.hex?.left ?? 0],
  ["stone", (mon) => (mon.stone ? 1 : 0)],
  ["noBlock", (mon) => (mon.noBlock && !isStill(mon.cardId) ? 1 : 0)],
  ["disarm", (mon) => (mon.disarm ? 1 : 0)],
  ["reft", (mon) => (mon.reft ? 1 : 0)],
  ["seized", (mon) => (mon.seized ? 1 : 0)],
  ["aged", (mon) => (mon.aged ? 1 : 0)],
  ["thunder", (mon) => (mon.thunder !== undefined ? 1 : 0)],
  ["glass", (mon) => (mon.glass ? 1 : 0)],
  ["blockLock", (mon) => (mon.blockLock ? 1 : 0)],
  ["rune", (mon) => (mon.rune ? 1 : 0)],
];

export type Forecast = {
  /** uid của quái, hoặc "face:N" cho người chơi N. */
  key: string;
  kind: "mon" | "face";
  /** Bên sở hữu lúc trước hàng chờ. */
  side: Side;
  /** false: kết quả tuỳ lần quay (ngẫu nhiên), mọi số dưới đây là null. */
  sure: boolean;
  /** Quái ẩn của đối thủ: không lộ gì, mọi số dưới đây là null. */
  hidden: boolean;
  hpBefore: number | null;
  hpAfter: number | null;
  /** Bị hạ (máu về 0, kể cả quái token và quái làm vật hiến tế/đạn Pháo kích). Người chơi: máu về 0. */
  dies: boolean | null;
  /** Rời sân mà không chết: về tay (`hand`) hoặc về bộ bài (`deck`). */
  gone: "hand" | "deck" | null;
  /** Quái đang làm vật hiến tế cho hành động trong hàng chờ (đạn Pháo kích). */
  sacrifice: boolean;
  /** Chỉ số nhìn thấy sau hàng chờ (như `visibleStats`) và độ chênh so với trước; null với người chơi hoặc quái đã rời sân. */
  atkAfter: number | null;
  defAfter: number | null;
  mdefAfter: number | null;
  atkDelta: number;
  defDelta: number;
  mdefDelta: number;
  /** Công dùng trong đòn khi quái được cộng công chỉ cho đòn đó (Rút kiếm, Kiếm sĩ), và phần cộng; null nếu không có. */
  atkBlow: number | null;
  atkBlowDelta: number;
  /** Khống chế/bất lợi mới gắn (hoặc nặng thêm) và bị gỡ. */
  statuses: ForecastStatus[];
  cleared: ForecastStatus[];
};

const FORECAST_SEEDS = [11, 23, 37, 53, 71, 97];

type ForeEnd = { end: Duel; swords: Map<string, number>; strikes: Map<string, number>; rolls: LuckRoll[] };
type LuckForce = (kind: LuckKind, uid: string) => boolean | undefined;

/**
 * Chạy hết hàng chờ trên bản sao với một mầm, như không ai phản ứng thêm; trả trận cuối, các lần Rút kiếm, công lúc ra đòn
 * và các lần né / vòng quay. `force`: ép kết quả né / vòng quay (kết cục thuận lợi, bất lợi).
 */
function runOut(state: Duel, seed: number, force: LuckForce | null = null): ForeEnd {
  const { value: { value, swords, strikes }, rolls } = withLuck(force, () => watchSwords(() => {
    let s = state.hold?.stage ? confirmStage(state, seed) : state;
    const fast = Boolean(state.fast);
    for (let i = 0; i < FORE_STEPS && s.winner === null; i += 1) {
      // Hiệu ứng siêu tốc đang chờ OK (chủ game 22/12): chỉ báo trước kết quả của chính nó (kể cả vòng quay do nó mở ra).
      if (fast) {
        if (i > 0 && !s.wheel && !s.reel) break;
      } else if (s.counterAsk || s.fast) break; // Chủ game 21/12: dừng trước Trả đòn, kết quả của quái Trả đòn quá xa, chỉ hiện sau khi đòn đánh kết thúc.
      const next = foreStep(s, ((seed * 7919 + i * 104729) % 2147483646) + 1);
      if (stuck(s, next)) break;
      s = next;
    }
    return s;
  }));
  const most = new Map<string, number>();
  for (const sword of swords) most.set(sword.uid, Math.max(most.get(sword.uid) ?? 0, sword.atk));
  const peak = new Map<string, number>();
  for (const strike of strikes) peak.set(strike.uid, Math.max(peak.get(strike.uid) ?? 0, strike.atk));
  return { end: value, swords: most, strikes: peak, rolls };
}

function reserveCount(state: Duel, side: Side, cardId: string): number {
  return state.players[side].reserve.filter((pile) => pile.id === cardId).length;
}

/** Kết quả của một mục tiêu trong một lần chạy (đủ số, chưa che). */
function judge(before: Duel, after: Duel, swords: Map<string, number>, key: string, strikes: Map<string, number> = new Map()): Forecast | null {
  if (key.startsWith("face:")) {
    const side = Number(key.slice(5)) as Side;
    const hpBefore = before.players[side].hp;
    const hpAfter = after.players[side].hp;
    if (hpBefore === hpAfter) return null;
    return { key, kind: "face", side, sure: true, hidden: false, hpBefore, hpAfter: Math.max(0, hpAfter), dies: hpAfter <= 0, gone: null, sacrifice: false, atkAfter: null, defAfter: null, mdefAfter: null, atkDelta: 0, defDelta: 0, mdefDelta: 0, atkBlow: null, atkBlowDelta: 0, statuses: [], cleared: [] };
  }
  const side = sideOfUid(before, key);
  const mon = findMon(before, key);
  if (side === null || !mon) return null;
  const was = visibleStats(mon, before.players[side].field);
  const nowSide = sideOfUid(after, key);
  const now = findMon(after, key);
  const blow = swords.get(key) ?? 0;
  // Công thật lúc ra đòn (Điệu lưu của Beta, Khổng lồ một mắt…): lớn hơn công đang thấy thì hiện số lúc đánh, không phải số sau đòn.
  const struckAt = strikes.get(key) ?? 0;
  const blowAtk = blow > 0 ? was.atk + blow : struckAt > was.atk ? struckAt : null;
  const base = { key, kind: "mon" as const, side, sure: true, hidden: false, hpBefore: mon.hp, sacrifice: Boolean(mon.shell), atkBlow: blowAtk, atkBlowDelta: blowAtk !== null ? blowAtk - was.atk : 0 };
  if (!now || nowSide === null || now.hp <= 0) {
    const home = !now && reserveCount(after, side, mon.cardId) > reserveCount(before, side, mon.cardId);
    const deck = !now && !home && after.players[side].monsterDeck.length > before.players[side].monsterDeck.length;
    const gone = home ? ("hand" as const) : deck ? ("deck" as const) : null;
    return { ...base, hpAfter: gone ? null : 0, dies: !gone, gone, atkAfter: null, defAfter: null, mdefAfter: null, atkDelta: 0, defDelta: 0, mdefDelta: 0, statuses: [], cleared: [] };
  }
  const is = visibleStats(now, after.players[nowSide].field);
  const statuses: ForecastStatus[] = [];
  const cleared: ForecastStatus[] = [];
  for (const [name, read] of STATUS_READ) {
    const a = read(mon);
    const b = read(now);
    if (b > a) statuses.push(name);
    else if (a > 0 && b === 0) cleared.push(name);
  }
  const changed = now.hp !== mon.hp || is.atk !== was.atk || is.def !== was.def || is.mdef !== was.mdef || statuses.length > 0 || cleared.length > 0 || blow > 0;
  if (!changed) return null;
  return { ...base, hpAfter: now.hp, dies: false, gone: null, atkAfter: is.atk, defAfter: is.def, mdefAfter: is.mdef, atkDelta: is.atk - was.atk, defDelta: is.def - was.def, mdefDelta: is.mdef - was.mdef, statuses, cleared };
}

/** Che một kết quả: không chắc (ngẫu nhiên) hoặc quái ẩn của đối thủ. */
function blank(item: Forecast, why: "sure" | "hidden"): Forecast {
  return {
    ...item,
    sure: why === "sure" ? false : item.sure,
    hidden: why === "hidden",
    hpBefore: why === "hidden" ? null : item.hpBefore,
    hpAfter: null,
    dies: null,
    gone: null,
    sacrifice: why === "hidden" ? false : item.sacrifice,
    atkAfter: null,
    defAfter: null,
    mdefAfter: null,
    atkDelta: 0,
    defDelta: 0,
    mdefDelta: 0,
    atkBlow: null,
    atkBlowDelta: 0,
    statuses: [],
    cleared: [],
  };
}

/** Hàng chờ đang có hành động chờ giải quyết mà `viewer` được thấy (hành động còn chờ xác nhận của đối thủ thì chưa thấy). */
function queueShown(state: Duel, viewer: Side): boolean {
  if (state.winner !== null) return false;
  if (state.fast) return true;
  if (state.step === "respond" && state.hold && state.pending) return !state.hold.stage || state.turn === viewer;
  return Boolean(state.counterAsk || state.wheel || state.reel);
}

/** Quái trên sân và hai người chơi, theo khoá của `Forecast`. */
function foreKeys(state: Duel): string[] {
  const keys: string[] = ["face:0", "face:1"];
  for (const player of state.players) for (const mon of player.field) if (mon && mon.hp > 0) keys.push(mon.uid);
  return keys;
}

function runAll(state: Duel, force: LuckForce | null = null): ForeEnd[] {
  const runs: ForeEnd[] = [];
  for (const seed of FORECAST_SEEDS) {
    try {
      runs.push(runOut(state, seed, force));
    } catch {
      // Một lần chạy lỗi: bỏ qua lần đó.
    }
  }
  return runs;
}

/** Gộp các lần chạy: chỗ nào mọi lần giống nhau thì chắc, khác nhau thì che số; quái ẩn của đối thủ không lộ. */
function gather(state: Duel, viewer: Side, runs: ForeEnd[]): Map<string, Forecast> {
  const out = new Map<string, Forecast>();
  const foe = (1 - viewer) as Side;
  for (const key of foreKeys(state)) {
    const results = runs.map((run) => judge(state, run.end, run.swords, key, run.strikes));
    const first = results.find((item): item is Forecast => item !== null);
    if (!first) continue;
    const same = results.every((item) => JSON.stringify(item) === JSON.stringify(first));
    const mon = first.kind === "mon" ? findMon(state, key) : null;
    // Quái của đối thủ đang ẩn, hoặc thành ẩn sau hàng chờ (ở lần chạy nào cũng vậy): không lộ.
    const veiledAfter = runs.some((run) => {
      const now = findMon(run.end, key);
      return Boolean(now && sideOfUid(run.end, key) === foe && veiled(run.end, foe, now));
    });
    const hidden = Boolean(mon && first.side === foe && (veiled(state, foe, mon) || veiledAfter));
    out.set(key, hidden ? blank(first, "hidden") : same ? first : blank(first, "sure"));
  }
  return out;
}

/** Một nguồn may rủi thật sự làm đổi kết quả hàng chờ. `goodHit`: trong kết cục thuận lợi nó né / vòng quay trúng. */
export type QueueLuck = { kind: LuckKind; uid: string; side: Side; goodHit: boolean };
/** Một kết cục của hàng chờ khi mọi nguồn may rủi cùng thuận lợi, hoặc cùng bất lợi. */
export type QueueFate = {
  /** Kết quả trên từng mục tiêu, cấu trúc như mặc định; mục tiêu không bị gì thì không có trong đây. */
  map: Map<string, Forecast>;
  /** uid các quái né được trong kết cục này (chạy lóe sáng né). */
  dodged: string[];
  /** Vòng quay thời gian trong kết cục này; trượt thì Phù thuỷ thời gian tự huỷ (cũng có trong `map`, `dies`). */
  wheel: { uid: string; hit: boolean } | null;
};
export type QueueFates = {
  /** Mặc định (như `queueForecast`): chỗ tuỳ may rủi thì `sure` false, hiện "?". */
  now: Map<string, Forecast>;
  /** null: không có may rủi để xoay. `side`: bên ra đòn (thuận lợi, bất lợi tính theo bên này). */
  luck: { side: Side; sources: QueueLuck[]; good: QueueFate; bad: QueueFate } | null;
};

/** Bên ra đòn của hàng chờ: chủ quái hoặc phép đang chờ nổ. */
function strikerSide(state: Duel): Side {
  const owner = (uid: string | undefined) => (uid ? sideOfUid(state, uid) : null) ?? state.turn;
  const pending = state.pending;
  if (state.fast) return state.fast.side;
  if (state.wheel) return owner(state.wheel.uid);
  if (state.reel) return owner(state.reel.uid);
  // Trả đòn đang chờ (kể cả cướp lượt trước khi đòn kia nổ): bên trả đòn là bên ra đòn.
  if (state.counterAsk) return owner(state.counterAsk.uid);
  if (!pending) return state.turn;
  if (pending.kind === "spell" || pending.kind === "lash") return pending.owner;
  // Lá chắn phản đòn: skill đã đảo chiều, bên phản là bên ra đòn.
  if (pending.kind === "beam") return pending.back ? ((1 - owner(pending.caster)) as Side) : owner(pending.caster);
  return owner(pending.kind === "gnaw-skill" ? pending.caster : pending.attacker);
}

/**
 * Báo trước hàng chờ kèm các kết cục may rủi (chủ game 22/12): mặc định "?", rồi mọi nguồn cùng thuận lợi cho bên ra đòn,
 * rồi cùng bất lợi. Chỉ tính né theo phần trăm và Vòng quay thời gian; ngẫu nhiên khác vẫn là "?" ở cả ba. Quái ẩn của đối
 * thủ mà né được thì không kể ra và không ép (không lộ nó là ai). Trận thật không đổi.
 */
export function queueFates(state: Duel, viewer: Side): QueueFates {
  const none: QueueFates = { now: new Map(), luck: null };
  if (!queueShown(state, viewer)) return none;
  const runs = runAll(state);
  if (!runs.length) return none;
  const now = gather(state, viewer, runs);
  const foe = (1 - viewer) as Side;
  const secret = new Set(state.players[foe].field.flatMap((mon) => (mon && veiled(state, foe, mon) ? [mon.uid] : [])));
  const open = (roll: LuckRoll) => !secret.has(roll.uid) && sideOfUid(state, roll.uid) !== null;
  if (!runs.some((run) => run.rolls.some(open))) return { now, luck: null };

  const striker = strikerSide(state);
  // Quái của bên ra đòn né được, vòng quay của bên ra đòn trúng: thuận lợi. Bên kia thì ngược lại.
  const goodHit = (uid: string) => sideOfUid(state, uid) === striker;
  const force = (good: boolean, flip?: string): LuckForce => (kind, uid) => {
    if (secret.has(uid) || sideOfUid(state, uid) === null) return undefined;
    return (goodHit(uid) === good) !== (flip === `${kind}:${uid}`);
  };
  const goodRuns = runAll(state, force(true));
  const badRuns = runAll(state, force(false));
  if (!goodRuns.length || !badRuns.length) return { now, luck: null };
  const good = gather(state, viewer, goodRuns);
  const bad = gather(state, viewer, badRuns);
  const keys = foreKeys(state).filter((key) => JSON.stringify(good.get(key)) !== JSON.stringify(bad.get(key)));
  if (!keys.length) return { now, luck: null };
  // Tuỳ may rủi thì mặc định luôn là "?", kể cả khi mọi mầm thử tình cờ ra giống nhau.
  for (const key of keys) {
    const item = now.get(key) ?? good.get(key) ?? bad.get(key);
    if (item && !item.hidden && item.sure) now.set(key, blank(item, "sure"));
  }

  const rolled = new Map<string, { kind: LuckKind; uid: string }>();
  for (const run of [...runs, ...goodRuns, ...badRuns]) for (const roll of run.rolls) if (open(roll)) rolled.set(`${roll.kind}:${roll.uid}`, { kind: roll.kind, uid: roll.uid });
  // Nhiều nguồn: chỉ giữ nguồn mà đổi riêng nó thì kết quả đổi (Thỏ đánh quái không đánh trả cũng gieo né, nhưng vô nghĩa).
  const print = (run: ForeEnd) => JSON.stringify(foreKeys(state).map((key) => judge(state, run.end, run.swords, key, run.strikes)));
  const matters = (id: string) =>
    [true, false].some((side) => {
      try {
        const seed = FORECAST_SEEDS[0]!;
        return print(runOut(state, seed, force(side, id))) !== print(runOut(state, seed, force(side)));
      } catch {
        return false;
      }
    });
  const all = [...rolled];
  const telling = all.length > 1 ? all.filter(([id]) => matters(id)) : all;
  const sources = (telling.length ? telling : all).map(([, roll]) => ({ ...roll, side: sideOfUid(state, roll.uid)!, goodHit: goodHit(roll.uid) }));
  const fate = (map: Map<string, Forecast>, done: ForeEnd[], isGood: boolean): QueueFate => {
    // Nguồn không gieo tới trong kết cục này (hàng chờ đi đường khác) thì không kể.
    const met = sources.filter((item) => done.some((run) => run.rolls.some((roll) => roll.kind === item.kind && roll.uid === item.uid)));
    const wheel = met.find((item) => item.kind === "wheel");
    return {
      map,
      dodged: met.filter((item) => item.kind === "dodge" && item.goodHit === isGood).map((item) => item.uid),
      wheel: wheel ? { uid: wheel.uid, hit: wheel.goodHit === isGood } : null,
    };
  };
  return { now, luck: { side: striker, sources, good: fate(good, goodRuns, true), bad: fate(bad, badRuns, false) } };
}

/**
 * Gc6: kết quả hàng chờ hiện tại trên mọi mục tiêu bị ảnh hưởng (quái theo uid, người chơi theo "face:N"), như người
 * xem `viewer` được biết. Rỗng khi không có hàng chờ. Gọi lại mỗi khi trận đổi (nên nhớ theo `state`). Cần xoay kết cục
 * may rủi thì dùng `queueFates` (`now` là bản này).
 */
export function queueForecast(state: Duel, viewer: Side): Map<string, Forecast> {
  return queueFates(state, viewer).now;
}
