// Mùi máu (chủ game 08/12): phép phản ứng 1 mana, nhắm 1 quái địch. Đang bị thương thì tiêu diệt ngay; không thì gắn
// vĩnh viễn 1 sát thương chuẩn mỗi lượt chung, gấp đôi ở lượt chung của đối thủ người dùng.
// Chạy từ thư mục repo: node scripts/mui-mau-rules.mjs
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

const A = "khong-lo-mot-mat";
const SCENT = "mui-mau-phep";
const mon = (uid, slot, extra = {}) => {
  const c = C.monsterCard(A);
  return { uid, cardId: A, atk: 0, def: 5, mdef: 5, hp: 20, maxHp: 20, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra, _c: c && undefined };
};
function board({ myField = [], foeField = [], hand = [SCENT], orb = 3 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, hand: i === 0 ? hand : [], tolls: [], field: field(i === 0 ? myField : foeField), orb, flask: 0, stars: 2, sea: false }));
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

test("Quái đang bị thương: tiêu diệt ngay, trả 1 mana", () => {
  let s = board({ myField: [mon("a", 0)], foeField: [mon("f", 0, { hp: 19 }), mon("g", 1)] });
  s = settle(D.castSpell(s, 0, "f"));
  assert.equal(find(s, "f"), null, s.live);
  assert.equal(s.players[0].orb, 2);
  assert.equal(s.players[0].hand.length, 0);
});

test("Quái không bị thương: gắn Mùi máu, không mất máu ngay", () => {
  let s = board({ myField: [mon("a", 0)], foeField: [mon("f", 0), mon("g", 1)] });
  s = settle(D.castSpell(s, 0, "f"));
  assert.deepEqual(find(s, "f").scent, { from: 0 }, s.live);
  assert.equal(find(s, "f").hp, 20);
});

test("Mỗi lượt chung: 1 sát thương chuẩn (bỏ qua thủ), gấp đôi ở lượt đối thủ", () => {
  let s = board({ myField: [mon("a", 0)], foeField: [mon("f", 0, { scent: { from: 0 } }), mon("g", 1)] });
  s = endRound(s); // lượt chung của người dùng (round 0)
  assert.equal(find(s, "f").hp, 19, s.live);
  s = endRound(s); // lượt chung của đối thủ (round 1)
  assert.equal(find(s, "f").hp, 17, s.live);
});

test("Không nhắm được quái phe mình", () => {
  const s = board({ myField: [mon("a", 0, { hp: 10 })], foeField: [mon("f", 0)] });
  const next = D.castSpell(s, 0, "a");
  assert.equal(find(next, "a").hp, 10);
  assert.equal(next.players[0].hand.length, 1);
});

test("Giải trừ gỡ Mùi máu (như Hắc hoả)", () => {
  const m = mon("f", 0, { scent: { from: 0 } });
  assert.equal(D.harmShift(m), true);
});

await server.close();
if (failed) { console.log(`${failed} FAIL`); process.exit(1); }
console.log("mui-mau-rules: tất cả PASS");
