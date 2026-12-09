// Luật Con mồi của Mầm non thành tinh (chủ game 09/12). Chạy từ thư mục repo: node scripts/prey-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const SPROUT = "mam-non-thanh-tinh";
const plain = (pred) => C.MONSTERS.find((m) => m.stars === 1 && m.gems === 0 && m.def === 0 && !m.form && m.id !== SPROUT && m.id !== "cuc-bong-ma-quai" && pred(m))?.id;
const weak = plain((m) => m.atk === 1);
const strong = plain((m) => m.atk >= 2);
const pile = (id) => { const hp = C.MONSTERS.find((m) => m.id === id).hp; return { id, hp, maxHp: hp }; };

let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log("PASS", name);
  } catch (error) {
    failed += 1;
    console.log("FAIL", name, "\n ", error.message);
  }
}

function start(reserve) {
  const s = D.createDuel({ monsters: [SPROUT], spells: [] }, "test");
  const deck = Array.from({ length: 6 }, () => pile(weak));
  return {
    ...s, turn: 0, step: "main", pending: null, hold: null, upkeep: null,
    players: s.players.map((p, i) => (i === 0 ? { ...p, stars: 1, orb: 1, flask: 0, summons: 0, reserve: reserve.map(pile), monsterDeck: deck, order: deck.map(() => "monster"), field: [null, null, null, null, null, null] } : p)),
  };
}

test("có quái thử", () => assert.ok(weak && strong, `${weak} ${strong}`));

test("Triệu hồi Mầm non không tính lượt chung, không nhường lượt", () => {
  const s = D.summon(start([SPROUT, weak]), 0, 0);
  const me = s.players[0];
  assert.ok(me.field[0]?.cardId === SPROUT);
  assert.equal(me.summons, 0);
  assert.equal(s.turn, 0);
});

test("Quái triệu hồi sau đánh Mầm non: mất máu, hồi 1 mana, rút 1 lá, không xám", () => {
  let s = D.summon(start([SPROUT, weak]), 0, 0);
  const orb = s.players[0].orb;
  const before = s.players[0].reserve.length;
  const ctrl = D.summon(start([weak]), 0, 1);
  s = D.summon(s, 0, 1);
  const me = s.players[0];
  assert.equal(me.field[0]?.hp, 1, "Mầm non mất 1 máu");
  assert.equal(me.orb, Math.min(3, orb + 1), "hồi 1 mana");
  assert.equal(me.reserve.length, before - 1 + 1, "rút 1 lá");
  assert.equal(Boolean(me.field[1]?.dim), Boolean(ctrl.players[0].field[1]?.dim), "quái đi săn không xám thêm");
  assert.equal(me.summons, 1);
});

test("Quái công cao hạ Mầm non", () => {
  let s = D.summon(start([SPROUT, strong]), 0, 0);
  s = D.summon(s, 0, 1);
  assert.ok(!s.players[0].field.some((m) => m?.cardId === SPROUT));
});

test("Không có Mầm non thì không có gì thêm", () => {
  const s = D.summon(start([weak]), 0, 1);
  assert.equal(s.players[0].reserve.length, 0);
});

await server.close();
if (failed) process.exit(1);
console.log("Tất cả đạt");
