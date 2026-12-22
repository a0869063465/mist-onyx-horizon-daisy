// Gươm ánh sáng (chủ game 08/12): quái dính Gươm không đánh thường và không dùng skill sát thương/tiêu diệt.
// Skill khống chế, buff vẫn dùng được. Trả đòn (cả đánh thường lẫn skill) vẫn được.
// Chạy từ thư mục repo: node scripts/gag-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { bamOk } from "./bam-ok.mjs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = bamOk(await server.ssrLoadModule("/src/lib/duel.ts"));
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const A = "khong-lo-mot-mat";
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
function board({ myField = [], foeField = [], orb = 3 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, hand: [], tolls: [], field: field(i === 0 ? myField : foeField), orb, flask: 0, stars: 2, sea: false }));
  return { ...s, players, turn: 0, round: 0, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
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
const big = (uid, slot, extra) => mon(uid, A, slot, { hp: 20, maxHp: 20, def: 0, mdef: 0, ...extra });

test("Không dính Gươm: Hơi thở rồng gây sát thương", () => {
  let s = board({ myField: [mon("r", "rong-con", 0)], foeField: [big("f", 0)] });
  s = settle(D.declareSkill(s, "r", "f", 0));
  assert.ok(find(s, "f").hp < 20, s.live);
});

test("Dính Gươm: Hơi thở rồng (skill sát thương) bị chặn, không tốn mana", () => {
  let s = board({ myField: [mon("r", "rong-con", 0, { gag: 3 })], foeField: [big("f", 0)] });
  const next = settle(D.declareSkill(s, "r", "f", 0));
  assert.equal(find(next, "f").hp, 20);
  assert.equal(next.players[0].orb, 3);
  assert.match(next.live, /Gươm ánh sáng/);
  const direct = D.useSkill(s, "r", "f", 0);
  assert.equal(find(direct, "f").hp, 20, "useSkill cũng bị chặn");
});

test("Dính Gươm: skill lan (Địa ngục lửa) bị chặn", () => {
  let s = board({ myField: [mon("c", "loi-nguyen-cua-rong", 0, { gag: 3 })], foeField: [big("f", 0)] });
  s = settle(D.declareSkill(s, "c", "f", 0));
  assert.equal(find(s, "f").hp, 20);
});

test("Dính Gươm: skill không sát thương (Lão hoá) vẫn dùng được", () => {
  const s = board({ myField: [mon("p", "phu-thuy-thoi-gian", 0, { gag: 3 })], foeField: [big("f", 0)] });
  assert.equal(D.strikeSkill("phu-thuy-thoi-gian", 0), false);
  const next = D.declareSkill(s, "p", "f", 0);
  assert.doesNotMatch(next.live ?? "", /Gươm ánh sáng/);
  assert.notEqual(next, s, "skill có chạy");
});

test("Dính Gươm: Trả đòn bằng skill sát thương vẫn được", () => {
  let s = board({ myField: [big("a", 0, { atk: 2 })], foeField: [mon("r", "rong-con", 0, { hp: 20, maxHp: 20, def: 0, gag: 3 })] });
  s = D.passResponse(D.attackMonster(s, "a", "r"));
  assert.equal(s.counterAsk?.uid, "r", "được hỏi Trả đòn: " + s.live);
  const hit = D.declareSkill(s, "r", "a", 0);
  assert.ok(find(hit, "a").hp < 20, hit.live);
});

await server.close();
if (failed) { console.log(`${failed} FAIL`); process.exit(1); }
console.log("gag-rules: tất cả PASS");
