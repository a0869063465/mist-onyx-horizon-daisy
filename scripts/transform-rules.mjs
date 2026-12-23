// Transform (chủ game 08/12): mỗi lần dùng, lá Long thần hoàn gốc (lá đã thành Transform) xáo vào bộ bài.
// Chạy từ thư mục repo: node scripts/transform-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const DRAGON = "long-than-hoan";
const T = D.DRAGON_TRANSFORM;
const ONE = "khong-lo-mot-mat";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, ...(slot >= 3 ? { row: "back" } : {}), dim: false, used: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, copy: false, ...extra };
};
const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);

function board({ held = [{ id: DRAGON, hp: 4, maxHp: 4, saved: { level: 2 } }], hand = [T] } = {}) {
  const s = D.createDuel({ monsters: [ONE, ONE, ONE], spells: ["hap-thu-ma-phap"] }, "test");
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand, tolls: hand.map(() => false), reserve: [], spent: [], field: field([mon("d1", DRAGON, 0)]), orb: 3, flask: 0, stars: 3, summons: 0, dragonHeld: held }
      : { ...p, hand: [], tolls: [], reserve: [], spent: [], field: field([mon("f1", ONE, 0)]), orb: 3, flask: 0, stars: 3 },
  );
  return { ...s, players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const resolve = (s) => {
  let next = s;
  for (let i = 0; i < 6 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
};
const count = (deck) => deck.filter((c) => c.id === DRAGON).length;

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

test("Dùng Transform: lá Long thần hoàn gốc xáo vào bộ bài, rời dragonHeld; về bộ thì thành lá không trạng thái (chủ game 22/12)", () => {
  const s = board();
  const before = count(s.players[0].monsterDeck);
  const next = resolve(D.castSpell(s, 0, "d1"));
  const me = next.players[0];
  assert.ok(!me.hand.includes(T), "Transform rời tay");
  assert.equal(count(me.monsterDeck), before + 1);
  assert.equal(me.monsterDeck.find((c) => c.id === DRAGON && c.saved), undefined);
  assert.ok(!me.dragonHeld?.length);
  assert.equal(me.order.length, me.monsterDeck.length + me.spellDeck.length);
});

test("Hai Transform: dùng 1 lá, còn 1 lá gốc giữ cho Transform kia", () => {
  const s = board({ held: [{ id: DRAGON, hp: 4, maxHp: 4 }, { id: DRAGON, hp: 4, maxHp: 4 }], hand: [T, T] });
  const next = resolve(D.castSpell(s, 0, "d1"));
  assert.equal(next.players[0].dragonHeld?.length, 1);
});

test("Không có lá gốc giữ: vẫn xáo 1 lá Long thần hoàn mới vào bộ", () => {
  const s = board({ held: undefined });
  const before = count(s.players[0].monsterDeck);
  const next = resolve(D.castSpell(s, 0, "d1"));
  assert.equal(count(next.players[0].monsterDeck), before + 1);
});

await server.close();
console.log(failed ? `${failed} bài lỗi` : "3/3 đạt");
process.exit(failed ? 1 : 0);
