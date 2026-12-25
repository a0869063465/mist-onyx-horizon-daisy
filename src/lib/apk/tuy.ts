/**
 * Việc người chơi TỰ mở (bấm lá trên tay, bấm quái, bấm môi trường): danh sách `mo` và các bảng nối tiếp nhau, theo
 * đúng các hàm tương ứng của src/routes/play.tsx (handActions, runHandSpell, onUnit, askRow, các PickPanel).
 */
import { comboGuide } from "@/lib/combo-guide";
import * as D from "@/lib/duel";
import * as G from "@/lib/glow";
import { monsterCard, spellCard } from "@/lib/catalog";
import * as K from "@/lib/catalog";
import { askLabel, chipLabel } from "@/lib/card-edits";
import { askTagged } from "@/lib/card-tags";
import { bookSkill, skillCost } from "@/lib/skill-book";
import { skillBrief, spellBrief } from "@/lib/icon-briefs";
import { speedTone } from "@/lib/spell-kinds";
import { findFusion, findKnightFusion, thirdKnight } from "@/lib/fusion";
import { fieldBindsFor } from "@/lib/field-chips";
import * as P from "web:play";
import { changed, type Move } from "./nuoc-di.ts";
import {
  askHead, chiSan, confirm, DONG, fieldThe, FOE, handSpellThe, heldThe, hoi, ME, moi, monThe, pick, rowsAsk, spellHead, spellThe, tiep,
  type Bang, type Builder, type Duel, type Head, type Nut, type The, type Tra, type Viec,
} from "./khung.ts";
import { canPlay, isMine } from "./bang.ts";

type Slot = D.Slot;
type Row = "front" | "back";
const nhac = (text: string): Tra => ({ nhac: text });
/** Trận mới do bảng làm ra là kết quả của nước nào: `nuocDi` lấy lại để khớp đúng bảng của web (`spellMoves`, `skillMoves`). */
const madeBy = new WeakMap<Duel, Move>();
const by = (next: Duel, act: Move): Tra => {
  madeBy.set(next, act);
  return moi(next);
};
const useSkill = (s: Duel, uid: string, target: string | null, index: number, extra: string | null = null): Tra => by(D.useSkill(s, uid, target, index, true, extra), ["skill", uid, target, index, true, extra]);
const you = (s: Duel) => s.players[ME];
const foe = (s: Duel) => s.players[FOE];
const monOn = (s: Duel, uid: string) => [...you(s).field, ...foe(s).field].find((unit) => unit?.uid === uid) ?? null;
const fieldSlot = (s: Duel, uid: string) => you(s).field.findIndex((unit) => unit?.uid === uid);
const FIELD = () => Array.from({ length: D.FIELD_SLOTS }, (_, at) => at);

// ---------------------------------------------------------------- Lá quái trên tay

/** Có lá nào rời tay không. Không đếm số lá: Cổng dung hợp có thể rút ngay một lá quái bù vào. */
export const took = (s: Duel, next: Duel) => {
  const count = (duel: Duel, id: string) => you(duel).reserve.filter((held) => held.id === id).length;
  return you(s).reserve.some((held) => count(next, held.id) < count(s, held.id));
};
const rowSlot = (s: Duel, row: Row, play: (slot: Slot) => Duel): Slot | null => (P.ROW_SLOTS[row] as Slot[]).find((slot) => took(s, play(slot))) ?? null;
const summonAt = (s: Duel, index: number) => (slot: Slot) => (you(s).field[slot] ? s : D.summon(s, index, slot as 0));
const hideAt = (s: Duel, index: number) => (slot: Slot) => (you(s).field[slot] ? s : D.summonHidden(s, index, slot));
const vowAt = (s: Duel, index: number, picks: string[]) => (slot: Slot) => {
  const mon = you(s).field[slot];
  return mon && !picks.includes(mon.uid) ? s : D.summonVow(s, index, slot as 0, picks);
};

/** Cách lá được đặt xuống sau khi đã chọn (`stageLeft`). */
type Stage = { index: number; id: string; picks?: string[]; hide?: boolean; sangan?: string; form?: string | null };

function stageSan(s: Duel, stage: Stage, place: (slot: Slot) => Duel) {
  const hat = D.hatSlots(s, ME)[0];
  return { i: stage.index, o: { front: rowSlot(s, "front", place), back: rowSlot(s, "back", place), ...(hat === undefined ? {} : { mu: hat }) } };
}

function stageRows(s: Duel, stage: Stage): Bang | null {
  if (you(s).reserve[stage.index]?.id !== stage.id) return null;
  const place = stage.sangan
    ? (slot: Slot) => D.summonWithSangan(s, stage.sangan!, stage.index, slot)
    : stage.picks ? vowAt(s, stage.index, stage.picks) : stage.hide ? hideAt(s, stage.index) : summonAt(s, stage.index);
  const land = (slot: Slot): Tra => {
    if (stage.sangan) return moi(D.summonWithSangan(s, stage.sangan, stage.index, slot));
    const run = (state: Duel) => (stage.picks ? D.summonVow(state, stage.index, slot as 0, stage.picks) : stage.hide ? D.summonHidden(state, stage.index, slot) : D.summon(state, stage.index, slot as 0));
    return moi(stage.form && !stage.hide ? D.summonClock(s, stage.form as never, run) : run(s));
  };
  const go = (row: Row) => {
    const slot = rowSlot(s, row, place);
    return slot === null ? null : () => land(slot);
  };
  const front = go("front");
  const back = go("back");
  const more: Nut[] = [];
  const hat = D.hatSlots(s, ME)[0];
  if (hat !== undefined) more.push({ khoa: "mu", chu: "Vào mũ", go: () => moi(D.summonIntoHat(s, stage.index)) });
  const held = you(s).reserve[stage.index]!;
  return rowsAsk(askHead(monsterCard(stage.form ?? held.id)!.name, stage.form ?? held.id), front, back, () => DONG, more, [stage.form ? monThe(s, "lá", stage.form) : heldThe(s, "lá", held)], undefined, stageSan(s, stage, place));
}

/** Đồng hồ khó đoán: chọn dạng trước khi chọn hàng. */
function stageStart(s: Duel, stage: Stage): Tra {
  if (stage.id !== D.CLOCK) return tiep((now) => stageRows(now, stage));
  if (stage.hide) return tiep((now) => stageRows(now, { ...stage, form: D.CLOCK_FIERCE }));
  return tiep((now) =>
    pick({
      title: monsterCard(stage.id)?.name ?? "",
      seconds: null,
      cards: [D.CLOCK_FIERCE, D.CLOCK_FRAIL].map((form) => monThe(now, form, form)),
      san: stageSan(now, stage, summonAt(now, stage.index)),
      onCancel: () => DONG,
      onConfirm: (form) => tiep((next) => stageRows(next, { ...stage, form })),
    }),
  );
}

type FuseOpt = { uid: string; slot: Slot; resultId: string; set?: boolean; gia: number };
function fuseOpts(s: Duel, index: number): FuseOpt[] {
  const held = you(s).reserve[index]!;
  const own = you(s).field.filter((mon): mon is D.FieldMon => Boolean(mon && mon.hp > 0));
  const ids = own.map((mon) => mon.cardId);
  const opts: FuseOpt[] = [];
  for (const mon of own) {
    const recipe = findFusion(held.id, mon.cardId) ?? findKnightFusion(held.id, mon.cardId, ids);
    if (!recipe || opts.some((opt) => opt.resultId === recipe.result)) continue;
    const slot = fieldSlot(s, mon.uid) as Slot;
    const next = D.fuse(s, index, mon.uid, slot as 0);
    if (!took(s, next)) continue;
    opts.push({ uid: mon.uid, slot, resultId: recipe.result, gia: Math.max(0, you(s).orb - next.players[ME].orb) });
  }
  for (const way of D.setFusionsFor(s, ME, index)) {
    if (opts.some((opt) => opt.resultId === way.result)) continue;
    const order = [...way.mats.flatMap((mat) => (mat.from === "field" ? [fieldSlot(s, mat.uid)] : [])), ...FIELD()];
    const slot = order.find((at) => at >= 0 && took(s, D.fuseSet(s, index, way.result, at as Slot))) as Slot | undefined;
    if (slot === undefined) continue;
    const mat = way.mats.find((one) => one.from === "field") as { uid: string } | undefined;
    opts.push({ uid: mat?.uid ?? "", slot, resultId: way.result, set: true, gia: Math.max(0, you(s).orb - D.fuseSet(s, index, way.result, slot).players[ME].orb) });
  }
  return opts;
}

/** Sau cảnh dung hợp: chọn hàng cho lá mới (chị em Harpie thì một nút Triệu hồi). */
function fuseRows(s: Duel, resultId: string, at: (slot: Slot) => Duel, done: (next: Duel) => boolean, matUids: string[], lieu: string[]): Bang | null {
  const card = monsterCard(resultId)!;
  const dau = askHead(card.name, resultId);
  const la = [monThe(s, "lá", resultId)];
  if (resultId === D.SISTERS_CARD) {
    const spots = D.sisterSlots(s, ME, matUids);
    if (!spots) return null;
    return hoi({ dau, la, lieu, huy: () => DONG, nut: [{ khoa: "ok", chu: "Triệu hồi", chinh: true, go: () => moi(at(spots.front as Slot)) }] });
  }
  const go = (row: Row) => {
    const slot = (P.ROW_SLOTS[row] as Slot[]).find((one) => done(at(one)));
    return slot === undefined ? null : () => moi(at(slot));
  };
  return rowsAsk(dau, go("front"), go("back"), () => DONG, [], la, lieu);
}

function startFuse(index: number, opt: FuseOpt): Builder {
  return (s) => {
    const held = you(s).reserve[index];
    if (!held) return null;
    if (opt.set) {
      const way = D.setFusionsFor(s, ME, index).find((one) => one.result === opt.resultId);
      const mats = (way?.mats ?? []).flatMap((mat) => (mat.from === "field" ? [mat.uid] : []));
      const lieu = [`r:${index}`, ...(way?.mats ?? []).slice(1).map((mat) => (mat.from === "field" ? mat.uid : `r:${mat.index}`))];
      return fuseRows(s, opt.resultId, (slot) => D.fuseSet(s, index, opt.resultId, slot), (next) => took(s, next), mats, lieu);
    }
    const host = monOn(s, opt.uid);
    const third = host ? thirdKnight(held.id, host, you(s).field) : null;
    return fuseRows(s, opt.resultId, (slot) => D.fuse(s, index, opt.uid, slot as 0), (next) => took(s, next), [opt.uid], [`r:${index}`, opt.uid, ...(third ? [third.uid] : [])]);
  };
}

function fieldFuse(uids: string[], result: string): Builder {
  return (s) => fuseRows(s, result, (slot) => D.fuseField(s, uids, slot), (next) => D.playTook(s, next, ME), uids, uids);
}

/** Vật tế của Ra (triệu hồi / hồi sinh / mượn xác). */
export function raBoard(ask: { mode: "summon"; index: number } | { mode: "revive"; index: number; from: D.Side } | { mode: "borrow" }): Builder {
  return (s) => {
    const mine = you(s);
    if (ask.mode === "borrow" ? s.borrowAsk?.side !== ME : mine.hand[ask.index] === undefined && mine.reserve[ask.index] === undefined) return null;
    const borrowed = ask.mode === "borrow" ? s.borrowAsk?.hp ?? 0 : 0;
    const hpOf = (keys: string[]) => (ask.mode === "borrow" ? D.borrowPreviewHp(s, ME, borrowed, keys) : D.raPreviewHp(s, ME, keys));
    const summoning = ask.mode === "summon";
    const feeds = summoning ? D.vowOffers(s, ME, D.RA) : D.raFeeds(s, ME);
    const points = (token: string) => `${P.offerText(D.offerValue(s, ME, token))} điểm`;
    const done = (keys: string[]) => {
      if (ask.mode === "summon") {
        const first = mine.field.findIndex((unit) => unit && keys.includes(unit.uid));
        return first < 0 ? null : moi(D.summonRa(s, ask.index, first as Slot, keys));
      }
      if (ask.mode === "revive") return moi(D.castSpell(s, ask.index, null, false, D.reviveCode({ from: ask.from, cardId: D.RA, slot: null, feed: keys })));
      return moi(D.answerBorrow(s, D.RA, keys));
    };
    const sub = summoning ? `Chọn quái thú đồng minh để hiến tế, đủ ${D.RA_FEED} quái thú. Có thể thêm người chơi (còn 1 máu)` : "Chọn vật tế để máu của Ra lớn hơn 0. Có thể thêm người chơi (còn 1 máu)";
    return pick({
      title: ask.mode === "summon" ? "Triệu hồi Dực Thần Long Ra" : ask.mode === "revive" ? "Hồi sinh Dực Thần Long Ra" : "Mượn xác Dực Thần Long Ra",
      sub,
      need: summoning ? 2 : 1,
      max: 5,
      blocked: summoning ? (chosen, key) => !D.offerCanAdd(s, ME, chosen, key, D.RA_FEED) : undefined,
      cards: feeds.map((token): The => {
        if (token === D.FACE_FEED) {
          return { khoa: token, la: "", ten: "Người chơi", loai: "quai", mat: "nguoi-choi", chu: [`${mine.hp} → 1 máu`, ...(summoning ? [points(token)] : [])] };
        }
        return fieldThe(s, token, ME, token, { nhan: summoning ? points(token) : "Trên sân" });
      }),
      subOf: (keys) => `${summoning ? `Hiến tế ${P.offerText(D.offerTotal(s, ME, keys))} / ${D.RA_FEED}. ` : ""}Máu của Ra sau khi hiến: ${hpOf(keys)}`,
      valid: (keys) => (!summoning || D.offerFits(s, ME, keys, D.RA_FEED)) && hpOf(keys) > 0,
      onCancel: () => DONG,
      onConfirm: (key) => done([key]),
      onPicks: (keys) => done(keys),
    });
  };
}

/** Bảng hiến tế `.vow3d` khi triệu hồi. `slot` = kéo thả vào ô; `staged` = mở từ lá giữa sân. */
function vowBoard(index: number, slot: Slot | null, staged: boolean): Builder {
  return (s) => {
    const held = you(s).reserve[index];
    if (!held) return null;
    const cap = D.vowCap(held.id, held.saved?.level ?? 1);
    const need = D.vowNeed(held.id, held.saved?.level ?? 1);
    const total = need > 0 ? need : cap;
    const offers = D.vowOffers(s, ME, held.id);
    const first = (picks: string[]) => slot ?? rowSlot(s, "front", vowAt(s, index, picks)) ?? rowSlot(s, "back", vowAt(s, index, picks));
    const ready = (picks: string[]) => {
      const at = first(picks);
      return at !== null && took(s, D.summonVow(s, index, at as 0, picks));
    };
    const cards = you(s).field.flatMap((mon) => (mon && mon.hp > 0 && offers.includes(mon.uid) ? [fieldThe(s, mon.uid, ME, mon.uid, { nhan: `${P.offerText(D.offerValue(s, ME, mon.uid))} điểm` })] : []));
    const done = (picks: string[]): Tra => {
      const stage: Stage = { index, id: held.id, picks };
      if (staged) return stageStart(s, stage);
      if (slot !== null) return moi(D.summonVow(s, index, slot as 0, picks));
      return tiep((now) => stageRows(now, stage));
    };
    return pick({
      kieuPhu: "hien-te",
      title: need > 0 ? `Hãy chọn quái thú để **Hiến tế** và **Triệu hồi**.\nCần đủ **${need}** quái thú` : `Hãy chọn các quái thú mà bạn muốn **Hiến tế** để **Triệu hồi**.\nTối đa là **${cap}**`,
      seconds: null,
      cards,
      max: Math.max(1, cards.length),
      tong: (picks) => `${P.offerText(D.offerTotal(s, ME, picks))} / ${total}`,
      blocked: (chosen, key) => !D.offerCanAdd(s, ME, chosen, key, total),
      valid: ready,
      gia: (picks) => {
        const at = first(picks);
        return at === null ? 0 : Math.max(0, you(s).orb - D.summonVow(s, index, at as 0, picks).players[ME].orb);
      },
      nutOk: staged ? "Hiến tế" : "Triệu hồi",
      cancelLabel: "Không",
      onCancel: () => DONG,
      onConfirm: (key) => done([key]),
      onPicks: done,
    });
  };
}

function pactStart(s: Duel, index: number): Tra {
  if (!D.pactSpells(you(s)).length) return moi(D.signPact(s, index, null));
  return tiep((now) =>
    D.pactReady(now, ME, index) && D.pactSpells(you(now)).length
      ? pick({
          title: "Khế ước ác ma",
          sub: "Chọn 1 lá phép 1 mana từ bộ bài lên tay",
          cards: D.pactSpells(you(now)).map((key) => spellThe(now, key, key, { gem: "1" })),
          onCancel: () => DONG,
          onConfirm: (key) => moi(D.signPact(now, index, key)),
        })
      : null,
  );
}

type HandAct = { khoa: string; chu: string; go: () => Tra };
/** `handActions` của play.tsx: nút nào luật cho mới có. */
function handActions(s: Duel, index: number): HandAct[] {
  const held = you(s).reserve[index];
  if (!held || !monsterCard(held.id) || !canPlay(s)) return [];
  const list: HandAct[] = [];
  const any = (play: (slot: Slot) => Duel) => rowSlot(s, "front", play) !== null || rowSlot(s, "back", play) !== null;
  if (any(summonAt(s, index))) list.push({ khoa: "summon", chu: "Triệu hồi", go: () => stageStart(s, { index, id: held.id }) });
  if (any(hideAt(s, index))) list.push({ khoa: "hide", chu: "Ẩn", go: () => stageStart(s, { index, id: held.id, hide: true }) });
  if (held.id === D.RA && D.offerSets(s, ME, D.vowOffers(s, ME, D.RA), D.RA_FEED).length > 0) list.push({ khoa: "ra", chu: "Hiến tế triệu hồi", go: () => tiep(raBoard({ mode: "summon", index })) });
  const own = you(s).field.filter((mon): mon is D.FieldMon => Boolean(mon && mon.hp > 0));
  if (D.vowCap(held.id, held.saved?.level ?? 1) > 0 && own.length > 0) {
    const need = D.vowNeed(held.id, held.saved?.level ?? 1);
    const offers = D.vowOffers(s, ME, held.id);
    const sets = need > 0 ? D.offerSets(s, ME, offers, need) : offers.filter((uid) => D.offerCanAdd(s, ME, [], uid, D.vowCap(held.id, held.saved?.level ?? 1))).map((uid) => [uid]);
    if (sets.some((set) => rowSlot(s, "front", vowAt(s, index, set)) !== null || rowSlot(s, "back", vowAt(s, index, set)) !== null))
      list.push({ khoa: "vow", chu: "Hiến tế", go: () => tiep(vowBoard(index, null, true)) });
  }
  const opts = fuseOpts(s, index);
  if (opts.length > 0) {
    list.push({
      khoa: "fuse",
      chu: "Dung hợp",
      go: () =>
        tiep((now) =>
          pick({
            kieuPhu: "dung-hop",
            title: "Dung hợp",
            seconds: null,
            cards: fuseOpts(now, index).map((opt) => monThe(now, opt.resultId, opt.resultId, { gia: opt.gia })),
            onCancel: () => DONG,
            onConfirm: (result) => {
              const opt = fuseOpts(now, index).find((one) => one.resultId === result);
              return opt ? tiep(startFuse(index, opt)) : null;
            },
          }),
        ),
    });
  }
  if (D.gateLockable(s, ME, held.id)) list.push({ khoa: "lock", chu: D.gateLocked(you(s), held.id) ? "Mở khoá" : "Khoá", go: () => moi(D.toggleGateLock(s, ME, held.id)) });
  return list;
}

/** Bấm một lá quái trên tay: menu của lá giữa sân. */
function monsterMenu(index: number): Builder {
  return (s) => {
    const held = you(s).reserve[index];
    if (!held) return null;
    const nut: Nut[] = handActions(s, index).map((act) => ({ khoa: act.khoa, chu: act.chu, go: act.go }));
    if (canPlay(s) && held.id === "trieu-hoi-ac-ma" && D.pactReady(s, ME, index)) nut.push({ khoa: "pact", chu: "Ký khế ước", go: () => pactStart(s, index) });
    if (held.id === "the-than-cua-shien" && isMine(s) && D.canStandHand(s, ME)) nut.push({ khoa: "stand", chu: "Thế thân trên tay", go: () => moi(D.standIn(s, index)) });
    if (!nut.length) return null;
    return hoi({ dau: askHead(monsterCard(held.id)!.name, held.id), la: [heldThe(s, "lá", held)], doc: true, huy: () => DONG, nut });
  };
}

// ---------------------------------------------------------------- Lá phép trên tay

const payable = (s: Duel, index: number) => {
  const id = you(s).hand[index]!;
  const free = D.dragonFreeCard(you(s), id);
  return P.tollOk(free ? 0 : spellCard(id)?.gems ?? 0, !free && Boolean(you(s).tolls?.[index]), you(s).orb, you(s).flask);
};
// Như web (`glow.ts` `spellUse`): một phép thử luật cho cả việc sáng lá lẫn bấm dùng.
const slowUseOf = (s: Duel, index: number) => canPlay(s) && G.spellUse(s, ME, index);
const spellLive = (s: Duel, index: number) => {
  const id = you(s).hand[index];
  return Boolean(id && spellCard(id) && isMine(s) && G.spellUse(s, ME, index));
};

const cast = (s: Duel, index: number, target: string | null, extra: string | null = null): Tra => by(D.castSpell(s, index, target, false, extra), extra === null ? ["spell", index, target] : ["spell", index, target, extra]);
/** Bảng chỉ sống khi lá còn đúng chỗ. */
const holding = (index: number, id: string, build: (s: Duel) => Bang | null): Builder => (s) => (you(s).hand[index] === id ? build(s) : null);

/** Chọn mục tiêu trên sân cho một lá phép. */
function aim(s: Duel, id: string, chu: string, uids: string[], pickUid: (uid: string) => Tra | null, khong?: { khoa: string; chu: string; go: () => Tra }, huy: () => Tra = () => DONG, sang = false, daChon?: string[]): Bang {
  return chiSan({ chu, dau: spellHead(id), uids, pick: pickUid, khong, huy, sang, daChon });
}

/** `runHandSpell` + các hàm `startX` của play.tsx. */
function runSpell(s: Duel, index: number): Tra {
  const id = you(s).hand[index]!;
  const slow = slowUseOf(s, index);
  const main = s.step === "main" && s.turn === ME && !s.hold && !s.pending;
  const say = (ok: boolean, text: string, then: () => Tra): Tra => (ok ? then() : nhac(text));
  const open = (build: (s: Duel) => Bang | null) => tiep(holding(index, id, build));
  const direct = () => cast(s, index, null);
  const allUids = (side: D.Player) => side.field.flatMap((unit) => (unit ? [unit.uid] : []));
  const panel = (spec: (now: Duel) => Parameters<typeof pick>[0]) => open((now) => pick(spec(now)));
  const close = () => DONG;

  if (id === "ke-dao-mo") {
    if (!D.canTargetFoe(s)) return nhac("Lượt đầu không được nhắm đối thủ.");
    if (D.digChoices(s, ME).length === 0) return nhac("Đối thủ chưa có lá đã rời sân.");
    return panel((now) => ({
      title: "Kẻ đào mộ",
      sub: "Chọn quái hoặc phép đã rời sân",
      cards: D.digChoices(now, ME).map((row) => (row.kind === "monster" ? monThe(now, `${row.kind}|${row.id}`, row.id, { nhan: "Quái" }) : spellThe(now, `${row.kind}|${row.id}`, row.id, { nhan: "Phép" }))),
      onConfirm: (key) => moi(D.digGrave(now, index, key.split("|")[1]!)),
      onCancel: close,
      cancelLabel: "Đóng",
    }));
  }
  if (id === D.RITE_CARD) {
    const dead = D.riteDeadFor(s, ME);
    if (dead.length === 0) return nhac("Đòn cuối cùng chỉ dùng ngay lúc quái của bạn vừa bị quái địch hạ.");
    if (dead.length === 1) return cast(s, index, null, dead[0]!.uid);
    return panel((now) => ({
      title: "Đòn cuối cùng",
      sub: "Chọn quái vừa bị hạ để ra đòn cuối",
      cards: D.riteDeadFor(now, ME).map((row) => monThe(now, row.uid, row.mon.cardId)),
      onConfirm: (uid) => cast(now, index, null, uid),
      onCancel: close,
      cancelLabel: "Đóng",
    }));
  }
  if (id === D.TRAP_CARD) return cast(s, index, D.trapPicks(s, ME)[0] ?? null);
  if (id === "hoan-doi") return cast(s, index, P_aimedUid(s));
  if (id === D.DUO_CARD) return say(D.duoReady(s, ME), "Cần ít nhất 2 quái đồng minh và 1 quái địch.", () => duoStart(index));
  if (id === D.RUSH_CARD) return say(D.rushReady(s, ME), "Cần 1 quái đồng minh và 1 quái địch.", () => rushStart(index));
  if (D.isHoof(id)) {
    if (!D.hoofReady(s, ME)) return nhac("Hắc ám kỵ sĩ Gaia đang không tấn công được (đã hành động, bị choáng hoặc bị khoá).");
    return open((now) => {
      const targets = D.hoofTargets(now, ME);
      const face = targets.includes("face");
      return aim(now, id, face ? "Đối thủ hết quái thú, bấm Người chơi để Vó ngựa huỷ diệt tấn công." : "Chọn 1 quái thú đối thủ để Vó ngựa huỷ diệt tấn công.", targets.filter((one) => one !== "face"), (uid) => cast(now, index, uid), face ? { khoa: "face", chu: "Người chơi", go: () => cast(now, index, "face") } : undefined);
    });
  }
  if (id === D.SCENT_CARD) {
    if (D.scentPicks(s, ME).length === 0) return nhac("Mùi máu cần có quái thú đối thủ trên sân.");
    return open((now) => aim(now, id, "Chọn 1 quái thú đối thủ để dùng Mùi máu.", D.scentPicks(now, ME), (uid) => cast(now, index, uid)));
  }
  if (D.isWileCard(id) || D.isDragonCard(id) || [D.REVIVE_CARD, D.PRISM_CARD, D.MEMORY_CARD, D.PHOENIX_CARD, D.EYE_CARD, K.HEX_CARD, D.TRADE_CARD, D.SEAL_CARD, D.PURGE_CARD, D.DESPELL_CARD, D.UNFUSE_CARD, D.TWIN_CARD, D.VEIL_CARD, D.WITHER_CARD, D.ALTAR_CARD, K.MULTI_CARD, K.MULTI_WORN].includes(id))
    return wileSpell(s, index);
  if (P.isSpring(id)) return spring(s, index);
  if (slow && id === "sung-loi-pha") return open((now) => aim(now, id, "Chọn quái để gắn sừng.", you(now).field.flatMap((unit) => (unit && D.hornFit(unit.cardId) ? [unit.uid] : [])), (uid) => cast(now, index, uid)));
  if (slow && id === "phan-nguyen") {
    const cursed = you(s).field.filter((mon) => mon && D.harmShift(mon));
    if (cursed.length === 0) return nhac("Không có đồng minh đang mang trạng thái xấu.");
    const second = (from: string) => open((now) => aim(now, id, "Chọn 1 quái đối thủ để chuyển trạng thái xấu sang nó.", allUids(foe(now)), (uid) => cast(now, index, uid, from)));
    if (cursed.length === 1) return second(cursed[0]!.uid);
    return open((now) => aim(now, id, "Chọn 1 đồng minh đang mang trạng thái xấu để chuyển trạng thái đó sang quái đối thủ.", you(now).field.flatMap((mon) => (mon && D.harmShift(mon) ? [mon.uid] : [])), (uid) => second(uid)));
  }
  if (slow && P.SLOW_AIM.has(id)) {
    const text = id === D.MIND_CARD ? "Chọn 1 quái đối thủ để tẩy não." : id === D.STEAL_CARD ? "Chọn 1 quái đối thủ để đánh cắp linh hồn." : id === D.KNIFE_CARD ? "Chọn 1 quái đối thủ để dùng Ngàn lưỡi dao." : "Chọn 1 quái đối thủ để dùng phép lên nó.";
    return open((now) => {
      const uids = id === D.MIND_CARD ? D.mindPicks(now, ME, Boolean(you(now).tolls?.[index])) : id === D.STEAL_CARD ? D.stealPicks(now, ME) : allUids(foe(now)).filter((uid) => D.castSpell(now, index, uid) !== now);
      return aim(now, id, text, uids, (uid) => cast(now, index, uid));
    });
  }
  if (slow && id === D.CHANGE_CARD) {
    if (!D.changeReady(s, ME, index)) return nhac("Thay đổi trái tim cần 1 quái đồng minh và 1 kẻ địch từ 2 sao trở xuống.");
    return open((now) =>
      aim(now, id, "Chọn 1 quái thú đồng minh để đổi chủ.", D.changeAllies(now, ME), (from) =>
        open((next) => aim(next, id, "Chọn 1 kẻ địch từ 2 sao trở xuống để đổi chủ.", D.changeFoes(next, ME), (uid) => cast(next, index, uid, from))),
      ),
    );
  }
  if (slow || id === "la-chan-phan-don") return direct();
  if (id === "ngan-chan-phong-ngu") {
    if (D.shelterPicks(s).length === 0) return nhac("Chưa có quái nào lao ra chặn hoặc che.");
    return open((now) => aim(now, id, "", D.shelterPicks(now).filter((uid) => foe(now).field.some((unit) => unit?.uid === uid)), (uid) => cast(now, index, uid)));
  }
  if (id === D.ARROW_CARD) {
    const info = D.arrowAim(s, ME);
    if (!info) return nhac("Mũi tên phá phép chỉ dùng khi đối thủ dùng phép chọn 1 mục tiêu, nhắm vào bạn hoặc quái thú đồng minh của bạn.");
    const verb = info.cardId === "huy-diet" ? "huỷ diệt" : info.cardId === "soi-xich-dia-nguc" ? "xiềng" : info.cardId === "phan-nguyen" ? "chuyển trạng thái xấu sang" : info.cardId === D.TRAP_CARD ? "bẫy" : "bị đánh";
    return open((now) => aim(now, id, `Chọn 1 quái thú đối thủ để ${verb}.`, D.arrowPicks(now, ME), (uid) => cast(now, index, uid)));
  }
  if (id === D.SPIRIT_CARD) {
    if (!D.spiritReady(s, ME)) return nhac("Linh thể cần 1 quái đồng minh và 1 quái địch.");
    return open((now) =>
      aim(now, id, "Chọn 1 quái thú đồng minh để dùng linh hồn.", you(now).field.flatMap((unit) => (unit && unit.hp > 0 ? [unit.uid] : [])), (from) =>
        open((next) => aim(next, id, "Chọn 1 quái địch nhận 5 sát thương chuẩn.", allUids(foe(next)), (uid) => cast(next, index, uid, from))),
      ),
    );
  }
  if (id === D.HEX_ATK_CARD) {
    if (!D.hexAtkReady(s, ME)) return nhac("Hắc thuật công kích cần 1 Phù Thuỷ Áo Đen còn hành động được.");
    return open((now) =>
      aim(now, id, "Chọn 1 Phù Thuỷ Áo Đen để dùng quả cầu bóng tối.", D.hexAtkMages(now, ME), (from) =>
        open((next) => {
          const targets = D.hexAtkFoes(next, ME);
          return aim(next, id, "Chọn 1 quái địch để khắc ấn chú, hoặc bấm Người chơi, rồi dùng quả cầu bóng tối.", targets.filter((one) => one !== "face"), (uid) => cast(next, index, uid, from), targets.includes("face") ? { khoa: "face", chu: "Người chơi", go: () => cast(next, index, "face", from) } : undefined);
        }),
      ),
    );
  }
  if (id === D.PIPE_CARD) {
    if (!D.pipeAim(s, ME)) return nhac("Ống ma pháp chỉ dùng khi đối thủ dùng skill một mục tiêu, nhắm vào bạn hoặc quái thú đồng minh của bạn.");
    return open((now) => aim(now, id, "Chọn 1 quái thú đối thủ để skill đó đánh vào.", D.pipePicks(now, ME), (uid) => cast(now, index, uid)));
  }
  if (id === "hop-ma-thuat") {
    const allies = D.boxAllies(s, ME);
    if (allies.length === 0) return nhac("Chưa có đồng minh nào bị đòn đánh thường nhắm.");
    return open((now) => aim(now, id, "", D.boxFoes(now, ME), (uid) => cast(now, index, uid, allies[0]!)));
  }
  if (id === "qua-trung-thien-su") {
    const picks = D.eggAllies(s, ME);
    if (picks.length === 0) return nhac("Chưa có quái nào của bạn bị tấn công hoặc bị kỹ năng nhắm.");
    if (picks.length === 1) return cast(s, index, picks[0]!);
    return open((now) => aim(now, id, "Chọn 1 quái bị nhắm đến để trả đòn.", D.eggAllies(now, ME), (uid) => cast(now, index, uid)));
  }
  if (id === D.HAT_CARD) return say(D.hatReady(s, ME), "Mũ ảo thuật chỉ dùng khi đòn đánh thường hoặc skill đơn mục tiêu nhắm quái của bạn, và sân đủ chỗ cho 4 mũ.", direct);
  if (id === "phuc-kich") {
    if (!you(s).field.some((unit) => unit && P.ambushReady(unit))) return nhac("Không có đồng minh nào ra đòn được.");
    return open((now) => aim(now, id, "", you(now).field.flatMap((unit) => (unit && P.ambushReady(unit) ? [unit.uid] : [])), (uid) => cast(now, index, uid)));
  }
  const pending = s.pending as (D.Duel["pending"] & { caster?: string; attacker?: string }) | null;
  const caster = pending?.caster ?? pending?.attacker ?? null;
  const foeMon = foe(s).field.find((mon) => mon && mon.uid !== caster) ?? foe(s).field.find((mon) => mon) ?? null;
  const aimed = P_aimedUid(s);
  const aimedFoe = aimed && foe(s).field.some((mon) => mon?.uid === aimed) ? aimed : null;
  const aimedAlly = aimed && you(s).field.some((mon) => mon?.uid === aimed) ? aimed : null;
  return cast(s, index, id === "ngan-chan-phong-ngu" ? aimedFoe ?? foeMon?.uid ?? null : id === "co-may-thoi-gian" || id === "giap-co-khi" ? aimedAlly : null);
}

/** `aimedUid` của play.tsx. */
function P_aimedUid(s: Duel): string | null {
  const pending = s.pending;
  if (!pending) return null;
  if (pending.kind === "melee") return s.hold?.blocker ?? pending.defender;
  if (pending.kind === "gnaw") return pending.defender;
  if (pending.kind === "gnaw-skill" || pending.kind === "beam" || pending.kind === "spell") return pending.target;
  return null;
}

function spring(s: Duel, index: number): Tra {
  const id = you(s).hand[index]!;
  const picks = P.springPicks(s, ME, id);
  if (picks.length === 0) return nhac(P.isTome(id) ? "Chưa có quái thú đồng minh nào có kỹ năng gây sát thương." : "Chưa có quái thú đồng minh nào trên sân.");
  if (picks.length === 1) return cast(s, index, picks[0]!);
  // Có đồng minh trên tay chọn được: bảng gồm cả sân lẫn tay (`linkPick` của web).
  if (id === D.LINK_CARD && picks.some((pick) => pick.startsWith(D.HAND_PICK)))
    return tiep(holding(index, id, (now) => pick({
      onCancel: () => DONG,
      title: "Liên kết sức mạnh",
      sub: "Chọn 1 đồng minh trên sân hoặc trên tay",
      cards: D.linkAllies(now, ME).flatMap((key) => {
        const held = D.handPick(you(now), key);
        const mon = held ? null : monOn(now, key);
        return held ? [heldThe(now, key, held, { nhan: "Trên tay" })] : mon ? [monThe(now, key, mon.cardId, { nhan: "Trên sân", cap: mon.level ?? 1 })] : [];
      }),
      onConfirm: (key) => cast(now, index, key),
    })));
  const lines =
    id === D.DEAL_CARD ? ["Chọn 1 quái thú đồng minh để hy sinh.", "Và rút 2 lá bài."]
    : id === D.WAVE_CARD ? ["Chọn 1 Phù Thuỷ Áo Đen để kích hoạt.", "Và gây sát thương phép lên toàn bộ quái thú địch."]
    : id === D.LINK_CARD ? ["Chọn 1 quái thú đồng minh có nhóm liên kết.", "Và lấy 1 lá khác trong nhóm đó từ bộ bài lên tay."]
    : id === D.SOUL_CARD || id === D.HEART_CARD ? ["Chọn 1 quái thú đồng minh để hồi máu.", "Và chuyển sang trạng thái bất khả xâm phạm."]
    : P.isTome(id) ? ["Chọn 1 quái thú đồng minh để tăng sát thương phép cho kỹ năng gây sát thương kế tiếp."]
    : ["Chọn 1 quái thú đồng minh để hồi máu."];
  return tiep(holding(index, id, (now) => aim(now, id, lines.join("\n"), P.springPicks(now, ME, id), (uid) => cast(now, index, uid), undefined, undefined, true)));
}

/** `startWileSpell` của play.tsx. */
function wileSpell(s: Duel, index: number): Tra {
  const id = you(s).hand[index]!;
  const main = s.step === "main" && s.turn === ME && !s.hold && !s.pending;
  const direct = () => cast(s, index, null);
  const need = (ok: boolean, text: string, then: () => Tra = direct): Tra => (ok ? then() : nhac(text));
  const open = (build: (s: Duel) => Bang | null) => tiep(holding(index, id, build));
  const close = () => DONG;
  const panel = (spec: (now: Duel) => Parameters<typeof pick>[0]) => open((now) => pick({ onCancel: close, ...spec(now) }));

  if (id === D.REVIVE_CARD) {
    if (!D.reviveReady(s, ME)) return nhac(s.step === "respond" ? "Hồi sinh quái thú chỉ phản ứng khi quái địch đánh thường vào bạn hoặc quái của bạn." : "Hồi sinh quái thú cần quái trong mộ và ô trống.");
    return panel((now) => ({
      title: "Hồi sinh quái thú",
      sub: "Chọn 1 quái thú trong mộ",
      cards: D.reviveChoices(now, now.step === "respond").map((row) => monThe(now, `${row.from}|${row.cardId}`, row.cardId, { nhan: row.from === ME ? "Mộ của bạn" : "Mộ đối thủ" })),
      onConfirm: (key) => {
        const [from, cardId] = key.split("|");
        if (D.isGodId(cardId!)) return tiep(raBoard({ mode: "revive", index, from: Number(from) as D.Side }));
        return cast(now, index, null, D.reviveCode({ from: Number(from) as D.Side, cardId: cardId!, slot: null }));
      },
    }));
  }
  if (id === D.MEMORY_CARD) {
    if (!D.memoryReady(s, ME)) return nhac(main ? "Mộ của bạn chưa có quái thú nào." : "Gương ký ức là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
    return panel((now) => ({
      title: "Gương ký ức",
      sub: "Chọn 1 quái thú đã hy sinh để tạo bản sao lên tay",
      cards: D.memoryPicks(now, ME).map((key) => monThe(now, key, key, { nhan: D.memoryFee(key) > 0 ? `Tốn thêm ${D.memoryFee(key)} mana` : "Không tốn thêm" })),
      onConfirm: (key) => cast(now, index, key),
    }));
  }
  if (id === D.PHOENIX_CARD) return need(s.step === "main" && D.phoenixPick(you(s)) >= 0, s.step !== "main" ? "Dấu ấn phượng hoàng không dùng được trong giao tranh." : "Bộ bài không còn quái thú để rút.");
  if (id === D.ALTAR_CARD) {
    const why = D.altarBlock(s, ME);
    return need(!why, why ?? "");
  }
  if (id === D.VEIL_CARD) return need(D.veilReady(s, ME), s.step === "respond" ? "Màn che phù thuỷ chỉ phát động khi quái địch tấn công bạn, cần đủ sao và ô trống, và Phù Thuỷ Áo Đen phải ở trên tay hoặc trong xấp bài." : "Màn che phù thuỷ chỉ dùng ở lượt chính khi Phù Thuỷ Áo Đen đang ở mộ.");
  if (id === D.EYE_CARD) return need(D.eyeReady(s, ME), main ? "Đối thủ không còn lá úp nào để lật." : "Con mắt thấu sự thật là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
  if (id === D.TRADE_CARD) return need(D.tradeReady(s, ME), main ? "Cả hai bên phải còn lá trên tay mới dùng được Trao đổi." : "Trao đổi là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
  if (id === D.TWIN_CARD) return need(main, "Ma pháp nhân đôi là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
  if (id === D.SEAL_CARD) return need(D.sealReady(s, ME), main ? "Đối thủ không còn lá nào trên tay để xé." : "Kiếm phong ấn thẻ bài là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
  if (id === D.PURGE_CARD) return need(D.purgeReady(s, ME), main ? "Cả hai bên không có lá nào trên tay để xé." : "Hủy diệt tay bài là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
  if (id === D.DESPELL_CARD) {
    return need(D.despellReady(s, ME), main ? "Chưa có đồng minh dính bất lợi, tường thành hay môi trường của đối thủ để phá giải." : "Phá giải phép thuật là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.", () =>
      open((now) => aim(now, id, "", D.despellPicks(now, ME), (key) => cast(now, index, key))),
    );
  }
  if (id === D.UNFUSE_CARD) {
    if (!D.unfuseReady(s, ME)) return nhac("Chưa có quái thú dung hợp hay quái thú có buff từ bên ngoài để giải trừ.");
    const kills = D.unfuseKills(s, ME).length > 0;
    const strips = D.unfuseStrips(s, ME).length > 0;
    const targets = (mode: "kill" | "strip") =>
      open((now) => {
        const uids = D.unfusePicks(now, ME).filter((one) => one.startsWith(`${mode}:`)).map((one) => one.slice(mode.length + 1));
        return aim(now, id, mode === "kill" ? "Chọn 1 quái thú dung hợp để tiêu diệt." : "Chọn 1 quái thú để gỡ buff từ bên ngoài.", uids, (uid) => {
          if (mode === "strip") return cast(now, index, `strip:${uid}`);
          // Xem trước nguyên liệu trả về rồi mới dùng.
          return open((next) => {
            const mon = monOn(next, uid);
            if (!mon) return null;
            return hoi({
              dau: spellHead(id),
              la: D.unfuseMats(mon).map((mat, at) => monThe(next, `${mat}-${at}`, mat)),
              laNho: true,
              nut: [
                { khoa: "huy", chu: "Huỷ", go: close },
                { khoa: "ok", chu: "OK", chinh: true, go: () => cast(next, index, `kill:${uid}`) },
              ],
              huy: close,
            });
          });
        });
      });
    if (kills && strips) {
      return open((now) =>
        hoi({
          dau: spellHead(id),
          doc: true,
          toi: true,
          huy: close,
          nut: [
            { khoa: "kill", chu: "Tiêu diệt quái dung hợp", chinh: true, go: () => targets("kill") },
            { khoa: "strip", chu: "Gỡ buff bên ngoài", go: () => targets("strip") },
            { khoa: "huy", chu: "Huỷ", go: close },
          ],
        }),
      );
    }
    return targets(kills ? "kill" : "strip");
  }
  if (id === K.MULTI_CARD) {
    if (!main) return nhac("Ma thuật đa chiều Lần 1 là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
    return need(D.multiFirstReady(s, ME), "Bộ bài không còn lá phù thuỷ để rút.");
  }
  if (id === K.MULTI_WORN) {
    if (!D.multiSecondReady(s, ME)) return nhac(D.multiAim(s, ME) ? "Cần 1 quái thú khác trên tay hoặc trên sân để hiến tế." : "Ma thuật đa chiều Lần 2 chỉ dùng khi phù thuỷ đã rút bằng Lần 1 bị đối thủ nhắm đến trên sân.");
    return panel((now) => ({
      title: "Ma thuật đa chiều",
      sub: "Chọn 1 quái thú trên tay hoặc trên sân để hiến tế",
      cards: D.multiOfferings(now, ME, D.multiAim(now, ME)?.mage ?? null).map((key) =>
        key.startsWith("r:") ? monThe(now, key, you(now).reserve[Number(key.slice(2))]!.id, { nhan: "Trên tay" }) : monThe(now, key, monOn(now, key)!.cardId, { nhan: "Trên sân" }),
      ),
      onConfirm: (key) => cast(now, index, key),
    }));
  }
  if (id === K.HEX_CARD) return need(main && !s.hexAsk, "Hắc thuật ma trận là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
  if (id === D.WITHER_CARD) {
    if (!D.witherReady(s, ME)) return nhac(you(s).wither != null ? "Bào mòn sinh mệnh đã có trên sân." : D.witherPicks(s, ME, index).length === 0 ? "Cần bỏ 1 lá khác trên tay để kích hoạt." : "Bào mòn sinh mệnh cần ô thành trống, và chỉ dùng lúc bạn giữ quyền.");
    return panel((now) => ({
      title: "Bào mòn sinh mệnh",
      sub: "Chọn 1 lá trên tay để bỏ",
      cards: D.witherPicks(now, ME, index).map((key) => (key.startsWith("r:") ? heldThe(now, key, you(now).reserve[Number(key.slice(2))]!) : handSpellThe(now, ME, key, Number(key.slice(2))))),
      onConfirm: (key) => cast(now, index, key),
    }));
  }
  if (id === D.PRISM_CARD) {
    if (!D.prismPicks(s, ME).length) return nhac("Không có quái đồng minh sao chép được, bộ bài cũng không còn Harpie Lady.");
    return panel((now) => ({
      title: "Kính vạn hoa",
      sub: "Chọn quái để sao chép, hoặc rút Harpie Lady",
      cards: D.prismPicks(now, ME).map((key) => {
        const mon = key === D.PRISM_DRAW ? null : monOn(now, key);
        const held = D.handPick(you(now), key);
        const base = mon ? D.prismBase(mon) : held?.id ?? "my-dieu-nhan";
        const live = key === D.PRISM_DRAW || !base ? undefined : P.reserveLive({ id: base, hp: 1, fake: (mon ?? held)?.fake }, monsterCard(base)!);
        return monThe(now, key, base ?? "my-dieu-nhan", { nhan: key === D.PRISM_DRAW ? "Rút từ bộ bài" : held ? "Bản sao 1 máu (trên tay)" : "Bản sao 1 máu", ...(live ? { so: { atk: live.atk, def: live.def, mdef: live.mdef, hp: 1 } } : {}) });
      }),
      onConfirm: (key) => cast(now, index, key),
    }));
  }
  if (D.isDragonCard(id)) {
    if (!D.dragonReady(s, ME, id)) return nhac(id === D.DRAGON_CARDS.lion ? "Đối thủ không có quái ẩn." : "Cần Long thần hoàn trên sân, lúc mình giữ quyền.");
    if (id === D.DRAGON_TRANSFORM)
      return panel((now) => ({
        title: "Transform",
        sub: "Chọn 1 dạng biến đổi của Long thần hoàn, lá tạo ra tốn 0 mana",
        cards: D.dragonAllForms().map((key) => spellThe(now, key, key, { gem: "0" })),
        onConfirm: (form) => cast(now, index, D.transformCode(D.dragonTargets(now, ME)[0]!, form)),
      }));
    return cast(s, index, D.dragonTargets(s, ME)[0] ?? null);
  }
  if (!D.isWileCard(id)) return nhac("");
  const kind = P.wileOf(id);
  const who = D.isHarpieWile(id) ? "Harpie Lady" : "quái thú đồng minh";
  if (!D.wileReady(s, ME, id))
    return nhac(kind === "armor" ? `${spellCard(id)?.name ?? "Giáp và Vuốt"} chỉ dùng khi ${who} chưa hành động bị đòn đánh thường nhắm vào.` : kind === "lash" ? `${spellCard(id)?.name ?? "Roi điện"} chỉ dùng khi ${who} chưa hành động bị kỹ năng của 1 quái thú nhắm tới.` : `Cần 1 ${who} chưa hành động trên sân.`);
  if (kind === "armor" || kind === "lash") return direct();
  const birds = D.wileUsers(s, ME, id);
  if (kind === "gust") {
    if (birds.length === 1) return cast(s, index, null, birds[0]!);
    return open((now) => aim(now, id, "", D.wileUsers(now, ME, id), (uid) => cast(now, index, null, uid)));
  }
  return open((now) =>
    aim(now, id, "", foe(now).field.flatMap((unit) => (unit ? [unit.uid] : [])), (foeUid) =>
      open((next) =>
        aim(next, id, "", you(next).field.flatMap((unit) => (unit ? [unit.uid] : [])), (ally) => {
          const go = (state: Duel, bird: string) => cast(state, index, foeUid, D.charmCode(bird, ally));
          const users = D.wileUsers(next, ME, id);
          if (users.length === 1) return go(next, users[0]!);
          return open((last) => aim(last, id, `Chọn ${who} phát động phép.`, D.wileUsers(last, ME, id), (bird) => go(last, bird)));
        }),
      ),
    ),
  );
}

/** Hành động quái đồng minh bấm được cho Song sát / Tấn công thần tốc (`duoActs`). */
function duoActs(s: Duel, uid: string, before: D.DuoPick[], foeUid: string | null, spellIndex: number): Viec[] {
  const mon = you(s).field.find((unit) => unit?.uid === uid);
  const card = mon ? monsterCard(mon.cardId) : undefined;
  if (!mon || !card) return [];
  const seen = new Set<string>();
  return D.duoSkills(s, ME, spellIndex, uid, before, foeUid)
    .filter((act) => {
      const key = act === "atk" ? "atk" : D.castName(card.id, act);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((act) => {
      if (act === "atk") return { khoa: "atk", chu: "Tấn công", icon: "sword-clash", kind: "attack" };
      const label = D.castName(card.id, act);
      const hit = bookSkill(card.id, label, card.skill ?? "");
      return { khoa: String(act), chu: label, icon: hit?.icon ?? "sparkles", kind: hit && hit.kind !== "passive" && hit.kind !== "note" ? hit.kind : "active" };
    });
}
const actOf = (key: string): D.DuoPick["act"] => (key === "atk" ? "atk" : Number(key));

function rushStart(index: number): Tra {
  const id = D.RUSH_CARD;
  // Hành động của đồng minh `uid` (nút `UnitActs` trên đầu nó), rồi chọn quái địch.
  const acts = (now: Duel, uid: string): Nut[] =>
    duoActs(now, uid, [], null, index).map((act) => ({
      khoa: act.khoa,
      chu: act.chu,
      icon: act.icon,
      kind: act.kind,
      go: () => {
        const picks: D.DuoPick[] = [{ uid, act: actOf(act.khoa) }];
        return tiep(holding(index, id, (last) => aim(last, id, "Chọn 1 quái địch để nhận đòn.", D.duoFoes(last, ME, index, picks), (foeUid) => cast(last, index, foeUid, D.duoCode(picks)), undefined, undefined, false, [uid])));
      },
    }));
  return tiep(
    holding(index, id, (now) =>
      chiSan({
        chu: "Chọn 1 quái đồng minh và hành động của nó.",
        dau: spellHead(id),
        uids: D.duoAllies(now, ME).filter((uid) => duoActs(now, uid, [], null, index).length > 0),
        nut: (uid) => acts(now, uid),
        pick: (uid) => tiep(holding(index, id, (next) => hoi({ dau: spellHead(id), doc: true, huy: () => rushStart(index), nut: acts(next, uid) }))),
        huy: () => DONG,
      }),
    ),
  );
}

function duoStart(index: number): Tra {
  const id = D.DUO_CARD;
  return tiep(
    holding(index, id, (now) =>
      aim(now, id, "Chọn 1 quái địch để nhận đòn.", D.duoTargets(now, ME), (foeUid) =>
        tiep(
          holding(index, id, (next) => {
            const foeMon = foe(next).field.find((unit) => unit?.uid === foeUid);
            if (!foeMon) return null;
            const hidden = Boolean(foeMon.capped) || D.lurking(foeMon);
            const name = foeMon.capped ? "Mũ" : hidden ? "quái thú ẩn mình" : monsterCard(foeMon.cardId)?.name ?? "";
            const guide = "Chọn 2 quái thú đồng minh và hành động của chúng";
            const toPicks = (keys: string[], acts: Record<string, string>): D.DuoPick[] => keys.map((uid) => ({ uid, act: actOf(acts[uid]!) }));
            return pick({
              title: spellCard(id)!.name,
              sub: guide,
              need: 2,
              cards: D.duoAllies(next, ME).filter((uid) => D.duoSkills(next, ME, index, uid, [], foeUid).length > 0).map((uid) => fieldThe(next, uid, ME, uid, { so: undefined })),
              acts: (uid, keys, acts) => duoActs(next, uid, toPicks(keys.filter((key) => key !== uid), acts), foeUid, index),
              subOf: (keys, acts) => {
                if (keys.length < 2) return guide;
                const hit = D.duoPreview(next, ME, index, toPicks(keys, acts), foeUid);
                if (!hit) return guide;
                return `{act|Gây ${hit.dealt} sát thương} lên {foe|${name}}${hidden ? "" : ` (${Math.min(hit.dealt, hit.hp)}/${hit.hp})`}`;
              },
              onConfirm: () => null,
              onPicks: (keys, acts) => cast(next, index, foeUid, D.duoCode(toPicks(keys, acts))),
              onCancel: () => duoStart(index),
            });
          }),
        ),
      ),
    ),
  );
}

/** Bấm "Dùng phép": bảng Huỷ / OK (`askSpell`) rồi mới chạy. */
function spellAsk(index: number): Builder {
  return (s) => {
    const id = you(s).hand[index];
    const card = id ? spellCard(id) : undefined;
    if (!id || !card || !spellLive(s, index)) return null;
    const lines = spellBrief(s, id, ME).split("\n").slice(1).filter(Boolean);
    const free = D.dragonFreeCard(you(s), id);
    const cost = card.gems + (!free && you(s).tolls?.[index] ? 1 : 0);
    if (cost > 0) lines.unshift(`Tiêu hao ${cost} mana`);
    return confirm({ ten: card.name, mau: speedTone(id), anh: id, ai: "Phép" }, lines.length ? lines : [card.effect], () => runSpell(s, index), undefined, !lines.length);
  };
}

// ---------------------------------------------------------------- Quái trên sân

/** Mục tiêu của đòn đánh đang ngắm (kể cả Sấm lôi phá). */
function strike(uid: string): Builder {
  return (s) => {
    const mon = you(s).field.find((unit) => unit?.uid === uid);
    if (!mon) return null;
    const uids = foe(s).field.flatMap((unit) => (unit && D.attackMonster(s, uid, unit.uid) !== s ? [unit.uid] : []));
    const face = D.attackFace(s, uid) !== s;
    return chiSan({
      chu: "",
      dau: { ten: "Tấn công", mau: "#ff7a5c", anh: mon.cardId, ai: monsterCard(mon.cardId)?.name },
      uids,
      ...(face ? { khong: { khoa: "face", chu: "Người chơi", go: () => moi(D.attackFace(s, uid)) } } : {}),
      pick: (foeUid) => (mon.hornNew ? tiep(horn(uid, foeUid, null)) : moi(D.attackMonster(s, uid, foeUid))),
      huy: () => DONG,
    });
  };
}

function horn(uid: string, foeUid: string, mode: "splash" | "plus" | null): Builder {
  return (s) => {
    const mon = you(s).field.find((unit) => unit?.uid === uid);
    if (!mon) return null;
    return hoi({
      dau: askHead("Sấm lôi phá", mon.cardId),
      doc: true,
      huy: () => DONG,
      nut: [
        { khoa: "splash", chu: "Lan", dangChon: mode === "splash", go: () => tiep(horn(uid, foeUid, "splash")) },
        { khoa: "plus", chu: "+3", dangChon: mode === "plus", go: () => tiep(horn(uid, foeUid, "plus")) },
        { khoa: "ok", chu: "OK", chinh: true, tat: !mode, go: () => (you(s).orb < 1 ? nhac("Cần 1 mana.") : moi(D.attackMonster(D.armHorn(s, uid, mode!), uid, foeUid))) },
      ],
    });
  };
}

/** Skill nhắm mục tiêu (`onUnit` phần `aim.kind === "skill"`). */
function skillAim(uid: string, index: number, text = ""): Builder {
  return (s) => {
    const caster = you(s).field.find((unit) => unit?.uid === uid);
    const card = caster ? monsterCard(caster.cardId) : undefined;
    if (!caster || !card) return null;
    const dau: Head = { ten: D.castName(card.id, index), mau: P.SKILL_GLOW.active, anh: card.id, ai: card.name };
    const huy = () => DONG;
    const foes = foe(s).field.flatMap((unit) => (unit ? [unit.uid] : []));
    const allies = you(s).field.flatMap((unit) => (unit ? [unit.uid] : []));
    if (card.id === "phu-thuy-thoi-gian") {
      const ok = (target: string) => {
        const choice = D.chronoChoice(s, uid, target);
        return Boolean(choice) && !D.chronoHighAlly(s, uid, target) && !(foes.includes(target) && P.chronoImmortal(monOn(s, target)!));
      };
      return chiSan({ chu: "", dau, uids: [...allies, ...foes].filter((one) => one !== uid && ok(one)), pick: (target) => chrono(s, uid, target), huy });
    }
    if (card.id === D.CATAPULT && index === 0) return shellTarget(s, uid, index, dau);
    if (P.twoStep(card.id, index)) {
      return chiSan({
        chu: "",
        dau,
        uids: foes,
        huy,
        pick: (target) =>
          tiep((now) =>
            chiSan({
              chu: "Chọn 1 quái đồng minh để quái địch vừa chọn tấn công vào.",
              dau,
              uids: you(now).field.flatMap((unit) => (unit && unit.uid !== uid && D.useSkill(now, uid, unit.uid, index, true, target) !== now ? [unit.uid] : [])),
              pick: (ally) => useSkill(now, uid, ally, index, target),
              huy,
            }),
          ),
      });
    }
    if (P.allySkill(card.id)) {
      const selfOk = card.id === "thien-than-be-nho";
      const dockOk = (target: string) => {
        if (index !== 1) return true;
        if (card.id === "chien-binh-nam-cham-beta") return D.magnetKickTargets(s, ME, uid).includes(target);
        return card.id !== "robot-mini" || D.dockTargets(s, uid).includes(target);
      };
      return chiSan({
        chu: card.id === "robot-mini" && index === 1 ? "Chọn Long thần, để lắp ghép" : "",
        dau,
        uids: allies.filter((one) => (selfOk || one !== uid) && dockOk(one) && D.useSkill(s, uid, one, index, true) !== s),
        pick: (target) => useSkill(s, uid, target, index),
        huy,
      });
    }
    const run = (target: string | null) => (P.shotSkill(card.id) ? D.declareSkill(s, uid, target, index) : D.useSkill(s, uid, target, index, true));
    const done = (target: string | null) => by(run(target), P.shotSkill(card.id) ? ["declare", uid, target, index] : ["skill", uid, target, index, true, null]);
    const wind = card.id === D.WIND && index === 0 && foe(s).mirror > 0;
    return chiSan({
      chu: text,
      dau,
      uids: [...foes.filter((one) => run(one) !== s), ...(wind ? ["wall"] : [])],
      ...(P.faceSkill(card.id, index) && run(null) !== s ? { khong: { khoa: "face", chu: "Người chơi", go: () => done(null) } } : {}),
      pick: (target) => (target === "wall" ? useSkill(s, uid, null, index, "wall") : done(target)),
      huy,
    });
  };
}

/** Pháo kích: chọn mục tiêu rồi chọn đạn pháo (bảng "Pháo kích"). */
function shellTarget(s: Duel, uid: string, index: number, dau: Head): Bang {
  const huy = () => DONG;
  const ammos = you(s).field.filter((unit): unit is D.FieldMon => Boolean(unit && unit.hp > 0 && unit.uid !== uid && !unit.copy));
  const shoot = (also: string, key: string) => D.useSkill(s, uid, also === "face" || D.wallByShot(also) ? null : also, index, true, D.wallByShot(also) ? `${key}|${also}` : key);
  const can = (also: string) => ammos.some((ammo) => shoot(also, ammo.uid) !== s);
  const panel = (also: string): Builder => (now) => {
    const shooter = monOn(now, uid);
    const foeField = foe(now).field;
    const wallHit = D.wallByShot(also);
    const target = also === "face" || wallHit ? null : foeField.find((unit) => unit?.uid === also) ?? null;
    const name = also === "face" ? "người chơi" : wallHit ? wallHit.label : target ? monsterCard(target.cardId)?.name ?? "" : "";
    const guide = "Chọn 1 quái thú của bạn làm đạn pháo";
    return pick({
      title: "Pháo kích",
      sub: guide,
      cards: ammos.map((unit) => fieldThe(now, unit.uid, ME, unit.uid, { so: undefined })),
      subOf: (keys) => {
        const ammo = ammos.find((unit) => unit.uid === keys[keys.length - 1]);
        if (!ammo) return guide;
        if (wallHit) return `Phá huỷ ${name}`;
        const hp = Math.max(0, target ? target.hp : foe(now).hp);
        const n = target ? D.truLanded(target, D.catapultDamage(ammo), foeField, shooter!) : D.catapultDamage(ammo);
        return `{act|Gây ${n} sát thương} lên {foe|${name}} (${Math.min(n, hp)}/${hp})`;
      },
      onConfirm: (key) => useSkill(now, uid, also === "face" || wallHit ? null : also, index, wallHit ? `${key}|${also}` : key),
      onCancel: () => tiep(skillAim(uid, index)),
    });
  };
  const walls = D.wallsUp(foe(s)).flatMap((wall) => (wall.shot && can(wall.shot) ? [wall.shot] : []));
  return chiSan({
    chu: "",
    dau,
    uids: [...foe(s).field.flatMap((unit) => (unit && can(unit.uid) ? [unit.uid] : [])), ...walls],
    ...(can("face") ? { khong: { khoa: "face", chu: "Người chơi", go: () => tiep(panel("face")) } } : {}),
    pick: (also) => tiep(panel(also)),
    huy,
  });
}

/** `pickChrono`. */
function chrono(s: Duel, caster: string, target: string): Tra {
  const ally = you(s).field.find((unit) => unit?.uid === target);
  const enemy = foe(s).field.find((unit) => unit?.uid === target);
  const boost = (now: Duel) => useSkill(now, caster, target, 1);
  const board = (age: boolean, pass: boolean): Builder => (now) => {
    const mon = you(now).field.find((unit) => unit?.uid === caster);
    const nut: Nut[] = [
      {
        khoa: "boost",
        chu: "Cường hoá",
        icon: "anticlockwise-rotation",
        kind: "passive",
        go: () =>
          D.chronoHighAlly(now, caster, target)
            ? tiep((next) => confirmOk(askHead("Cường hoá", mon?.cardId), askTagged("Hiệu ứng cường hoá không có tác dụng lên đồng minh thông thường cấp cao, bạn vẫn thi triển chứ."), () => boost(next)))
            : boost(now),
      },
    ];
    if (age) nut.push({ khoa: "age", chu: "Lão hoá", icon: "hourglass", kind: "active", go: () => useSkill(now, caster, target, 0) });
    if (pass) nut.push({ khoa: "khong", chu: "Không", go: () => DONG });
    return hoi({ dau: askHead("Phù thuỷ thời gian", mon?.cardId), than: [askLabel("phu-thuy-thoi-gian", "boost")], doc: true, nut, huy: () => DONG });
  };
  if (ally) {
    if (P.chronoImmortal(ally) || P.chronoSpecial(ally)) return tiep(board(false, true));
    return useSkill(s, caster, target, 0);
  }
  if (!enemy || P.chronoImmortal(enemy)) return nhac("Không chọn được mục tiêu này");
  return tiep(board(!P.chronoSpecial(enemy), P.chronoSpecial(enemy)));
}

/** Bảng OK / Không hai nút ngang của AskBoard (đã đảo thứ tự). */
function confirmOk(dau: Head, line: string, ok: () => Tra): Bang {
  return hoi({ dau, than: [line], huy: () => DONG, nut: [{ khoa: "khong", chu: "Không", go: () => DONG }, { khoa: "ok", chu: "OK", chinh: true, go: ok }] });
}

type Sink = { out: Tra | null };
/** Gọi `unitRows` nguyên văn của web, mỗi tay cầm ghi lại việc nút đó làm. */
function rowsOf(s: Duel, uid: string, riposte: boolean, sink: Sink) {
  const set = (tra: Tra) => {
    sink.out = tra;
  };
  return P.unitRows({
    duel: s,
    uid,
    viewer: ME,
    attackable: riposte || canPlay(s),
    riposte,
    blessOn: false,
    onBless: () => undefined,
    onChronoFlow: (id: string) => set(D.canTargetFoe(s) ? useSkill(s, id, null, 2) : nhac("Lượt đầu không được nhắm đối thủ.")),
    onLure: (id: string) => set(tiep(lure(id))),
    onBlock: blockFit(s, uid) ? () => set(offerBlock(s, uid)) : undefined,
    onRebirth: (id: string) => set(tiep(rebirth(id))),
    onSangan: (id: string) => set(tiep(sanganPick(id))),
    onChaos: (id: string) => set(tiep(chaosRite(id))),
    onGod: (id: string, index: number) => set(tiep(monOn(s, id)?.cardId === D.VALK ? valk(id, {}) : god(id, index))),
    onUncap: (id: string) => set(monOn(s, id)?.cardId === "mu" ? moi(D.uncapHat(s, ME, id, "front")) : tiep(hatOut(id))),
    onFieldFuse: (uids: string[], result: string) => set(tiep(fieldFuse(uids, result))),
    setAim: (next: any) => {
      if (!next) return;
      if (next.kind === "attack") set(tiep(strike(next.uid)));
      else if (next.kind === "skill") set(tiep(skillAim(next.uid, next.index)));
      else if (next.kind === "tide") set(tiep(tide(next.uid)));
      else if (next.kind === "spirit") set(tiep(spirit(next.uid)));
    },
    apply: (next: Duel) => set(moi(next)),
  } as never);
}

/** Bấm một nút: bảng Huỷ / OK (`askRow`), Khoá 1 (`withLock`), rồi việc của nút. */
function press(s: Duel, uid: string, key: string, riposte: boolean): Tra | null {
  const run = (state: Duel): Tra | null => {
    const sink: Sink = { out: null };
    rowsOf(state, uid, riposte, sink)?.rows.find((row) => row.key === key)?.go();
    return sink.out;
  };
  const locked = (): Tra | null => {
    if (D.blockLockChoices(s, uid).length === 0) return run(s);
    const mon = monOn(s, uid)!;
    const card = monsterCard(mon.cardId);
    const head: Head = { ten: "Khoá 1", mau: "#3cff4a", ai: card?.name };
    return tiep(() =>
      confirm(head, ["Chọn 1 quái địch để khoá hành động"], () =>
        tiep((now) =>
          chiSan({
            chu: "Khoá 1: chọn 1 quái địch để khoá hành động.",
            dau: head,
            uids: D.blockLockChoices(now, uid),
            pick: (foeUid) => run({ ...now, blockLockAim: { by: uid, uid: foeUid } }),
            huy: () => DONG,
          }),
        ),
      ),
    );
  };
  if (key === "skip-counter") return run(s);
  const mon = monOn(s, uid);
  const row = rowsOf(s, uid, riposte, { out: null })?.rows.find((one) => one.key === key);
  if (!mon || !row) return null;
  const card = monsterCard(mon.cardId);
  if (key === "attack") {
    const terms = P.attackTerms(mon);
    if (!terms) return locked();
    return tiep(() => confirm({ ten: row.label, mau: "#ff7a5c", icon: row.icon, kind: "attack", anh: P.formOf(mon), ai: card?.name ?? "" }, [terms], locked));
  }
  const hit = bookSkill(mon.cardId, row.label, card?.skill ?? "");
  const name = hit?.name ?? row.label;
  const lines = skillBrief({ duel: s, cardId: P.formOf(mon), name, mon, target: null, ask: true }).split("\n").slice(1).filter(Boolean);
  if (lines.length === 0 && !hit?.text) return locked();
  const cost = skillCost(hit?.text ?? "");
  if (cost && !lines.some((line) => /tiêu hao/i.test(line))) lines.unshift(`Tiêu hao ${cost} mana`);
  const kind = P.glowKind(hit ?? { kind: row.kind });
  return tiep(() => confirm({ ten: name, mau: (P.SKILL_GLOW as Record<string, string>)[kind] ?? P.SKILL_GLOW.active, icon: row.icon, kind, anh: P.formOf(mon), ai: card?.name ?? "" }, lines.length ? lines : [hit!.text], locked, undefined, !lines.length));
}

/** Bấm quái mình có mở được danh sách nút không (điều kiện trong `onUnit`). */
function menuOpens(s: Duel, mon: D.FieldMon): boolean {
  const playing = canPlay(s);
  const live = G.unitLive(s, ME, mon.uid);
  if (live.has("armor") || live.has("lash") || (playing && live.has("uncap"))) return true;
  if (G.alertGlow(s, ME, mon.uid) || blockFit(s, mon.uid) || live.has("cover")) return true;
  return playing && Boolean(rowsOf(s, mon.uid, false, { out: null })?.rows.length);
}

export function buttonNuts(s: Duel, uid: string, riposte = false): Nut[] {
  const mon = you(s).field.find((unit) => unit?.uid === uid);
  if (!mon || (!riposte && !menuOpens(s, mon))) return [];
  return (rowsOf(s, uid, riposte, { out: null })?.rows ?? []).map((row) => ({ khoa: row.key, chu: row.label, icon: row.icon, kind: row.kind, go: () => press(s, uid, row.key, riposte) }));
}

function monsterButtons(uid: string): Builder {
  return (s) => {
    const mon = you(s).field.find((unit) => unit?.uid === uid);
    const nut = mon ? buttonNuts(s, uid) : [];
    return mon && nut.length ? hoi({ dau: askHead(D.fieldName(mon), mon.cardId), doc: true, huy: () => DONG, nut }) : null;
  };
}

// Nước đi lấy từ bảng ------------------------------------------------

/** Mọi lựa chọn bấm một cái của bảng (bảng chọn lá thì bỏ qua: phải mở bảng). */
const taps = (bang: Bang): string[] =>
  bang.view.kieu === "chi-san" ? [...bang.view.uids, ...(bang.view.khong ? [bang.view.khong.khoa] : [])]
  : bang.view.kieu === "hoi" ? bang.view.nut.filter((nut: Nut) => !nut.tat).map((nut: Nut) => nut.khoa)
  : [];
/** Đi tiếp từ `tra` có tới được một trận đổi không. Bảng chọn nhiều lá thì chỉ cần đủ lá; quá `left` lần thử thì coi là có. */
function leads(s: Duel, tra: Tra | null | undefined, budget: { left: number }): boolean {
  if (!tra) return false;
  if ("moi" in tra) return changed(s, tra.moi);
  if (!("tiep" in tra)) return false;
  const bang = tra.tiep(s);
  if (!bang) return false;
  const many = bang.view.kieu === "chon" && (bang.view.can ?? 1) > 1;
  if (many) return bang.view.the.length >= bang.view.can;
  const keys = bang.view.kieu === "chon" ? bang.view.the.filter((card: The) => !card.khoaBam).map((card: The) => card.khoa) : taps(bang);
  return keys.some((key: string) => budget.left-- <= 0 || leads(s, bang.tra?.([key], {}), budget));
}

/**
 * Dùng lá phép `index` như bấm trên web (đã qua bảng Huỷ / OK): chạy luôn, mở bảng chọn, hay lời nhắc. null: lá không
 * dùng được lúc này.
 */
export const useSpell = (s: Duel, index: number): Tra | null => (spellLive(s, index) ? runSpell(s, index) : null);

/**
 * Nước của lá phép trong `nuocDi`: mỗi quái chọn được một nước; phép không hỏi mục tiêu, hay hỏi nhiều hơn một quái, thì một
 * nước `null` (máy chủ chạy tiếp hoặc mở bảng).
 */
export function spellMoves(s: Duel, index: number): Move[] {
  const first = useSpell(s, index);
  if (!first) return [];
  const use = (): Move[] => (leads(s, first, { left: 40 }) ? [["spell", index, null]] : []);
  const bang = "tiep" in first ? first.tiep(s) : null;
  if (bang?.view.kieu !== "chi-san") return use();
  const list: Move[] = [];
  for (const key of taps(bang)) {
    const tra = bang.tra!([key], {});
    if (!tra || !("moi" in tra)) return use();
    if (!changed(s, tra.moi)) continue;
    const act = madeBy.get(tra.moi);
    if (!act || act.length > 3 || act[2] !== key || !monOn(s, key)) return use();
    list.push(act);
  }
  return list;
}

/** Kỹ năng không nhắm ai mà `unitRows` viết riêng, ngoài bảng `field-chips`: tên nút -> số kỹ năng. */
const STRAIGHT: Record<string, number> = { charge: 0, gaze: 0, gust: 0, bolt: 2, hatch: 1 };
function straightAct(s: Duel, mon: D.FieldMon, key: string): Move | null {
  if (key === "stance") return ["stance", mon.uid];
  if (key === "vow") return ["gaia", mon.uid];
  if (key === "cover" && mon.cardId === "kizuran") return ["setCover", mon.uid, !mon.cover];
  if (key in STRAIGHT) return ["skill", mon.uid, null, STRAIGHT[key]!, true, null];
  let act: Move | null = null;
  const chip = fieldBindsFor(mon.cardId, {
    cardId: mon.cardId, orb: you(s).orb, level: mon.level ?? 1, hp: mon.hp, stored: mon.stored ?? 0, skillText: "", spent: [], room: 6,
    afford: () => true,
    aim: () => undefined,
    cast: (index) => void (act = ["skill", mon.uid, null, index, true, null]),
    declare: (index) => void (act = ["declare", mon.uid, null, index]),
  }).find((one) => one.key === key);
  chip?.go();
  return act;
}

/** Nước đánh và kỹ năng của quái mình ở lượt chính: đúng nút và đúng mục tiêu của web. Nút phải chọn lá thì chỉ có ở `mo`. */
export function skillMoves(s: Duel, uid: string): Move[] {
  const mon = monOn(s, uid);
  if (!mon || !canPlay(s) || !menuOpens(s, mon)) return [];
  const sink: Sink = { out: null };
  const list: Move[] = [];
  const walk = (tra: Tra | null | undefined, depth: number) => {
    if (!tra) return;
    if ("moi" in tra) {
      const act = madeBy.get(tra.moi);
      if (act && changed(s, tra.moi)) list.push(act);
    } else if ("tiep" in tra && depth < 4) {
      const bang = tra.tiep(s);
      if (bang) for (const key of taps(bang)) walk(bang.tra?.([key], {}), depth + 1);
    }
  };
  for (const row of rowsOf(s, uid, false, sink)?.rows ?? []) {
    if (row.key === "attack") {
      if (D.attackFace(s, uid) !== s) list.push(["face", uid]);
      for (const unit of foe(s).field) if (unit && unit.hp > 0) list.push(["hit", uid, unit.uid]);
      continue;
    }
    if (["sangan", "swap"].includes(row.key) || row.key.startsWith("fuse-field")) continue;
    sink.out = null;
    row.go();
    const tra = sink.out as Tra | null;
    if (tra && "moi" in tra) {
      // Nút chạy thẳng: `unitRows` tự gọi hàm luật, nên nước lấy theo tên nút.
      if (!changed(s, tra.moi)) continue;
      const act = madeBy.get(tra.moi) ?? straightAct(s, mon, row.key);
      if (act) list.push(act);
    } else walk(tra, 0);
  }
  return list;
}

// Chặn ------------------------------------------------------------

/** `blockFit` của play.tsx. Web còn sáng cả khi chính mình ra đòn rồi được phản ứng lại; luật luôn từ chối nên bỏ. */
function blockFit(s: Duel, uid: string): boolean {
  const mon = you(s).field.find((unit) => unit?.uid === uid);
  if (!mon || !isMine(s) || s.step !== "respond" || s.turn === ME || s.hold?.priority !== ME) return false;
  const pending = s.pending;
  const open = !D.slowWaiting(s) && !D.sureWaiting(s) && !s.hold?.breeze;
  const aimed = pending?.kind === "melee" ? pending.defender : pending?.kind === "beam" || pending?.kind === "gnaw-skill" ? pending.target : null;
  const coverBack = Boolean(aimed && you(s).field.some((unit) => unit?.uid === aimed && unit.row === "back" && !unit.noCover));
  const hits = pending?.kind === "beam" && !pending.target && !pending.back && !D.slowWaiting(s) ? D.spreadHits(s) : null;
  const faceShot = Boolean(hits && hits.length === 1 && hits[0] === `face:${ME}`);
  const canIntercept = open && (pending?.kind === "face" || coverBack || faceShot);
  const flyFit = open && Boolean(aimed && you(s).field.some((unit) => unit?.uid === aimed)) && mon.cardId === D.PLATE_BEAST && !D.disarmed(mon) && mon.uid !== aimed;
  return (
    ((canIntercept && mon.row !== "back") || flyFit) &&
    !K.isStill(mon.cardId) && !mon.noBlock && !P.tired(mon) && mon.stun <= 0 && !(mon.path ?? 0) && !(mon.chain ?? 0) &&
    mon.cardId !== "chan-ken" && mon.abroad === undefined && !D.cannotAct(mon) && !mon.blockLock && !D.hexLocked(mon)
  );
}

function offerBlock(s: Duel, uid: string): Tra {
  const mon = you(s).field.find((unit) => unit?.uid === uid)!;
  const gnaw = mon.cardId === "chien-si-gam-nham" && you(s).orb >= D.skillManaCost(mon.cardId);
  const skill = s.hold?.armed === uid ? true : gnaw ? null : false;
  const commit = (now: Duel, use: boolean) => moi(D.assignBlock(now, uid, use));
  // Đòn lan còn từ 2 nhánh: chặn từng nhánh (hai mũi tên của web).
  const lanes = (D.spreadHits(s) ?? []).filter((hit) => !(s.hold?.covers ?? []).some((row) => row.target === hit));
  if (lanes.length >= 2 && blockLanes(s, uid).length) return tiep(laneBlock(uid));
  if (skill !== null) return commit(s, skill);
  return tiep((now) =>
    hoi({
      dau: askHead("Chặn", mon.cardId),
      than: [askLabel("chien-si-gam-nham", "block")],
      doc: true,
      huy: () => DONG,
      nut: [
        { khoa: "thuong", chu: "Chặn thường", icon: "round-shield", kind: "risk", go: () => commit(now, false) },
        { khoa: "skill", chu: D.castName("chien-si-gam-nham", 0), icon: "wolf-head", kind: "active", go: () => commit(now, true) },
      ],
    }),
  );
}

/** Nước chặn của quái mình: thường, kèm kỹ năng (chỉ Chiến sĩ gặm nhắm), hay từng nhánh của đòn lan. */
export function blockMoves(s: Duel, uid: string): Move[] {
  const lanes = blockLanes(s, uid).map((hit): Move => ["cover", uid, hit]);
  if (lanes.length || !blockFit(s, uid)) return lanes;
  const gnaw = monOn(s, uid)!.cardId === "chien-si-gam-nham" && you(s).orb >= D.skillManaCost("chien-si-gam-nham");
  return s.hold?.armed === uid ? [["block", uid, true]] : gnaw ? [["block", uid, false], ["block", uid, true]] : [["block", uid, false]];
}

/** Các nhánh của đòn lan mà quái `uid` chặn hộ được (chặn từng nhánh: web kéo quái lên đường chảy). */
function blockLanes(s: Duel, uid: string): string[] {
  const mon = you(s).field.find((unit) => unit?.uid === uid);
  if (!mon || !isMine(s) || s.step !== "respond" || s.hold?.priority !== ME || s.hold.blocker) return [];
  // Điều kiện của `offerBlock`.
  if (mon.dim || mon.stun > 0 || mon.noBlock || D.cannotAct(mon) || mon.blockLock || mon.row === "back" || (mon.path ?? 0) > 0) return [];
  const lanes = (D.spreadHits(s) ?? []).filter((hit) => !(s.hold?.covers ?? []).some((row) => row.target === hit));
  return lanes.length >= 2 ? lanes.filter((hit) => changed(s, D.assignCover(s, uid, hit))) : [];
}

function laneBlock(uid: string): Builder {
  return (s) => {
    const lanes = blockLanes(s, uid);
    if (!lanes.length) return null;
    const face = `face:${ME}`;
    const go = (hit: string) => moi(D.assignCover(s, uid, hit));
    return chiSan({
      chu: "Chặn",
      uids: lanes.filter((hit) => hit !== face),
      ...(lanes.includes(face) ? { khong: { khoa: face, chu: "Người chơi", go: () => go(face) } } : {}),
      pick: go,
      huy: () => DONG,
    });
  };
}

// Các bảng mở từ nút --------------------------------------------

function tide(uid: string): Builder {
  return (s) => {
    const mon = you(s).field.find((unit) => unit?.uid === uid);
    if (!mon) return null;
    const nut: Nut[] =
      s.counterAsk?.uid === uid
        ? []
        : [
            { khoa: "surge", chu: askLabel("trai-tim-hai-long", "surge"), icon: "big-wave", kind: "passive", tat: you(s).orb < P.tideCost(0), go: () => tiep(skillAim(uid, 1)) },
            { khoa: "doom", chu: askLabel("trai-tim-hai-long", "doom"), icon: "waves", kind: "passive", tat: you(s).orb < P.tideCost(1), go: () => tiep(skillAim(uid, 2)) },
          ];
    // Nút "Không": đánh skill thường lên 1 quái địch.
    nut.push({ khoa: "khong", chu: "Không", go: () => tiep(skillAim(uid, 0, "Chọn 1 quái địch để dùng skill lên nó.")) });
    return hoi({ dau: askHead("Trái tim hải long", mon.cardId), than: [askLabel("trai-tim-hai-long", "tide")], doc: true, huy: () => DONG, nut });
  };
}

function spirit(uid: string): Builder {
  return (s) => chiSan({ chu: "Chọn 1 quái đang sáng để tạo lá chắn.", uids: D.spiritTargets(s, uid), pick: (target) => moi(D.spiritWard(s, uid, target)), huy: () => DONG });
}

function lure(uid: string): Builder {
  return (s) => {
    const mon = you(s).field.find((unit) => unit?.uid === uid);
    if (!mon) return null;
    return hoi({
      dau: askHead("Mê hoặc", mon.cardId),
      than: [askTagged("Tiến hoá Mê hoặc thành Dụ dỗ? Tốn 2 mana, rồi chọn quái địch và quái của ta.")],
      huy: () => DONG,
      nut: [
        { khoa: "khong", chu: "Không", go: () => tiep(skillAim(uid, 1)) },
        { khoa: "ok", chu: "Tiến hoá", chinh: true, go: () => (you(s).orb < 2 ? nhac("Cần 2 mana.") : tiep(skillAim(uid, 3, "Chọn 1 quái địch để dụ nó đánh thường vào 1 quái của ta."))) },
      ],
    });
  };
}

function rebirth(uid: string): Builder {
  return (s) => {
    if (s.step !== "main" || s.turn !== ME) return null;
    return pick({
      title: "Sinh mệnh mới",
      sub: "Chọn 1 lá bài để bỏ",
      seconds: null,
      cards: [...you(s).reserve.map((held, i) => heldThe(s, `r:${i}`, held)), ...you(s).hand.map((_, i) => handSpellThe(s, ME, `s:${i}`, i))],
      onCancel: () => DONG,
      onConfirm: (key) => moi(D.useSkill(s, uid, null, 0, false, key)),
    });
  };
}

function sanganPick(uid: string): Builder {
  return (s) => {
    const options = s.turn === ME ? D.sanganSummons(s, uid) : [];
    if (!options.length) return null;
    return pick({
      title: "Gọi bầy",
      sub: "Chọn 1 quái 1 sao để triệu hồi",
      cards: options.map(({ index }) => heldThe(s, String(index), you(s).reserve[index]!)),
      onCancel: () => DONG,
      onConfirm: (key) => {
        const held = you(s).reserve[Number(key)];
        return held ? tiep((now) => stageRows(now, { index: Number(key), id: held.id, sangan: uid })) : null;
      },
    });
  };
}

/** Lá quái trên tay vẽ theo chữ lá, không theo số đã lưu (`CardFace` không có `live`). */
const bareHeld = (s: Duel, key: string, held: D.Player["reserve"][number], more: Partial<The> = {}) => monThe(s, key, held.id, { cap: held.saved?.level ?? 1, ...more });
const tokenThe = (s: Duel, key: string) =>
  key.startsWith("f:")
    ? fieldThe(s, key, ME, key.slice(2), { nhan: "Trên sân", so: undefined })
    : bareHeld(s, key, you(s).reserve[Number(key.slice(2))]!, { nhan: "Trên tay" });

function chaosRite(uid: string): Builder {
  return (s) => {
    if (!D.chaosRiteReady(s, uid)) return null;
    const stars = (key: string) => monsterCard((key.startsWith("f:") ? monOn(s, key.slice(2))?.cardId : you(s).reserve[Number(key.slice(2))]?.id) ?? "")?.stars ?? 0;
    return pick({
      title: "Nghi thức",
      sub: "Chọn 2 quái thú 1–3 sao để hiến tế, ít nhất 1 quái 1 sao",
      cards: D.chaosOffers(s, ME, uid).map((key) => tokenThe(s, key)),
      need: 2,
      valid: (keys) => keys.length === 2 && keys.some((key) => stars(key) === 1),
      onConfirm: () => null,
      onPicks: (keys) => moi(D.chaosRite(s, uid, keys)),
      onCancel: () => DONG,
    });
  };
}

function god(uid: string, index: number): Builder {
  return (s) => {
    if (!isMine(s) || s.turn !== ME) return null;
    const need = D.godOfferNeed(index);
    const legal = D.godOffers(s, ME, uid);
    const name = chipLabel(D.OBELISK, index === D.GOD_WAVE_SKILL ? "wave" : "punch");
    const done = (keys: string[]) => moi(D.useSkill(s, uid, null, index, false, keys.join(",")));
    return pick({
      kieuPhu: "hien-te",
      title: `Hãy chọn quái thú mà bạn muốn **Hiến tế** cho **${name}**.\nCần chọn **${need}**`,
      seconds: null,
      need,
      cards: you(s).field.flatMap((mon) => (mon && legal.includes(mon.uid) ? [fieldThe(s, mon.uid, ME, mon.uid)] : [])),
      valid: () => !D.godSkillBlock(s, uid, index),
      gia: () => (index === D.GOD_PUNCH_SKILL ? 1 : 0),
      nutOk: "Hiến tế",
      cancelLabel: "Không",
      onCancel: () => DONG,
      onConfirm: (key) => done([key]),
      onPicks: done,
    });
  };
}

/** Hoán vị từ trường của Valkyrion: chọn tối đa 2 kẻ địch kèm Đổi hàng / Về tay. */
function valk(uid: string, acts: Record<string, "row" | "hand">): Builder {
  return (s) => {
    const run = (chosen: Record<string, "row" | "hand">) => {
      const keys = Object.keys(chosen);
      const only = keys.length === 1 ? keys[0]! : null;
      return moi(only ? D.useSkill(s, uid, only, D.VALK_SWAP_SKILL, false, chosen[only]!) : D.useSkill(s, uid, null, D.VALK_SWAP_SKILL, false, keys.map((key) => `${key}=${chosen[key]}`).join(",")));
    };
    const uids = D.valkTargets(s, ME);
    const nutOf = (target: string): Nut[] => {
      const mon = foe(s).field.find((unit) => unit?.uid === target);
      if (!mon) return [];
      const act = (verb: "row" | "hand") => (): Tra => {
        const next = { ...acts, [target]: verb };
        return Object.keys(next).length >= 2 || uids.every((id) => next[id]) ? run(next) : tiep(valk(uid, next));
      };
      const nut: Nut[] = [];
      if (D.valkRowSlots(s, FOE, target).length > 0) nut.push({ khoa: "row", chu: "Đổi hàng", icon: "doi-hang", kind: "attack", go: act("row") });
      if (!D.GOD_ALL.has(mon.cardId)) nut.push({ khoa: "hand", chu: "Về tay", icon: "phi-thu", kind: "attack", go: act("hand") });
      return nut;
    };
    const some = Object.keys(acts).length;
    return chiSan({
      chu: "",
      uids,
      khong: some ? { khoa: "dung", chu: `Dùng (${some})`, go: () => run(acts) } : { khoa: "khong", chu: "Không", go: () => DONG },
      nut: nutOf,
      pick: (target) => {
        const mon = foe(s).field.find((unit) => unit?.uid === target);
        return mon ? tiep(() => hoi({ dau: askHead(D.fieldName(mon), mon.cardId), doc: true, huy: () => tiep(valk(uid, acts)), nut: nutOf(target) })) : null;
      },
    });
  };
}

function hatOut(uid: string): Builder {
  return (s) => {
    const mon = you(s).field.find((unit) => unit?.uid === uid);
    if (!mon) return null;
    const go = (row: Row) => () => moi(D.uncapHat(s, ME, uid, row));
    return rowsAsk(askHead("Nhảy ra", mon.cardId), go("front"), go("back"), () => DONG);
  };
}

// Môi trường / tường thành ----------------------------------------

const magnetField: Builder = (s) => {
  if (!isMine(s) || !D.magnetFieldReady(s, ME)) return null;
  const tip = comboGuide(s, ME).fieldPick;
  return pick({
    title: D.MAGNET_FIELD_NAME,
    glow: tip === null ? undefined : [String(tip)],
    sub: "Chọn 1 chiến binh nam châm trong mộ để Hút lên tay (1 mana)",
    cards: D.magnetFieldPicks(s, ME).flatMap((at) => (monsterCard(you(s).spent?.[at] ?? "") ? [monThe(s, String(at), you(s).spent![at]!)] : [])),
    onConfirm: (key) => moi(D.useMagnetField(s, ME, Number(key))),
    onCancel: () => DONG,
  });
};

/** Mở cổng của Cổng dung hợp (`startGate`, `confirmGate`, `pickGate` của play.tsx): hỏi trước, chọn nguyên liệu trên bàn, rồi chọn lá rút. */
const GATE_HEAD: Head = { ten: "Mở cổng", mau: "#c58bff", anh: K.FUSE_GATE_CARD, ai: "Cổng dung hợp" };
const gateReady = (s: Duel) => isMine(s) && !s.swap && D.fuseGateReady(s, ME);
const fuseGate: Builder = (s) =>
  gateReady(s)
    ? hoi({
        dau: GATE_HEAD,
        than: [`Bạn có muốn Mở cổng không? (${D.fuseGateCost()} mana)`],
        nut: [
          { khoa: "khong", chu: "Không", go: () => DONG },
          { khoa: "ok", chu: "Có", chinh: true, go: () => tiep(gateMat) },
        ],
      })
    : null;
const gateMat: Builder = (s) => {
  if (!gateReady(s)) return null;
  const rows = D.fuseGatePicks(s, ME);
  const choose = (key: string): Tra | null => {
    const row = rows.find((one) => one.pick === key);
    if (!row) return null;
    return row.draws.length > 1 ? tiep(gateDraw(key)) : by(D.openFuseGate(s, ME, key, null), ["gate", key, null]);
  };
  return chiSan({
    chu: "Chọn 1 lá nguyên liệu dung hợp trên tay hoặc trên sân.",
    dau: GATE_HEAD,
    uids: rows.flatMap(({ pick: key }) => (key.startsWith("f:") ? [key.slice(2)] : [])),
    tay: rows.flatMap(({ pick: key }) => (key.startsWith("r:") ? [{ khoa: key, i: Number(key.slice(2)) }] : [])),
    pick: (key) => choose(key.startsWith("r:") ? key : `f:${key}`),
    huy: () => DONG,
  });
};
const gateDraw = (key: string): Builder => (s) => {
  const draws = gateReady(s) ? D.fuseGatePicks(s, ME).find((one) => one.pick === key)?.draws : null;
  if (!draws) return null;
  return pick({
    title: "Cổng dung hợp",
    sub: `Mở cổng: chọn 1 lá nguyên liệu cùng nhóm để rút (${D.fuseGateCost()} mana)`,
    cards: draws.flatMap(({ id }) => (monsterCard(id) ? [monThe(s, id, id)] : [])),
    onConfirm: (id) => by(D.openFuseGate(s, ME, key, id), ["gate", key, id]),
    onCancel: () => DONG,
  });
};

const vowFeed: Builder = (s) => {
  if (!isMine(s) || !D.vowFeedReady(s, ME)) return null;
  return pick({
    title: "Hiến tế",
    sub: "Chọn 1 quái thú 1 sao trên tay để hiến tế cho hỗn mang",
    cards: D.vowFeedPicks(s, ME).map((at) => bareHeld(s, String(at), you(s).reserve[at]!)),
    onConfirm: (key) => moi(D.vowFeed(s, Number(key))),
    onCancel: () => DONG,
  });
};

/** Liên hoàn hắc thuật: hiến tế thêm, chọn mục tiêu, chọn hàng. */
const chaosEarly: Builder = (s) => {
  if (!isMine(s) || !D.chaosEarlyReady(s, ME)) return null;
  const land = (offer: string, target: string | null): Builder => (now) => {
    const play = (slot: Slot) => D.chaosEarly(now, ME, offer, slot, target);
    const free = (row: Row) =>
      (P.ROW_SLOTS[row] as Slot[]).find((one) => {
        const next = play(one);
        return next !== now && next.players[ME].field[one]?.cardId === D.CHAOS_MAGE;
      }) ?? null;
    const o = { front: free("front"), back: free("back") };
    const go = (slot: Slot | null) => (slot === null ? null : () => moi(play(slot)));
    return rowsAsk(askHead(monsterCard(D.CHAOS_MAGE)!.name, D.CHAOS_MAGE), go(o.front), go(o.back), () => DONG, [], [monThe(now, "lá", D.CHAOS_MAGE)], undefined, { i: -1, o });
  };
  const foes = foe(s).field.filter((unit): unit is D.FieldMon => Boolean(unit && unit.hp > 0));
  return pick({
    title: "Hiến tế thêm",
    sub: "Chọn 1 quái thú 1–3 sao để hiến tế, Nhà ảo thuật hỗn mang xuất hiện ngay",
    cards: D.chaosOffers(s, ME).map((key) => tokenThe(s, key)),
    onCancel: () => DONG,
    onConfirm: (offer) =>
      foes.length
        ? tiep((now) =>
            pick({
              title: "Liên hoàn hắc thuật",
              sub: "Chọn 1 quái thú đối thủ để Nhà ảo thuật hỗn mang tấn công khi xuất hiện",
              cards: foes.map((unit) => fieldThe(now, unit.uid, FOE, unit.uid, { so: undefined })),
              onConfirm: (target) => tiep(land(offer, target)),
              onCancel: () => DONG,
            }),
          )
        : tiep(land(offer, null)),
  });
};

// ---------------------------------------------------------------- Danh sách `mo`

export type Mo = { loai: string; i?: number; uid?: string; o?: number; dich?: string; chu?: string; /** Các nút sẽ hiện khi mở (quái trên sân, lá quái trên tay): điện thoại vẽ ngay, khỏi hỏi thêm. */ nut?: unknown[] };

/** Lá kéo thả vào ô mà web mở bảng thay vì triệu hồi thẳng. */
function needsBoard(s: Duel, index: number): boolean {
  const held = you(s).reserve[index];
  if (!held || !canPlay(s)) return false;
  if (held.id === D.RA) return true;
  return D.vowCap(held.id, held.saved?.level ?? 1) > 0 && (you(s).field.every((mon) => mon) || D.vowNeed(held.id, held.saved?.level ?? 1) > 0) && handActions(s, index).some((act) => act.khoa === "vow" || act.khoa === "ra");
}

export function moList(s: Duel): Mo[] {
  if (s.winner !== null || (s.opener && !s.opener.done[ME]) || !isMine(s)) return [];
  const list: Mo[] = [];
  you(s).reserve.forEach((held, i) => {
    const menu = monsterMenu(i)(s);
    if (menu) list.push({ loai: "quai", i, chu: monsterCard(held.id)?.name, nut: menu.view.nut });
    if (needsBoard(s, i)) list.push({ loai: "tha", i });
  });
  you(s).hand.forEach((id, i) => {
    if (spellLive(s, i)) list.push({ loai: "phep", i, chu: "Dùng phép" });
    if (D.gateLockable(s, ME, id)) list.push({ loai: "khoa", i, chu: D.gateLocked(you(s), id) ? "Mở khoá" : "Khoá" });
  });
  if (!s.counterAsk && !s.fast && !s.opener) {
    for (const mon of you(s).field) {
      if (!mon) continue;
      const menu = monsterButtons(mon.uid)(s);
      if (menu) list.push({ loai: "nut", uid: mon.uid, nut: menu.view.nut });
      if (canPlay(s) && (mon.hornNew || D.blockLockChoices(s, mon.uid).length > 0) && buttonNuts(s, mon.uid).some((nut) => nut.khoa === "attack")) list.push({ loai: "danh", uid: mon.uid });
    }
  }
  for (const mon of you(s).field) if (mon && blockLanes(s, mon.uid).length) list.push({ loai: "chan", uid: mon.uid, chu: "Chặn" });
  if (D.magnetFieldReady(s, ME)) list.push({ loai: "tu-truong", chu: D.MAGNET_FIELD_NAME });
  if (gateReady(s)) list.push({ loai: "mo-cong", chu: "Mở cổng" });
  if (D.vowFeedReady(s, ME)) list.push({ loai: "hien-te-gaia", chu: "Hiến tế" });
  if (you(s).chaos && D.chaosEarlyReady(s, ME)) list.push({ loai: "hien-te-them", chu: "Hiến tế thêm" });
  return list;
}

/** Bảng ứng với một mục của `mo`; Tra để việc chạy thẳng (không cần bảng) cũng trả được. */
export function openMo(s: Duel, ask: Mo): Builder | Tra | null {
  if (!moList(s).some((one) => one.loai === ask.loai && one.i === ask.i && one.uid === ask.uid)) return null;
  const i = ask.i!;
  switch (ask.loai) {
    case "quai":
      return monsterMenu(i);
    case "tha": {
      const held = you(s).reserve[i]!;
      if (held.id === D.RA) return raBoard({ mode: "summon", index: i });
      return ask.o === undefined ? null : vowBoard(i, ask.o as Slot, false);
    }
    case "phep":
      return spellAsk(i);
    case "khoa":
      return moi(D.toggleGateLock(s, ME, you(s).hand[i]!));
    case "nut":
      return monsterButtons(ask.uid!);
    case "chan":
      return laneBlock(ask.uid!);
    case "danh": {
      // Đòn kéo thẳng lên `dich`: chỉ mở bảng nếu web hỏi thêm (Khoá 1, Sấm lôi phá).
      const mon = you(s).field.find((unit) => unit?.uid === ask.uid)!;
      const hit = (state: Duel): Tra => {
        if (ask.dich === "face") return moi(D.attackFace(state, mon.uid));
        return mon.hornNew ? tiep(horn(mon.uid, ask.dich!, null)) : moi(D.attackMonster(state, mon.uid, ask.dich!));
      };
      if (D.blockLockChoices(s, mon.uid).length === 0) return mon.hornNew && ask.dich && ask.dich !== "face" ? horn(mon.uid, ask.dich, null) : null;
      const head: Head = { ten: "Khoá 1", mau: "#3cff4a", ai: monsterCard(mon.cardId)?.name };
      return () =>
        confirm(head, ["Chọn 1 quái địch để khoá hành động"], () =>
          tiep((now) =>
            chiSan({
              chu: "Khoá 1: chọn 1 quái địch để khoá hành động.",
              dau: head,
              uids: D.blockLockChoices(now, mon.uid),
              pick: (foeUid) => hit({ ...now, blockLockAim: { by: mon.uid, uid: foeUid } }),
              huy: () => DONG,
            }),
          ),
        );
    }
    case "tu-truong": {
      const picks = D.magnetFieldPicks(s, ME);
      return picks.length <= 1 ? moi(D.useMagnetField(s, ME, picks[0] ?? (null as never))) : magnetField;
    }
    case "mo-cong":
      return fuseGate;
    case "hien-te-gaia":
      return vowFeed;
    case "hien-te-them":
      return chaosEarly;
    default:
      return null;
  }
}

/** Glow dung hợp: cùng nguồn với web (`fuseKey` của play.tsx, `fuseWays` / `fuseGlow` của glow.ts). `khoa` đổi thì glow lại 3,5 giây. */
export function ghepSang(s: Duel): { khoa: string; tay: number[]; san: string[] } | null {
  if (s.step !== "main" || s.winner !== null || s.fast || s.turn !== ME) return null;
  const khoa = you(s).reserve.flatMap((_, index) => G.fuseWays(s, ME, index).map((way) => `${index}:${way.uid}:${way.result}`));
  if (!khoa.length) return null;
  const { hands, uids } = G.fuseGlow(s, ME);
  return { khoa: khoa.join("|"), tay: [...hands], san: [...uids] };
}
