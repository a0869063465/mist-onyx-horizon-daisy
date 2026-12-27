import { timed } from "@/lib/frame-log";
import { isSmasher, apart, magicStrike, castName, confirmStage, lurking, oneOk, passResponse, pickCounter, pileKey, pullReel, pullWheel, releaseFast, settleReel, settleWheel, visibleStats, watchBlows, watchSwords, withLuck, withSeed, type Duel, type FieldMon, type Residue, type Side } from "@/lib/duel";
import { isStill, monsterCard, spellCard } from "@/lib/catalog";
import { explore, freshTrail, type DiceSeeds, type DiceTrail, type Late } from "@/lib/dice";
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

/**
 * Sát thương của đòn / skill đang ngắm (`shot`: đã tuyên bố, chưa xác nhận) TRƯỚC khi trừ phòng ngự, chia theo loại, để hiện ở ô công của
 * quái ra chiêu (chủ game 27/12). Chỉ tính chính đòn đó lên mục tiêu chính, coi như trúng; không tính Trả đòn hay hiệu ứng siêu tốc
 * theo sau. Chạy tách khỏi sổ tạm của trận thật, mầm cố định nên cùng một thế cờ luôn ra cùng số. Null: không gây sát thương.
 */
export function aimBlow(shot: Duel): { uid: string; phys: number; spell: number; tru: number } | null {
  const pending = shot.pending;
  if (!pending || (pending.kind !== "beam" && pending.kind !== "melee" && pending.kind !== "face")) return null;
  const uid = pending.kind === "beam" ? pending.caster : pending.attacker;
  const side = sideOfUid(shot, uid);
  if (side === null) return null;
  const foe = (1 - side) as Side;
  const to = (pending.kind === "beam" ? pending.target : pending.kind === "melee" ? pending.defender : null) ?? `face:${foe}`;
  const run = () => {
    let s = confirmStage(shot, SEEDS[0]);
    const hits = watchBlows(() => {
      for (let i = 0; i < 24 && s.winner === null && s.step === "respond" && s.hold && s.pending && !s.fast && !s.counterAsk; i += 1) {
        const next = passResponse(s);
        if (next === s || (next.pending === s.pending && next.hold?.priority === s.hold.priority)) return;
        s = next;
      }
    });
    return { end: s, hits: hits.filter((hit) => hit.uid === to) };
  };
  const { end, hits } = apart(null, () => withLuck((kind) => (kind === "dodge" ? false : undefined), () => oneOk(run)).value).value.value;
  const sum = { uid, phys: 0, spell: 0, tru: 0 };
  for (const hit of hits) {
    sum.phys += hit.phys;
    sum.spell += hit.spell;
    sum.tru += hit.tru;
  }
  // Skill vào người chơi không ghi sổ (đều là sát thương phép): người chơi không có phòng ngự nên máu mất chính là sát thương.
  if (!hits.length && to === `face:${foe}`) {
    const mon = findMon(shot, uid);
    const lost = Math.max(0, shot.players[foe].hp - end.players[foe].hp);
    if (pending.kind === "beam" || (pending.kind === "face" && pending.skill) || magicStrike(mon)) sum.spell = lost;
    else sum.phys = lost;
  }
  return sum.phys || sum.spell || sum.tru ? sum : null;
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
  return timed("tầm đánh", () => reachOfRun(state));
}

function reachOfRun(state: Duel): Reach | null {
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
  return withSeed(seed, () => foreMove(state.step === "respond" && state.hold ? { ...state, hold: { ...state.hold, seed } } : state, state));
}

/** Đi một bước như không ai phản ứng; không có gì để đi thì trả lại `same`. */
function foreMove(state: Duel, same: Duel = state): Duel {
  // Vòng quay thời gian (Phù thuỷ thời gian) và Cò quay chờ trang trận quay: xem trước quay luôn trong bước này.
  if (state.wheel) return settleWheel(pullWheel(state));
  if (state.reel) return settleReel(state.reel.phase === "wait" ? pullReel(state) : state);
  // Hiệu ứng siêu tốc đang chờ OK (chủ game 22/12): chạy nó.
  if (state.fast) return releaseFast(state);
  if (state.counterAsk) return pickCounter(state, "phys");
  if (state.step === "respond" && state.hold && !state.hold.stage) return passResponse(state);
  return same;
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
  return timed("chạy thử trước", () => foreRunRun(state, kind, viewer));
}

function foreRunRun(state: Duel, kind: "act" | "answer" | "pass", viewer: Side): ForeRun {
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
 * hàng chờ, giao diện hiện sẵn kết quả trên từng mục tiêu ngay khi flow chạy, không đợi OK. Chạy trên BẢN SAO như không
 * ai phản ứng thêm, HẾT CHUỖI mà một lần OK sẽ chạy (`restful`). Quái ẩn của đối thủ (úp, trong mũ, Biển sâu) không lộ gì
 * (`hidden`). Không đổi `state`.
 * May rủi (chủ game 22/12): chỉ tách kết quả theo lần may rủi ĐẦU TIÊN, mỗi khả năng chạy luật đúng một lần (`explore`,
 * dice.ts); trong mỗi khả năng, gặp lần may rủi THỨ HAI thì dừng, ai tuỳ nó thì là "?". Mục tiêu có hơn 1 kết quả thì
 * `sure` false: 2 đến 4 kết cục thì `variants` liệt kê (bấm ra ngoài bàn thì "?" chạy lần lượt từng đáp số); nhiều hơn 4 thì
 * `span` giữ các phần chắc chắn.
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
  /**
   * Chỉ khi `sure` false: 2 đến `VARIANTS_MAX` đáp số, mỗi đáp số là một `Forecast` đầy đủ (`sure` true), kể cả đáp số
   * "không đổi gì" (máu sau = máu trước); trong kết cục mà nó còn tuỳ lần may rủi thứ hai thì đáp số đó là "?" (`sure`
   * false). Cả bàn có tối đa `VARIANTS_MAX` kết cục thì đáp số thứ n của mọi mục tiêu thuộc CÙNG kết cục thứ n (có thể có
   * đáp số trùng nhau).
   */
  variants?: Forecast[];
  /** Chỉ khi `sure` false và không có `variants`: phần chắc chắn của hơn `VARIANTS_MAX` kết quả. Thiếu cả hai: không biết gì thêm. */
  span?: ForecastSpan;
};

/** Những gì đúng ở MỌI kết quả; mục nào không chắc thì null (danh sách thì bỏ ra). */
export type ForecastSpan = {
  /** Số kết quả khác nhau. */
  count: number;
  /** Máu sau thấp nhất và cao nhất (chết = 0); null khi có kết quả rời sân mà không chết. */
  hp: [number, number] | null;
  /** true: kết quả nào cũng chết; false: không kết quả nào chết. */
  dies: boolean | null;
  /** Kết quả nào cũng rời sân về tay / về bộ. */
  gone: "hand" | "deck" | null;
  /** Chỉ số sau thấp nhất và cao nhất; null với người chơi hoặc khi có kết quả rời sân. */
  atk: [number, number] | null;
  def: [number, number] | null;
  mdef: [number, number] | null;
  statuses: ForecastStatus[];
  cleared: ForecastStatus[];
};

/** Tối đa chừng này kết quả thì liệt kê từng đáp số (chủ game 22/12). */
export const VARIANTS_MAX = 4;

/** `strikes`: công lúc ra đòn cao nhất của từng quái; `stop`: đã dừng ở lần may rủi thứ hai; `doubt`: những ai tuỳ lần đó. */
type RunEnd = { end: Duel; swords: Map<string, number>; strikes: Map<string, number>; stop: boolean; mark: Duel | null; doubt: Set<string>; carry: Residue | null };

/**
 * Một lần OK cho hàng chờ `start` đã chạy xong (chủ game 22/12: tính hết chuỗi, chỉ dừng ở chỗ có lần bấm hoặc câu hỏi
 * mới: Trả đòn, Đòn cuối cùng, Vó ngựa siêu tốc, Rình rập… có hàng chờ và dự báo riêng khi tới lượt). Vòng quay thời gian,
 * Cò quay do chính nó mở ra vẫn thuộc về nó. Đang được hỏi Trả đòn thì tính Trả đòn đánh tay của quái đó.
 */
function restful({ end, stop }: RunEnd, start: Duel, depth: number): boolean {
  if (end.winner !== null || stop) return true;
  if (end.wheel || end.reel) return false;
  const waiting = end.step === "respond" && Boolean(end.hold);
  if (depth === 0) return !(end.fast || end.counterAsk || waiting);
  if (start.fast) return true;
  if (start.counterAsk) return !(end.fast && depth === 1);
  return Boolean(end.fast || end.counterAsk) || !waiting || end.pending !== start.pending;
}

const peak = (was: Map<string, number>, rows: Array<{ uid: string; atk: number }>): Map<string, number> => {
  if (!rows.length) return was;
  const most = new Map(was);
  for (const row of rows) most.set(row.uid, Math.max(most.get(row.uid) ?? 0, row.atk));
  return most;
};

/** Một bước của hàng chờ kèm các lần Rút kiếm, công lúc ra đòn trong bước đó (`stage`: xác nhận hành động trước đã). */
function foreGo(at: RunEnd): RunEnd {
  const state = at.end;
  const go = () => oneOk(() => watchSwords(() => foreMove(state.hold?.stage ? confirmStage(state) : state)));
  const { value, carry } = apart(at.carry, () => withLuck(null, go).value);
  const { value: end, swords, strikes } = value.value;
  return { end, swords: peak(at.swords, swords), strikes: peak(at.strikes, strikes), stop: value.stop, mark: value.mark, doubt: at.doubt, carry };
}

const startRun = (state: Duel): RunEnd => ({ end: state, swords: new Map(), strikes: new Map(), stop: false, mark: null, doubt: new Set(), carry: null });

/** Bước vừa rồi gặp lần may rủi thứ hai: dừng ở đây, ghi lại ai còn tuỳ nó. */
function halted(from: Duel, run: RunEnd, late: Late): RunEnd {
  const doubt = new Set(late.who);
  // Không biết lần gieo đó đổi ai: mọi thứ đổi kể từ mốc chắc chắn cuối cùng đều chưa chắc.
  if (late.blind) {
    const mark = run.mark ?? from;
    for (const key of foreKeys(mark)) if (judge(mark, run.end, new Map(), new Map(), key)) doubt.add(key);
  }
  return { ...run, stop: true, doubt };
}

/**
 * Chạy hàng chờ trên bản sao, mỗi khả năng của lần may rủi đầu tiên một lần. `ends`: kết cục theo từng khả năng; `full`: đủ
 * hết. `last`: như `ends` nhưng chỗ gieo không thấy trên bàn (thứ tự bộ bài, lá trên tay) lấy lá cuối thay vì lá đầu, để
 * biết kết quả nào tuỳ vào điều đang ẩn; null khi không gặp chỗ nào như vậy.
 */
function runAll(state: Duel): { ends: RunEnd[]; full: boolean; last: Map<string, RunEnd> | null; paths: string[] } {
  const pass = (hiddenLast: boolean) => {
    const seeds: DiceSeeds = new Map();
    const ends = new Map<string, RunEnd>();
    let full = true;
    let muted = false;
    const walk = (at: RunEnd, trail: DiceTrail, path: string) => {
      if (restful(at, state, trail.depth) || trail.depth >= FORE_STEPS) {
        ends.set(path, at);
        return;
      }
      const step = explore(() => foreGo(at), trail, seeds, hiddenLast);
      full &&= step.full;
      muted ||= step.muted;
      for (const row of step.rows) {
        const to = `${path}/${row.path}`;
        if (stuck(at.end, row.value.end)) ends.set(to, at);
        else walk(row.late ? halted(at.end, row.value, row.late) : row.value, row.trail, to);
      }
    };
    walk(startRun(state), freshTrail(), "");
    return { ends, full, muted };
  };
  const first = pass(false);
  const last = first.muted ? pass(true) : null;
  return { ends: [...first.ends.values()], paths: [...first.ends.keys()], full: first.full && (last?.full ?? true), last: last?.ends ?? null };
}

/**
 * Quái rời sân về đâu: về tay, về bộ bài, hay không về đâu (null = chết). Về bộ bài rồi rút lại ngay trúng nó (Nổi gió của
 * Thần gió) vẫn báo là về bộ bài: đối thủ rút được lá gì là điều người xem không biết.
 */
function wentHome(before: Duel, after: Duel, side: Side, cardId: string): "hand" | "deck" | null {
  const count = (state: Duel, zone: "reserve" | "monsterDeck") => state.players[side][zone].filter((pile) => pileKey(pile.id) === pileKey(cardId)).length;
  const hand = count(after, "reserve") - count(before, "reserve");
  const deck = count(after, "monsterDeck") - count(before, "monsterDeck");
  if (hand + deck <= 0) return null;
  const mixed = (after.shuffles?.[side] ?? 0) > (before.shuffles?.[side] ?? 0);
  return mixed || hand <= 0 ? "deck" : "hand";
}

/** Kết quả của một mục tiêu trong một lần chạy (đủ số, chưa che); null khi không đổi gì (`always`: vẫn trả đủ số). */
function judge(before: Duel, after: Duel, swords: Map<string, number>, strikes: Map<string, number>, key: string, always = false): Forecast | null {
  if (key.startsWith("face:")) {
    const side = Number(key.slice(5)) as Side;
    const hpBefore = before.players[side].hp;
    const hpAfter = after.players[side].hp;
    if (hpBefore === hpAfter && !always) return null;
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
    const owner = mon.mind?.from ?? mon.abroad ?? side;
    // Cổng dung hợp: lá chết về bộ bài vẫn là chết (chủ game 24/12).
    const gated = after.fuseGateBack?.seq !== before.fuseGateBack?.seq && Boolean(after.fuseGateBack?.sides.some((row) => row.side === owner && row.gone.includes(mon.cardId)));
    const gone = now || gated ? null : wentHome(before, after, owner, mon.cardId);
    return { ...base, hpAfter: gone ? null : 0, dies: !gone, gone, atkAfter: null, defAfter: null, mdefAfter: null, atkDelta: 0, defDelta: 0, mdefDelta: 0, statuses: [], cleared: [] };
  }
  const seen = visibleStats(now, after.players[nowSide].field);
  // Đập phá tăng công SAU đòn đánh thường: báo trước chỉ hiện công lúc ra đòn (chủ game 24/12).
  const smashed = isSmasher(mon.cardId) ? Math.max(0, (now.raised?.atk ?? 0) - (mon.raised?.atk ?? 0)) : 0;
  const is = { ...seen, atk: seen.atk - smashed };
  const statuses: ForecastStatus[] = [];
  const cleared: ForecastStatus[] = [];
  for (const [name, read] of STATUS_READ) {
    const a = read(mon);
    const b = read(now);
    if (b > a) statuses.push(name);
    else if (a > 0 && b === 0) cleared.push(name);
  }
  const changed = now.hp !== mon.hp || is.atk !== was.atk || is.def !== was.def || is.mdef !== was.mdef || statuses.length > 0 || cleared.length > 0 || blow > 0;
  if (!changed && !always) return null;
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

/** Thứ tự cố định của các đáp số: còn nhiều máu trước, rời sân, chết, rồi tới "?". */
function byOutcome(a: Forecast, b: Forecast): number {
  const rank = (item: Forecast) => (!item.sure ? 3 : item.dies ? 2 : item.gone ? 1 : 0);
  return rank(a) - rank(b) || (b.hpAfter ?? 0) - (a.hpAfter ?? 0);
}

function spanOf(items: Forecast[]): ForecastSpan {
  const range = (read: (item: Forecast) => number | null): [number, number] | null => {
    const all = items.map(read);
    return all.every((n): n is number => n !== null) ? [Math.min(...all), Math.max(...all)] : null;
  };
  const same = <T>(read: (item: Forecast) => T): T | null => (items.every((item) => read(item) === read(items[0]!)) ? read(items[0]!) : null);
  return {
    count: items.length,
    hp: range((item) => item.hpAfter),
    dies: same((item) => item.dies),
    gone: same((item) => item.gone),
    atk: range((item) => item.atkAfter),
    def: range((item) => item.defAfter),
    mdef: range((item) => item.mdefAfter),
    statuses: items[0]!.statuses.filter((name) => items.every((item) => item.statuses.includes(name))),
    cleared: items[0]!.cleared.filter((name) => items.every((item) => item.cleared.includes(name))),
  };
}

/** Các lá của `side` mất khỏi tay và bộ bài sau hàng chờ (không tính lá chỉ đi từ bộ bài lên tay). */
function lostCards(before: Duel, after: Duel, side: Side): string {
  const all = (state: Duel) => {
    const player = state.players[side];
    return [...player.monsterDeck.map((pile) => pile.id), ...player.reserve.map((pile) => pile.id), ...player.spellDeck, ...player.hand];
  };
  const left = new Map<string, number>();
  for (const id of all(after)) left.set(id, (left.get(id) ?? 0) + 1);
  const lost: string[] = [];
  for (const id of all(before)) {
    const n = left.get(id) ?? 0;
    if (n > 0) left.set(id, n - 1);
    else lost.push(id);
  }
  return lost.sort().join(",");
}

/**
 * Các đáp số có làm lộ điều đang ẩn với người xem không: đòn chạm vào quái ẩn của đối thủ (đáp số của quái mình đủ để đoán
 * ra nó là con gì), hoặc mỗi nhánh làm đối thủ mất một lá khác nhau trên tay / trong bộ bài.
 */
function leaks(before: Duel, runs: RunEnd[], viewer: Side): boolean {
  const foe = (1 - viewer) as Side;
  for (const mon of before.players[foe].field) {
    if (!mon || !veiled(before, foe, mon)) continue;
    const was = touch(mon);
    for (const run of runs) {
      const now = findMon(run.end, mon.uid);
      if (!now || !veiled(run.end, foe, now) || touch(now) !== was) return true;
    }
  }
  const first = lostCards(before, runs[0]!.end, foe);
  return runs.some((run) => lostCards(before, run.end, foe) !== first);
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

/**
 * Gộp các kết cục: mọi kết cục giống nhau thì chắc, khác nhau thì "?" kèm `variants` / `span`; quái ẩn của đối thủ không lộ.
 */
function gather(state: Duel, viewer: Side, { ends, full, last, paths }: ReturnType<typeof runAll>): Map<string, Forecast> {
  const out = new Map<string, Forecast>();
  if (!ends.length) return out;
  const foe = (1 - viewer) as Side;
  const runs = [...ends, ...(last?.values() ?? [])];
  const open: Array<{ key: string; item: Forecast; rows: Forecast[] }> = [];
  for (const key of foreKeys(state)) {
    const read = (run: RunEnd, always: boolean) => judge(state, run.end, run.swords, run.strikes, key, always);
    if (!runs.some((run) => run.doubt.has(key) || read(run, false))) continue;
    const rows = ends.map((run, at) => {
      const item = read(run, true)!;
      const other = last ? last.get(paths[at]!) : run;
      // Tuỳ lần may rủi thứ hai, hoặc tuỳ điều đang ẩn (thứ tự bộ bài, lá trên tay): "?".
      const known = other && !run.doubt.has(key) && !other.doubt.has(key) && (other === run || JSON.stringify(read(other, true)) === JSON.stringify(item));
      return known ? item : blank(item, "sure");
    });
    const mon = findMon(state, key);
    // Quái của đối thủ đang ẩn, hoặc thành ẩn sau hàng chờ (ở kết cục nào cũng vậy): không lộ.
    const veiledAfter = runs.some((run) => {
      const now = findMon(run.end, key);
      return Boolean(now && sideOfUid(run.end, key) === foe && veiled(run.end, foe, now));
    });
    const first = ends.map((run) => read(run, false)).find((item): item is Forecast => item !== null) ?? rows[0]!;
    if (mon && first.side === foe && (veiled(state, foe, mon) || veiledAfter)) out.set(key, blank(first, "hidden"));
    else if (full && rows.every((row) => row.sure && JSON.stringify(row) === JSON.stringify(rows[0]))) out.set(key, first);
    else {
      const item = blank(first, "sure");
      out.set(key, item);
      open.push({ key, item, rows });
    }
  }
  // Có nhánh lỗi, hoặc đáp số làm lộ điều đang ẩn: chỉ hiện "?".
  if (!full || !open.length || leaks(state, ends, viewer)) return out;
  // Các kết cục khác nhau của cả bàn (ô vòng quay khác nhau mà kết quả như nhau thì là một).
  const worlds = [...new Map(ends.map((_, at) => [JSON.stringify(open.map((row) => row.rows[at])), at] as const)).values()].sort(
    (a, b) => open.reduce((sum, row) => sum || byOutcome(row.rows[a]!, row.rows[b]!), 0) || a - b,
  );
  for (const { item, rows } of open) {
    if (rows.every((row) => !row.sure)) continue;
    if (worlds.length <= VARIANTS_MAX) {
      if (worlds.length > 1) item.variants = worlds.map((at) => rows[at]!);
      continue;
    }
    const answers = [...new Map(rows.map((row) => [JSON.stringify(row), row] as const)).values()].sort(byOutcome);
    if (answers.length <= VARIANTS_MAX) item.variants = answers;
    else if (answers.every((row) => row.sure)) item.span = spanOf(answers);
  }
  return out;
}

/** `now`: kết quả từng mục tiêu; chỗ tuỳ may rủi thì `sure` false, hiện "?" (kèm `variants` / `span`). */
export type QueueFates = { now: Map<string, Forecast> };

/**
 * Gc6: kết quả sau hết chuỗi mà một lần OK chạy, trên mọi mục tiêu bị ảnh hưởng (quái theo uid, người chơi theo "face:N"),
 * như người xem `viewer` được biết. Rỗng khi không có hàng chờ. Gọi lại mỗi khi trận đổi (nên nhớ theo `state`): Trả đòn và
 * các câu hỏi, lần bấm sau đó có dự báo của riêng nó.
 */
export function queueForecast(state: Duel, viewer: Side): Map<string, Forecast> {
  return queueShown(state, viewer) ? gather(state, viewer, runAll(state)) : new Map();
}

export function queueFates(state: Duel, viewer: Side): QueueFates {
  return timed("dự báo", () => ({ now: queueForecast(state, viewer) }));
}
