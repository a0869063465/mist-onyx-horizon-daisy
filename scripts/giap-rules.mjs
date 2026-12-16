// Luật Giáp thú địa lôi (chủ game 04/12, làm lại 07/12). Siêu giáp: bấm tay lần đầu 1 mana, +1 thủ +1 thủ phép 3 lượt
// chung, không tính hành động; từ đó mỗi lượt chung tự bọc 0 mana; lớp tan +1 mana mộ +1 tích điện. Tích điện: +1 công
// mỗi lượt chung; không tấn công, không Trả đòn; giật điện bằng công khi bị đánh tay; đủ 5 thì phóng 5 sát thương phép rải.
// Chạy từ thư mục repo: node scripts/giap-rules.mjs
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
function endRound(s) {
  const clock = s.clock ?? 1;
  for (let i = 0; i < 4 && (s.clock ?? 1) === clock; i += 1) s = settle(D.endTurn({ ...s, gemCap: null, gemWarn: null }));
  assert.notEqual(s.clock ?? 1, clock, `hết lượt chung: ${s.live}`);
  return { ...s, turn: 0, skipped: [false, false] };
}
const fresh = (s) => ({ ...s, turn: 0, round: 0, gemCap: null, gemWarn: null, upkeep: null, players: s.players.map((p) => ({ ...p, field: p.field.map((m) => (m ? { ...m, dim: false, used: false } : m)) })) });

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}
const foe = (extra) => mon("f1", A, 0, { atk: 0, hp: 20, maxHp: 20, def: 0, mdef: 0, ...extra });
const charged = (n, extra = {}) => mon("g", G, 0, { atk: n, volt: n, ...extra });

test("Siêu giáp bấm tay: trừ 1 mana, +1 thủ +1 thủ phép (không máu tối đa), không tính hành động, không nhường lượt", () => {
  let s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  s = D.useSkill(s, "g", null, 0);
  const g = find(s, "g");
  assert.deepEqual([g.def, g.mdef, g.maxHp, g.hp], [2, 2, 2, 2], s.live);
  assert.deepEqual(g.coat, [3]);
  assert.equal(g.coatOn, true);
  assert.equal(s.players[0].orb, 2, "trừ 1 mana");
  assert.equal(s.turn, 0, "không nhường lượt");
  assert.ok(!g.dim && !g.used, "không tính hành động");
});

test("Siêu giáp: bấm rồi thì không bấm tay lần 2; thiếu mana không bấm được", () => {
  let s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  s = D.useSkill(s, "g", null, 0);
  assert.equal(D.coatReady(s, "g"), false);
  const again = D.useSkill(s, "g", null, 0);
  assert.equal(find(again, "g").coat.length, 1, again.live);
  const poor = board({ myField: [mon("g", G, 0)], foeField: [foe()], orb: 0 });
  assert.equal(D.coatReady(poor, "g"), false);
  assert.equal(find(D.useSkill(poor, "g", null, 0), "g").coat, undefined);
});

test("Tích điện là nội tại: không dùng như skill", () => {
  const s = board({ myField: [charged(3)], foeField: [foe()] });
  const after = D.useSkill(s, "g", "f1", 1);
  assert.equal(find(after, "f1").hp, 20, after.live);
});

test("Đã bấm Siêu giáp: mỗi lượt chung tự bọc thêm 1 lớp 0 mana; lớp tan đúng hạn +1 mana mộ, +1 tích điện", () => {
  let s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  s = D.useSkill(s, "g", null, 0);
  s = endRound(s);
  assert.deepEqual(find(s, "g").coat, [2, 3], "tự bọc lớp mới đủ 3 lượt");
  assert.equal(find(s, "g").atk, 1);
  s = endRound(s);
  assert.deepEqual(find(s, "g").coat, [1, 2, 3]);
  const gems0 = s.players[0].starGems, stars0 = s.players[0].stars;
  s = endRound(s);
  const g = find(s, "g");
  assert.deepEqual(g.coat, [1, 2, 3], "lớp đầu tan, lớp mới vào");
  assert.equal(g.volt, 4, "lượt này +1 và +1 lớp tan");
  assert.deepEqual([g.def, g.mdef], [4, 4]);
  const after = s.players[0];
  assert.ok(after.stars > stars0 || after.starGems === gems0 + 1, `mộ mana +1: ${gems0} -> ${after.starGems}`);
});

test("Chưa bấm Siêu giáp thì không tự bọc; tích điện +1 mỗi lượt chung", () => {
  let s = board({ myField: [mon("g", G, 0)], foeField: [foe()] });
  s = endRound(s);
  s = endRound(s);
  assert.equal(find(s, "g").coat, undefined);
  assert.equal(find(s, "g").volt, 2);
});

test("Không tấn công: đánh thường, vào người đều bị từ chối", () => {
  let s = fresh(board({ myField: [charged(3)], foeField: [foe()] }));
  s = { ...s, opening: false, clock: 3 };
  const a = settle(D.attackMonster(s, "g", "f1"));
  assert.equal(find(a, "f1").hp, 20, a.live);
  const b = settle(D.attackFace(s, "g"));
  assert.equal(b.players[1].hp, s.players[1].hp, b.live);
});

test("Giật điện: quái đánh tay vào nó chịu sát thương phép bằng công, không Trả đòn", () => {
  let s = board({ myField: [charged(3, { hp: 9, maxHp: 9 })], foeField: [mon("f1", A, 0, { atk: 1, hp: 20, maxHp: 20, def: 5, mdef: 1 })] });
  s = { ...s, turn: 1, round: 1, clock: 3 };
  s = D.attackMonster(s, "f1", "g");
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  assert.equal(find(s, "f1").hp, 18, `3 phép - 1 thủ phép = 2: ${s.live}`);
  assert.ok(!s.counterAsk || s.counterAsk.uid !== "g", "không Trả đòn");
});

test("Giật điện: bị Giải giới thì không giật", () => {
  let s = board({ myField: [charged(3, { hp: 9, maxHp: 9, disarm: {} })], foeField: [mon("f1", A, 0, { atk: 1, hp: 20, maxHp: 20, def: 5, mdef: 0 })] });
  s = { ...s, turn: 1, round: 1, clock: 3 };
  s = D.attackMonster(s, "f1", "g");
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  assert.equal(find(s, "f1").hp, 20, s.live);
});

test("Đủ 5 tích điện: phóng 5 sát thương phép rải đều, không đánh thừa quái đủ chết, dư vào người chơi, rồi về 0", () => {
  let s = board({ myField: [charged(4)], foeField: [mon("f1", A, 0, { hp: 2, maxHp: 2, mdef: 0 }), mon("f2", A, 1, { hp: 2, maxHp: 2, mdef: 0 })] });
  const hp0 = s.players[1].hp;
  s = endRound(s);
  assert.equal(find(s, "f1"), null, "f1 chết");
  assert.equal(find(s, "f2"), null, "f2 chết");
  assert.equal(s.players[1].hp, hp0 - 1, `dư 1 vào người: ${s.live}`);
  const g = find(s, "g");
  assert.ok(!g.volt && g.atk === 0, `tích điện về 0: atk ${g.atk} volt ${g.volt}`);
  assert.ok(s.voltBurst && s.voltBurst.uid === "g");
});

test("Phóng điện: rải đều khi quái còn trâu (5 điểm chia 3 quái), trúng cả quái ẩn mình; không quái thì vào hết người chơi", () => {
  let s = board({ myField: [charged(4)], foeField: [foe(), mon("f2", A, 1, { hp: 20, maxHp: 20, mdef: 0 }), mon("f3", A, 3, { hp: 20, maxHp: 20, mdef: 0, shade: true })] });
  s = endRound(s);
  const lost = ["f1", "f2", "f3"].map((u) => 20 - find(s, u).hp).sort();
  assert.deepEqual(lost, [1, 2, 2], s.live);
  let t = board({ myField: [charged(4)] });
  const hp0 = t.players[1].hp;
  t = endRound(t);
  assert.equal(t.players[1].hp, hp0 - 5, t.live);
});

await server.close();
if (failed) { console.log(`${failed} FAIL`); process.exit(1); }
console.log("OK");
