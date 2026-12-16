import { castName, confirmStage, lurking, passResponse, pickCounter, pullReel, pullWheel, settleReel, settleWheel, withSeed, type Duel, type FieldMon, type Side } from "@/lib/duel";
import { monsterCard, spellCard } from "@/lib/catalog";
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
    if (s.counterAsk) next = pickCounter(s, "phys");
    else if (s.step === "respond" && s.hold && !s.hold.stage) next = passResponse(s);
    if (next === s || (next.step === s.step && next.pending === s.pending && next.hold?.priority === s.hold?.priority && next.counterAsk === s.counterAsk)) return next;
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
    if (state.counterAsk) return pickCounter(state, "phys");
    if (state.step === "respond" && state.hold && !state.hold.stage) return passResponse({ ...state, hold: { ...state.hold, seed } });
    return state;
  });
}

function stuck(s: Duel, next: Duel): boolean {
  if (next === s) return true;
  if (next.wheel !== s.wheel || next.reel !== s.reel || next.log.length !== s.log.length) return false;
  return next.step === s.step && next.pending === s.pending && next.hold?.priority === s.hold?.priority && next.counterAsk === s.counterAsk;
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
