// Nhà ảo thuật bóng tối (chủ game 04/12): Phép thuật bóng đêm (dấu ấn 160%) + Quả cầu bóng tối. node scripts/dusk-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const MAGE = "nha-ao-thuat-bong-toi";
const A = "khong-lo-mot-mat";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};

function board({ myField = [], foeField = [], orb = 3 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, hand: i === 0 ? ["mua-ma-thuat"] : [], tolls: i === 0 ? [false] : [], field: field(i === 0 ? myField : foeField), orb, flask: 0, stars: 2 }));
  return { ...s, players, turn: 0, round: 0, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
function settle(s) {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
}
/** Hết lượt chung: cả hai bên bỏ lượt. */
function endRound(s) {
  const clock = s.clock ?? 1;
  for (let i = 0; i < 4 && (s.clock ?? 1) === clock; i += 1) s = settle(D.endTurn({ ...s, gemCap: null, gemWarn: null }));
  assert.notEqual(s.clock ?? 1, clock, `hết lượt chung: ${s.live} turn ${s.turn} step ${s.step} skipped ${s.skipped} upkeep ${s.upkeep}`);
  return s;
}

let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log("PASS", name);
  } catch (error) {
    failed += 1;
    console.log("FAIL", name, "\n ", error.message);
  }
}

const foeBig = (extra) => mon("f1", A, 0, { hp: 30, maxHp: 30, mdef: 0, ...extra });
const hpOf = (s, side) => s.players[side].hp;
/** Về lượt mình, quái mình hồi lại hành động (thử lại skill sau hết lượt chung). */
const mine = (s) => ({ ...s, turn: 0, round: 0, step: "main", players: s.players.map((p, i) => (i === 0 ? { ...p, orb: 3, field: p.field.map((m) => (m ? { ...m, dim: false, used: false } : m)) } : p)) });

test("Quả cầu bóng tối: 1 mana, 5 sát thương phép lên quái, chủ quái chịu 5, đánh dấu", () => {
  let s = board({ myField: [mon("m", MAGE, 0)], foeField: [foeBig()] });
  const before = hpOf(s, 1);
  s = settle(D.declareSkill(s, "m", "f1", 0));
  assert.equal(find(s, "f1").hp, 25, s.live);
  assert.equal(hpOf(s, 1), before - 5);
  assert.equal(find(s, "f1").dusk?.by, "m");
  assert.equal(find(s, "f1").dusk?.left, 5);
  assert.equal(s.players[0].orb, 2);
});

test("Quả cầu lần 2 lên quái đã dấu: 5 + 160% (8), rồi đánh dấu lại", () => {
  let s = board({ myField: [mon("m", MAGE, 0)], foeField: [foeBig({ dusk: { by: "m", left: 2 } })] });
  s = settle(D.declareSkill(s, "m", "f1", 0));
  assert.equal(find(s, "f1").hp, 17, s.live);
  assert.equal(find(s, "f1").dusk?.left, 5);
});

test("Thủ phép chặn hết: thủ phép về 0 trong 5 lượt, lần sau ăn đủ", () => {
  let s = board({ myField: [mon("m", MAGE, 0)], foeField: [foeBig({ mdef: 6 })] });
  s = settle(D.declareSkill(s, "m", "f1", 0));
  assert.equal(find(s, "f1").hp, 30, s.live);
  assert.equal(find(s, "f1").nullMdef, 5);
  s = endRound(s);
  assert.equal(find(s, "f1").nullMdef, 4);
  s = settle(D.declareSkill(mine(s), "m", "f1", 0));
  assert.equal(find(s, "f1").hp, 17, s.live);
});

test("Dấu kích bởi sát thương phép của quái khác, chỉ đợt đầu", () => {
  let s = board({ myField: [mon("d", "ma-dao-si", 0)], foeField: [foeBig({ dusk: { by: "x", left: 3 } })] });
  s = settle(D.declareSkill(s, "d", "f1", 0));
  // Ma đạn 1, 2, 4; phát đầu kích dấu: round(1.6) = 2.
  assert.equal(find(s, "f1").hp, 30 - 1 - 2 - 2 - 4, s.live);
  assert.equal(find(s, "f1").dusk, undefined);
});

test("Dấu mất sau 5 lượt chung", () => {
  let s = board({ myField: [mon("m", MAGE, 0)], foeField: [foeBig()] });
  s = settle(D.declareSkill(s, "m", "f1", 0));
  for (let i = 0; i < 4; i += 1) s = endRound(s);
  assert.ok(find(s, "f1").dusk);
  s = endRound(s);
  assert.equal(find(s, "f1").dusk, undefined);
});

test("Chỉ 1 dấu: đánh dấu quái mới thì dấu cũ mất", () => {
  let s = board({ myField: [mon("m", MAGE, 0)], foeField: [foeBig(), mon("f2", A, 1, { hp: 30, maxHp: 30, mdef: 0 })] });
  s = settle(D.declareSkill(s, "m", "f1", 0));
  s = endRound(s);
  s = settle(D.declareSkill(mine(s), "m", "f2", 0));
  assert.equal(find(s, "f1").dusk, undefined);
  assert.ok(find(s, "f2").dusk);
});

test("Quả cầu vào người chơi: 5 sát thương phép", () => {
  let s = board({ myField: [mon("m", MAGE, 0)], foeField: [] });
  const before = hpOf(s, 1);
  s = settle(D.declareSkill(s, "m", null, 0));
  assert.equal(hpOf(s, 1), before - 5, s.live);
});

const CHAOS = "nha-ao-thuat-hon-mang";
const ONE = "rong-doi-quy";
const TWO = "long-than-hoan";
const withHand = (s, ids) => {
  const proto = s.players[0].reserve[0] ?? s.players[0].monsterDeck[0];
  return { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, reserve: ids.map((id) => ({ ...proto, id })) } : p)) };
};

test("Nghi thức: hiến 2 quái (sân + tay), Nhà ảo thuật rời sân, Vùng hỗn mang đếm 6", () => {
  let s = withHand(board({ myField: [mon("m", MAGE, 0), mon("a", ONE, 1)] }), [TWO]);
  assert.ok(D.chaosRiteReady(s, "m"));
  s = D.chaosRite(s, "m", ["f:a", "r:0"]);
  const p = s.players[0];
  assert.equal(p.chaos?.left, 6, s.live);
  assert.ok(!p.field.some((x) => x), "sân trống");
  assert.equal(p.reserve.length, 0);
  assert.ok(p.spent.includes(TWO) && p.spent.includes(ONE) && p.spent.includes(MAGE), JSON.stringify(p.spent));
  assert.equal(s.players[0].orb, 3, "không tốn mana");
});

test("Nghi thức cần ít nhất 1 quái 1 sao", () => {
  const s = withHand(board({ myField: [mon("m", MAGE, 0), mon("a", TWO, 1)] }), [TWO]);
  assert.equal(D.chaosRiteReady(s, "m"), false);
});

test("Đếm về 0 rồi chọn ô: Nhà ảo thuật hỗn mang xuống sân", () => {
  let s = withHand(board({ myField: [mon("m", MAGE, 0), mon("a", ONE, 1), mon("b", ONE, 2)] }), []);
  s = D.chaosRite(s, "m", ["f:a", "f:b"]);
  for (let i = 0; i < 6; i += 1) s = endRound(s);
  assert.equal(s.players[0].chaos?.left, 0);
  s = D.chaosSummon(s, 0, 4);
  assert.equal(s.players[0].field[4]?.cardId, CHAOS, s.live);
  assert.equal(s.players[0].chaos, undefined);
});

test("Số 1: đối thủ triệu hồi thì chớp hồng", () => {
  let s = board({ myField: [] });
  const foeHand = [{ ...s.players[1].monsterDeck[0], id: ONE }];
  s = { ...s, turn: 1, round: 1, players: s.players.map((p, i) => (i === 0 ? { ...p, chaos: { left: 1 } } : { ...p, reserve: foeHand })) };
  s = D.summon(s, 0, 0);
  assert.equal(s.players[0].chaos?.cue, true, s.live);
});

test("Triệu hồi sớm: hiến 1 quái, Liên hoàn hắc thuật 0 mana: 3, 3+5, 3+5", () => {
  let s = board({ myField: [mon("a", ONE, 1)], foeField: [foeBig()] });
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, chaos: { left: 1, cue: true } } : p)) };
  s = settle(D.chaosEarly(s, 0, "f:a", 4, "f1"));
  assert.equal(s.players[0].field[4]?.cardId, CHAOS, s.live);
  assert.equal(find(s, "f1").hp, 30 - 19, s.live);
  assert.equal(s.players[0].orb, 3);
  assert.ok(find(s, "f1").dusk);
});

test("Liên hoàn: mục tiêu gục giữa chừng, quả còn lại vào người chơi 160%", () => {
  let s = board({ myField: [mon("c", CHAOS, 0)], foeField: [foeBig({ hp: 4, maxHp: 4 })] });
  const before = hpOf(s, 1);
  s = settle(D.declareSkill(s, "c", "f1", 0));
  assert.equal(find(s, "f1"), null);
  assert.equal(hpOf(s, 1), before - 5, s.live);
  assert.equal(s.players[0].orb, 2);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "OK");
process.exit(failed ? 1 : 0);
