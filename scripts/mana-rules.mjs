// Mana mới (chủ game 07/12): mỗi lượt chung cả hai bên +2 mana, lượt đầu 2, không còn mana thêm cho bên không giữ token;
// cầu tối đa 3, bình tối đa 2; mana mộ cần cho sao: 1, 5, 5, 5, 4, 4, 4.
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
  for (let i = 0; i < 8 && (s.clock ?? 1) === clock; i += 1) {
    s = { ...s, gemWarn: null };
    s = s.gemCap != null && s.gemCap === s.turn ? D.answerGemCap(s, false) : D.endTurn({ ...s, gemCap: null });
  }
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
test("Sao: mana mộ cần 1, 5, 5, 5, 4, 4, 4", () => {
  assert.deepEqual(D.STAR_COST, [1, 5, 5, 5, 4, 4, 4]);
});
// Giải phóng ma lực mới (chủ game 10/12): hỏi khi cầu 3 + bình từ 1, hỏi cả lúc bấm chuyển lượt khi tổng 4–5,
// giải phóng giữ 2 trên cầu, phần dư (cả bình) xuống mộ mana, không còn giới hạn 1 lần mỗi trận.
const solo = (s, side, orb, flask, starGems = 0, stars = 0) => {
  const players = s.players.map((p, i) => (i === side ? { ...p, orb, flask, starGems, stars } : p));
  return { ...s, turn: side, players };
};
test("Đầu lượt: cầu 3 và bình 1 thì hỏi, kể cả đã giải phóng trước đó", () => {
  let s = plain(fresh(), 3, 0);
  s = D.endTurn(D.endTurn(s));
  assert.equal(s.gemCap, s.turn, "hỏi giải phóng");
  assert.equal(s.gemWarn, null, "không còn thông báo 1 lần mỗi trận");
});
test("Giải phóng tổng 5: giữ 2 trên cầu, 3 xuống mộ mana, bình 0", () => {
  const s = { ...solo(plain(fresh(), 0, 0), 0, 3, 2), gemCap: 0 };
  const p = D.answerGemCap(s, true).players[0];
  assert.deepEqual([p.orb, p.flask, p.stars, p.starGems], [2, 0, 1, 2]);
});
test("Giải phóng tổng 4: giữ 2, 2 xuống mộ mana", () => {
  const s = { ...solo(plain(fresh(), 0, 0), 0, 3, 1, 0, 1), gemCap: 0 };
  const p = D.answerGemCap(s, true).players[0];
  assert.deepEqual([p.orb, p.flask, p.stars, p.starGems], [2, 0, 1, 2]);
});
test("Bấm chuyển lượt khi tổng 4–5 thì hỏi; trả lời xong thì chuyển lượt", () => {
  for (const [orb, flask] of [[3, 1], [3, 2], [2, 2]]) {
    const s = solo(plain(fresh(), 0, 0), 0, orb, flask);
    const asked = D.endTurn(s);
    assert.equal(asked.gemCap, 0, `hỏi ở ${orb}+${flask}`);
    assert.equal(asked.turn, 0, "chưa chuyển lượt");
    const no = D.answerGemCap(asked, false);
    assert.equal(no.turn, 1, "Không: chuyển lượt");
    assert.deepEqual([no.players[0].orb, no.players[0].flask], [orb, flask]);
    const yes = D.answerGemCap(asked, true);
    assert.equal(yes.turn, 1, "Có: chuyển lượt");
    assert.deepEqual([yes.players[0].orb, yes.players[0].flask], [2, 0]);
  }
});
test("Bấm chuyển lượt khi tổng dưới 4 thì không hỏi", () => {
  const s = D.endTurn(solo(plain(fresh(), 0, 0), 0, 3, 0));
  assert.equal(s.gemCap ?? null, null);
  assert.equal(s.turn, 1);
});
await server.close();
if (failed) { console.log(`${failed} FAIL`); process.exit(1); }
console.log("ALL PASS");
