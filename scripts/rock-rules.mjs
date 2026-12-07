// Luật Rùa máy bắn đá: Vo đá + Pháo kích 0 mana (chủ game 07/12). Chạy từ thư mục repo: node scripts/rock-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const TURTLE = "rua-may-ban-da";
const A = "khong-lo-mot-mat";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, row: slot < 3 ? undefined : "back", dim: false, used: false, ...extra };
};

function board({ myField = [], foeField = [], orb = 5 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list.find((m) => m.slot === i)?.mon ?? null);
  const players = s.players.map((p, i) => ({ ...p, field: field(i === 0 ? myField : foeField), orb, flask: 0, stars: 5, draws: 0 }));
  return { ...s, mode: "test", players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3 };
}
const at = (s, side, uid) => s.players[side].field.find((m) => m?.uid === uid) ?? null;

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Hộ vệ đá có trong catalog: 1 sao 0/1/1/3", () => {
  const c = C.monsterCard("ho-ve-da");
  assert.deepEqual([c.stars, c.atk, c.def, c.mdef, c.hp], [1, 0, 1, 1, 3]);
  assert.equal(D.rockCost(), 1);
  assert.equal(D.skillManaCost(TURTLE, 0) >= 0, true);
});

test("Vo đá: trừ 1 mana, Hộ vệ đá vào ô trống hàng trước, Rùa đã hành động, nhường lượt", () => {
  const s = board({ myField: [{ slot: 3, mon: mon("t", TURTLE, 3) }, { slot: 0, mon: mon("x", A, 0) }] });
  assert.equal(D.rockReady(s, "t"), true);
  const next = D.useSkill(s, "t", null, 1);
  assert.equal(next.players[0].orb, 4, next.live);
  const guard = next.players[0].field[1];
  assert.equal(guard?.cardId, "ho-ve-da");
  assert.equal(at(next, 0, "t").dim || at(next, 0, "t").used, true);
  assert.equal(next.turn, 1, "skill ngoài giao tranh nhường lượt (OUT_COMBAT_YIELDS)");
});

test("Hàng trước đầy: Hộ vệ đá vào hàng sau", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("a", A, 0) }, { slot: 1, mon: mon("b", A, 1) }, { slot: 2, mon: mon("c", A, 2) }, { slot: 3, mon: mon("t", TURTLE, 3) }] });
  const next = D.useSkill(s, "t", null, 1);
  assert.equal(next.players[0].field[4]?.cardId, "ho-ve-da", next.live);
});

test("Hết ô hoặc hết mana: không dùng được", () => {
  const full = board({ myField: [0, 1, 2, 4, 5].map((slot) => ({ slot, mon: mon(`m${slot}`, A, slot) })).concat([{ slot: 3, mon: mon("t", TURTLE, 3) }]) });
  assert.equal(D.rockReady(full, "t"), false);
  const poor = board({ myField: [{ slot: 3, mon: mon("t", TURTLE, 3) }], orb: 0 });
  assert.equal(D.rockReady(poor, "t"), false);
  const tried = D.useSkill(poor, "t", null, 1);
  assert.equal(tried.players[0].field.filter(Boolean).length, 1);
});

test("Đã dùng Vo đá trong lượt chung thì không dùng lần 2", () => {
  const s = board({ myField: [{ slot: 3, mon: mon("t", TURTLE, 3) }] });
  const once = D.useSkill(s, "t", null, 1);
  const back = { ...once, turn: 0, step: "main" };
  const twice = D.useSkill(back, "t", null, 1);
  assert.equal(twice.players[0].field.filter((m) => m?.cardId === "ho-ve-da").length, 1);
});

test("Pháo kích 0 mana", () => {
  const s = board({ myField: [{ slot: 3, mon: mon("t", TURTLE, 3) }, { slot: 0, mon: mon("ammo", A, 0) }], foeField: [{ slot: 0, mon: mon("f", A, 0, { hp: 20, maxHp: 20 }) }], orb: 0 });
  let next = D.useSkill(s, "t", "f", 0, false, "ammo");
  for (let i = 0; i < 4 && next.step === "respond"; i += 1) next = D.passResponse(next);
  assert.equal(at(next, 0, "ammo"), null, next.live);
  assert.equal(next.players[0].orb, 0);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "ALL PASS");
process.exit(failed ? 1 : 0);
