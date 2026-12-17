// Luật Hắc hoả của Rồng dơi quỷ (chủ game 03/12): 1 mana, 1 quái địch (không người chơi), 2 sát thương phép ngay, rồi mỗi
// lượt chung 1 sát thương phép tới khi chết hoặc bị giải trừ; thủ phép chặn hết thì mất vĩnh viễn 1 thủ phép thay vào.
// Không cộng dồn; đồng minh chặn được như skill đơn mục tiêu. Chạy từ thư mục repo: node scripts/blaze-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D0 = await server.ssrLoadModule("/src/lib/duel.ts");
// Giải phóng ma lực lúc bấm chuyển lượt (chủ game 10/12) không phải đề tài của bài này: tự trả lời Không rồi chuyển lượt.
const D = { ...D0, endTurn: (s) => { let n = D0.endTurn(s); for (let i = 0; i < 4 && n.gemEnd && n.gemCap === n.turn; i += 1) n = D0.endTurn(D0.answerGemCap(n, false)); return n; } };
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const BAT = "rong-doi-quy";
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

const foeBig = (extra) => mon("f1", A, 0, { hp: 10, maxHp: 10, mdef: 0, ...extra });

test("Hắc hoả: 1 mana, 2 sát thương phép ngay, gắn Hắc hoả", () => {
  let s = board({ myField: [mon("b", BAT, 0)], foeField: [foeBig()] });
  s = settle(D.declareSkill(s, "b", "f1", 0));
  const f = find(s, "f1");
  assert.equal(f.hp, 8);
  assert.ok(f.blaze, "đang cháy");
  assert.equal(s.players[0].orb, 2);
});

test("Không nhắm người chơi được", () => {
  const s = board({ myField: [mon("b", BAT, 0)], foeField: [foeBig()] });
  const next = D.declareSkill(s, "b", null, 0);
  assert.equal(next.players[0].orb, 3);
  assert.equal(next.pending, null);
});

test("Hết lượt chung: 1 sát thương phép mỗi lượt", () => {
  let s = board({ myField: [mon("b", BAT, 0)], foeField: [foeBig()] });
  s = settle(D.declareSkill(s, "b", "f1", 0));
  s = endRound(s);
  assert.equal(find(s, "f1").hp, 7);
  assert.ok(s.blazeHits?.hits.length === 1);
  s = endRound(s);
  assert.equal(find(s, "f1").hp, 6);
});

test("Thủ phép chặn hết: mất vĩnh viễn 1 thủ phép thay vào, tới 0 thì bắt đầu mất máu", () => {
  let s = board({ myField: [mon("b", BAT, 0)], foeField: [foeBig({ mdef: 2 })] });
  s = settle(D.declareSkill(s, "b", "f1", 0));
  assert.equal(find(s, "f1").hp, 10, "2 sát thương - 2 thủ phép = 0");
  s = endRound(s);
  assert.equal(find(s, "f1").mdef, 1);
  assert.equal(find(s, "f1").hp, 10);
  s = endRound(s);
  assert.equal(find(s, "f1").mdef, 0);
  s = endRound(s);
  assert.equal(find(s, "f1").hp, 9);
});

test("Không cộng dồn: dùng lần 2 lên quái đang cháy vẫn 1 mỗi lượt", () => {
  let s = board({ myField: [mon("b", BAT, 0), mon("b2", BAT, 1)], foeField: [foeBig()], orb: 5 });
  s = settle(D.declareSkill(s, "b", "f1", 0));
  s = { ...s, turn: 0, skipped: [false, false] };
  s = settle(D.declareSkill(s, "b2", "f1", 0));
  assert.equal(find(s, "f1").hp, 6);
  s = endRound(s);
  assert.equal(find(s, "f1").hp, 5);
});

test("Cháy tới chết", () => {
  let s = board({ myField: [mon("b", BAT, 0)], foeField: [foeBig({ hp: 3, maxHp: 3 })] });
  s = settle(D.declareSkill(s, "b", "f1", 0));
  assert.equal(find(s, "f1").hp, 1);
  s = endRound(s);
  assert.equal(find(s, "f1"), null);
});

test("Giải trừ (Mưa ma thuật) xoá Hắc hoả", () => {
  let s = board({ myField: [mon("b", BAT, 0)], foeField: [foeBig()] });
  s = settle(D.declareSkill(s, "b", "f1", 0));
  // Đối thủ dùng Mưa ma thuật lên phe mình: dựng trực tiếp lượt đối thủ.
  s = { ...s, turn: 1, players: [s.players[0], { ...s.players[1], hand: ["mua-ma-thuat"], tolls: [false], orb: 5 }] };
  s = settle(D.castSpell(s, 0, null));
  assert.equal(find(s, "f1").blaze, undefined);
});

test("Đồng minh chặn (mục tiêu hàng sau, như luật chặn chung): quái chặn nhận đòn và Hắc hoả", () => {
  const back = mon("f1", A, 3, { hp: 10, maxHp: 10, mdef: 0 });
  let s = board({ myField: [mon("b", BAT, 0)], foeField: [mon("g", A, 0, { hp: 10, maxHp: 10, mdef: 0 }), null, null, back] });
  s = D.declareSkill(s, "b", "f1", 0);
  assert.equal(s.step, "respond");
  s = D.assignBlock(s, "g");
  assert.ok(!/không|Chọn/i.test(s.live), s.live);
  s = settle(s);
  assert.equal(find(s, "f1").hp, 10, "mục tiêu cũ không mất máu");
  assert.equal(find(s, "g").hp, 8);
  assert.ok(find(s, "g").blaze);
});

await server.close();
if (failed) {
  console.log(`${failed} FAIL`);
  process.exit(1);
}
console.log("ALL PASS");
