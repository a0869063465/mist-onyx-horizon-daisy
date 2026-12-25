/**
 * Bảng trận BẮT người chơi (bên 0) trả lời, dựng theo điều kiện, chữ của src/routes/play.tsx (Vs Máy).
 * Một lúc một bảng; thứ tự như thứ tự vẽ của web.
 */
import { comboGuide } from "@/lib/combo-guide";
import * as D from "@/lib/duel";
import { isToken, monsterCard, spellCard, starsOf } from "@/lib/catalog";
import { askLabel } from "@/lib/card-edits";
import { askTagged } from "@/lib/card-tags";
import { castName } from "@/lib/duel";
import { advisedRow } from "@/lib/row-advice";
import * as P from "web:play";
import {
  askHead, chiSan, DONG, fieldThe, FOE, handSpellThe, heldThe, hoi, ME, moi, monThe, pick, rowsAsk, spellThe, tiep,
  type Bang, type Builder, type Duel, type Nut, type PickRows, type PickSpec, type The, type Tra,
} from "./khung.ts";
import { buttonNuts, raBoard } from "./tuy.ts";

/** `viewer` của web luôn là 0 ở Vs Máy; `mine` = đang tới phiên người chơi bấm. */
export const isMine = (s: Duel) => s.winner === null && P.boardActor(s) === ME;
export const canPlay = (s: Duel) =>
  isMine(s) && s.step === "main" && s.turn === ME && !s.upkeep && s.gemCap !== ME && s.gemWarn !== ME && !s.counterAsk && !s.fast && !D.sanganPicking(s);

const backSlot = (slot: number) => D.backSlot(slot as D.Slot);

/** Lá trên tay (quái dự bị rồi phép) cho bảng Gọi bầy / Tay quá 7 lá / Trao đổi. */
function handThe(s: Duel, side: D.Side): The[] {
  const player = s.players[side];
  return [
    ...player.reserve.map((held, i) => heldThe(s, `r:${i}`, held)),
    ...player.hand.map((_, i) => handSpellThe(s, side, `s:${i}`, i)),
  ];
}

/** Bảng chọn 1 lá trả lời bằng một hàm của duel.ts; hết giờ = chọn null. */
function answerPick(spec: Omit<PickSpec, "onConfirm" | "onTimeout">, answer: (key: string | null) => Duel, more: Partial<PickSpec> = {}): Bang {
  return pick({ ...spec, onConfirm: (key) => moi(answer(key)), onTimeout: () => moi(answer(null)), ...more });
}

function opener(s: Duel): Bang {
  const you = s.players[ME];
  const autoR = you.draws >= 1 && you.reserve.length > 2 ? you.reserve.length - 1 : -1;
  const autoS = you.draws >= 1 && autoR < 0 && you.hand.length > 1 ? you.hand.length - 1 : -1;
  const count = you.reserve.length;
  const cards: Array<{ index: number; the: The }> = [
    ...you.reserve.map((held, i) => ({ index: i, the: heldThe(s, `m${i}:${held.id}`, held) })).filter((row) => row.index !== autoR),
    ...you.hand.map((id, i) => ({ index: count + i, the: handSpellThe(s, ME, `s${i}:${id}`, i) })).filter((row) => row.index - count !== autoS),
  ];
  const can = D.pileLeft(you) > 0;
  // Web gửi chỉ số trong danh sách đang HIỆN (đã bỏ lá tự rút): quái rồi phép.
  const answer = (chon: string[]) => {
    const picked = chon.map((key) => cards.findIndex((row) => row.the.khoa === key)).filter((at) => at >= 0).sort((a, b) => a - b);
    if (picked.length !== chon.length || (!can && picked.length)) return null;
    const next = D.openerSwap(s, ME, { reserve: picked.filter((i) => i < count), hand: picked.filter((i) => i >= count).map((i) => i - count) });
    return next === s ? null : moi(next);
  };
  return {
    view: { kieu: "mo-dau", cuaMinh: true, the: cards.map((row) => ({ ...row.the, khoaBam: !can })), diTruoc: s.turn === ME, giay: 60, daChon: false },
    tra: answer,
    het: answer,
  };
}

/** Quay thưởng / Cò quay / Cường hoá: xem và kéo. */
function reelBoard(s: Duel): Bang | null {
  const reel = s.reel;
  if (!reel) return null;
  const own = s.players[ME].field.some((unit) => unit?.uid === reel.uid);
  const gun = (reel.kind ?? "prize") === "gun";
  const canPull = own && canPlay(s) && reel.phase === "wait" && !gun;
  const settle = own && reel.phase === "spin";
  return {
    view: {
      kieu: "quay",
      cuaMinh: own,
      may: "khe",
      title: gun ? "Cò quay" : "Quay thưởng",
      phase: reel.phase,
      faces: reel.faces,
      kind: reel.kind ?? "prize",
      order: reel.order ?? null,
      chu: reel.phase === "wait" ? (canPull || gun ? "" : "Đợi kéo.") : "Đang quay.",
      chuXong: "Xong.",
      nut: canPull ? [{ khoa: "keo", chu: "Kéo" }] : settle ? [{ khoa: "xong", chu: "" }] : [],
    },
    tra: (c) => (c[0] === "keo" && canPull ? moi(D.pullReel(s)) : c[0] === "xong" && settle ? moi(D.settleReel(s)) : null),
    het: () => (settle ? moi(D.settleReel(s)) : null),
  };
}

function wheelBoard(s: Duel): Bang | null {
  const wheel = s.wheel;
  if (!wheel) return null;
  const own = s.players[ME].field.some((unit) => unit?.uid === wheel.uid);
  const canPull = own && canPlay(s) && wheel.sector === null;
  const settle = own && wheel.sector !== null;
  return {
    view: {
      kieu: "quay",
      cuaMinh: own,
      may: "banh-xe",
      title: wheel.index === 2 ? "Dòng chảy thời gian" : "Cường hoá",
      sector: wheel.sector,
      chu: wheel.sector !== null ? "Đang quay." : own ? "" : "Đối thủ đang quay.",
      nut: canPull ? [{ khoa: "keo", chu: "Quay" }] : settle ? [{ khoa: "xong", chu: "" }] : [],
    },
    tra: (c) => (c[0] === "keo" && canPull ? moi(D.pullWheel(s)) : c[0] === "xong" && settle ? moi(D.settleWheel(s)) : null),
    het: () => (settle ? moi(D.settleWheel(s)) : null),
  };
}

function lurkBoard(s: Duel): Bang {
  const choices = D.lurkChoices(s, ME).filter((row) => monsterCard(row.id));
  const skip = (): Tra => moi(D.answerLurk(s, null));
  if (choices.length === 0) return hoi({ dau: { ten: "Triệu hồi phản ứng 1 quái ẩn", mau: "#ff4f93" }, than: ["Không có quái ẩn trên tay để thay thế"], nut: [], huy: skip, het: skip });
  return pick({
    title: "Triệu hồi phản ứng 1 quái ẩn",
    seconds: null,
    cards: choices.map((row) => monThe(s, String(row.index), row.id, { khoaBam: !row.ok, ...(row.why ? { chu: [row.why] } : {}) })),
    blocked: (_chosen, key) => !choices.find((row) => String(row.index) === key)?.ok,
    cancelLabel: "Bỏ qua",
    onCancel: skip,
    onConfirm: (key) => moi(D.answerLurk(s, Number(key))),
  });
}

function recallRows(you: D.Player): PickRows {
  return {
    advise: (key) => advisedRow(you.reserve[Number(key)]?.id),
    place: (keys, wants) => {
      const slots = D.recallPlan(you, keys.map(Number), keys.map((key) => wants[key]));
      return Object.fromEntries(keys.map((key, at) => [key, slots[at]! < 0 ? null : backSlot(slots[at]!) ? "back" : "front"]));
    },
  };
}

function recallBoard(s: Duel): Bang {
  const you = s.players[ME];
  const caps = s.recall!.caps;
  const stars = (key: string) => D.recallStars(you.reserve[Number(key)]!);
  const row = (value: string | undefined) => (value === "back" ? "back" : value === "front" ? "front" : null);
  return pick({
    title: "Thu hồi",
    seconds: 60,
    subOf: (keys) => {
      const left = D.recallLeft(caps, keys.map(stars));
      return `Sao còn lại: {ally|${left.length ? `${left[0]} sao` : "hết"}}. {ally|Quái từ 5 sao} tốn thêm {mana|1 mana} từ quái thứ 2.`;
    },
    rows: recallRows(you),
    need: 1,
    max: caps.length,
    cards: you.reserve.flatMap((held, i) => (monsterCard(held.id) ? [monThe(s, String(i), held.id, { nhan: D.recallStars(held) >= 5 ? "Tốn thêm 1 mana" : `${D.recallStars(held)} sao` })] : [])),
    blocked: (chosen, key) => !D.recallFits(caps, [...chosen, key].map(stars)),
    valid: (keys) => D.recallReady(caps, you.reserve, keys.map(Number), you.orb),
    onConfirm: (key) => moi(D.confirmRecall(s, [Number(key)])),
    onPicks: (keys, acts) => moi(D.confirmRecall(s, keys.map(Number), keys.map((key) => row(acts[key])))),
    onTimeout: () => {
      const picks: number[] = [];
      for (let i = 0; i < you.reserve.length && !D.recallReady(caps, you.reserve, picks, you.orb); i++) {
        const next = [...picks, i].map((at) => D.recallStars(you.reserve[at]!));
        if (next.length <= caps.length && D.recallFits(caps, next) && D.recallCost(next) <= you.orb) picks.push(i);
      }
      return moi(D.confirmRecall(s, picks));
    },
  });
}

/** Chiến binh nam châm: Tích trữ điện / Đẩy / Hút. */
function magnetBoard(s: Duel, ask: NonNullable<ReturnType<typeof D.magnetPicking>>): Bang | null {
  const you = s.players[ME];
  const choices = D.magnetChoices(s);
  const title = ask.kind === "store" ? "Tích trữ điện" : ask.kind === "push" ? "Đẩy" : "Hút";
  const spot = (zone: string) => (zone === "g" ? "{blood|mộ}" : zone === "f" ? "{act|sân}" : zone === "r" ? "{ally|tay}" : "{ally|bộ bài}");
  const text = (one: { verb: string; zone: string }) =>
    one.verb === "store" ? "Tạo mới vào {ally|bộ bài}"
    : one.verb === "push" ? `Đẩy từ ${spot(one.zone)} xuống ${spot("g")}`
    : one.verb === "call" ? `Hút từ ${spot("d")} xuống ${spot("f")}`
    : one.zone === "r" ? `Hút từ ${spot("r")} xuống ${spot("f")}`
    : `Hút từ ${spot(one.zone)} lên ${spot("r")}`;
  const tip = comboGuide(s, ME).pick;
  const owner = s.players[ask.side];
  const have = (id: string) => (owner.spent ?? []).filter((x) => x === id).length + owner.field.filter((x) => x?.cardId === id).length + owner.reserve.filter((x) => x.id === id).length + owner.monsterDeck.filter((x) => x.id === id).length;
  const toRow = (value: string | undefined) => (value === "back" ? "back" : value === "front" ? "front" : null);
  return pick({
    title,
    glow: tip ? [tip] : undefined,
    sub: ask.kind === "store" ? "Chọn 1 loại chiến binh nam châm khác loại, tạo 1 lá đó vào bộ bài" : "Chọn 1 chiến binh nam châm khác loại",
    cards: choices.flatMap((one) => (monsterCard(one.id) ? [monThe(s, one.code, one.id, { chu: [text(one), ...(one.zone === "n" ? [`Hiện có ${have(one.id)}`] : [])] })] : [])),
    rows: {
      advise: (key) => (key.startsWith("pull|r|") ? advisedRow(you.reserve[Number(key.split("|")[2])]?.id) : key.startsWith("call|d|") ? advisedRow(you.monsterDeck[Number(key.split("|")[2])]?.id) : null),
      place: (keys, wants) => Object.fromEntries(keys.map((key) => {
        const deck = key.startsWith("call|d|");
        if (!key.startsWith("pull|r|") && !deck) return [key, null];
        const at = Number(key.split("|")[2]);
        const held = deck ? you.monsterDeck[at] : you.reserve[at];
        const slot = D.recallPlan(deck ? { ...you, reserve: [you.monsterDeck[at]!] } : you, [deck ? 0 : at], [wants[key] ?? advisedRow(held?.id) ?? "front"])[0]!;
        return [key, slot < 0 ? null : backSlot(slot) ? "back" : "front"];
      })),
    },
    need: 1,
    max: 2,
    blocked: (chosen, key) => chosen.length >= 1 && !chosen.includes(key),
    onConfirm: (key) => moi(D.answerMagnet(s, key, null)),
    onPicks: (keys, acts) => moi(D.answerMagnet(s, keys[0] ?? null, toRow(acts[keys[0] ?? ""]))),
    onTimeout: () => moi(D.answerMagnet(s, null, null)),
  });
}

/** Hoán vị từ trường: chọn thẳng kẻ địch trên sân rồi chọn Về tay / Đổi hàng. */
function magnetSwap(s: Duel, ask: NonNullable<ReturnType<typeof D.magnetPicking>>): Bang {
  const skip = (): Tra => moi(D.answerMagnet(s, null));
  const nutOf = (uid: string): Nut[] =>
    D.magnetChoices(s)
      .filter((one) => one.uid === uid)
      .map((one) => ({ khoa: one.verb, chu: one.verb === "hand" ? "Về tay" : "Đổi hàng", icon: one.verb === "hand" ? "day-ve-tay" : "doi-hang", kind: "attack", go: () => moi(D.answerMagnet(s, `${one.verb}|f|${uid}`)) }));
  return chiSan({
    chu: "",
    uids: [...new Set(D.magnetChoices(s).flatMap((one) => (one.uid ? [one.uid] : [])))],
    khong: { khoa: "khong", chu: "Không", go: skip },
    nut: nutOf,
    pick: (uid) => {
      const mon = s.players[FOE].field.find((unit) => unit?.uid === uid);
      return mon ? tiep(() => hoi({ dau: askHead(D.fieldName(mon), mon.cardId), doc: true, huy: () => DONG, nut: nutOf(uid) })) : null;
    },
  });
}

/** Kiếm sĩ lửa thiêng: Truy cùng diệt tận / Đòn cuối. */
function swordPick(s: Duel, uid: string): Bang {
  const walls = D.tauntWalls(s, uid).map((wall) => wall.uid);
  const foes = s.players[FOE].field.flatMap((unit) => (unit && unit.hp > 0 && (walls.length === 0 || walls.includes(unit.uid)) ? [unit.uid] : []));
  const kind = s.echo ? "echo" : "last";
  const mon = [...s.players[0].field, ...s.players[1].field].find((unit) => unit?.uid === uid);
  const card = mon ? monsterCard(mon.cardId) : undefined;
  const run = (target: string | null) => moi(s.echo ? D.swordFollow(s, target) : D.swordLast(s, target));
  return chiSan({
    chu: askLabel("kiem-si-lua-thieng", kind),
    ...(card ? { dau: { ten: castName(card.id, kind === "echo" ? 8 : 9), mau: P.SKILL_GLOW.active, anh: card.id, ai: card.name } } : {}),
    uids: foes,
    khong: { khoa: "khong", chu: "Không", go: () => run(null) },
    pick: run,
  });
}

function parleyPick(s: Duel): Bang {
  const talk = s.parley!;
  const lunge = talk.step === "pick-lunger" || talk.step === "pick-lunger2";
  return chiSan({
    chu: lunge ? "Chọn 1 quái của bạn để lao vào." : "Chọn 1 quái của bạn để chịu đòn.",
    dau: { ten: "Đàm phán", mau: "#ffd27a" },
    uids: s.players[ME].field.flatMap((unit) => (unit && unit.hp > 0 && unit.cardId !== "mu" && !(talk.kind === "mystic" && talk.step === "pick-victim" && unit.uid === talk.queen) ? [unit.uid] : [])),
    ...(talk.kind === "mystic" && talk.step === "pick-victim" ? { khong: { khoa: "face", chu: "Người chơi", go: () => moi(D.pickParley(s, "face")) } } : {}),
    pick: (uid) => moi(D.pickParley(s, uid)),
  });
}

/** Hoán đổi / Điều động: quái bị nhắm đã khoá, bấm lá đổi (trên sân hoặc trên tay). */
function swapPick(s: Duel): Bang {
  const you = s.players[ME];
  const ask = s.swap!;
  const knightOk = (cardId: string) => !ask.knight || D.isKnight(cardId) || D.isKnight(you.field.find((unit) => `f:${unit?.uid}` === ask.locked)?.cardId ?? "");
  const fit = (unit: D.FieldMon) => knightOk(unit.cardId) && !unit.copy && unit.cardId !== "chan-ken" && unit.cardId !== "ken-ngai" && unit.abroad === undefined && `f:${unit.uid}` !== ask.locked;
  const bench = (held: D.Player["reserve"][number]) => {
    const card = monsterCard(held.id);
    return Boolean(!ask.ace && card && knightOk(held.id) && !isToken(card) && !(held.id === "trieu-hoi-ac-ma" || held.id === "hiep-si-ho-ve" || held.pactCut ? you.stars < D.pileStars(held) : you.stars < starsOf(card)));
  };
  return chiSan({
    chu: "",
    dau: spellCard("hoan-doi") ? { ten: spellCard("hoan-doi")!.name, mau: "#ffd27a", anh: "hoan-doi", ai: "Phép" } : undefined,
    uids: you.field.flatMap((unit) => (unit && fit(unit) ? [unit.uid] : [])),
    tay: you.reserve.flatMap((held, i) => (bench(held) ? [{ khoa: `r:${i}`, i }] : [])),
    pick: (key) => moi(D.confirmSwap(s, ask.locked!, key.startsWith("r:") ? key : `f:${key}`)),
  });
}

/** Trả đòn: các nút trên quái đang được trả đòn, có nút Bỏ. */
function counterBoard(s: Duel): Bang | null {
  const ask = s.counterAsk;
  if (!ask) return null;
  const mon = s.players[ME].field.find((unit) => unit?.uid === ask.uid);
  if (!mon) return null;
  const nut = buttonNuts(s, ask.uid, true);
  if (!nut.length) return null;
  return hoi({ dau: askHead(D.fieldName(mon), mon.cardId), doc: true, nut });
}

/** Đối thủ lộ số quái trên tay (Rồng canh pháo đài): bảng báo, chỉ OK. Máy chủ nhớ đã đọc theo `id`. */
export function peekBoard(s: Duel, seen: () => void): Bang | null {
  const rise = s.peekRise;
  if (!rise || rise.side !== ME) return null;
  const ok = (): Tra => {
    seen();
    return DONG;
  };
  return hoi({
    dau: { ten: castName("rong-phun-hoa-cau", 0), mau: P.SKILL_GLOW.active, anh: "rong-phun-hoa-cau", ai: "Rồng canh pháo đài" },
    than: [`Trên tay đối thủ hiện có ${rise.n} quái thú.`, "Nhấp trực tiếp lên lá để xem chi tiết."],
    nut: [{ khoa: "ok", chu: "OK", chinh: true, go: ok }],
    het: ok,
  });
}

export const forced: Builder = (s) => {
  if (s.winner !== null) return null;
  const you = s.players[ME];
  if (s.opener) return s.opener.done[ME] ? null : opener(s);
  const mine = isMine(s);

  const sangan = D.sanganPicking(s);
  if (sangan?.side === ME)
    return answerPick({ title: "Gọi bầy", sub: "Chọn 1 lá trên tay để bỏ", cards: handThe(s, ME) }, (key) => D.answerSangan(s, key));
  const trim = !sangan ? s.trimAsk?.[0] : null;
  if (trim?.side === ME)
    return answerPick({ title: "Tay quá 7 lá", sub: `Chọn ${trim.n} lá để bỏ`, need: trim.n, cards: handThe(s, ME) }, (key) => D.answerTrim(s, key === null ? null : [key]), {
      onPicks: (picks) => moi(D.answerTrim(s, picks)),
    });
  const wile = s.wileAsk?.[0];
  if (wile?.side === ME)
    return answerPick({ title: "Giảo hoạt", sub: "Chọn 1 lá phép của Harpie Lady", cards: wile.picks.map((key) => spellThe(s, key, D.WILE_CARDS[key as keyof typeof D.WILE_CARDS])) }, (key) => D.answerWile(s, key as never));
  const dragon = s.dragonAsk?.[0];
  if (dragon?.side === ME)
    return answerPick({ title: "Biến hoá", sub: "Chọn 1 lá biến hình của Long thần hoàn", cards: dragon.picks.map((key) => spellThe(s, key, key)) }, (key) => D.answerDragon(s, key as never));
  if (s.hatAsk?.side === ME) {
    const ask = s.hatAsk;
    const others = D.hatOthers(s, ME, ask.locked);
    const need = D.hatNeed(s, ME);
    const target = you.field.find((unit) => unit?.uid === ask.locked);
    const name = target ? monsterCard(target.cardId)?.name ?? "" : "";
    return pick({
      title: "Mũ ảo thuật",
      sub: `${name ? `${name} đã được úp mũ. ` : ""}Chọn${need > 0 ? ` ít nhất ${need},` : ""} tối đa 3 quái khác để úp mũ cùng. Phần còn lại là mũ trống, luôn đủ 4 mũ.`,
      need,
      max: 3,
      cards: others.map((uid) => fieldThe(s, uid, ME, uid, { so: undefined })),
      onConfirm: (uid) => moi(D.confirmHats(s, [uid])),
      onPicks: (picks) => moi(D.confirmHats(s, picks)),
      onTimeout: () => moi(D.confirmHats(s, others.slice(0, need))),
    });
  }
  if (s.hexAsk?.side === ME)
    return answerPick({ title: "Hắc thuật ma trận", sub: "Chọn 1 ma pháp trong bộ bài lấy lên tay", cards: s.hexAsk.picks.map((key) => spellThe(s, key, key)) }, (key) => D.answerHex(s, key));
  if (s.tutorAsk?.side === ME)
    return answerPick({ title: "Hắc thuật sư tập sự", sub: "Chọn 1 lá phép hắc thuật lấy lên tay", cards: s.tutorAsk.picks.map((key) => spellThe(s, key, key)) }, (key) => D.answerNightTutor(s, key));
  if (s.linkAsk?.side === ME) {
    const ask = s.linkAsk;
    const ally = you.field.find((unit) => unit?.uid === ask.uid);
    const held = D.handPick(you, ask.uid);
    return answerPick(
      {
        title: "Liên kết sức mạnh",
        sub: `Chọn 1 lá trong nhóm liên kết của ${ally ? D.fieldName(ally) : held ? monsterCard(held.id)?.name ?? "quái đồng minh" : "quái đồng minh"} lấy lên tay`,
        cards: ask.picks.flatMap((key): The[] => {
          if (monsterCard(key)) {
            const held = you.monsterDeck.find((pile) => pile.id === key);
            return [held ? heldThe(s, key, held, { khoa: key }) : monThe(s, key, key)];
          }
          return spellCard(key) ? [spellThe(s, key, key)] : [];
        }),
      },
      (key) => D.answerLink(s, key),
    );
  }
  if (s.mageAsk?.side === ME)
    return answerPick(
      { title: "Hắc pháp sư", sub: s.mageAsk.left > 1 ? `Chọn 1 lá phép hắc thuật lên tay (còn ${s.mageAsk.left} lá)` : "Chọn 1 lá phép hắc thuật lên tay", cards: s.mageAsk.picks.map((key) => spellThe(s, key, key)) },
      (key) => D.answerMage(s, key),
    );
  if (s.tradeAsk && s.tradeAsk.picks[ME] == null) {
    const theirs = s.players[FOE];
    return answerPick(
      {
        title: "Trao đổi",
        sub: "Chọn 1 lá trên tay đối thủ lấy về tay bạn. Đối thủ cũng chọn kín 1 lá của bạn.",
        cards: D.handPicks(theirs).map((key) => {
          const at = Number(key.slice(2));
          return key.startsWith("r:") ? heldThe(s, key, theirs.reserve[at]!) : spellThe(s, key, theirs.hand[at] ?? "");
        }),
      },
      (key) => D.answerTrade(s, ME, key),
    );
  }
  if (s.borrowAsk?.side === ME) {
    const ask = s.borrowAsk;
    const dead = monsterCard(ask.dead)?.name ?? "đồng minh";
    return pick({
      title: "Mượn xác hoàn hồn",
      sub: `${dead} vừa hy sinh. Chọn 1 quái thú trong mộ trở về với ${ask.hp} máu, không có sức phòng ngự`,
      cards: ask.picks.map((key) => monThe(s, key, key, { so: { atk: monsterCard(key)?.atk ?? 0, def: 0, mdef: 0, hp: ask.hp } })),
      onConfirm: (key) => (D.isGodId(key) ? tiep(raBoard({ mode: "borrow" })) : moi(D.answerBorrow(s, key))),
      onCancel: () => moi(D.answerBorrow(s, null)),
      onTimeout: () => moi(D.answerBorrow(s, null)),
    });
  }
  if (s.fogAsk?.side === ME) {
    const ask = s.fogAsk;
    const deck = you.monsterDeck;
    const ally = you.field.find((unit) => unit?.uid === ask.uid);
    return answerPick(
      {
        title: "Phủ sương mù",
        sub: `Chọn 1 lá trong bộ bài để đổi với ${ally ? D.fieldName(ally) : "quái đồng minh"}, lá mới vào sân ở trạng thái úp`,
        cards: ask.picks.flatMap((i) => (deck[i] && monsterCard(deck[i]!.id) ? [heldThe(s, String(i), deck[i]!)] : [])),
      },
      (key) => D.answerFog(s, key === null ? null : Number(key)),
    );
  }
  const magnet = D.magnetPicking(s);
  if (magnet?.side === ME) {
    if (magnet.kind !== "swap") return magnetBoard(s, magnet);
    if (mine) return magnetSwap(s, magnet);
  }
  const rescue = s.rescueAsk?.[0];
  if (rescue?.side === ME)
    return answerPick({ title: "Cứu bồ", sub: "Chọn 1 quái thú trong bộ bài lấy lên tay", cards: rescue.picks.map((key) => monThe(s, key, key)) }, (key) => D.answerRescue(s, key as never));
  const haunt = s.hauntAsk?.[0];
  if (haunt?.side === ME)
    return answerPick(
      { title: "Quỷ ám", sub: "Chọn 1 kẻ địch để ám vĩnh viễn", cards: haunt.picks.flatMap((uid) => (s.players[FOE].field.some((unit) => unit?.uid === uid) ? [fieldThe(s, uid, FOE, uid, { so: undefined })] : [])) },
      (key) => D.answerHaunt(s, key),
    );
  if (s.rhinoAsk?.side === ME) {
    const ask = s.rhinoAsk;
    const id = ask.level >= 3 ? "te-giac-chien-binh" : "te-giac-hieu-thang";
    const mon = you.field.find((unit) => unit?.uid === ask.uid);
    const go = () => moi(D.answerRhino(s));
    return pick({
      title: "Tiến hoá",
      sub: `${monsterCard(id)?.name} · ${mon?.row === "back" && ask.slot >= 3 ? "Đứng hàng sau" : "Lên hàng trước"}`,
      cards: [monThe(s, "form", id)],
      preset: ["form"],
      onConfirm: go,
      onTimeout: go,
    });
  }

  const upkeep = mine && s.upkeep && s.turn === ME && s.gemCap !== ME && s.gemWarn !== ME ? you.field.find((unit) => unit && unit.uid === s.upkeep && unit.hp > 0) : null;
  if (upkeep && ["trieu-hoi-ac-ma", "quai-thu-thien-su", "slime-hoi-sinh"].includes(upkeep.cardId)) {
    const angel = upkeep.cardId === "quai-thu-thien-su";
    const name = angel ? "Cầu nguyện" : "Duy trì";
    return hoi({
      dau: askHead(name, upkeep.cardId),
      // Hai nút xếp ngang: web vẽ đảo thứ tự.
      nut: [
        { khoa: "khong", chu: "Rời sân", go: () => moi(D.answerUpkeep(s, false)) },
        { khoa: "ok", chu: upkeep.cardId === "slime-hoi-sinh" ? `Duy trì (${D.upkeepCost(s)} mana)` : name, chinh: true, go: () => moi(D.answerUpkeep(s, true)) },
      ],
    });
  }
  if (mine && s.gemCap === ME && s.turn === ME)
    return hoi({
      mana: true,
      dau: askHead("Giải phóng ma lực"),
      than: [askTagged("Cầu ma lực của bạn đã đầy. Bạn có đồng ý giải phóng ma lực không? Cầu giữ lại 2 mana, toàn bộ mana dư sẽ xuống mộ mana.")],
      nut: [
        { khoa: "khong", chu: "Không", go: () => moi(D.answerGemCap(s, false)) },
        { khoa: "ok", chu: "OK", chinh: true, go: () => moi(D.answerGemCap(s, true)) },
      ],
    });
  if (mine && s.gemWarn === ME && s.turn === ME)
    return hoi({
      mana: true,
      dau: askHead("Ma lực quá tải"),
      than: [askTagged('Bạn chỉ được dùng "Giải phóng ma lực" 1 lần trong mỗi trận đấu. Hãy cẩn thận với lượng ma lực đang quá tải của mình.')],
      nut: [{ khoa: "ok", chu: "OK", chinh: true, go: () => moi(D.answerGemWarn(s)) }],
    });
  // Còn câu Trả đòn thì web không cho kéo / quay (`canPlay`), lối ra là nút của Trả đòn (nút Bỏ): hiện bảng đó trước.
  const spinWaits = (s.reel?.phase === "wait" && (s.reel.kind ?? "prize") !== "gun") || (s.wheel && s.wheel.sector === null);
  if (mine && !s.fast && s.counterAsk && spinWaits) {
    const counter = counterBoard(s);
    if (counter) return counter;
  }
  if (s.reel && !s.fast) return reelBoard(s);
  if (!sangan && s.lurkAsk?.side === ME) return lurkBoard(s);
  if (s.recall?.side === ME) return recallBoard(s);

  if (mine) {
    if (s.swap && s.swap.side === ME && s.swap.locked) return swapPick(s);
    const sword = s.step === "main" ? s.echo ?? s.last ?? null : null;
    if (sword) return swordPick(s, sword);
    if (s.parley && s.step === "main" && D.parleyPicker(s) === ME) return parleyPick(s);
  }
  if (s.swordAsk && s.turn === ME) {
    const ask = s.swordAsk;
    const mon = you.field.find((unit) => unit?.uid === ask.uid);
    return hoi({
      dau: askHead(ask.dragon ? "Tiến hóa" : "Kiếm", mon?.cardId),
      than: [askTagged(ask.dragon ? D.dragonOfferLine() : D.swordAskLine(mon ?? ({ cardId: "" } as never)))],
      nut: [
        { khoa: "khong", chu: "Không", go: () => moi(D.answerSword(s, false)) },
        { khoa: "ok", chu: ask.dragon ? "Hiến tế" : "Dùng Kiếm", chinh: true, go: () => moi(D.answerSword(s, true)) },
      ],
    });
  }
  if (mine && s.legs && s.step === "main") {
    const ok = you.orb >= 1 && you.field.filter((unit, i) => !unit && (you.locked?.[i] ?? 0) === 0).length >= 1;
    const answer = (n: number) => moi(D.answerLegs(s, n));
    return hoi({
      dau: { ten: "Kén ngài", mau: P.SKILL_GLOW.active, anh: "ken-ngai", ai: "Quái thú" },
      than: [askLabel("ken-ngai", "legs")],
      nut: ok ? [{ khoa: "khong", chu: "Không", go: () => answer(0) }, { khoa: "ok", chu: "1 chân", chinh: true, go: () => answer(1) }] : [{ khoa: "ok", chu: "Không", chinh: true, go: () => answer(0) }],
    });
  }
  const bird = s.birdAsk ? you.field.find((unit) => unit?.uid === s.birdAsk?.uid) : null;
  if (bird)
    return hoi({
      dau: askHead("Tiến hoá", bird.cardId),
      than: [askTagged("Tiến hoá Harpie Lady thành?")],
      nut: [
        { khoa: "nu-chua-dieu-nhan", chu: "Nữ chúa điểu nhân", go: () => moi(D.evolveBird(s, "nu-chua-dieu-nhan")) },
        { khoa: "cong-chua-dieu-nhan", chu: "Công chúa điểu nhân", chinh: true, go: () => moi(D.evolveBird(s, "cong-chua-dieu-nhan")) },
      ],
    });
  const yesNo = (title: string, line: string, answer: (yes: boolean) => Duel) =>
    hoi({
      dau: askHead(title),
      than: [askTagged(line)],
      nut: [
        { khoa: "khong", chu: "Không", go: () => moi(answer(false)) },
        { khoa: "ok", chu: "OK", chinh: true, go: () => moi(answer(true)) },
      ],
    });
  if (s.plumeAsk && s.turn === ME) return yesNo("Roi điện", "Roi điện? Né đòn và trả 5 sát thương phép.", (yes) => D.answerPlume(s, yes));
  if (s.preyAsk && s.turn === ME) return yesNo("Kẻ săn mồi tử thần", "Ta là Kẻ săn mồi tử thần, tiêu hao 1 mana, cùng ta tiêu diệt hắn?", (yes) => D.answerPrey(s, yes));
  if (s.wheel && !s.fast) return wheelBoard(s);
  if (s.clockAsk?.side === ME) {
    return pick({
      title: "Đồng hồ khó đoán",
      seconds: null,
      nutOk: "Chọn",
      cards: [D.CLOCK_FIERCE, D.CLOCK_FRAIL].map((form) => monThe(s, form, form)),
      onConfirm: (form) => moi(D.chooseClock(s, form)),
    });
  }
  // Nhà ảo thuật hỗn mang: hết đếm thì lá hiện giữa sân, chọn hàng (chủ game 04/12).
  if (mine && s.step === "main" && !s.pending && you.chaos?.left === 0 && !D.envPause(you, "chaos")) {
    const free = (row: "front" | "back") =>
      P.ROW_SLOTS[row].find((slot: number) => {
        const next = D.chaosSummon(s, ME, slot as D.Slot);
        return next !== s && next.players[ME].field[slot]?.cardId === D.CHAOS_MAGE;
      });
    const go = (slot: number | undefined) => (slot === undefined ? null : () => moi(D.chaosSummon(s, ME, slot as D.Slot)));
    const at = { front: free("front"), back: free("back") };
    const front = go(at.front);
    const back = go(at.back);
    if (front || back)
      return rowsAsk(askHead(monsterCard(D.CHAOS_MAGE)!.name, D.CHAOS_MAGE), front, back, undefined, [], [monThe(s, "lá", D.CHAOS_MAGE)], undefined, { i: -1, o: { front: at.front ?? null, back: at.back ?? null } });
  }
  if (mine && !s.fast && s.counterAsk) return counterBoard(s);
  return null;
};
