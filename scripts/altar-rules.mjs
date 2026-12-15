// Đền thờ của quỷ (chủ game 14/12): phép phản ứng 0 mana. Đòn gây sát thương đơn mục tiêu của đối thủ nhắm bạn hoặc
// quái đồng minh: trả máu = sát thương gốc, tạo token Tế lễ của ác quỷ (máu = máu đối thủ) và đổi hướng đòn vào token.
// Token mất bao nhiêu thì đối thủ mất bấy nhiêu; bị hạ thì đối thủ thua; hàng chờ xong thành token thường 1 máu.
// Chạy từ thư mục repo: node scripts/altar-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const ALTAR = "den-tho-cua-quy";
const A = "khong-lo-mot-mat";
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const big = (uid, slot, extra) => mon(uid, A, slot, { hp: 10, maxHp: 10, def: 0, mdef: 0, ...extra });
function board({ myField = [], foeField = [], hand = [ALTAR], myHp = 20, foeHp = 20 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, hand: i === 0 ? hand : [], tolls: [], field: field(i === 0 ? myField : foeField), orb: 5, flask: 0, stars: 3, hp: i === 0 ? myHp : foeHp, env: undefined, sea: false }));
  return { ...s, players, turn: 1, round: 1, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const token = (s) => s.players[0].field.find((m) => m?.cardId === "te-le-cua-ac-quy") ?? null;
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
function settle(s) {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
}
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Đánh thường vào quái mình: trả máu = công, đối thủ mất đúng chừng đó, token còn 1 máu", () => {
  let s = board({ myField: [big("m0", 0)], foeField: [big("f0", 0, { atk: 4 })] });
  s = D.attackMonster(s, "f0", "m0");
  assert.equal(s.step, "respond");
  assert.equal(D.altarCost(s, 0), 4, "sát thương gốc 4");
  assert.ok(D.altarReady(s, 0));
  s = D.castSpell(s, 0, null);
  assert.equal(s.players[0].hand.length, 0, "lá rời tay");
  assert.equal(s.players[0].hp, 16, "trả 4 máu");
  assert.equal(token(s)?.hp, 20, "token máu = máu đối thủ");
  s = settle(s);
  assert.equal(find(s, "m0").hp, 10, "quái mình nguyên máu");
  assert.equal(s.players[1].hp, 16, "đối thủ mất 4");
  assert.equal(token(s)?.hp, 1, "token thường 1 máu");
  assert.equal(s.altar ?? null, null);
});

test("Sát thương gốc tính trước thủ: quái bị nhắm có thủ vẫn trả đủ công", () => {
  let s = board({ myField: [big("m0", 0, { def: 3 })], foeField: [big("f0", 0, { atk: 5 })] });
  s = D.attackMonster(s, "f0", "m0");
  assert.equal(D.altarCost(s, 0), 5);
});

test("Đánh thường vào người chơi: đổi được", () => {
  let s = board({ myField: [], foeField: [big("f0", 0, { atk: 3 })] });
  s = D.attackFace(s, "f0");
  assert.equal(s.pending?.kind, "face");
  assert.ok(D.altarReady(s, 0));
  s = settle(D.castSpell(s, 0, null));
  assert.equal(s.players[0].hp, 17, "chỉ mất phần trả");
  assert.equal(s.players[1].hp, 17);
});

test("Skill vào quái mình: đổi vào token", () => {
  let s = board({ myField: [big("m0", 0)], foeField: [mon("dr", "rong-con", 0)] });
  s = D.declareSkill(s, "dr", "m0", 0);
  assert.equal(s.step, "respond");
  const cost = D.altarCost(s, 0);
  assert.ok(cost > 0, `đo được sát thương skill (${cost})`);
  s = settle(D.castSpell(s, 0, null));
  assert.equal(find(s, "m0").hp, 10);
  assert.equal(s.players[1].hp, 20 - cost);
  assert.equal(s.players[0].hp, 20 - cost);
});

test("Token bị hạ: đối thủ thua", () => {
  let s = board({ myField: [big("m0", 0)], foeField: [big("f0", 0, { atk: 4 })], foeHp: 3 });
  s = D.attackMonster(s, "f0", "m0");
  s = settle(D.castSpell(s, 0, null));
  assert.equal(s.winner, 0, "phe mình thắng");
});

test("Máu không đủ (≤ sát thương): không dùng được", () => {
  let s = board({ myField: [big("m0", 0)], foeField: [big("f0", 0, { atk: 4 })], myHp: 4 });
  s = D.attackMonster(s, "f0", "m0");
  assert.equal(D.altarReady(s, 0), false);
  const after = D.castSpell(s, 0, null);
  assert.equal(after.players[0].hand.length, 1, "lá vẫn trên tay");
});

test("Sân hết ô: không dùng được", () => {
  const six = [0, 1, 2, 3, 4, 5].map((i) => big(`m${i}`, i));
  let s = board({ myField: six, foeField: [big("f0", 0, { atk: 2 })] });
  s = D.attackMonster(s, "f0", "m0");
  assert.equal(D.altarReady(s, 0), false);
});

test("Skill nhiều mục tiêu: không dùng được", () => {
  let s = board({ myField: [big("m0", 0), big("m1", 1)], foeField: [mon("c", "loi-nguyen-cua-rong", 0)] });
  s = D.declareSkill(s, "c", "m0", 0);
  assert.equal(s.step, "respond");
  assert.equal(D.altarAim(s, 0), null);
});

console.log(failed ? `${failed} FAIL` : "OK");
await server.close();
process.exit(failed ? 1 : 0);
