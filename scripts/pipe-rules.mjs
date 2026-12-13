// Ống ma pháp (chủ game 08/12): phép siêu tốc 0 mana, dùng lại cơ chế Lá chắn phản đòn, CHỈ đổi hướng skill MỘT mục
// tiêu của quái đối thủ (gây sát thương/tiêu diệt) đang nhắm vào quái của mình hoặc vào mình, sang 1 quái đối thủ.
// Chạy từ thư mục repo: node scripts/pipe-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const PIPE = "ong-ma-phap";
const A = "khong-lo-mot-mat";
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const big = (uid, slot, extra) => mon(uid, A, slot, { hp: 10, maxHp: 10, def: 0, mdef: 0, ...extra });
// Phe 1 (đối thủ) đang ở lượt chính, phe 0 cầm Ống ma pháp.
function board({ myField = [], foeField = [], hand = [PIPE] } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, hand: i === 0 ? hand : [], tolls: [], field: field(i === 0 ? myField : foeField), orb: 5, flask: 0, stars: 3, hp: 20, env: undefined, sea: false }));
  return { ...s, players, turn: 1, round: 1, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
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

test("Skill một mục tiêu nhắm quái mình: đổi sang quái đối thủ, quái mình không mất máu", () => {
  let s = board({ myField: [big("m0", 0)], foeField: [mon("dr", "rong-con", 0), big("f1", 1)] });
  s = D.declareSkill(s, "dr", "m0", 0);
  assert.equal(s.step, "respond");
  assert.ok(D.pipeAim(s, 0), "Ống ma pháp dùng được");
  assert.deepEqual(D.pipePicks(s, 0).sort(), ["dr", "f1", "face:1"]);
  s = D.castSpell(s, 0, "f1");
  assert.equal(s.players[0].hand.length, 0, "lá rời tay");
  s = settle(s);
  assert.equal(find(s, "m0").hp, 10, "quái mình nguyên máu");
  assert.ok(find(s, "f1").hp < 10, "quái đối thủ bị trúng");
});

test("Skill vào người chơi: đổi được, người chơi không mất máu", () => {
  let s = board({ myField: [], foeField: [mon("dr", "rong-con", 0), big("f1", 1)] });
  s = D.declareSkill(s, "dr", null, 0);
  assert.equal(s.pending?.kind, "face");
  assert.ok(D.pipeAim(s, 0), "Ống ma pháp dùng được với skill vào người");
  s = settle(D.castSpell(s, 0, "f1"));
  assert.equal(s.players[0].hp, 20);
  assert.ok(find(s, "f1").hp < 10);
});

test("Skill nhiều mục tiêu (Địa ngục lửa trúng 2 quái cùng hàng): không dùng được", () => {
  let s = board({ myField: [big("m0", 0), big("m1", 1)], foeField: [mon("c", "loi-nguyen-cua-rong", 0)] });
  s = D.declareSkill(s, "c", "m0", 0);
  assert.equal(s.step, "respond");
  assert.equal(D.pipeAim(s, 0), null);
  const after = D.castSpell(s, 0, "c");
  assert.equal(after.players[0].hand.length, 1, "lá vẫn trên tay");
});

test("Đánh thường: không dùng được", () => {
  let s = board({ myField: [big("m0", 0)], foeField: [big("f0", 0)] });
  s = D.attackMonster(s, "f0", "m0");
  assert.equal(s.step, "respond");
  assert.equal(D.pipeAim(s, 0), null);
});

test("Điểm cuối không phải quái đối thủ: từ chối", () => {
  let s = board({ myField: [big("m0", 0), big("m1", 1)], foeField: [mon("dr", "rong-con", 0)] });
  s = D.declareSkill(s, "dr", "m0", 0);
  const after = D.castSpell(s, 0, "m1");
  assert.equal(after.players[0].hand.length, 1);
});

test("Skill gốc cho nhắm người chơi (Rồng con): chọn được người chơi đối thủ, người đó mất máu", () => {
  let s = board({ myField: [big("m0", 0)], foeField: [mon("dr", "rong-con", 0), big("f1", 1)] });
  s = D.declareSkill(s, "dr", "m0", 0);
  const key = D.pipeFaceKey(0);
  assert.ok(D.pipePicks(s, 0).includes(key), "có điểm cuối người chơi");
  s = settle(D.castSpell(s, 0, key));
  assert.equal(s.players[0].hp, 20, "mình nguyên máu");
  assert.equal(find(s, "m0").hp, 10, "quái mình nguyên máu");
  assert.ok(s.players[1].hp < 20, "người chơi đối thủ mất máu");
  assert.equal(find(s, "f1").hp, 10);
});

test("Skill vào người chơi đổi sang chính người chơi đối thủ", () => {
  let s = board({ foeField: [mon("dr", "rong-con", 0)] });
  s = D.declareSkill(s, "dr", null, 0);
  s = settle(D.castSpell(s, 0, D.pipeFaceKey(0)));
  assert.equal(s.players[0].hp, 20);
  assert.ok(s.players[1].hp < 20);
});

test("Skill gốc chỉ nhắm quái (Hắc hoả của Rồng dơi quỷ): không chọn được người chơi", () => {
  let s = board({ myField: [big("m0", 0)], foeField: [mon("bat", "rong-doi-quy", 0), big("f1", 1)] });
  s = D.declareSkill(s, "bat", "m0", 0);
  assert.ok(D.pipeAim(s, 0), "Hắc hoả dùng được Ống ma pháp");
  assert.ok(!D.pipePicks(s, 0).includes(D.pipeFaceKey(0)));
  const after = D.castSpell(s, 0, D.pipeFaceKey(0));
  assert.equal(after.players[0].hand.length, 1, "lá vẫn trên tay");
});

console.log(failed ? `${failed} FAIL` : "OK");
await server.close();
process.exit(failed ? 1 : 0);
