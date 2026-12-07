// Mana mới (chủ game 07/12): mỗi lượt chung cả hai bên +2 mana, lượt đầu 2, không còn mana thêm cho bên không giữ token;
// cầu tối đa 3, bình tối đa 2; hỏi giải phóng khi cầu 3 và bình từ 1; mana mộ cần cho sao: 1, 3, 4, 5, 5, 5, 4.
// Chạy từ thư mục repo: node scripts/mana-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const A = "khong-lo-mot-mat";
let failed = 0;
function test(name, fn) { try { fn(); console.log("PASS", name); } catch (e) { failed += 1; console.log("FAIL", name, "\n ", e.message); } }
const fresh = () => D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap"] }, "ai");
const plain = (s, orb, flask) => ({ ...s, opener: null, opening: false, gemCap: null, gemWarn: null, gemUsed: [true, true], gemWarned: [true, true], players: s.players.map((p) => ({ ...p, orb, flask, hand: [], tolls: [], field: [null, null, null, null, null, null] })) });
function round(s) {
  const clock = s.clock ?? 1;
  for (let i = 0; i < 4 && (s.clock ?? 1) === clock; i += 1) s = D.endTurn({ ...s, gemCap: null, gemWarn: null });
  assert.notEqual(s.clock ?? 1, clock, "hết lượt chung");
  return s;
}
test("Lượt đầu: mỗi bên đúng 2 mana, bình 0", () => {
  const s = fresh();
  for (const p of s.players) assert.deepEqual([p.orb, p.flask], [2, 0]);
});
test("Hết lượt chung: cả hai bên +2 (không còn +1 thêm cho bên không giữ token)", () => {
  const s = round(plain(fresh(), 0, 0));
  assert.deepEqual(s.players.map((p) => [p.orb, p.flask]), [[2, 0], [2, 0]]);
});
test("Cầu đầy thì dư chảy vào bình, bình tối đa 2", () => {
  let s = round(plain(fresh(), 2, 0));
  assert.deepEqual(s.players.map((p) => [p.orb, p.flask]), [[3, 1], [3, 1]]);
  s = round(plain(s, 3, 1));
  assert.deepEqual(s.players.map((p) => [p.orb, p.flask]), [[3, 2], [3, 2]]);
  s = round(plain(s, 3, 2));
  assert.deepEqual(s.players.map((p) => [p.orb, p.flask]), [[3, 2], [3, 2]], "không vượt 2");
});
test("Sao: mana mộ cần 1, 3, 4, 5, 5, 5, 4", () => {
  assert.deepEqual(D.STAR_COST, [1, 3, 4, 5, 5, 5, 4]);
});
test("Hỏi giải phóng khi cầu 3 và bình 1 (bình 2 cũng hỏi); giải phóng trừ 1 ngọc bình", () => {
  let s = plain(fresh(), 3, 0);
  s = { ...s, gemUsed: [false, false], gemWarned: [false, false] };
  s = D.endTurn(D.endTurn(s));
  const side = s.turn;
  assert.equal(s.gemCap, side, "hỏi giải phóng");
  const before = s.players[side];
  const after = D.answerGemCap(s, true).players[side];
  assert.deepEqual([after.orb, after.flask], [1, before.flask - 1]);
});
await server.close();
if (failed) { console.log(`${failed} FAIL`); process.exit(1); }
console.log("ALL PASS");
