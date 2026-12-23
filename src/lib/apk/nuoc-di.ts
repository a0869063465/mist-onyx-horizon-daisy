/**
 * Danh sách nước đi hợp lệ của người chơi (bên 0). Không tự xét luật: cứ thử gọi đúng hàm của duel.ts, trận có đổi
 * thì nước đó hợp lệ. Cách chạy một nước dùng lại `runAct` của brain.ts.
 */
import * as D from "@/lib/duel";
import { runAct, type Act } from "@/lib/brain";
import { monsterCard, spellCard } from "@/lib/catalog";
import { fieldBindsFor } from "@/lib/field-chips";

export type Duel = D.Duel;
/** Việc riêng của người chơi mà `Act` của máy không có. */
export type Move = Act | ["ok"] | ["keep"] | ["pull"] | ["answer", string, ...unknown[]];

export const ME = 0;

const QUIET = new Set(["log", "live", "events", "stepNo", "fx", "tone", "glimpse", "seq"]);
/** Trận có đổi thật không (một dòng "không được" trong nhật ký không tính). */
export function changed(before: Duel, after: Duel): boolean {
  if (before === after) return false;
  const bare = (s: Duel) => JSON.stringify(s, (key, value) => (QUIET.has(key) ? undefined : value));
  return bare(before) !== bare(after);
}

/**
 * Câu trả lời cho câu hỏi giữa trận: ["answer", tên, ...đối số]. Sinh dư các lựa chọn có thể, hàm của duel.ts tự loại
 * cái không hợp lệ (bước thử trong `legalMoves`). Chọn NHIỀU lá một lần (bỏ lá dư, Úp mũ, gọi lại) mới có lựa chọn
 * đơn giản nhất; phiên C làm bảng chọn đầy đủ.
 */
const ANSWERS = {
  answerSword: D.answerSword, answerPrey: D.answerPrey, answerPlume: D.answerPlume, answerLegs: D.answerLegs, answerUpkeep: D.answerUpkeep,
  answerGemCap: D.answerGemCap, answerGemWarn: D.answerGemWarn, answerRhino: D.answerRhino, evolveBird: D.evolveBird, chooseClock: D.chooseClock,
  pickParley: D.pickParley, answerHex: D.answerHex, answerNightTutor: D.answerNightTutor, answerLink: D.answerLink, answerMage: D.answerMage,
  answerBorrow: D.answerBorrow, answerTrade: D.answerTrade, answerFog: D.answerFog, answerMagnet: D.answerMagnet, answerLurk: D.answerLurk,
  answerHaunt: D.answerHaunt, answerDragon: D.answerDragon, answerRescue: D.answerRescue, answerWile: D.answerWile, answerSangan: D.answerSangan,
  answerTrim: D.answerTrim, skipCounter: D.skipCounter, pickCounter: D.pickCounter, confirmSwap: D.confirmSwap, confirmHats: D.confirmHats,
  confirmRecall: D.confirmRecall,
} as unknown as Record<string, (s: Duel, ...args: unknown[]) => Duel>;

function answers(state: Duel): Move[] {
  const me = state.players[ME];
  const list: Move[] = [];
  const add = (fn: keyof typeof ANSWERS | string, ...args: unknown[]) => list.push(["answer", fn, ...args]);
  const each = (fn: string, picks: readonly unknown[]) => {
    for (const pick of [...picks, null]) add(fn, pick);
  };
  const yesNo = (fn: string) => {
    add(fn, true);
    add(fn, false);
  };
  const uids = state.players.flatMap((player) => player.field.flatMap((mon) => (mon ? [mon.uid] : [])));
  const tokens = [
    ...me.field.flatMap((mon) => (mon ? [`f:${mon.uid}`, mon.uid] : [])),
    ...me.reserve.flatMap((held, i) => [`r:${i}`, held.id]),
    ...me.hand.flatMap((id, i) => [`s:${i}`, id]),
  ];

  if (state.counterAsk) {
    add("skipCounter");
    add("pickCounter", "phys");
  }
  if (state.swordAsk) yesNo("answerSword");
  if (state.preyAsk) yesNo("answerPrey");
  if (state.plumeAsk) yesNo("answerPlume");
  if (state.upkeep) yesNo("answerUpkeep");
  if (state.gemCap === ME) yesNo("answerGemCap");
  if (state.gemWarn === ME) add("answerGemWarn");
  if (state.legs) for (const n of [0, 1]) add("answerLegs", n);
  if (state.rhinoAsk) add("answerRhino");
  if (state.birdAsk) for (const form of ["cong-chua-dieu-nhan", "nu-chua-dieu-nhan"]) add("evolveBird", form);
  if (state.clockAsk) for (const form of [D.CLOCK_FIERCE, D.CLOCK_FRAIL]) add("chooseClock", form);
  if (state.parley) for (const uid of [...uids, "face"]) add("pickParley", uid);
  if (state.hexAsk) each("answerHex", state.hexAsk.picks);
  if (state.tutorAsk) each("answerNightTutor", state.tutorAsk.picks);
  if (state.linkAsk) each("answerLink", state.linkAsk.picks);
  if (state.mageAsk) each("answerMage", state.mageAsk.picks);
  if (state.borrowAsk) each("answerBorrow", state.borrowAsk.picks);
  if (state.tradeAsk) for (const pick of [...tokens, null]) add("answerTrade", ME, pick);
  if (state.fogAsk) each("answerFog", state.fogAsk.picks);
  if (state.lurkAsk) each("answerLurk", [0, 1, 2, 3, 4, 5, 6, 7]);
  if (state.magnetAsk?.length) {
    for (const choice of D.magnetChoices(state)) for (const row of [null, "front", "back"]) add("answerMagnet", choice.code, row);
    add("answerMagnet", null, null);
  }
  if (state.hauntAsk?.[0]) each("answerHaunt", state.hauntAsk[0].picks);
  if (state.dragonAsk?.[0]) each("answerDragon", state.dragonAsk[0].picks);
  if (state.rescueAsk?.[0]) each("answerRescue", state.rescueAsk[0].picks);
  if (state.wileAsk?.[0]) each("answerWile", state.wileAsk[0].picks);
  if (state.sanganAsk) each("answerSangan", D.handPicks(me));
  if (state.trimAsk?.[0]) {
    add("answerTrim", D.aiTrimPick(state, ME));
    add("answerTrim", null);
  }
  if (state.swap?.locked) for (const token of D.swapRows(me)) add("confirmSwap", state.swap.locked, token);
  if (state.hatAsk) {
    const others = D.hatOthers(state, ME, state.hatAsk.locked);
    for (let n = 0; n <= others.length; n += 1) add("confirmHats", others.slice(0, n));
  }
  if (state.recall != null) {
    const size = me.spent?.length ?? 0;
    for (let i = 0; i < size; i += 1) add("confirmRecall", [i]);
    add("confirmRecall", []);
  }
  return list;
}

/** Ai là bên chủ con quái `uid`. */
export const ownerOf = (s: Duel, uid: string) => (s.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1);

export function apply(state: Duel, move: Move): Duel {
  switch (move[0]) {
    case "ok":
      if (state.fast) return D.releaseFast(state);
      if (state.reel) return D.settleReel(state);
      if (state.wheel) return D.settleWheel(state);
      return D.confirmStage(state);
    case "pull":
      return state.reel ? D.pullReel(state) : D.pullWheel(state);
    case "keep":
      return D.openerSwap(state, ME, { reserve: [], hand: [] });
    case "answer":
      return ANSWERS[move[1]]?.(state, ...move.slice(2)) ?? state;
    case "summon":
      return D.summon(state, move[1], move[2]);
    case "uncap":
      return D.uncapHat(state, ME, move[1], move[2]);
    case "field":
      return D.useMagnetField(state, ME, move[1]);
    case "chaos":
      return D.chaosSummon(state, ME, move[1]);
    case "early":
      return D.chaosEarly(state, ME, move[1], move[2], move[3]);
    default:
      return runAct(state, move);
  }
}

function candidates(state: Duel): Move[] {
  if (state.opener && !state.opener.done[ME]) return [["keep"]];
  if (state.fast) return state.fast.by === ME ? [["ok"]] : [];
  if (state.reel) return ownerOf(state, state.reel.uid) === ME ? [["pull"], ["ok"]] : [];
  if (state.wheel) return ownerOf(state, state.wheel.uid) === ME ? [["pull"], ["ok"]] : [];

  const me = state.players[ME];
  const list = answers(state);
  const own = me.field.filter((mon) => mon && mon.hp > 0) as D.FieldMon[];
  const foes = state.players[1].field.filter((mon) => mon && mon.hp > 0) as D.FieldMon[];
  const uids = [...own, ...foes].map((mon) => mon.uid);
  const spells = () => {
    me.hand.forEach((id, index) => {
      if (!spellCard(id)) return;
      for (const target of [null, ...uids]) list.push(["spell", index, target]);
    });
  };

  if (state.hold?.stage) {
    if (state.turn === ME) list.push(["ok"]);
    return list;
  }
  if (state.step === "respond") {
    if (state.hold?.priority !== ME) return list;
    list.push(["pass"], ["ward"], ["lash"]);
    for (const mon of own) {
      list.push(["block", mon.uid, false], ["block", mon.uid, true], ["guard", mon.uid], ["stand", mon.uid], ["wall", mon.uid]);
    }
    spells();
    return list;
  }
  if (state.step !== "main" || state.turn !== ME) return list;

  list.push(["end"], ["draw"]);
  me.reserve.forEach((held, index) => {
    const must = D.vowNeed(held.id, held.saved?.level ?? 1);
    me.field.forEach((unit, slot) => {
      if (!unit) list.push(["summon", index, slot as 0 | 1 | 2]);
    });
    const offers = D.vowOffers(state, ME, held.id);
    const free = me.field.findIndex((unit) => !unit);
    const slotFor = (set: string[]) => (free >= 0 ? free : me.field.findIndex((unit) => unit && set.includes(unit.uid))) as D.Slot;
    if (must > 0) {
      for (const set of D.offerSets(state, ME, offers, must)) {
        list.push(held.id === D.RA ? ["ra", index, slotFor(set), set.join(",")] : ["vow", index, slotFor(set) as 0 | 1 | 2, set.join(",")]);
      }
    } else if (D.vowCap(held.id, held.saved?.level ?? 1) > 0) {
      for (const uid of offers) list.push(["vow", index, slotFor([uid]) as 0 | 1 | 2, uid]);
    }
    for (const mon of own) list.push(["fuse", index, mon.uid, me.field.findIndex((unit) => unit?.uid === mon.uid) as 0 | 1 | 2]);
    for (const way of D.setFusionsFor(state, ME, index)) {
      const at = way.mats.flatMap((mat) => (mat.from === "field" ? [me.field.findIndex((unit) => unit?.uid === mat.uid)] : []));
      list.push(["fuseSet", index, way.result, (at.find((n) => n >= 0) ?? free) as D.Slot]);
    }
  });
  for (const mon of own) {
    for (const way of D.fieldFusionsFor(state, ME, mon.uid)) {
      list.push(["fuseField", way.uids.join(","), me.field.findIndex((unit) => unit?.uid === mon.uid) as D.Slot]);
    }
    list.push(["face", mon.uid], ["stance", mon.uid]);
    for (const foe of foes) list.push(["hit", mon.uid, foe.uid]);
    for (const { index, slots } of D.sanganSummons(state, mon.uid)) for (const slot of slots) list.push(["sangan", mon.uid, index, slot]);
    // Nút kỹ năng đúng như trên sân của bản web (field-chips).
    const card = monsterCard(mon.cardId);
    if (!card) continue;
    fieldBindsFor(card.id, {
      cardId: card.id,
      orb: me.orb,
      level: mon.level ?? 1,
      hp: mon.hp,
      stored: mon.stored ?? 0,
      skillText: card.skill ?? "",
      afford: (cost) => me.orb >= cost,
      aim: (index) => {
        for (const uid of uids) list.push(["skill", mon.uid, uid, index, false, null]);
      },
      cast: (index) => list.push(["skill", mon.uid, null, index, false, null]),
      declare: (index) => {
        for (const uid of [null, ...uids]) list.push(["declare", mon.uid, uid, index]);
      },
      spent: [...(mon.shed ?? []), ...(mon.mult ? ["mult"] : []), ...(mon.coatOn ? ["coat"] : [])],
      room: me.field.filter((unit) => !unit).length,
    }).forEach((chip) => chip.go());
  }
  spells();
  return list;
}

export function legalMoves(state: Duel): Move[] {
  if (state.winner !== null) return [];
  const seen = new Set<string>();
  return candidates(state).filter((move) => {
    const key = JSON.stringify(move);
    if (seen.has(key)) return false;
    seen.add(key);
    try {
      return changed(state, apply(state, move));
    } catch {
      return false;
    }
  });
}
