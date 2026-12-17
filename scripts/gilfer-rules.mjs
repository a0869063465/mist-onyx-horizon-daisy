// Ác quỷ Gilfer (chủ game 14/12), nội tại Quỷ ám: chết thì chủ nó chọn 1 quái địch (không ẩn) để ám vĩnh viễn; cuối mỗi
// lượt chung sát thương quái đó gây ra giảm thêm 1 (cộng dồn); lượt chung nó cầm token tấn công mà không gây được sát thương
// nào thì bị tiêu diệt; giải trừ được; rời sang phe khác thì mất ám.
// Chạy từ thư mục repo: node scripts/gilfer-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D0 = await server.ssrLoadModule("/src/lib/duel.ts");
const D = { ...D0, endTurn: (s) => { let n = D0.endTurn(s); for (let i = 0; i < 4 && n.gemEnd && n.gemCap === n.turn; i += 1) n = D0.endTurn(D0.answerGemCap(n, false)); return n; } };

const A = "khong-lo-mot-mat";
const G = "ac-quy-gilfer";
const mon = (uid, slot, extra = {}) => ({ uid, cardId: A, atk: 0, def: 0, mdef: 0, hp: 20, maxHp: 20, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra });
function board({ myField = [], foeField = [], orb = 5 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, hand: [], reserve: [], tolls: [], field: field(i === 0 ? myField : foeField), orb, flask: 0, stars: 4, sea: false }));
  return { ...s, players, turn: 0, round: 0, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
function settle(s) {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
}
function endRound(s) {
  const clock = s.clock ?? 1;
  for (let i = 0; i < 4 && (s.clock ?? 1) === clock; i += 1) s = settle(D.endTurn({ ...s, gemCap: null, gemWarn: null }));
  assert.notEqual(s.clock ?? 1, clock, `hết lượt chung: ${s.live}`);
  return s;
}
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}
const gilfer = (uid, slot, extra = {}) => mon(uid, slot, { cardId: G, atk: 3, def: 0, mdef: 0, hp: 1, maxHp: 5, ...extra });

test("Gilfer chết: chủ nó được hỏi chọn 1 quái địch, quái ẩn không chọn được", () => {
  let s = board({ myField: [mon("a", 0, { atk: 9 }), mon("h", 1, { lurk: { ready: false } })], foeField: [gilfer("g", 0)] });
  s = settle(D.attackMonster(s, "a", "g"));
  assert.equal(find(s, "g"), null, s.live);
  assert.equal(s.hauntAsk?.length, 1, s.live);
  assert.equal(s.hauntAsk[0].side, 1);
  assert.deepEqual(s.hauntAsk[0].picks, ["a"]);
  s = D.answerHaunt(s, "a");
  assert.equal(s.hauntAsk, null);
  assert.deepEqual(find(s, "a").haunt, { from: 1, at: 0, cut: 0, hit: false, fresh: true });
});

test("Hết giờ (null): ám ngẫu nhiên 1 quái hợp lệ", () => {
  let s = board({ myField: [mon("a", 0)], foeField: [mon("x", 0)] });
  s = { ...s, hauntAsk: [{ side: 1, uid: "g", picks: ["a"] }] };
  s = D.answerHaunt(s, null);
  assert.ok(find(s, "a").haunt, s.live);
});

test("Giảm sát thương: cut 2 thì công 6 đánh thủ 0 chỉ gây 4", () => {
  let s = board({ myField: [mon("a", 0, { atk: 6, haunt: { from: 1, at: 0, cut: 2, hit: false } })], foeField: [mon("f", 0, { atk: 0 })] });
  s = settle(D.attackMonster(s, "a", "f"));
  assert.equal(find(s, "f").hp, 16, s.live);
  assert.equal(find(s, "a").haunt.hit, true);
});

test("Giảm về 0: không tính là gây sát thương", () => {
  let s = board({ myField: [mon("a", 0, { atk: 2, haunt: { from: 1, at: 0, cut: 2, hit: false } })], foeField: [mon("f", 0, { atk: 0 })] });
  s = settle(D.attackMonster(s, "a", "f"));
  assert.equal(find(s, "f").hp, 20, s.live);
  assert.equal(find(s, "a").haunt.hit, false);
});

test("Lượt chung vừa bị ám: không chết, cut +1", () => {
  let s = board({ myField: [mon("a", 0, { haunt: { from: 1, at: 0, cut: 0, hit: false, fresh: true } })], foeField: [mon("f", 0)] });
  s = endRound(s);
  assert.equal(find(s, "a").haunt.cut, 1, s.live);
  assert.equal(find(s, "a").haunt.fresh, false);
});

test("Lượt chung đối thủ cầm token: không xét chết, chỉ +1", () => {
  let s = board({ myField: [mon("a", 0)], foeField: [mon("f", 0, { haunt: { from: 0, at: 1, cut: 1, hit: false, fresh: false } })] });
  s = endRound(s); // round 0 = lượt của phe 0
  assert.equal(find(s, "f").haunt.cut, 2, s.live);
});

test("Lượt chung của nó mà không gây sát thương: bị tiêu diệt", () => {
  let s = board({ myField: [mon("a", 0, { haunt: { from: 1, at: 0, cut: 1, hit: false, fresh: false } })], foeField: [mon("f", 0)] });
  s = endRound(s);
  assert.equal(find(s, "a"), null, s.live);
});

test("Lượt chung của nó, có gây sát thương: sống, cut +1, xoá dấu", () => {
  let s = board({ myField: [mon("a", 0, { atk: 5, haunt: { from: 1, at: 0, cut: 1, hit: false, fresh: false } })], foeField: [mon("f", 0)] });
  s = settle(D.attackMonster(s, "a", "f"));
  assert.equal(find(s, "f").hp, 16, s.live);
  s = endRound(s);
  assert.ok(find(s, "a"), s.live);
  assert.equal(find(s, "a").haunt.cut, 2);
  assert.equal(find(s, "a").haunt.hit, false);
});

test("Giải trừ được (bất lợi thường)", () => {
  assert.equal(D.harmShift(mon("a", 0, { haunt: { from: 1, at: 0, cut: 0 } })), true);
});

test("Sang phe khác thì mất ám", () => {
  let s = board({ myField: [mon("a", 0, { haunt: { from: 0, at: 1, cut: 1, hit: false } })], foeField: [mon("f", 0)] });
  s = endRound(s);
  assert.equal(find(s, "a").haunt, undefined, s.live);
});

await server.close();
if (failed) { console.log(`${failed} FAIL`); process.exit(1); }
console.log("gilfer-rules: tất cả PASS");
