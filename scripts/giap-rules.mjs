// Luật Giáp thú địa lôi (chủ game 04/12). Siêu giáp: ngoài giao tranh 0 mana, mỗi lớp +1 thủ +1 thủ phép +1 máu tối đa
// trong 3 lượt chung (hạn riêng), tan đúng hạn +1 mana vào mộ mana. Tích điện: hết mỗi lượt chung +1 công và +1 mỗi lớp
// tan; mất hết sau mọi đòn tấn công. Đòn tích điện: skill chậm 0 mana, sát thương phép = công hiện tại vào 1 quái địch.
// Chạy từ thư mục repo: node scripts/giap-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const G = "giap-thu-dia-loi";
const A = "khong-lo-mot-mat";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
function board({ myField = [], foeField = [], orb = 3 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, hand: [], tolls: [], field: field(i === 0 ? myField : foeField), orb, flask: 0, stars: 2, starGems: 0 }));
  return { ...s, players, turn: 0, round: 0, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
function settle(s) {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
}
// Bài cũ: Giáp coi như đã hành động để không tự kích Siêu giáp (idle = true để thử tự kích).
const busy = (s) => ({ ...s, players: s.players.map((p) => ({ ...p, field: p.field.map((m) => (m?.cardId === G ? { ...m, dim: true } : m)) })) });
function endRound(s, idle = false) {
  if (!idle) s = busy(s);
  const clock = s.clock ?? 1;
  for (let i = 0; i < 4 && (s.clock ?? 1) === clock; i += 1) s = settle(D.endTurn({ ...s, gemCap: null, gemWarn: null }));
  assert.notEqual(s.clock ?? 1, clock, `hết lượt chung: ${s.live}`);
  return { ...s, turn: 0, skipped: [false, false] };
}
const fresh = (s) => ({ ...s, turn: 0, round: 0, gemCap: null, gemWarn: null, upkeep: null, players: s.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map((m) => (m ? { ...m, dim: false, used: false } : m)) } : p)) });

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}
const foe = (extra) => mon("f1", A, 0, { atk: 0, hp: 20, maxHp: 20, def: 0, mdef: 0, ...extra });

test("Siêu giáp: 0 mana, +1 thủ +1 thủ phép +1 máu tối đa, không nhường lượt", () => {
  let s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  s = D.useSkill(s, "g", null, 0);
  const g = find(s, "g");
  assert.deepEqual([g.def, g.mdef, g.maxHp, g.hp], [2, 2, 3, 3], s.live);
  assert.deepEqual(g.coat, [3]);
  assert.equal(s.players[0].orb, 3, "0 mana");
  assert.equal(s.turn, 0, "không nhường lượt");
  assert.ok(g.dim, "tính đã hành động");
});

test("Siêu giáp không dùng để Trả đòn (skill ngoài giao tranh)", () => {
  const s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  assert.equal(D.reactSkillOk(s, "g", 0), false);
  assert.equal(D.reactSkillOk(s, "g", 1), false, "Tích điện là skill chậm");
});

test("Hết lượt chung: +1 công tích điện mỗi lượt (không cần giáp)", () => {
  let s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  s = endRound(s);
  assert.equal(find(s, "g").atk, 1);
  assert.equal(find(s, "g").volt, 1);
  s = endRound(s);
  assert.equal(find(s, "g").atk, 2);
});

test("Lớp giáp tan đúng hạn sau 3 lượt chung: mất chỉ số, +1 mana vào mộ mana, +1 công thêm", () => {
  let s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  s = D.useSkill(s, "g", null, 0);
  const gems0 = s.players[0].starGems;
  const stars0 = s.players[0].stars;
  s = endRound(s); s = endRound(s);
  assert.equal(find(s, "g").def, 2, "còn giáp sau 2 lượt");
  assert.equal(find(s, "g").atk, 2);
  s = endRound(s);
  const g = find(s, "g");
  assert.deepEqual([g.def, g.mdef, g.maxHp], [1, 1, 2], "giáp tan");
  assert.equal(g.coat, undefined);
  assert.equal(g.atk, 4, "3 lượt +1 và 1 lớp tan +1");
  const after = s.players[0];
  assert.ok(after.stars > stars0 || after.starGems === gems0 + 1, `mộ mana +1: ${gems0} -> ${after.starGems}, sao ${stars0} -> ${after.stars}`);
});

test("Mỗi lớp tính hạn riêng", () => {
  let s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  s = D.useSkill(s, "g", null, 0);
  s = endRound(s);
  s = D.useSkill(fresh(s), "g", null, 0);
  assert.deepEqual(find(s, "g").coat, [2, 3]);
  s = endRound(s); s = endRound(s);
  assert.deepEqual(find(s, "g").coat, [1], "lớp đầu tan, lớp sau còn");
  assert.equal(find(s, "g").def, 2);
});

test("Đòn tích điện: skill chậm, 0 mana, sát thương phép bằng công, rồi mất hết cộng dồn", () => {
  let s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  s = endRound(s); s = endRound(s);
  assert.equal(find(s, "g").atk, 2);
  s = D.declareSkill(fresh(s), "g", "f1", 1);
  assert.equal(s.step, "respond", "chờ trong chuỗi: " + s.live);
  s = settle(s);
  assert.equal(find(s, "f1").hp, 18, s.live);
  assert.equal(s.players[0].orb, 3);
  assert.equal(find(s, "g").atk, 0, "mất cộng dồn");
  assert.equal(find(s, "g").volt, undefined);
});

test("Đánh thường cũng làm mất cộng dồn (tính bằng công đã tích)", () => {
  let s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  s = endRound(s); s = endRound(s); s = endRound(s);
  s = settle(D.attackMonster(fresh(s), "g", "f1"));
  assert.equal(find(s, "f1").hp, 17, s.live);
  assert.equal(find(s, "g").atk, 0);
});

test("Siêu giáp không làm mất cộng dồn", () => {
  let s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  s = endRound(s);
  s = D.useSkill(fresh(s), "g", null, 0);
  assert.equal(find(s, "g").atk, 1);
});

test("Đòn tích điện chỉ nhắm quái địch", () => {
  const s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  const next = D.declareSkill(s, "g", null, 1);
  assert.equal(next.pending, null);
});

test("Tự kích: hết lượt chung chưa hành động thì tự bọc 1 lớp, lớp bớt luôn 1 lượt", () => {
  let s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  s = endRound(s, true);
  const g = find(s, "g");
  assert.deepEqual(g.coat, [2], "lớp mới còn 2 lượt");
  assert.deepEqual([g.def, g.mdef, g.maxHp, g.hp], [2, 2, 3, 3]);
  assert.equal(g.dim, false, "lượt mới vẫn hành động được");
  assert.equal(s.players[0].orb >= 3, true, "không tốn mana");
});

test("Tự kích: đã bấm Siêu giáp tay trong lượt thì không kích thêm", () => {
  let s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  s = D.useSkill(s, "g", null, 0);
  s = endRound(s, true);
  assert.deepEqual(find(s, "g").coat, [2]);
});

test("Tự kích: đã đánh thường thì không kích", () => {
  let s = board({ myField: [mon("g", G, 0, { atk: 1 })], foeField: [foe()] });
  s = settle(D.attackMonster(s, "g", "f1"));
  s = endRound(s, true);
  assert.equal(find(s, "g").coat, undefined);
});

test("Tự kích: choáng hoặc Giải giới thì không kích", () => {
  let s = board({ myField: [mon("g", G, 0, { stun: 2 }), mon("h", G, 1, { uid: "h", disarm: {} })], foeField: [foe()] });
  s = endRound(s, true);
  assert.equal(find(s, "g").coat, undefined, "choáng");
  assert.equal(find(s, "h").coat, undefined, "giải giới");
});

test("Tự kích: lớp tự kích tan đúng hạn vẫn +1 mana; đứng yên mỗi lượt đều kích", () => {
  let s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  s = endRound(s, true);
  s = endRound(s, true);
  assert.deepEqual(find(s, "g").coat, [1, 2]);
  const gems0 = s.players[0].starGems, stars0 = s.players[0].stars;
  s = endRound(s, true);
  assert.deepEqual(find(s, "g").coat, [1, 2], "lớp đầu tan, lớp mới vào");
  const after = s.players[0];
  assert.ok(after.stars > stars0 || after.starGems === gems0 + 1, `mộ mana +1: ${gems0} -> ${after.starGems}`);
});

await server.close();
if (failed) { console.log(`${failed} FAIL`); process.exit(1); }
console.log("ALL PASS");
