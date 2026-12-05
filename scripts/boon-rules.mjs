// Ban phước của Thánh tinh linh (chủ game 05/12): mỗi lượt chung, lần đầu 1 quái đồng minh khác tấn công (đánh thường hoặc
// skill gây sát thương) hoặc chặn đòn thì được phước: lao lên +2 công +2 sát thương skill, chặn +2 phòng ngự. Kích là
// Thánh tinh linh đã hành động; nó đã hành động hoặc bị khống chế thì không kích. Trả đòn không tính.
// Chạy từ thư mục repo: node scripts/boon-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const FAIRY = "yeu-tinh-chuc-phuc";
const DECK = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con"], spells: ["vong-xoay-bao-ho"] };
function board(mine, theirs) {
  let s = D.createDuel(DECK, "test");
  for (const [side, spots] of [[0, mine], [1, theirs]]) {
    const field = Array(6).fill(null);
    for (const [slot, [id, stats]] of Object.entries(spots)) {
      s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, field: Array(6).fill(null) } : p)) }, side, id, true);
      field[Number(slot)] = { ...s.players[side].field[0], dim: false, ...(stats ?? {}) };
    }
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field, hand: [], tolls: [], orb: 8, flask: 0, stars: 4 } : p)) };
  }
  return { ...s, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const at = (s, side, slot) => s.players[side].field[slot];
const find = (s, side, uid) => s.players[side].field.find((m) => m?.uid === uid) ?? null;
const settle = (s) => {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
};
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}
// Bên 0: Khổng lồ 1 mắt (công 3) ô 0, Máy chém ô 1, Thánh tinh linh ô 3. Bên 1: bao cát ô 0.
const base = (fairy = {}) =>
  board({ 0: ["khong-lo-mot-mat", { atk: 3 }], 1: ["may-chem", { atk: 3 }], 3: [FAIRY, fairy] }, { 0: ["rong-con", { hp: 30, maxHp: 30, def: 0, mdef: 0, atk: 0 }] });

test("Đánh thường: +2 công, Thánh tinh linh đã hành động, phước mất sau đòn", () => {
  const s = base();
  const fairy = at(s, 0, 3).uid;
  const hit = D.attackMonster(s, at(s, 0, 0).uid, at(s, 1, 0).uid);
  assert.equal(find(hit, 0, at(s, 0, 0).uid).blessAtk, 2, hit.live);
  assert.equal(find(hit, 0, fairy).dim, true);
  assert.ok(hit.boonRise, "có boonRise cho hiệu ứng");
  const done = settle(hit);
  assert.equal(find(done, 1, at(s, 1, 0).uid).hp, 25, done.live);
  assert.equal(find(done, 0, at(s, 0, 0).uid).blessAtk ?? 0, 0, "phước mất khi đòn xong");
});

test("Lần thứ 2 trong lượt chung: không phước", () => {
  let s = settle(D.attackMonster(base(), at(base(), 0, 0).uid, at(base(), 1, 0).uid));
  s = { ...s, turn: 0, step: "main" };
  const second = D.attackMonster(s, at(s, 0, 1).uid, at(s, 1, 0).uid);
  assert.equal(find(second, 0, at(s, 0, 1).uid).blessAtk ?? 0, 0, second.live);
});

test("Thánh tinh linh đã hành động: không phước", () => {
  const s = base({ dim: true });
  const hit = D.attackMonster(s, at(s, 0, 0).uid, at(s, 1, 0).uid);
  assert.equal(find(hit, 0, at(s, 0, 0).uid).blessAtk ?? 0, 0);
});

test("Thánh tinh linh bị choáng: không phước", () => {
  const s = base({ stun: 1 });
  const hit = D.attackMonster(s, at(s, 0, 0).uid, at(s, 1, 0).uid);
  assert.equal(find(hit, 0, at(s, 0, 0).uid).blessAtk ?? 0, 0);
});

test("Đánh vào người: +2 công", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 3 }], 3: [FAIRY] }, {});
  const hp = s.players[1].hp;
  const hit = D.attackFace({ ...s, round: 0 }, at(s, 0, 0).uid);
  assert.equal(find(hit, 0, at(s, 0, 0).uid).blessAtk, 2, hit.live);
  const done = settle(hit);
  assert.equal(done.players[1].hp, hp - 5, done.live);
});

test("Chặn đòn: +2 phòng ngự, mất khi xong", () => {
  // Bên 0 đánh quái hàng sau bên 1; bên 1 có quái chặn ô 0 và Thánh tinh linh ô 4.
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 5 }] }, { 0: ["may-chem", { hp: 20, maxHp: 20, def: 0, mdef: 0 }], 3: ["rong-con", { hp: 20, maxHp: 20, row: "back" }], 4: [FAIRY, { row: "back" }] });
  const blocker = at(s, 1, 0).uid;
  const fairy = at(s, 1, 4).uid;
  s = D.attackMonster(s, at(s, 0, 0).uid, at(s, 1, 3).uid);
  assert.equal(s.step, "respond", s.live);
  const blocked = D.assignBlock(s, blocker);
  assert.equal(blocked.hold?.blocker, blocker, blocked.live);
  assert.equal(find(blocked, 1, blocker).tempGuard, 2, blocked.live);
  assert.equal(find(blocked, 1, fairy).dim, true);
  const done = settle(blocked);
  assert.equal(find(done, 1, blocker).hp, 18, done.live); // 5 công - 2 phước - 1 Lời chúc phúc
  assert.equal(find(done, 1, blocker).tempGuard ?? 0, 0, "phòng ngự phước mất");
});

test("Skill gây sát thương: +2 sát thương skill", () => {
  const make = (withFairy) => board({ 0: ["phu-thuy-ti-hon"], ...(withFairy ? { 3: [FAIRY] } : {}) }, { 0: ["rong-con", { hp: 30, maxHp: 30, def: 0, mdef: 0, atk: 0 }] });
  const run = (s) => settle(D.useSkill({ ...s, round: 0 }, at(s, 0, 0).uid, at(s, 1, 0).uid, 0));
  const plain = make(false);
  const blessed = make(true);
  const a = run(plain);
  const b = run(blessed);
  const lostA = 30 - find(a, 1, at(plain, 1, 0).uid).hp;
  const lostB = 30 - find(b, 1, at(blessed, 1, 0).uid).hp;
  assert.ok(lostA > 0, a.live);
  assert.equal(lostB, lostA + 2, `${a.live} | ${b.live}`);
  assert.equal(find(b, 0, at(blessed, 0, 3).uid).dim, true);
});

test("Chính Thánh tinh linh không tự phước", () => {
  const s = board({ 0: [FAIRY, { atk: 2 }] }, { 0: ["rong-con", { hp: 30, maxHp: 30, def: 0 }] });
  const hit = D.attackMonster(s, at(s, 0, 0).uid, at(s, 1, 0).uid);
  assert.equal(find(hit, 0, at(s, 0, 0).uid)?.blessAtk ?? 0, 0);
});

await server.close();
console.log(failed ? `${failed} bài lỗi` : "Tất cả bài đạt");
process.exit(failed ? 1 : 0);
