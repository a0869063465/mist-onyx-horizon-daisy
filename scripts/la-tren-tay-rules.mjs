// Lá trên tay chịu luật như trên sân (chủ game 22/12, ĐÃ CHỐT): (1) chết trên tay vẫn kích hiệu ứng khi bị tiêu diệt của chính nó;
// (2) hạn Hồi sinh quái thú vẫn đếm trên tay, hết hạn thì vào mộ; (3) Virus ăn mòn hạ lá trên tay hoặc trong bộ bài thì lá vào mộ,
// Gương của các linh hồn kích; (4) Giải giới vẫn đếm lượt trên tay, vĩnh viễn thì về tay bao nhiêu lần vẫn còn, kể cả Chị em Harpie;
// (5) Slime hồi sinh hết máu trên tay thì hồi sinh ngay tại chỗ; (6) Kén ngài trên tay đếm ngược, dưới 0 thì bị phá huỷ, không tự nở;
// (7) quái ngoài bộ triệu hồi từ tay tốn 1 mana; quái token về tay thì bị huỷ;
// (8) Gã hề đáng sợ đếm ngược trên tay, về 0 thì hết mà quái còn; Gaia đang băng hỗn mang về tay thì trở lại bình thường; (9) Chân kén
// mất theo Kén ngài; (10) về bộ bài thì thành lá không trạng thái, chỉ giữ máu đã mất, đánh ra như mới triệu hồi.
// Chạy từ thư mục repo: node scripts/la-tren-tay-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { bamOk } from "./bam-ok.mjs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = bamOk(await server.ssrLoadModule("/src/lib/duel.ts"));
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const PLAIN = "may-chem";
const BIG4 = "thuong-quan-long";
const GILFER = "ac-quy-gilfer";
const BERFO = "berfomet";
const KURI = "cuc-bong-ma-quai";
const SIS = "chi-em-harpie";
const BETA = "chien-binh-nam-cham-beta";
const card = (id) => C.monsterCard(id);
const pile = (id, extra = {}) => ({ id, hp: card(id).hp, maxHp: card(id).hp, ...extra });
const mon = (uid, cardId, extra = {}) => {
  const c = card(cardId);
  assert.ok(c, cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, bleed: 0, vulnerable: 0, curse: false, noBlock: false, charge: 0, held: false, copy: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, dim: false, used: false, ...extra };
};
/** Lá `id` đã từng ra sân, nằm trên tay; `extra` là trạng thái đã lưu, `top` là trường của chính lá. */
const worn = (id, extra = {}, top = {}) => {
  const { uid: _uid, ...saved } = mon("x", id, extra);
  return { id, hp: saved.hp, maxHp: saved.maxHp, saved, ...top };
};
function board(mine, theirs, me = {}, them = {}) {
  const s = D.createDuel({ monsters: [PLAIN, PLAIN, PLAIN], spells: ["phuc-kich", "phuc-kich"] }, "test");
  const row = (list) => Array.from({ length: 6 }, (_, i) => (list[i] ? { ...list[i], ...(i >= 3 ? { row: "back" } : {}) } : null));
  const base = { hand: [], tolls: [], reserve: [], monsterDeck: [], spellDeck: [], order: undefined, spent: [], orb: 3, flask: 0, stars: 7, draws: 1, mirror: 0, summons: 0, fresh: [], env: undefined, sea: false };
  const players = s.players.map((p, i) => ({ ...p, ...base, field: row(i === 0 ? mine : theirs), ...(i === 0 ? me : them) }));
  return { ...s, mode: "test", players, turn: 0, round: 0, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, gemCap: null, gemWarn: null, turns: 3, clock: 3 };
}
const said = (s) => s.log.join("\n");
const live = (s) => s.players.map((p) => p.field.filter(Boolean));
const find = (s, uid) => s.players.flatMap((p) => p.field).find((m) => m?.uid === uid) ?? null;
const inHand = (s, side, id) => s.players[side].reserve.filter((c) => c.id === id);
const rounds = (s, n = 1) => {
  for (let i = 0; i < n; i += 1) {
    const clock = s.clock;
    for (let k = 0; k < 4 && s.clock === clock; k += 1) s = D.endTurn({ ...s, gemCap: null, gemWarn: null, upkeep: null, players: s.players.map((p) => ({ ...p, orb: 1, flask: 0 })) });
    assert.equal(s.clock, clock + 1, "hết lượt chung: " + said(s));
  }
  return s;
};
/** Đếm bản lá trong mộ. */
const buried = (s, side, id) => (s.players[side].spent ?? []).filter((x) => x === id).length;
const mirror = (s) => ({ ...s, mirrorSeen: [[...s.players[0].spent], [...s.players[1].spent]] });
const main = (s, turn) => ({ ...s, turn, round: turn, step: "main", hold: null, pending: null, players: s.players.map((p) => ({ ...p, orb: 3, summons: 0, stars: 7 })) });
/** Đẩy quái địch `uid` về tay bằng Hoán vị từ trường của Beta (bên 0). */
function push(s, uid) {
  s = main({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, reserve: [pile(BETA), ...p.reserve] } : p)) }, 0);
  const slot = s.players[0].field.findIndex((m) => !m);
  s = D.summon(s, 0, slot);
  const code = D.magnetChoices(s).find((c) => c.verb === "hand" && c.uid === uid)?.code;
  assert.ok(code, "chọn được đẩy về tay: " + said(s));
  return D.answerMagnet(s, code);
}
const DEADLY = { hp: 1, maxHp: 5, poison: { stacks: 3, left: 3, perfect: false, from: 0, kind: "giant" } };

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.stack.split("\n").slice(0, 7).join("\n  ")); }
}

test("Chết trên tay: Ác quỷ Gilfer mở Quỷ ám, chọn 1 kẻ địch thì ám được", () => {
  for (const who of [0, 1]) {
    const foes = [mon("a", PLAIN, { hp: 30, maxHp: 30 }), mon("b", BIG4, { hp: 30, maxHp: 30 })];
    const hold = { reserve: [worn(GILFER, DEADLY)] };
    const s = rounds(who === 0 ? board([], foes, hold) : board(foes, [], {}, hold));
    assert.equal(buried(s, who, GILFER), 1, said(s));
    assert.equal(s.hauntAsk?.length, 1, said(s));
    assert.equal(s.hauntAsk[0].side, who);
    assert.deepEqual([...s.hauntAsk[0].picks].sort(), ["a", "b"]);
    assert.match(s.live, /Quỷ ám/);
    const done = D.answerHaunt(s, "b");
    assert.equal(find(done, "b").haunt.from, who);
    assert.equal(done.hauntAsk ?? null, null);
  }
});

test("Chết trên tay: Gilfer không có kẻ địch thì chỉ báo; đang bị Giải giới thì Quỷ ám tắt như trên sân", () => {
  const none = rounds(board([], [], { reserve: [worn(GILFER, DEADLY)] }));
  assert.equal(none.hauntAsk ?? null, null);
  assert.match(none.live, /không có kẻ địch nào để ám/);
  const numb = rounds(board([], [mon("a", PLAIN, { hp: 30, maxHp: 30 })], { reserve: [worn(GILFER, DEADLY, { numbed: "ever" })] }));
  assert.equal(buried(numb, 0, GILFER), 1);
  assert.equal(numb.hauntAsk ?? null, null);
});

test("Chết trên tay: Berfomet còn công tích thì Cuồng nộ ra đòn cuối lên kẻ địch mạnh nhất", () => {
  const s = rounds(board([], [mon("a", BIG4, { hp: 30, maxHp: 30, def: 0, mdef: 0 })], { reserve: [worn(BERFO, { ...DEADLY, wrath: { p: 3, s: 0 } })] }));
  assert.equal(buried(s, 0, BERFO), 1);
  assert.ok(find(s, "a").hp < 30, said(s));
  assert.match(s.live, /Cuồng nộ/);
  assert.equal(s.wrathHit?.to, "a");
  const calm = rounds(board([], [mon("a", BIG4, { hp: 30, maxHp: 30 })], { reserve: [worn(BERFO, DEADLY)] }));
  assert.equal(find(calm, "a").hp, 30, "không có công tích thì không ra đòn");
});

test("Chết trên tay: Kuriboh đã kích Cấp số nhân thì 2 Kuriboh mới vào ô trống", () => {
  const s = rounds(board([mon("z", BIG4, { hp: 30, maxHp: 30 })], [], { reserve: [worn(KURI, { ...DEADLY, mult: true })] }));
  assert.equal(live(s)[0].filter((m) => m.cardId === KURI).length, 2, said(s));
  assert.match(s.live, /Cấp số nhân: 2/);
  const full = rounds(board(Array.from({ length: 6 }, (_, i) => mon(`z${i}`, BIG4, { hp: 30, maxHp: 30 })), [], { reserve: [worn(KURI, { ...DEADLY, mult: true })] }));
  assert.equal(live(full)[0].length, 6);
});

test("Hồi sinh quái thú: về tay vẫn đếm lượt như trên sân, hết hạn thì vào mộ, Gương của các linh hồn kích", () => {
  const field = board([], [mon("f", BIG4, { hp: 9, maxHp: 9, revive: 3 })]);
  const home = push(field, "f");
  assert.equal(inHand(home, 1, BIG4)[0].revive, 3);
  const one = rounds(home);
  assert.equal(inHand(one, 1, BIG4)[0].revive, 2);
  assert.equal(find(rounds(field), "f").revive, 2, "trên sân cùng nhịp");
  const two = rounds(one);
  assert.equal(inHand(two, 1, BIG4)[0].revive, 1);
  const ready = mirror({ ...two, players: two.players.map((p, i) => (i === 1 ? { ...p, soulMirror: true } : p)) });
  const three = rounds(ready);
  assert.equal(inHand(three, 1, BIG4).length, 0, said(three));
  assert.equal(buried(three, 1, BIG4), 1);
  assert.equal(ready.players[0].hp - three.players[0].hp, 1);
  assert.match(said(three), /Hết thời gian hồi sinh: .* về mộ/);
});

test("Hồi sinh quái thú: ra sân lại giữ số lượt còn lại rồi hết hạn trên sân; lá thường không có hạn", () => {
  const home = rounds(push(board([], [mon("f", BIG4, { hp: 9, maxHp: 9, revive: 3 })]), "f"));
  const s = D.summon(main(home, 1), home.players[1].reserve.findIndex((p) => p.id === BIG4), 0);
  const m = s.players[1].field.find((u) => u?.cardId === BIG4);
  assert.equal(m?.revive, 2, said(s));
  assert.equal(rounds(s).players[1].field.find((u) => u?.cardId === BIG4)?.revive, 1);
  const end = rounds(s, 2);
  assert.ok(!end.players[1].field.some((u) => u?.cardId === BIG4));
  assert.equal(buried(end, 1, BIG4), 1);
  const plain = push(board([], [mon("f", BIG4)]), "f");
  assert.equal(inHand(plain, 1, BIG4)[0].revive, undefined);
  assert.equal(inHand(rounds(plain, 3), 1, BIG4).length, 1);
});

test("Hồi sinh quái thú: Gilfer hết hạn trên tay xử như hết hạn trên sân", () => {
  const foe = [mon("a", PLAIN, { hp: 30, maxHp: 30 })];
  const field = rounds(board([mon("g", GILFER, { revive: 1 })], foe));
  const hand = rounds(board([], foe, { reserve: [worn(GILFER, {}, { revive: 1 })] }));
  assert.equal(buried(field, 0, GILFER), 1);
  assert.equal(buried(hand, 0, GILFER), 1);
  assert.deepEqual(hand.hauntAsk?.map((x) => x.side), field.hauntAsk?.map((x) => x.side));
});

test("Virus ăn mòn: hạ lá trên tay hoặc trong bộ bài thì lá vào mộ và Gương của các linh hồn kích; chưa hạ thì không", () => {
  for (const zone of ["reserve", "monsterDeck"]) {
    const make = (hp) => mirror({ ...board([], [], { soulMirror: true }, { [zone]: [pile(BIG4, { hp })], soulMirror: true }), virus: { owner: 0 } });
    const s0 = make(2);
    const s = rounds(s0);
    assert.equal(s.players[1][zone].length, 0, zone + said(s));
    assert.equal(buried(s, 1, BIG4), 1, zone);
    assert.equal(s0.players[0].hp - s.players[0].hp, 2, `${zone}: 2 lá Gương\n` + said(s));
    assert.equal(s0.players[1].hp, s.players[1].hp);
    assert.match(s.corrosions.at(-1).line, /bị hạ/);
    const a0 = make(30);
    const alive = rounds(a0);
    assert.equal(buried(alive, 1, BIG4), 0);
    assert.equal(a0.players[0].hp, alive.players[0].hp);
  }
});

test("Virus ăn mòn: hạ Gilfer trên tay thì Quỷ ám kích; Giải thoát linh hồn kéo lá cùng tên", () => {
  const s = rounds({ ...board([mon("a", PLAIN, { hp: 30, maxHp: 30 })], [], {}, { reserve: [pile(GILFER, { hp: 1 })] }), virus: { owner: 0 } });
  assert.equal(buried(s, 1, GILFER), 1);
  assert.deepEqual(s.hauntAsk?.map((x) => [x.side, x.picks]), [[1, ["a"]]]);
  const d = rounds({ ...board([], [], { soulWall: true }, { reserve: [pile(BIG4, { hp: 1 })] }), virus: { owner: 0 } });
  assert.equal(buried(d, 1, BIG4), 1);
  const both = rounds({ ...board([], [], { soulWall: true }, { reserve: [pile(BIG4, { hp: 1 }), pile(BIG4, { hp: 1 })] }), virus: { owner: 0 } });
  assert.equal(buried(both, 1, BIG4), 2);
  assert.equal(inHand(both, 1, BIG4).length, 0);
});

test("Giải giới 1 lượt: về tay ra lại cùng lượt vẫn bị; hết lượt trên tay thì mất, ra sân bình thường", () => {
  const s = push(D.disarmMon(board([], [mon("f", BIG4, { hp: 9, maxHp: 9, atk: 9 })]), 1, "f", "Giải giới"), "f");
  const at = (x) => x.players[1].reserve.findIndex((p) => p.id === BIG4);
  const same = D.summon(main(s, 1), at(s), 0).players[1].field[0];
  assert.ok(same.disarm);
  assert.equal(same.atk, card(BIG4).atk);
  const later = rounds(s);
  const free = D.summon(main(later, 1), at(later), 0).players[1].field[0];
  assert.equal(free.disarm, undefined);
  assert.equal(free.atk, 9);
});

test("Giải giới nhiều lượt: đếm chung tay và sân", () => {
  const s = board([], [], {}, { reserve: [worn(BIG4, { atk: 9 }, { numbed: 3 })] });
  const one = rounds(s);
  assert.equal(inHand(one, 1, BIG4)[0].numbed, 2);
  const out = D.summon(main(one, 1), 0, 0);
  assert.ok(out.players[1].field[0].disarm);
  const two = rounds(out);
  assert.ok(two.players[1].field[0].disarm, "còn 1 lượt");
  const three = rounds(two);
  assert.equal(three.players[1].field[0].disarm, undefined);
  assert.equal(three.players[1].field[0].atk, 9);
});

test("Giải giới vĩnh viễn: qua lượt trên sân, trên tay, lên xuống nhiều lần vẫn không mất", () => {
  let s = board([], [], {}, { reserve: [worn(BIG4, { atk: 9, hp: 12, maxHp: 12 }, { numbed: "ever" })] });
  for (let i = 0; i < 2; i += 1) {
    s = rounds(s, 2);
    assert.equal(inHand(s, 1, BIG4)[0].numbed, "ever");
    s = D.summon(main(s, 1), s.players[1].reserve.findIndex((p) => p.id === BIG4), 0);
    s = rounds(s, 2);
    const m = s.players[1].field[0];
    assert.ok(m?.disarm?.ever, said(s));
    assert.equal(m.atk, card(BIG4).atk);
    s = { ...s, players: s.players.map((p, k) => (k === 0 ? { ...p, field: p.field.map(() => null) } : p)) };
    s = push(s, m.uid);
  }
  assert.equal(inHand(s, 1, BIG4)[0].numbed, "ever");
});

test("Chị em Harpie: ra sân lại không thoát Giải giới, hết lượt thì mỗi lá về đúng lá của mình; vĩnh viễn thì còn mãi", () => {
  const born = D.summon(board([], [], {}, { reserve: [pile(SIS)] }), 0, 0);
  let s = D.summon(main(board([], [], {}, { reserve: [pile(SIS)] }), 1), 0, 0);
  assert.equal(live(s)[1].length, 3, said(s) + said(born));
  s = { ...s, wileAsk: null, birdAsk: null, players: s.players.map((p) => ({ ...p, field: p.field.map((m) => m && { ...m, atk: 7, ...(m.kin ? { kin: { ...m.kin, base: { ...m.kin.base, atk: 7 } } } : {}) }) })) };
  const uid = live(s)[1][0].uid;
  s = push(D.disarmMon(s, 1, uid, "Giải giới"), uid);
  // Hai chị em còn lại rời sân cùng ở việc kế tiếp (luật cũ của nhóm), dọn sẵn để có ô ra lại.
  s = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, field: p.field.map(() => null), summons: 0 } : p)) };
  assert.equal(inHand(s, 1, SIS).length, 1, said(s));
  assert.equal(inHand(s, 1, SIS)[0].numbed, 1);
  const at = (x) => x.players[1].reserve.findIndex((p) => p.id === SIS);
  const again = D.summon(main(s, 1), at(s), 0);
  assert.deepEqual(live(again)[1].map((m) => [Boolean(m.disarm), m.atk]), [[true, 4], [true, 4], [true, 4]], said(again));
  const next = rounds({ ...again, wileAsk: null });
  assert.deepEqual(live(next)[1].map((m) => m.disarm), [undefined, undefined, undefined]);
  assert.deepEqual(live(next)[1].map((m) => m.atk), [7, 7, 7]);
  assert.equal(new Set(live(next)[1].map((m) => m.cardId)).size, 3, "vẫn là 3 chị em khác nhau");
  const later = rounds(s);
  assert.ok(live(D.summon(main(later, 1), at(later), 0))[1].every((m) => !m.disarm && m.atk === 7));
  const ever = D.summon(main({ ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, reserve: p.reserve.map((x) => (x.id === SIS ? { ...x, numbed: "ever" } : x)) } : p)) }, 1), at(s), 0);
  assert.ok(live(rounds({ ...ever, wileAsk: null }, 2))[1].every((m) => m.disarm?.ever));
});

test("Đồng hồ: về tay về Đồng hồ khó đoán vẫn giữ Giải giới và hạn hồi sinh", () => {
  const s = push(D.disarmMon(board([], [mon("f", D.CLOCK ?? "dong-ho-kho-doan", { revive: 2 })]), 1, "f", "Giải giới"), "f");
  const held = s.players[1].reserve.at(-1);
  assert.deepEqual([held.numbed, held.revive], [1, 2]);
  const m = D.summon(main(s, 1), s.players[1].reserve.length - 1, 0).players[1].field[0];
  assert.ok(m?.disarm, said(s));
  assert.equal(m.revive, 2);
});

test("Slime hồi sinh: hết máu trên tay thì hồi sinh ngay, vẫn trên tay, không vào mộ, Gương không kích", () => {
  const SL = D.SLIME;
  const s0 = mirror(board([], [], { reserve: [pile(PLAIN), worn(SL, { ...DEADLY, slimeLives: 1, stun: 9 })], soulMirror: true }));
  const s = rounds(s0);
  const [held] = inHand(s, 0, SL);
  assert.ok(held, said(s));
  assert.equal(s.players[0].reserve.indexOf(held), 1, "giữ chỗ trên tay");
  assert.deepEqual([held.hp, held.maxHp, held.saved.slimeLives, held.saved.poison, held.saved.stun], [card(SL).hp, card(SL).hp, 2, undefined, 0]);
  assert.equal(buried(s, 0, SL), 0);
  assert.equal(s.players[1].hp, s0.players[1].hp);
  assert.equal(s.handHits.hits[0].dead, false);
  assert.match(said(s), /hồi sinh ngay trên tay/);
  const out = D.summon(main(s, 0), 1, 0).players[0].field[0];
  assert.deepEqual([out.cardId, out.slimeLives, out.hp], [SL, 2, card(SL).hp]);
  // Đang sống nhờ Hồi sinh quái thú thì chết thật, như trên sân.
  assert.equal(buried(rounds(board([], [], { reserve: [worn(SL, DEADLY, { revive: 3 })] })), 0, SL), 1);
});

const KEN = "ken-ngai";
const ken = (uid, level, extra = {}) => mon(uid, KEN, { level, dim: true, noBlock: true, ...extra });

test("Kén ngài về tay: số đếm giảm 1 ngay; từ 0 thì dưới 0, bị phá huỷ vào mộ và Gương kích", () => {
  const s = push(board([], [ken("k", 3)]), "k");
  assert.equal(inHand(s, 1, KEN)[0].saved.level, 2, said(s));
  const one = push(board([], [ken("k", 1)]), "k");
  assert.equal(inHand(one, 1, KEN)[0].saved.level, 0, "ở 0 vẫn còn");
  const s0 = board([], [ken("k", 0)], { soulMirror: true }, {});
  const gone = push(mirror(s0), "k");
  assert.equal(inHand(gone, 1, KEN).length, 0);
  assert.equal(buried(gone, 1, KEN), 1);
  // Gương kích ngay trong việc này nên dòng cuối là của Gương; dòng phá huỷ đứng ngay trước nó.
  assert.match(gone.log.at(-2), /bị phá huỷ/);
  assert.match(gone.log.at(-1), /Gương của các linh hồn/);
  assert.equal(gone.players[0].hp, s0.players[0].hp - 1);
  assert.equal(rounds(gone).players[1].hp, gone.players[1].hp);
});

test("Kén ngài trên tay: đúng nhịp +1 ở sân thì trừ 1, dưới 0 thì vào mộ và Gương kích, không bao giờ nở", () => {
  for (const who of [0, 1]) {
    const field = who === 0 ? board([ken("k", 2)], []) : board([], [ken("k", 2)]);
    const hand = { reserve: [worn(KEN, { level: 2 })] };
    let f = field;
    let h = mirror(who === 0 ? board([], [], { ...hand, soulMirror: true }) : board([], [], { soulMirror: true }, hand));
    const hp = h.players[1 - who].hp;
    for (let i = 0; i < 12; i += 1) {
      const up = find(f, "k")?.cardId === KEN ? find(f, "k").level - 2 : null;
      const held = inHand(h, who, KEN)[0];
      if (up !== null && up <= 2) assert.equal(held?.saved.level, 2 - up, `lượt ${i}`);
      f = rounds(f);
      h = rounds(h);
    }
    assert.equal(inHand(h, who, KEN).length, 0);
    assert.equal(buried(h, who, KEN), 1);
    assert.equal(hp - h.players[1 - who].hp, 1);
  }
});

test("Kén ngài đủ mốc trên tay: không tự nở, bị hạ cách khác cũng vào mộ", () => {
  const ripe = rounds(board([], [], { reserve: [worn(KEN, { level: 9 })] }), 2);
  assert.equal(inHand(ripe, 0, KEN).length, 1);
  assert.equal(live(ripe)[0].length, 0);
  const sick = rounds(board([], [], { reserve: [worn(KEN, { ...DEADLY, level: 5 })] }));
  assert.equal(buried(sick, 0, KEN), 1, said(sick));
  assert.equal(live(sick)[0].length, 0);
  const virus = rounds({ ...board([], [], {}, { reserve: [worn(KEN, { hp: 1, level: 5 })] }), virus: { owner: 0 } });
  assert.equal(buried(virus, 1, KEN), 1, said(virus));
  assert.equal(live(virus)[1].length, 0);
});

test("Kén ngài ra sân lại: tốn 1 mana, giữ số đếm, đếm +1 như thường, không đánh không chặn", () => {
  const s = board([], [], { reserve: [worn(KEN, { level: 2 })] });
  const out = D.summon(s, 0, 0);
  const m = out.players[0].field[0];
  assert.deepEqual([m?.cardId, m?.level, m?.dim, m?.noBlock], [KEN, 2, true, true], said(out));
  assert.equal(out.players[0].orb, 2);
  assert.equal(rounds(out, 4).players[0].field[0].level > 2, true);
});

/** Quái ngoài bộ bậc 2 (chủ game 22/12): 2 mana; mọi lá ngoài bộ khác là bậc 1, 1 mana. */
const TIER2 = ["khong-lo-thu-linh", "phu-thuy-bac-thay", "hoa-mang-xa-tu-than", "te-giac-chien-binh", "ngai-khong-lo", "ngai-nu-hoang", "ngai-hoan-my"];
test("Mana quái ngoài bộ: bậc 1 là 1 mana, bậc 2 là 2 mana, quái token 0", () => {
  for (const c of C.FORMS) assert.equal(c.gems, C.isToken(c) ? 0 : TIER2.includes(c.id) ? 2 : 1, c.name);
  for (const id of TIER2) assert.equal(D.pileGems({ id }), 2, id);
  // Tê giác nằm tay giữ id Tê giác bé con: tính theo dạng đang có.
  assert.deepEqual([1, 2, 3].map((level) => D.pileGems(worn("te-giac-be-con", { level }))), [0, 1, 2]);
});

test("Quái ngoài bộ triệu hồi từ tay trả đúng mana theo bậc, thiếu mana thì không ra được (cả Chị em Harpie, Tê giác đã tiến hoá)", () => {
  for (const [id, extra, cost] of [["ngai-khong-lo", {}, 2], ["ngai-nu-hoang", {}, 2], ["ngai-hoan-my", {}, 2], ["hoa-mang-xa-tu-than", {}, 2], ["hoa-ac-ma", {}, 1], ["soi-con", {}, 1], ["ken-ngai", {}, 1], [SIS, {}, 1], ["te-giac-be-con", { level: 2 }, 1], ["te-giac-be-con", { level: 3 }, 2]]) {
    const s = board([], [], { reserve: [worn(id, extra)], stars: 8 });
    const ok = D.summon(s, 0, 0);
    assert.ok(live(ok)[0].length > 0, id + said(ok));
    assert.equal(ok.players[0].orb, 3 - cost, id);
    const poor = D.summon({ ...s, players: s.players.map((p) => ({ ...p, orb: cost - 1 })) }, 0, 0);
    assert.equal(live(poor)[0].length, 0, id);
    assert.equal(poor.players[0].reserve.length, 1);
  }
  const baby = D.summon(board([], [], { reserve: [pile("te-giac-be-con")] }), 0, 0);
  assert.equal(baby.players[0].orb, 3, "Tê giác bé con vẫn 0 mana");
});

test("Quái token về tay thì bị huỷ: không lên tay, không vào mộ (Hoán vị từ trường, Thế thân, Hoán đổi)", () => {
  const tokens = [mon("t", "chan-ken", { host: "k" }), mon("t", "te-le-cua-ac-quy", { hp: 5, maxHp: 5 }), mon("t", PLAIN, { wraith: { of: "g" }, hp: 5, maxHp: 5 }), mon("t", KURI, { copy: true })];
  for (const token of tokens) {
    const mine = token.wraith ? [mon("g", PLAIN, { reft: "t", hp: 30, maxHp: 30 })] : [];
    const s = push(board(mine, [token]), "t");
    const name = token.cardId + (token.copy ? " (bản sao)" : token.wraith ? " (linh hồn)" : "");
    assert.equal(find(s, "t"), null, name);
    assert.deepEqual([s.players[1].reserve.length, s.players[1].monsterDeck.length, s.players[1].spent.length], [0, 0, 0], name + said(s));
    // Thế thân: token bị đánh, Thế thân ra thay, token không lên tay.
    const b = board([mon("a", BIG4, { hp: 30, maxHp: 30 }), ...mine], [token], {}, { reserve: [pile("the-than-cua-shien")] });
    const swung = D.attackMonster(b, "a", "t");
    if (!D.canStandHand({ ...swung }, 1)) continue;
    const stood = D.standIn(swung, 0);
    assert.equal(stood.players[1].reserve.length, 0, name + said(stood));
    assert.deepEqual(stood.players[1].spent, [], name);
  }
  // Hoán đổi với quái dự bị.
  const b = board([mon("a", BIG4, { hp: 30, maxHp: 30 })], [mon("t", "te-le-cua-ac-quy", { hp: 5, maxHp: 5 })], {}, { reserve: [pile(PLAIN)], hand: ["hoan-doi"], tolls: [false] });
  const cast = D.castSpell(D.attackMonster(b, "a", "t"), 0, "t");
  assert.ok(cast.swap, said(cast));
  const done = D.answerSwap ? D.answerSwap(cast, "r:0") : D.pickSwap(cast, "r:0");
  assert.equal(done.players[1].reserve.length, 0, said(done));
  assert.ok(done.players[1].field.some((m) => m?.cardId === PLAIN));
  assert.ok(!done.players[1].spent.includes("te-le-cua-ac-quy"));
});

test("Đánh cắp linh hồn: quái gốc bị đẩy về tay thì linh hồn tan, không vào mộ, quái gốc hết giải giới và trói chân", () => {
  const soul = mon("w", BIG4, { wraith: { of: "g" }, hp: 1, maxHp: 1 });
  const s = rounds(push(board([soul], [mon("g", BIG4, { reft: "w", hp: 20, maxHp: 20 })]), "g"));
  const [held] = inHand(s, 1, BIG4);
  assert.ok(held, said(s));
  assert.deepEqual([held.saved.reft, held.numbed], [undefined, undefined]);
  assert.equal(find(s, "w"), null);
  assert.deepEqual([s.players[0].spent, s.players[1].spent], [[], []]);
});

const CLOWN = "ga-he-dang-so";
test("Gã hề đáng sợ: về tay năng lượng -1, mỗi lượt trên tay -1, về 0 thì hết nhưng quái còn", () => {
  const s = push(board([], [mon("g", CLOWN, { charge: 3, held: true })]), "g");
  const got = [inHand(s, 1, CLOWN)[0].saved.charge];
  assert.equal(inHand(s, 1, CLOWN)[0].saved.held, false);
  let n = s;
  // Đúng nhịp Gã hề trên sân tích thêm 1: hết lượt chung do chủ nó mở.
  for (let i = 0; i < 6; i += 1) { n = rounds(n); got.push(inHand(n, 1, CLOWN)[0]?.saved.charge); }
  assert.deepEqual(got, [2, 2, 1, 1, 0, 0, 0], said(n));
  assert.equal(buried(n, 1, CLOWN), 0);
  // Ra sân đếm từ số còn lại.
  const mine = rounds(board([], [], { reserve: [worn(CLOWN, { charge: 4 })] }));
  assert.equal(inHand(mine, 0, CLOWN)[0].saved.charge, 3);
  assert.equal(D.summon(main(mine, 0), 0, 0).players[0].field[0].charge, 3);
  // Giải giới: số đứng yên, hết Giải giới thì chạy tiếp.
  const one = rounds(board([], [], { reserve: [worn(CLOWN, { charge: 4 }, { numbed: 1 })] }));
  assert.equal(inHand(one, 0, CLOWN)[0].saved.charge, 4);
  assert.equal(inHand(rounds(one, 2), 0, CLOWN)[0].saved.charge, 3);
});

test("Hắc ám kỵ sĩ Gaia đang băng qua hỗn mang về tay: trở lại bình thường, mất tiến độ, giữ máu đã mất", () => {
  const G = D.GAIA, c = card(G);
  const s = push(board([], [mon("g", G, { path: 3, fed: 2, atk: 0, def: 0, mdef: 0, hp: c.hp - 1, dim: true })]), "g");
  const [held] = inHand(s, 1, G);
  assert.deepEqual([held.saved.path, held.saved.fed, held.saved.atk, held.saved.def, held.saved.mdef, held.hp], [undefined, undefined, c.atk, c.def, c.mdef, c.hp - 1], said(s));
  const later = rounds(s, 4);
  assert.equal(inHand(later, 1, G)[0].id, G);
});

test("Kén ngài về tay thì Chân kén mất theo, không vào mộ; Chân kén của kén khác còn", () => {
  const legs = (uid, host) => mon(uid, "chan-ken", { host, dim: true, noBlock: true });
  const s = push(board([], [ken("k", 3), legs("l", "k"), ken("k2", 1), legs("l2", "k2")]), "k");
  assert.deepEqual([find(s, "l"), Boolean(find(s, "l2")), Boolean(find(s, "k2"))], [null, true, true]);
  assert.deepEqual(s.players[1].spent, []);
  const gone = push(board([], [ken("k", 0), legs("l", "k")]), "k");
  assert.equal(find(gone, "l"), null);
  assert.deepEqual(gone.players[1].spent, [KEN]);
});

/** Thần gió của bên 0 thổi quái địch `uid` về bộ bài; trả lá đó (đối thủ có thể vừa rút lại lên tay). */
function blow(theirs, uid, id) {
  let s = D.useSkill(board([mon("gio", "than-gio")], theirs), "gio", uid, 0);
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  const got = [...s.players[1].monsterDeck, ...s.players[1].reserve].filter((c) => c.id === id);
  assert.equal(got.length, 1, said(s));
  return { s, held: got[0] };
}

test("Về bộ bài: thành lá không trạng thái, chỉ giữ máu đã mất, không vượt máu trên lá", () => {
  const c = card(BIG4);
  const { held } = blow([mon("a", BIG4, { hp: 2, maxHp: 12, atk: 9, stun: 3, poison: DEADLY.poison, haunt: { from: 0 }, raised: { atk: 5, def: 0, mdef: 0, hp: 5 } })], "a", BIG4);
  assert.deepEqual(held, { id: BIG4, hp: 2, maxHp: c.hp });
  const big = blow([mon("a", BIG4, { hp: 12, maxHp: 12 })], "a", BIG4).held;
  assert.deepEqual([big.hp, big.maxHp], [c.hp, c.hp]);
  // Giải giới vĩnh viễn cũng là trạng thái: về bộ thì hết.
  const numb = D.disarmMon(board([], [mon("a", BIG4)]), 1, "a", "Giải giới").players[1].field[0];
  assert.equal(blow([{ ...numb, disarm: { ...numb.disarm, ever: true } }], "a", BIG4).held.numbed, undefined);
  const out = D.summon(board([], [], { reserve: [held] }), 0, 0).players[0].field[0];
  assert.deepEqual([out.hp, out.maxHp, out.atk, out.stun, out.poison], [2, c.hp, c.atk, 0, undefined]);
  // Gã hề mất năng lượng, Tê giác đã tiến hoá vẫn là dạng đó với chỉ số gốc.
  assert.equal(blow([mon("a", CLOWN, { charge: 5 })], "a", CLOWN).held.saved, undefined);
  const rhino = blow([mon("a", "te-giac-be-con", { level: 3, atk: 20, rush: 4, hp: 3, stun: 2 })], "a", "te-giac-be-con").held;
  assert.deepEqual([rhino.saved.level, rhino.saved.atk, rhino.saved.rush, rhino.saved.stun, rhino.hp], [3, card("te-giac-chien-binh").atk, undefined, 0, 3]);
});

test("Kén ngài về bộ bài: Chân kén mất theo; đánh ra đếm lại từ 0, tốn 1 mana, được hỏi mọc Chân kén rồi mới nhường lượt", () => {
  const { s, held } = blow([ken("k", 5, { hp: 1 }), mon("l", "chan-ken", { host: "k" })], "k", KEN);
  assert.equal(find(s, "l"), null);
  assert.deepEqual(held, { id: KEN, hp: 1, maxHp: card(KEN).hp });
  const out = D.summon(board([], [], { reserve: [held] }), 0, 0);
  const m = out.players[0].field[0];
  assert.deepEqual([m.level, m.hp, m.dim, m.noBlock, out.players[0].orb, out.legs, out.turn], [0, 1, true, true, 2, m.uid, 0], said(out));
  const grown = D.answerLegs(out, 1);
  assert.equal(grown.players[0].field.filter((x) => x?.cardId === "chan-ken" && x.host === m.uid).length, 1, said(grown));
  assert.deepEqual([grown.players[0].orb, grown.legs, grown.turn], [1, null, 1]);
  assert.equal(D.answerLegs(out, 0).turn, 1);
  assert.equal(rounds({ ...grown, turn: 0, round: 0 }, 2).players[0].field[0].level > 0, true);
  // Từ tay ra (chưa về bộ) thì giữ số đếm, không hỏi lại.
  assert.equal(D.summon(board([], [], { reserve: [worn(KEN, { level: 2 })] }), 0, 0).legs ?? null, null);
});

test("Hoá kén: hỏi mọc Chân kén lúc còn quyền, trả lời xong mới nhường lượt", () => {
  const s = D.useSkill(board([mon("w", "sau-non")], []), "w", null, 0);
  assert.deepEqual([s.turn, s.legs], [0, "w"]);
  const a = D.answerLegs(s, 1);
  assert.equal(a.players[0].field.some((x) => x?.cardId === "chan-ken"), true, said(a));
  assert.equal(a.turn, 1);
});

test("Lá trên tay trả về bộ bài (Thu hồi quái thú) cũng sạch trạng thái; Chị em Harpie bị thổi thì cả nhóm rời sân, không bị hạ", () => {
  for (let k = 0; k < 6; k += 1) {
    const s0 = board([mon("a", BIG4, { hp: 2, stun: 2 }), ken("k", 4), mon("l", "chan-ken", { host: "k" })], [], { reserve: [worn(CLOWN, { charge: 4, hp: 1 })], hand: ["thu-hoi-quai-thu"], tolls: [false] });
    let s = D.castSpell(s0, 0, null);
    for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
    const all = [...s.players[0].monsterDeck, ...s.players[0].reserve];
    assert.equal(all.length, 3, said(s));
    assert.ok(all.every((c) => !c.saved && !c.numbed), JSON.stringify(all));
    assert.deepEqual([all.find((c) => c.id === BIG4).hp, all.find((c) => c.id === CLOWN).hp], [2, 1]);
  }
  let h = D.summon(board([], [], { reserve: [pile(SIS)] }), 0, 0);
  const trio = live(h)[0].map((m) => ({ ...m, hp: m.hp - 1, kin: { ...m.kin } }));
  h = board([mon("gio", "than-gio")], trio);
  h = D.useSkill(h, "gio", trio[0].uid, 0);
  for (let i = 0; i < 8 && h.step === "respond"; i += 1) h = D.passResponse(h);
  h = rounds(h);
  assert.equal(live(h)[1].length, 0, said(h));
  assert.deepEqual(h.players[1].spent, [], said(h));
  const [sis] = [...h.players[1].monsterDeck, ...h.players[1].reserve].filter((c) => c.id === SIS);
  assert.ok(sis && !sis.saved);
  assert.ok(sis.hp < sis.maxHp, JSON.stringify(sis));
  const back = live(D.summon(board([], [], { reserve: [sis] }), 0, 0))[0];
  assert.deepEqual([back.length, back[0].hp], [3, sis.hp]);
});

await server.close();
console.log(failed ? `${failed} bài hỏng` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
