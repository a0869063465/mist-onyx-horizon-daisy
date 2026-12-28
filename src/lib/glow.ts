import { timed } from "@/lib/frame-log";
import { MULTI_CARD, MULTI_WORN, spellCard } from "@/lib/catalog";
import {
  ACE_KNIGHT,
  CATAPULT,
  CHANGE_CARD,
  DARK_MAGE,
  DESPELL_CARD,
  DRAGON_TRANSFORM,
  DUO_CARD,
  EGG,
  GAIA,
  HEX_ATK_CARD,
  MEMORY_CARD,
  NIGHT_WITCH,
  OBELISK,
  PURGE_CARD,
  PRISM_CARD,
  LINK_CARD,
  RA,
  RA_FEED,
  REVIVE_CARD,
  RITE_CARD,
  RUSH_CARD,
  SPIRIT_CARD,
  TRAP_CARD,
  UNFUSE_CARD,
  VALK,
  WALLS,
  WIND,
  WITHER_CARD,
  aceDispatch,
  assignBlock,
  assignCover,
  attackFace,
  attackMonster,
  boostGnawOnChain,
  boulder,
  boxAllies,
  boxFoes,
  canAceDispatch,
  castSpell,
  changeAllies,
  changeFoes,
  chaosEarly,
  chaosEarlyReady,
  chaosOffers,
  chaosRite,
  chaosSummon,
  charmCode,
  confirmSwap,
  declareSkill,
  despellPicks,
  digChoices,
  digGrave,
  disarmed,
  dispatchKnight,
  dragonAllForms,
  dragonTargets,
  draw,
  duoAllies,
  duoCanAttack,
  duoCanSkill,
  duoCode,
  fieldFusionsFor,
  fieldRecipe,
  fuseField,
  godOffers,
  godSkillBlock,
  handFusionsFor,
  handPicks,
  harmSkill,
  harpyLash,
  harpyOffer,
  harpyWard,
  hatFree,
  hexAtkFoes,
  hexAtkMages,
  hexLocked,
  magnetFieldPicks,
  multiAim,
  multiFirstReady,
  multiOfferings,
  memoryPicks,
  offerFits,
  offerVow,
  pactReady,
  pickCounter,
  playTook,
  prismPicks,
  linkAllies,
  raFeeds,
  reactSkillOk,
  reviveChoices,
  reviveCode,
  ruleProbe,
  sanganPicking,
  sanganSummons,
  setCover,
  shelterPicks,
  signPact,
  spiritAllies,
  spiritFoes,
  spiritTargets,
  spiritWard,
  standFor,
  standIn,
  startNightTutor,
  startReel,
  summon,
  summonHidden,
  summonRa,
  summonVow,
  swapRows,
  toggleStance,
  transformCode,
  uncapHat,
  unfusePicks,
  useMagnetField,
  useSkill,
  visibleStats,
  vowCap,
  vowFeed,
  vowFeedPicks,
  vowFeedReady,
  vowNeed,
  vowOffers,
  wakeLurk,
  wallAlly,
  wileKind,
  wileUsers,
  witherPicks,
  type Duel,
  type FieldMon,
  type HandFusion,
  type Side,
  type Slot,
} from "@/lib/duel";
import { fieldBindsFor } from "@/lib/field-chips";
import { spellSpeed } from "@/lib/spell-kinds";

/**
 * Glow và nút báo của trang trận (chủ game 23/12: "báo có mà lại không dùng được, gây rối cho người chơi").
 *
 * Mọi hàm ở đây HỎI THẲNG LUẬT: chạy thử đúng hành động mà nút đó sẽ làm trên bản sao của trận (`ruleProbe`), luật nhận thì sáng.
 * Trang trận không tự chép điều kiện nữa. Đổi luật trong `duel.ts` thì glow tự đúng theo; bài `scripts/glow-rules.mjs` canh việc này.
 * Phần chỉ của giao diện (đang kéo, đang ngắm, đang chạy hiệu ứng, hàng đợi) không nằm ở đây.
 */

const SLOTS = [0, 1, 2, 3, 4, 5] as Slot[];

/* ── Hỏi luật ── */

/** Phần của trận đổi cả khi việc bị từ chối. */
const QUIET = new Set(["log", "live", "events", "stepNo", "fx", "acts", "tone", "glimpse", "seq", "starPing", "mends", "skill", "trap", "rites"]);

const blank = (a: unknown): boolean => !a || (typeof a === "object" && !Array.isArray(a) && Object.values(a).every((one) => !one));

function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  // Luật hay điền sẵn số 0 / false vào trường còn trống: không phải thay đổi.
  if (blank(a) && blank(b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  for (const key in left) if (!same(left[key], right[key])) return false;
  for (const key in right) if (!(key in left) && !blank(right[key])) return false;
  return true;
}

function moved(from: Duel, next: Duel): boolean {
  if (from === next) return false;
  const left = from as unknown as Record<string, unknown>;
  const right = next as unknown as Record<string, unknown>;
  for (const key in left) if (!QUIET.has(key) && !same(left[key], right[key])) return true;
  for (const key in right) if (!(key in left) && !QUIET.has(key) && !blank(right[key])) return true;
  return false;
}

/** Trận sau một việc chắc chắn bị từ chối (luật tự dọn lá hết hạn...): việc thật phải khác cả trận này mới tính là được nhận. */
const idles = new WeakMap<Duel, Duel>();
function idle(state: Duel, from: Duel): Duel {
  const known = idles.get(state);
  if (known) return known;
  const next = ruleProbe(state, (duel) => attackFace(duel, "-"))?.next ?? from;
  idles.set(state, next);
  return next;
}

/** Luật ghi rõ việc này bị từ chối (trận vẫn đổi vì luật dọn lá hết hạn, lật mặt quái ẩn...). */
function refused(from: Duel, next: Duel): boolean {
  if (next.pending && next.pending !== from.pending) return false;
  const acts = (next.events ?? []).filter((event) => event.kind === "spell" || event.kind === "skill" || event.kind === "draw");
  return acts.some((event) => event.ok === false) && !acts.some((event) => event.ok);
}

const graved = (state: Duel, id: string) => state.players.reduce((sum, player) => sum + (player.spent ?? []).filter((card) => card === id).length, 0);

/** Luật nhận việc này thì trả trận sau đó, từ chối thì null. */
export function legal(state: Duel, run: (from: Duel) => Duel, spell: string | null = null): Duel | null {
  return timed("thử nước đi (viền sáng)", () => legalRun(state, run, spell));
}

function legalRun(state: Duel, run: (from: Duel) => Duel, spell: string | null): Duel | null {
  const got = ruleProbe(state, run);
  if (!got || !moved(got.from, got.next)) return null;
  // Lá phép vào mộ rồi rút lại đúng bản cùng tên (Hủy diệt tay bài): luật ghi "không", nhưng lá đã dùng.
  if (refused(got.from, got.next) && !(spell === PURGE_CARD && graved(got.next, spell) > graved(got.from, spell))) return null;
  // Việc bị hoãn vì phải chọn duy trì trước: chỉ mở câu hỏi, chưa làm gì.
  if (got.next.upkeep && !got.from.upkeep && got.next.players === got.from.players) return null;
  return moved(idle(state, got.from), got.next) ? got.next : null;
}

const books = new WeakMap<Duel, Map<string, unknown>>();
/** Mỗi trận chỉ hỏi một lần cho mỗi glow (trang trận vẽ lại nhiều lần trên cùng một trận). */
function once<T>(state: Duel, key: string, make: () => T): T {
  let book = books.get(state);
  if (!book) books.set(state, (book = new Map()));
  if (!book.has(key)) book.set(key, make());
  return book.get(key) as T;
}

const living = (state: Duel, side: Side) => state.players[side].field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0));
const other = (side: Side) => (1 - side) as Side;
const monOf = (state: Duel, side: Side, uid: string) => state.players[side].field.find((mon) => mon?.uid === uid) ?? null;

/** Lượt chính của `side`, không có câu hỏi nào đang mở (ma lực, duy trì, Trả đòn, siêu tốc, Sangan): được tự do hành động. */
export function canAct(state: Duel, side: Side): boolean {
  return state.winner === null && state.step === "main" && state.turn === side && !state.upkeep && state.gemCap !== side && state.gemWarn !== side && !state.counterAsk && !state.fast && !sanganPicking(state);
}

/* ── Tay bài: quái ── */

function subsets(tokens: string[]): string[][] {
  const out: string[][] = [];
  for (let mask = 1; mask < 1 << tokens.length; mask += 1) out.push(tokens.filter((_, at) => mask & (1 << at)));
  return out.sort((a, b) => a.length - b.length);
}

/** Lá quái trên tay ra sân được bằng ít nhất một cách: thường, Ẩn, hiến tế, Ảo thần. */
export function summonGlow(state: Duel, side: Side, index: number): boolean {
  return once(state, `summon:${side}:${index}`, () => {
    const held = state.players[side].reserve[index];
    if (!held || !canAct(state, side)) return false;
    const field = state.players[side].field;
    const took = (run: (from: Duel) => Duel) => {
      const got = ruleProbe(state, run);
      return Boolean(got && playTook(got.from, got.next, side));
    };
    const free = SLOTS.filter((slot) => !field[slot]);
    if (free.some((slot) => took((duel) => summon(duel, index, slot)) || took((duel) => summonHidden(duel, index, slot)))) return true;
    const level = held.saved?.level ?? 1;
    const cap = vowCap(held.id, level);
    const ra = held.id === RA;
    if (!ra && cap <= 0) return false;
    const need = vowNeed(held.id, level);
    const tokens = ra ? raFeeds(state, side) : vowOffers(state, side, held.id);
    const enter = (set: string[], slot: Slot) => took((duel) => (ra ? summonRa(duel, index, slot, set) : summonVow(duel, index, slot, set)));
    // Quái thường hiến 1 con là đủ để mở ô; Ảo thần phải đủ điểm.
    if (!ra && need <= 0) return tokens.some((uid) => enter([uid], field.findIndex((mon) => mon?.uid === uid) as Slot));
    for (const [at, set] of subsets(tokens).filter((one) => offerFits(state, side, one, need > 0 ? need : RA_FEED)).entries()) {
      if (SLOTS.some((slot) => (at === 0 && !field[slot] ? true : set.includes(field[slot]?.uid ?? "")) && enter(set, slot))) return true;
    }
    return false;
  });
}

/** Thế thân trên tay (chớp cam): lá này nhảy ra đỡ đòn đang chờ được. */
export function standGlow(state: Duel, side: Side, index: number): boolean {
  return once(state, `stand:${side}:${index}`, () => {
    if (state.players[side].reserve[index]?.id !== "the-than-cua-shien" || state.step !== "respond" || state.hold?.priority !== side) return false;
    return Boolean(legal(state, (duel) => standIn(duel, index)));
  });
}

/** Ký khế ước trên lá Triệu hồi ác ma. */
export function pactGlow(state: Duel, side: Side, index: number): boolean {
  return once(state, `pact:${side}:${index}`, () => canAct(state, side) && pactReady(state, side, index) && Boolean(legal(state, (duel) => signPact(duel, index, null))));
}

/** Mọi cách dung hợp lá quái `index` trên tay ngay lúc này. */
export function fuseWays(state: Duel, side: Side, index: number): HandFusion[] {
  return once(state, `fuse:${side}:${index}`, () => (canAct(state, side) ? handFusionsFor(state, side, index) : []));
}

/** Lá trên tay và quái trên sân sáng glow dung hợp. */
export function fuseGlow(state: Duel, side: Side): { hands: Set<number>; uids: Set<string> } {
  return once(state, `fuses:${side}`, () => {
    const hands = new Set<number>();
    const uids = new Set<string>();
    state.players[side].reserve.forEach((_, index) => {
      for (const way of fuseWays(state, side, index)) {
        hands.add(index);
        if (way.uid) uids.add(way.uid);
        for (const mat of way.mats ?? []) {
          if (mat.from === "hand") hands.add(mat.index);
          else uids.add(mat.uid);
        }
      }
    });
    return { hands, uids };
  });
}

/* ── Tay bài: phép ── */

type Aim = [target: string | null, source: string | null];

/** Các cách bấm lá phép `id`, đúng những gì trang trận cho chọn (danh sách mục tiêu lấy từ luật khi luật có sẵn). */
function* spellAims(state: Duel, side: Side, id: string, index: number): Generator<Aim> {
  const own = living(state, side).map((mon) => mon.uid);
  const foes = living(state, other(side)).map((mon) => mon.uid);
  function* pairs(from: string[], onto: string[]): Generator<Aim> {
    for (const target of onto) for (const source of from) if (source !== target) yield [target, source];
  }
  const picks = (list: string[]) => list.map((pick): Aim => [pick, null]);
  switch (id) {
    case REVIVE_CARD:
      for (const row of reviveChoices(state, state.step === "respond")) {
        if (row.cardId !== RA) yield [null, reviveCode({ ...row, slot: null })];
        else for (const feed of raFeeds(state, side)) yield [null, reviveCode({ ...row, slot: null, feed: [feed] })];
      }
      return;
    case DUO_CARD:
    case RUSH_CARD:
      for (const foe of foes) {
        const acts = duoAllies(state, side).flatMap((uid) => {
          const mon = monOf(state, side, uid)!;
          return [...(duoCanAttack(mon) ? (["atk"] as const) : []), ...([0, 1, 2, 3] as const).filter((skill) => duoCanSkill(state, mon, skill, foe))].map((act) => ({ uid, act }));
        });
        if (id === RUSH_CARD) for (const pick of acts) yield [foe, duoCode([pick])];
        // Thứ tự chọn có khi quyết định (con đầu ra đòn xong con sau mới đủ điều kiện).
        else for (const one of acts) for (const two of acts) if (one.uid !== two.uid) yield [foe, duoCode([one, two])];
      }
      return;
    case DRAGON_TRANSFORM:
      for (const uid of dragonTargets(state, side)) for (const form of dragonAllForms()) yield [transformCode(uid, form), null];
      return;
    case DESPELL_CARD:
      yield* picks(despellPicks(state, side));
      return;
    case UNFUSE_CARD:
      yield* picks(unfusePicks(state, side));
      return;
    case WITHER_CARD:
      yield* picks(witherPicks(state, side, index));
      return;
    case MEMORY_CARD:
      yield* picks(memoryPicks(state, side));
      return;
    case PRISM_CARD:
      yield* picks(prismPicks(state, side));
      return;
    case LINK_CARD:
      yield* picks(linkAllies(state, side));
      return;
    case CHANGE_CARD:
      yield* pairs(changeAllies(state, side), changeFoes(state, side));
      return;
    case SPIRIT_CARD:
      yield* pairs(spiritAllies(state, side), spiritFoes(state, side));
      return;
    case HEX_ATK_CARD:
      yield* pairs(hexAtkMages(state, side), [...hexAtkFoes(state, side), "face"]);
      return;
    case "ngan-chan-phong-ngu":
      yield* picks(shelterPicks(state));
      return;
    case "co-may-thoi-gian":
      yield [aimedAt(state), null];
      return;
    case "hop-ma-thuat":
      yield* pairs(boxAllies(state, side), boxFoes(state, side));
      return;
    case MULTI_WORN:
      yield* picks(multiOfferings(state, side, multiAim(state, side)?.mage ?? null));
      return;
    case RITE_CARD:
      for (const row of state.rites?.dead ?? []) yield [null, row.uid];
      return;
  }
  const wile = wileKind(id);
  if (wile === "charm") for (const bird of wileUsers(state, side, id)) for (const foe of foes) for (const ally of own) yield [foe, charmCode(bird, ally)];
  else if (wile === "gust") for (const bird of wileUsers(state, side, id)) yield [null, bird];
  if (wile === "charm" || wile === "gust") return;
  yield [null, null];
  if (wile) return;
  yield* picks([...foes, ...own, "face"]);
}

/**
 * Điều kiện thời điểm ghi trên lá mà `castSpell` chưa chặn: dùng sai lúc thì luật vẫn thu lá, thu mana rồi báo "chỉ dùng khi...", hoặc
 * cho dùng rộng hơn chữ trên lá. Trang trận trước nay giữ các lá này không sáng, glow giữ y vậy.
 */
function timely(state: Duel, side: Side, id: string): boolean {
  const pending = state.pending;
  const struck = state.step === "respond" && Boolean(pending) && pending?.kind !== "spell";
  switch (id) {
    case "guong-phong-ho":
    case "vong-xoay-bao-ho":
      return struck;
    case "ngan-chan-phong-ngu":
      return state.step === "respond" && shelterPicks(state).length > 0;
    case SPIRIT_CARD:
      return state.step === "respond";
    case "co-may-thoi-gian": {
      const uid = aimedAt(state);
      return Boolean(uid && monOf(state, side, uid));
    }
    case "sam-set-tan-the":
    case "thanh-guom-anh-sang":
      return living(state, other(side)).length > 0;
    case MULTI_CARD:
      return multiFirstReady(state, side);
  }
  return true;
}

/** Quái đòn đang chờ nhắm vào (quái đã lao ra chặn thì là con đó). */
function aimedAt(state: Duel): string | null {
  const pending = state.pending;
  if (!pending) return null;
  if (pending.kind === "melee") return state.hold?.blocker ?? pending.defender;
  if (pending.kind === "gnaw") return pending.defender;
  return "target" in pending ? pending.target ?? null : null;
}

/** Lá phép đã được dùng thật (tay, mana, sân của mình đổi, vào hàng chờ, hoặc mở bước chọn của nó), không phải luật chỉ lật mặt quái địch. */
function spellTook(state: Duel, next: Duel, side: Side): boolean {
  if ((next.pending && next.pending !== state.pending) || (next.hold && next.hold !== state.hold)) return true;
  if ((["hatAsk", "fogAsk", "hexAsk", "tradeAsk", "linkAsk", "recall"] as const).some((key) => next[key] && next[key] !== state[key])) return true;
  if (next.swap && next.swap !== state.swap) {
    // Hoán đổi: bước sau phải còn con khác để đổi, không thì kẹt ở bước chọn.
    const locked = next.swap.locked;
    if (!locked) return true;
    return swapRows(next.players[side]).some((token) => token !== locked && ruleProbe(next, (duel) => confirmSwap(duel, locked, token))?.next.swap === null);
  }
  return !same(next.players[side], idle(state, state).players[side]);
}

/** Lá phép trên tay dùng được ngay lúc này. */
export function spellUse(state: Duel, side: Side, index: number): boolean {
  const id = state.players[side].hand[index];
  // Hai lá giống nhau cùng phí thì chỉ hỏi một lần (Bào mòn sinh mệnh cần biết đúng lá nào).
  return once(state, `spell:${side}:${id === WITHER_CARD ? index : `${id}:${Boolean(state.players[side].tolls?.[index])}`}`, () => {
    if (!id || !spellCard(id) || state.winner !== null) return false;
    if (state.step === "main" ? !canAct(state, side) : state.hold?.priority !== side || state.fast) return false;
    if (!timely(state, side, id)) return false;
    if (id === "ke-dao-mo") return digChoices(state, side).some((row) => legal(state, (duel) => digGrave(duel, index, row.id)));
    for (const [target, source] of spellAims(state, side, id, index)) {
      const next = legal(state, (duel) => castSpell(duel, index, target, false, source), id);
      if (next && spellTook(state, next, side)) return true;
    }
    return false;
  });
}

/** Glow lá phép: "alert" = thở mạnh (phép nhanh, siêu tốc đang đáp được, Đòn cuối cùng, Bẫy thú), "castable" = viền sáng đứng yên. */
export function spellGlow(state: Duel, side: Side, index: number): "alert" | "castable" | null {
  if (!spellUse(state, side, index)) return null;
  const id = state.players[side].hand[index]!;
  const speed = spellSpeed(id);
  if (id === RITE_CARD || (id === TRAP_CARD && state.step === "main")) return "alert";
  return state.step === "respond" && (speed === "fast" || speed === "super") ? "alert" : "castable";
}

/* ── Quái trên sân: lượt chính ── */

/** Đánh thường được ít nhất một mục tiêu. Công 0 (trừ Đá tảng), Gaia và quái dính `hex` không có nút đánh (chủ game đã chốt / đang chờ quyết). */
export function strikeGlow(state: Duel, side: Side, uid: string): boolean {
  return once(state, `strike:${side}:${uid}`, () => {
    const mon = monOf(state, side, uid);
    if (!mon || !canAct(state, side) || !strikes(state, side, mon)) return false;
    // Đánh thật: đòn vào hàng chờ, mở câu hỏi Kiếm, hoặc quái đánh vừa mất lượt / chết (chỉ số Osiris đổi theo tay thì không tính).
    const spentOf = (duel: Duel) => {
      const now = monOf(duel, side, uid);
      return now ? [now.dim, now.used, now.knack, now.horn] : null;
    };
    const hit = (run: (from: Duel) => Duel) => {
      const next = legal(state, run);
      return Boolean(next && ((next.pending && next.pending !== state.pending) || next.swordAsk || !same(spentOf(next), spentOf(idle(state, state)))));
    };
    return hit((duel) => attackFace(duel, uid)) || living(state, other(side)).some((foe) => hit((duel) => attackMonster(duel, uid, foe.uid)));
  });
}

/** Quái có đòn đánh tay để bấm. */
function strikes(state: Duel, side: Side, mon: FieldMon): boolean {
  return mon.cardId !== GAIA && !hexLocked(mon) && (visibleStats(mon, state.players[side].field).atk > 0 || Boolean(boulder(mon)));
}

type Extra = string | null;
/** Kỹ năng dùng được với mục tiêu này: luật nhận lúc bấm và cả lúc nổ (đủ mana, đúng mục tiêu). */
function skillLands(state: Duel, uid: string, index: number, target: string | null, extra: Extra = null): boolean {
  for (const run of [(duel: Duel) => useSkill(duel, uid, target, index, true, extra), (duel: Duel) => declareSkill(duel, uid, target, index, extra)]) {
    const next = legal(state, run);
    if (!next) continue;
    if (!next.pending || next.pending === state.pending) return true;
    const dry = ruleProbe(state, (duel) => useSkill(duel, uid, target, index, true, extra ?? "hit", true));
    if (dry && (dry.next.plumeAsk || (moved(dry.from, dry.next) && moved(idle(state, dry.from), dry.next)))) return true;
  }
  return false;
}

/** Kỹ năng có nút trên lá: `self` không chọn mục tiêu, còn lại phải chọn. */
function chipSkills(cardId: string): Array<{ key: string; skill: number; aims: boolean }> {
  const all = fieldBindsFor(cardId, { cardId, orb: 99, level: 9, hp: 99, stored: 99, skillText: "", afford: () => true, aim: () => undefined, cast: () => undefined, declare: () => undefined, spent: [], room: 4 });
  return [...all.map(({ key, skill, aims }) => ({ key, skill, aims })), ...(HAND_CHIPS[cardId] ?? [])];
}

/** Nữ chúa điểu nhân: Mê hoặc đã tiến hoá thì nút là Dụ dỗ; chưa tiến hoá mà Mê hoặc đã biến mất thì không còn nút nào. */
function liveChips(mon: FieldMon): Array<{ key: string; skill: number; aims: boolean }> {
  const all = chipSkills(mon.cardId);
  if (mon.cardId !== "nu-chua-dieu-nhan") return all;
  const rest = all.filter((chip) => chip.key !== "charm");
  if (mon.lure) return [...rest, { key: "lure", skill: 3, aims: true }];
  return mon.shed?.includes("charm") ? rest : all;
}

/** Nút kỹ năng viết riêng trong `unitRows`, ngoài bảng `field-chips`. */
const HAND_CHIPS: Record<string, Array<{ key: string; skill: number; aims: boolean }>> = {
  "ga-he-dang-so": [{ key: "charge", skill: 0, aims: false }, { key: "cast", skill: 1, aims: true }],
  "sat-nhan-bat-giu": [{ key: "seize", skill: 0, aims: true }],
  "mat-xanh-huy-diet": [{ key: "gaze", skill: 0, aims: false }],
  "nu-chua-dieu-nhan-hoan-my": [{ key: "gust", skill: 0, aims: false }, { key: "bolt", skill: 2, aims: false }, { key: "lure", skill: 3, aims: true }],
  "nu-chua-dieu-nhan": [{ key: "gust", skill: 0, aims: false }, { key: "charm", skill: 1, aims: true }, { key: "charm", skill: 3, aims: true }],
  "my-dieu-nhan": [{ key: "gust", skill: 0, aims: false }, { key: "charm", skill: 1, aims: true }],
  "phu-thuy-thoi-gian": [{ key: "all", skill: 2, aims: false }],
  "ken-ngai": [{ key: "hatch", skill: 1, aims: false }],
  "may-quay-thuong": [{ key: "rage", skill: 1, aims: true }],
  "trai-tim-hai-long": [{ key: "tide", skill: 0, aims: true }, { key: "tide", skill: 1, aims: true }, { key: "tide", skill: 2, aims: true }],
  "robot-mini": [{ key: "dock", skill: 1, aims: true }],
  [VALK]: [{ key: "swap", skill: 1, aims: true }],
};

/** Kỹ năng phù trợ: mục tiêu là đồng minh (cùng danh sách `allySkill` của trang trận). */
const HELPERS = new Set(["robot-mini", "vua-suong-mu", "chien-binh-nam-cham-beta", RA]);

function chipLive(state: Duel, side: Side, mon: FieldMon, skill: number, aims: boolean): boolean {
  const { uid, cardId } = mon;
  const lands = (target: string | null, extra: Extra = null) => skillLands(state, uid, skill, target, extra);
  if (!aims) return lands(null);
  const own = living(state, side).map((unit) => unit.uid);
  const foes = living(state, other(side)).map((unit) => unit.uid);
  const walls = WALLS.map((def) => def.shot as string);
  if (HELPERS.has(cardId)) return own.some((target) => lands(target));
  // Mê hoặc: 1 quái địch. Dụ dỗ: quái địch rồi đồng minh bị nó đánh.
  if (cardId.includes("dieu-nhan")) return foes.some((foe) => skill !== 3 && lands(foe)) || foes.some((foe) => own.some((ally) => lands(ally, foe)));
  if (cardId === "phu-thuy-thoi-gian") return [...foes, ...own].some((target) => lands(target));
  // Pháo kích: mục tiêu rồi đạn. Nổi gió: quái địch hoặc lá tường. Hoán vị từ trường: quái và nơi đến.
  if (cardId === CATAPULT) return [null, ...foes, ...walls].some((target) => own.some((ammo) => ammo !== uid && lands(target, ammo)));
  if (lands(null) || foes.some((target) => lands(target))) return true;
  if (cardId === WIND) return walls.some((wall) => lands(null, wall));
  if (cardId === VALK) return [...foes, ...own].some((target) => ["row", "hand"].some((way) => lands(target, way)));
  return false;
}

/** Lá ra được khi dung hợp đúng các quái này trên sân (theo công thức của luật). */
function recipe(state: Duel, side: Side, uids: string[]): string | null {
  return fieldRecipe(uids.map((uid) => monOf(state, side, uid)!.cardId));
}

/** Khoá nút dung hợp trên sân của quái này (`fuse-field-<lá kết quả>`), kèm nguyên liệu và ô đặt. */
export function fieldFuseWays(state: Duel, side: Side, uid: string): Array<{ result: string; uids: string[]; slot: Slot }> {
  return once(state, `field-fuse:${side}:${uid}`, () => {
    if (!canAct(state, side)) return [];
    const own = state.players[side].field.findIndex((mon) => mon?.uid === uid) as Slot;
    const out: Array<{ result: string; uids: string[]; slot: Slot }> = [];
    const slotFor = (uids: string[]) =>
      [own, ...SLOTS.filter((at) => at !== own)].find((at) => {
        const got = ruleProbe(state, (duel) => fuseField(duel, uids, at));
        return Boolean(got && playTook(got.from, got.next, side));
      });
    const mates = living(state, side).map((mon) => mon.uid).filter((mate) => mate !== uid);
    for (const way of fieldFusionsFor(state, side, uid)) {
      if (out.some((one) => one.result === way.result)) continue;
      // Luật liệt kê một bộ nguyên liệu; bộ đó vướng (ô, lượt triệu hồi) thì thử con khác cùng tên hoặc công thức khác cùng lá kết quả.
      const others = subsets(mates)
        .filter((set) => set.length <= 2)
        .map((set) => [uid, ...set])
        .filter((set) => recipe(state, side, set) === way.result);
      for (const uids of [way.uids, ...others]) {
        const slot = slotFor(uids);
        if (slot === undefined) continue;
        out.push({ result: way.result, uids, slot });
        break;
      }
    }
    return out;
  });
}

/**
 * Mọi nút bấm được của một quái mình lúc này, cùng khoá với `unitRows` của trang trận (attack, khoá skill, fuse-field-*, block, stand...).
 * Quái đang được Trả đòn thì là các nút Trả đòn.
 */
export function unitLive(state: Duel, side: Side, uid: string): Set<string> {
  return once(state, `unit:${side}:${uid}`, () => {
    const keys = new Set<string>();
    const mon = monOf(state, side, uid);
    if (!mon || mon.hp <= 0 || state.winner !== null) return keys;
    const card = mon.cardId;
    const on = (key: string, run: (from: Duel) => Duel) => {
      if (legal(state, run)) keys.add(key);
    };
    if (state.counterAsk?.uid === uid && !state.fast) {
      if (strikes(state, side, mon)) on("attack", (duel) => pickCounter(duel, "phys"));
      const from = state.counterAsk.from;
      for (const chip of chipSkills(card)) if (harmSkill(card, chip.skill) && reactSkillOk(state, uid, chip.skill)) on(chip.key, (duel) => useSkill(duel, uid, chip.aims ? from : null, chip.skill));
      return keys;
    }
    if (canAct(state, side)) {
      // Quái trong mũ chỉ có mục Huỷ mũ / Nhảy ra.
      if (hatFree(state, side, uid)) {
        for (const row of ["front", "back"] as const) on("uncap", (duel) => uncapHat(duel, side, uid, row));
        return keys;
      }
      if (strikeGlow(state, side, uid)) keys.add("attack");
      if (!disarmed(mon)) {
        for (const chip of liveChips(mon)) if (!keys.has(chip.key) && chipLive(state, side, mon, chip.skill, chip.aims)) keys.add(chip.key);
        if (card === EGG) for (const pick of handPicks(state.players[side])) if (!keys.has("life")) on("life", (duel) => useSkill(duel, uid, null, 0, false, pick));
        if (card === DARK_MAGE) for (const [a, b] of subsets(chaosOffers(state, side, uid)).filter((set) => set.length === 2)) if (!keys.has("rite")) on("rite", (duel) => chaosRite(duel, uid, [a!, b!]));
        if (card === NIGHT_WITCH) on("tutor", (duel) => startNightTutor(duel, uid));
        if (card === OBELISK) {
          for (const [key, skill] of [["punch", 0], ["wave", 1]] as const) {
            if (!godSkillBlock(state, uid, skill) && subsets(godOffers(state, side, uid)).some((set) => skillLands(state, uid, skill, null, set.join(",")))) keys.add(key);
          }
        }
        if (card === GAIA) on("vow", (duel) => offerVow(duel, uid));
        if (card === "rong-boc-trung") on("stance", (duel) => toggleStance(duel, uid));
        if (card === "may-quay-thuong") on("reel", (duel) => startReel(duel, uid));
        if (sanganSummons(state, uid).length) keys.add("sangan");
        if (mon.lurk) on("lurk-wake", (duel) => wakeLurk(duel, uid));
      }
      for (const way of fieldFuseWays(state, side, uid)) keys.add(`fuse-field-${way.result}`);
    }
    if (state.step === "respond" && state.hold?.priority === side) {
      if (blockGlow(state, side, uid)) keys.add("block");
      for (const key of reactions(state, side, uid)) keys.add(key);
    }
    if (card === "kizuran" && (mon.cover || living(state, side).some((unit) => unit.cardId === "kazura")) && (canAct(state, side) || state.hold?.priority === side)) on("cover", (duel) => setCover(duel, uid, !mon.cover));
    return keys;
  });
}

/** Glow xanh lá: quái mình có ít nhất một việc làm được ở lượt chính. */
export function readyGlow(state: Duel, side: Side, uid: string): boolean {
  return canAct(state, side) && !state.pending && unitLive(state, side, uid).size > 0;
}

/* ── Quái trên sân: đáp trả ── */

/** Các nhánh của đòn đang chờ mà quái mình lao ra đỡ được (`face:<bên>` hoặc uid quái bị nhắm); chặn thường là null. */
export function blockWays(state: Duel, side: Side, uid: string): Array<string | null> {
  return once(state, `block:${side}:${uid}`, () => {
    if (state.winner !== null || state.step !== "respond" || state.hold?.priority !== side || state.hold.stage) return [];
    const got = (run: (from: Duel) => Duel) => {
      const tried = ruleProbe(state, run);
      const hold = tried?.next.hold;
      return Boolean(tried && hold && hold !== tried.from.hold && (hold.blocker === uid || hold.covers?.some((row) => row.blocker === uid)));
    };
    const out: Array<string | null> = got((duel) => assignBlock(duel, uid, false)) ? [null] : [];
    for (const branch of [`face:${side}`, ...living(state, side).map((mon) => mon.uid)]) if (got((duel) => assignCover(duel, uid, branch))) out.push(branch);
    return out;
  });
}

/** Chớp vàng: quái này chặn được đòn đang chờ. */
export function blockGlow(state: Duel, side: Side, uid: string): boolean {
  return blockWays(state, side, uid).length > 0;
}

/** Kỹ năng phản ứng của quái bấm được ngay, cùng khoá với `unitRows` (stand, wall, dispatch, ward, guard, armor, lash). */
function reactions(state: Duel, side: Side, uid: string): string[] {
  return once(state, `react:${side}:${uid}`, () => {
    const mon = monOf(state, side, uid);
    if (!mon || mon.hp <= 0 || state.winner !== null || state.step !== "respond" || state.hold?.priority !== side) return [];
    const out: string[] = [];
    const on = (key: string, run: (from: Duel) => Duel) => {
      if (!out.includes(key) && legal(state, run)) out.push(key);
    };
    on("stand", (duel) => standFor(duel, uid));
    on("wall", (duel) => wallAlly(duel, uid));
    if (mon.cardId === "hiep-si-ho-ve") on("dispatch", (duel) => dispatchKnight(duel, uid));
    if (mon.cardId === ACE_KNIGHT && canAceDispatch(state, uid)) on("dispatch", (duel) => aceDispatch(duel, uid));
    for (const ally of spiritTargets(state, uid)) on("ward", (duel) => spiritWard(duel, uid, ally));
    if (mon.cardId === "chien-si-gam-nham") {
      on("guard", (duel) => boostGnawOnChain(duel, uid));
      on("guard", (duel) => assignBlock(duel, uid, true));
    }
    const offer = harpyOffer(state, side);
    const hit = aimedAt(state);
    if (offer && hit === uid) on(offer, (duel) => (offer === "armor" ? harpyWard(duel) : harpyLash(duel)));
    return out;
  });
}

/** Chớp hồng: quái có kỹ năng phản ứng dùng được, hoặc quái ẩn đã đủ điều kiện Kích hoạt. */
export function alertGlow(state: Duel, side: Side, uid: string): boolean {
  return reactions(state, side, uid).length > 0 || unitLive(state, side, uid).has("lurk-wake");
}

/** Chớp mạnh của chiêu lớn: Gã hề đủ số đếm, Chiến sĩ gặm nhấm tăng chỉ số được. */
export function primeGlow(state: Duel, side: Side, uid: string): boolean {
  const card = monOf(state, side, uid)?.cardId;
  if (card === "ga-he-dang-so") return unitLive(state, side, uid).has("cast");
  return card === "chien-si-gam-nham" && reactions(state, side, uid).includes("guard");
}

/* ── Ngoài sân ── */

/** Xấp bài sáng: rút được. */
export function drawGlow(state: Duel, side: Side): boolean {
  return once(state, `draw:${side}`, () => canAct(state, side) && Boolean(legal(state, draw)));
}

/** Từ trường sáng: Hút được 1 nam châm từ mộ, ở lượt chính của mình hoặc lúc tới lượt mình đáp trong chuỗi. */
export function fieldGlow(state: Duel, side: Side): boolean {
  return once(state, `field:${side}`, () => magnetFieldPicks(state, side).some((pick) => legal(state, (duel) => useMagnetField(duel, side, pick))));
}

/** Vùng hỗn mang (Nghi thức) chớp hồng: hiến tế thêm để triệu hồi sớm được. */
export function chaosGlow(state: Duel, side: Side): boolean {
  return once(state, `early:${side}`, () => {
    if (!canAct(state, side) || state.step !== "main" || !chaosEarlyReady(state, side)) return false;
    const foes = living(state, other(side)).map((mon) => mon.uid);
    const aims = foes.length ? foes : [null];
    return chaosOffers(state, side).some((offer) => SLOTS.some((slot) => aims.some((aim) => legal(state, (duel) => chaosEarly(duel, side, offer, slot, aim)))));
  });
}

/** Vùng hỗn mang hết đếm: Nhà ảo thuật hỗn mang xuống sân được. */
export function chaosSummonGlow(state: Duel, side: Side): boolean {
  return once(state, `chaos:${side}`, () => canAct(state, side) && state.step === "main" && SLOTS.some((slot) => legal(state, (duel) => chaosSummon(duel, side, slot))));
}

/** Vùng hỗn mang của Gaia chớp hồng: hiến tế quái 1 sao trên tay được. */
export function vowFeedGlow(state: Duel, side: Side): boolean {
  return once(state, `feed:${side}`, () => canAct(state, side) && vowFeedReady(state, side) && vowFeedPicks(state, side).some((index) => legal(state, (duel) => vowFeed(duel, index))));
}
