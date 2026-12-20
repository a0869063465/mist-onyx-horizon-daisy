// Mana mới (chủ game 07/12): mỗi lượt chung cả hai bên +2 mana, lượt đầu 2, không còn mana thêm cho bên không giữ token;
// cầu tối đa 3, bình tối đa 2; mana mộ cần cho sao: 1, 3, 4, 4, 4, 4, 4.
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
  for (let i = 0; i < 24 && (s.clock ?? 1) === clock; i += 1) {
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
test("Sao: mana mộ cần 1, 3, 4, 4, 4, 4, 4", () => {
  assert.deepEqual(D.STAR_COST, [1, 3, 4, 4, 4, 4, 4]);
});
// Giải phóng ma lực mới (chủ game 10/12): hỏi khi cầu 3 + bình từ 1, hỏi cả lúc bấm chuyển lượt khi tổng 4–5,
// giải phóng giữ 2 trên cầu, phần dư (cả bình) xuống mộ mana, không còn giới hạn 1 lần mỗi trận.
const solo = (s, side, orb, flask, starGems = 0, stars = 0) => {
  const players = s.players.map((p, i) => (i === side ? { ...p, orb, flask, starGems, stars } : p));
  return { ...s, turn: side, players };
};
test("Đầu lượt: cầu 3 và bình 2 thì hỏi, kể cả đã giải phóng trước đó", () => {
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
test("Bấm chuyển lượt khi tổng 4–5 thì hỏi; Có thì giải phóng rồi chuyển lượt, Không (Huỷ) thì ở lại lượt (chủ game 16/12)", () => {
  for (const [orb, flask] of [[3, 2], [2, 2]]) {
    const s = solo(plain(fresh(), 0, 0), 0, orb, flask);
    const asked = D.endTurn(s);
    assert.equal(asked.gemCap, 0, `hỏi ở ${orb}+${flask}`);
    assert.equal(asked.turn, 0, "chưa chuyển lượt");
    const no = D.answerGemCap(asked, false);
    assert.equal(no.turn, 0, "Không: ở lại lượt");
    assert.equal(no.gemCap ?? null, null, "bảng đóng");
    assert.equal(no.step, "main");
    assert.deepEqual([no.players[0].orb, no.players[0].flask], [orb, flask]);
    const yes = D.answerGemCap(asked, true);
    assert.equal(yes.turn, 1, "Có: chuyển lượt");
    assert.deepEqual([yes.players[0].orb, yes.players[0].flask], [2, 0]);
    assert.equal(yes.players[0].gemNag ?? 0, 0, "giải phóng thì đếm lại");
  }
});
test("Hỏi liên tục tối đa 2 lần; lần bấm thứ 3 liền nhau chuyển lượt thẳng, cầu mana chớp (gemBlink)", () => {
  let s = solo(plain(fresh(), 0, 0), 0, 3, 2);
  assert.equal(D.GEM_NAG_MAX, 2);
  s = D.endTurn(s);
  assert.equal(s.gemCap, 0, "lần 1 hỏi");
  assert.equal(D.gemBlink(s, 0), false);
  s = D.answerGemCap(s, false);
  s = D.endTurn(s);
  assert.equal(s.gemCap, 0, "lần 2 hỏi");
  s = D.answerGemCap(s, false);
  assert.equal(D.gemBlink(s, 0), true, "đã hỏi đủ 2 lần: cầu chớp");
  s = D.endTurn(s);
  assert.equal(s.gemCap ?? null, null, "lần 3 không hỏi");
  assert.equal(s.turn, 1, "lần 3 chuyển lượt thẳng");
  assert.deepEqual([s.players[0].orb, s.players[0].flask], [3, 2], "không tự giải phóng");
  assert.equal(D.gemBlink(s, 0), true, "vẫn chớp khi cầu còn 4–5");
  // Lượt sau vẫn 4–5 mà chưa giải phóng: bấm chuyển lượt không hỏi nữa.
  let t = { ...s, turn: 0 };
  t = D.endTurn(t);
  assert.equal(t.gemCap ?? null, null);
  assert.equal(t.turn, 1);
  // Bấm chuyển lượt lúc dưới 4: đếm lại.
  let u = D.endTurn(solo({ ...s, turn: 0 }, 0, 2, 1));
  assert.equal(u.players[0].gemNag ?? 0, 0, "dưới 4 thì đếm lại");
  assert.equal(D.gemBlink(u, 0), false);
  // Đếm lại rồi thì lần sau lại hỏi.
  u = D.endTurn(solo({ ...u, turn: 0 }, 0, 3, 2));
  assert.equal(u.gemCap, 0, "đếm lại xong thì hỏi lại");
});
test("Bấm chuyển lượt khi tổng dưới 4 thì không hỏi", () => {
  const s = D.endTurn(solo(plain(fresh(), 0, 0), 0, 3, 0));
  assert.equal(s.gemCap ?? null, null);
  assert.equal(s.turn, 1);
});
// Gc4 (chủ game 19/12): đúng 3 mana trên cầu và 1 bình thì KHÔNG hỏi Giải phóng ma lực.
test("Gc4: đầu lượt cầu 3 + bình 1 thì không hỏi; cầu 3 + bình 2 vẫn hỏi", () => {
  let s = plain(fresh(), 2, 0);
  s = D.endTurn(D.endTurn(s));
  assert.deepEqual([s.players[s.turn].orb, s.players[s.turn].flask], [3, 1]);
  assert.equal(s.gemCap ?? null, null, "3 + 1: không hỏi");
  let t = plain(fresh(), 3, 0);
  t = D.endTurn(D.endTurn(t));
  assert.deepEqual([t.players[t.turn].orb, t.players[t.turn].flask], [3, 2]);
  assert.equal(t.gemCap, t.turn, "3 + 2: hỏi");
});
test("Gc4: bấm chuyển lượt lúc cầu 3 + bình 1 thì chuyển luôn, không hỏi, không chớp", () => {
  const s = solo(plain(fresh(), 0, 0), 0, 3, 1);
  const passed = D.endTurn(s);
  assert.equal(passed.gemCap ?? null, null, "không hỏi");
  assert.equal(passed.turn, 1, "chuyển lượt");
  assert.deepEqual([passed.players[0].orb, passed.players[0].flask], [3, 1], "giữ nguyên mana");
  const nagged = solo({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, gemNag: D.GEM_NAG_MAX } : p)) }, 0, 3, 1);
  assert.equal(D.gemBlink(nagged, 0), false, "3 + 1 không chớp");
  assert.equal(D.gemBlink(solo(nagged, 0, 3, 2), 0), true, "3 + 2 vẫn chớp");
  assert.equal(D.gemBlink(solo(nagged, 0, 2, 2), 0), true, "2 + 2 vẫn chớp");
  assert.equal(D.gemSpared({ orb: 3, flask: 1 }), true);
  assert.equal(D.gemSpared({ orb: 3, flask: 2 }), false);
  assert.equal(D.gemSpared({ orb: 2, flask: 2 }), false);
});
await server.close();
if (failed) { console.log(`${failed} FAIL`); process.exit(1); }
console.log("ALL PASS");
