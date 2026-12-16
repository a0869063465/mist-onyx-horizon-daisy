// Địa ngục lửa của Lời nguyền của rồng (chủ game 07/12): chọn 1 quái địch, 2 sát thương chuẩn lan ra mọi quái địch CÙNG HÀNG
// với nó, đồng thời vô hiệu mọi tác dụng môi trường của đối thủ 4 lượt chung. Phần chỉ số môi trường đã cộng tạm mất
// (máu tối đa giảm phần cộng, máu hiện tại chỉ mất phần vượt máu tối đa mới), hết hạn thì cộng lại.
// Chạy từ thư mục repo: node scripts/hellfire-rules.mjs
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

const CURSE = "loi-nguyen-cua-rong";
const A = "khong-lo-mot-mat";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
function board({ myField = [], foeField = [], foeEnv, orb = 3 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, hand: [], tolls: [], field: field(i === 0 ? myField : foeField), orb, flask: 0, stars: 2, env: i === 1 ? foeEnv : undefined, sea: false }));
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
  assert.notEqual(s.clock ?? 1, clock, "hết lượt chung");
  return s;
}
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}
const big = (uid, slot, extra) => mon(uid, A, slot, { hp: 10, maxHp: 10, def: 5, mdef: 5, ...extra });

test("Chọn quái hàng trước: chỉ hàng trước mất 2 máu, hàng sau không", () => {
  let s = board({ myField: [mon("c", CURSE, 0)], foeField: [big("f0", 0), big("f1", 1), null, big("b3", 3)] });
  s = settle(D.declareSkill(s, "c", "f1", 0));
  assert.equal(find(s, "f0").hp, 8);
  assert.equal(find(s, "f1").hp, 8);
  assert.equal(find(s, "b3").hp, 10);
});

test("Chọn quái hàng sau: chỉ hàng sau", () => {
  let s = board({ myField: [mon("c", CURSE, 0)], foeField: [big("f0", 0), null, null, big("b3", 3), big("b4", 4)] });
  s = settle(D.declareSkill(s, "c", "b4", 0));
  assert.equal(find(s, "f0").hp, 10);
  assert.equal(find(s, "b3").hp, 8);
  assert.equal(find(s, "b4").hp, 8);
});

test("Không có môi trường: không gắn vô hiệu", () => {
  let s = board({ myField: [mon("c", CURSE, 0)], foeField: [big("f0", 0)] });
  s = settle(D.declareSkill(s, "c", "f0", 0));
  assert.equal(s.players[1].envMute, undefined);
});

test("Rừng rậm: máu cộng tạm mất (máu hiện tại chỉ mất phần vượt), 4 lượt chung sau cộng lại", () => {
  // Quái thú rừng: tìm 1 quái được Rừng rậm cộng.
  let s = board({ myField: [mon("c", CURSE, 0)], foeField: [null, null, null, big("w", 3, { hp: 12, maxHp: 12, envHp: A }), big("w2", 4, { hp: 5, maxHp: 12, envHp: A })], foeEnv: "rung-ram" });
  s = settle(D.declareSkill(s, "c", "w", 0));
  assert.equal(s.players[1].envMute, 4, s.log?.at?.(-1)?.text ?? JSON.stringify(s.log?.slice?.(-2)));
  const w = find(s, "w"), w2 = find(s, "w2");
  assert.equal(w.maxHp, 10); assert.equal(w.hp, 10, "12-2 sát thương = 10, máu tối đa 10 → giữ 10");
  assert.equal(w2.maxHp, 10); assert.equal(w2.hp, 3, "5-2 = 3, dưới máu gốc nên giữ");
  assert.equal(w.envHp, undefined);
  for (let i = 0; i < 3; i += 1) s = endRound(s);
  assert.ok(s.players[1].envMute > 0, "chưa hết hạn sau 3 lượt");
  s = endRound(s);
  assert.equal(s.players[1].envMute, undefined, "hết 4 lượt");
});

test("Thảo nguyên/Bóng tối/GX-01 đọc qua envLive: bị vô hiệu thì như không có", () => {
  let s = board({ foeEnv: "thao-nguyen" });
  assert.equal(D.envLive(s.players[1]), "thao-nguyen");
  s = { ...s, players: [s.players[0], { ...s.players[1], envMute: 2 }] };
  assert.equal(D.envLive(s.players[1]), undefined);
});

test("Biển sâu: thôi ẩn chỉ số khi bị vô hiệu, hết hạn thì ẩn lại", () => {
  let s = board({ myField: [mon("c", CURSE, 0)], foeField: [big("f0", 0)], foeEnv: "bien-sau" });
  s = { ...s, players: [s.players[0], { ...s.players[1], sea: true }] };
  s = settle(D.declareSkill(s, "c", "f0", 0));
  assert.equal(s.players[1].sea, false);
  for (let i = 0; i < 4; i += 1) s = endRound(s);
  assert.equal(s.players[1].sea, true);
});

await server.close();
if (failed) { console.log(`${failed} bài lỗi`); process.exit(1); }
console.log("OK");
