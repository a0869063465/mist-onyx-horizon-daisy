// Sừng lôi phá (chủ game 07/12): +3 công chỉ cho đòn đánh thường đầu tiên. Chạy: node scripts/horn-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const DECK = { monsters: ["khong-lo-mot-mat", "may-chem"], spells: ["sung-loi-pha"] };

function board(mine, theirs) {
  let s = D.createDuel(DECK, "test");
  for (const [side, spots] of [[0, mine], [1, theirs]]) {
    const field = Array(6).fill(null);
    for (const [slot, [id, stats]] of Object.entries(spots)) {
      s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, field: Array(6).fill(null) } : p)) }, side, id, true);
      field[Number(slot)] = { ...s.players[side].field[0], dim: false, ...(stats ?? {}) };
    }
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field } : p)) };
  }
  return { ...s, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null };
}
const at = (s, side, slot) => s.players[side].field[slot];
const uid = (s, side, slot) => at(s, side, slot).uid;
const settle = (s) => { for (let i = 0; i < 6 && (s.hold || s.pending); i += 1) s = D.passResponse(s); return s; };
let fail = 0;
const test = (name, fn) => { try { fn(); console.log("OK  ", name); } catch (e) { fail += 1; console.log("FAIL", name, "\n   ", e.message); } };
const armed = () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 2, def: 0, mdef: 0, hp: 30, maxHp: 30 }] }, { 0: ["khong-lo-mot-mat", { atk: 0, def: 0, mdef: 0, hp: 30, maxHp: 30 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5, hand: ["sung-loi-pha"], tolls: [false] })) };
  return D.castSpell(s, 0, uid(s, 0, 0));
};

test("gắn sừng: +3 công, ghi hornFirst", () => {
  const s = armed();
  assert.equal(at(s, 0, 0).atk, 5);
  assert.equal(at(s, 0, 0).hornFirst, 3);
});
test("đòn đánh quái đầu tiên gây 5, sau đó công về 2", () => {
  let s = armed();
  s = { ...s, turn: 0, step: "main", hold: null, pending: null };
  const before = at(s, 1, 0).hp;
  s = settle(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  assert.equal(before - at(s, 1, 0).hp, 5, s.live);
  assert.equal(at(s, 0, 0).atk, 2);
  assert.equal(at(s, 0, 0).hornFirst ?? 0, 0);
  assert.ok(at(s, 0, 0).horn, "sừng vẫn còn");
});
test("đòn đánh vào người đầu tiên cũng tiêu +3", () => {
  let s = armed();
  s = { ...s, turn: 0, step: "main", hold: null, pending: null, players: s.players.map((p, i) => (i === 1 ? { ...p, field: Array(6).fill(null) } : p)) };
  const hp0 = s.players[1].hp;
  s = settle(D.attackFace(s, uid(s, 0, 0)));
  assert.equal(hp0 - s.players[1].hp, 5, s.live);
  assert.equal(at(s, 0, 0).atk, 2);
});
test("chưa đánh thì +3 giữ qua lượt", () => {
  let s = armed();
  s = { ...s, hold: null, pending: null };
  s = D.endTurn(D.endTurn(s));
  assert.equal(at(s, 0, 0).hornFirst, 3);
  assert.equal(at(s, 0, 0).atk, 5);
});
test("đòn sừng chờ như skill: Hộp ma thuật đổi chỗ được, đòn trúng quái địch", () => {
  const tough = { hp: 20, maxHp: 20, def: 0, mdef: 0 };
  let s = board({ 0: ["khong-lo-mot-mat", { ...tough, atk: 2 }], 1: ["may-chem", { ...tough }] }, { 0: ["khong-lo-mot-mat", { ...tough }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5, hand: ["sung-loi-pha"], tolls: [false] })) };
  s = D.castSpell(s, 0, uid(s, 0, 0));
  s = { ...s, turn: 0, step: "main", hold: null, pending: null };
  s = D.testGrant(s, 1, "hop-ma-thuat", false);
  const ally = uid(s, 1, 0);
  const enemy = uid(s, 0, 1);
  const hit = D.attackMonster(s, uid(s, 0, 0), ally);
  assert.equal(hit.pending?.kind, "beam", hit.live);
  assert.equal(hit.pending?.index, D.HORN_SKILL);
  const swapped = D.castSpell(hit, hit.players[1].hand.indexOf("hop-ma-thuat"), enemy);
  assert.equal(at(swapped, 1, 0).uid, enemy, swapped.live);
  const landed = settle(swapped);
  const foeHome = landed.players.flatMap((p) => p.field).find((m) => m?.uid === enemy);
  assert.equal(20 - foeHome.hp, 5, landed.live);
  const allyHome = landed.players.flatMap((p) => p.field).find((m) => m?.uid === ally);
  assert.equal(allyHome.hp, 20, "đồng minh không trúng");
});
console.log(fail ? `${fail} bài lỗi` : "tất cả đạt");
await server.close();
process.exit(fail ? 1 : 0);
