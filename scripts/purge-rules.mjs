// Luật Hủy diệt tay bài (chủ game 17/12): phép ngoài giao tranh 0 mana. Hai bên xé hết lá trên tay, xáo bộ bài, rút lại
// đúng số lá vừa xé (rút bằng phép, không tính lượt rút). Nam châm vừa chịu từ lực trong lượt ở lại.
// Chạy từ thư mục repo: node scripts/purge-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const K = "huy-diet-tay-bai";
const MAG = "chien-binh-nam-cham-alpha";
const ones = C.MONSTERS.filter((c) => c.stars === 1 && !C.WAITING_CARDS.has(c.id)).map((c) => c.id);
const spells = C.SPELLS.filter((c) => c.gems === 1 && c.id !== K && !C.WAITING_CARDS.has(c.id)).map((c) => c.id);
const pile = (id, extra = {}) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp, ...extra });

function board({ myRes = [], myHand = [], foeRes = [], foeHand = [], deck = 10 } = {}) {
  const s = D.createDuel({ monsters: ones.slice(0, 3), spells: spells.slice(0, 2) }, "test");
  const field = Array.from({ length: 6 }, () => null);
  const monsterDeck = Array.from({ length: deck }, (_, i) => pile(ones[i % ones.length]));
  const spellDeck = Array.from({ length: deck }, (_, i) => spells[i % spells.length]);
  const make = (p, res, hand) => ({ ...p, hand, tolls: hand.map(() => false), reserve: res, field, orb: 3, flask: 0, stars: 3, spent: [],
    monsterDeck, spellDeck, spellTax: spellDeck.map(() => false), order: undefined, draws: 0, shown: [] });
  const players = [make(s.players[0], myRes, [K, ...myHand]), make(s.players[1], foeRes, foeHand)];
  return { ...s, players, turn: 0, round: 2, clock: 5, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const count = (p) => p.reserve.length + p.hand.length;

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Lá có trong catalog, 0 mana", () => {
  assert.ok(C.SPELLS.some((c) => c.id === K));
  assert.equal(C.spellCard(K).gems, 0);
});

test("Hai bên xé hết, rút lại đúng số lá, không tốn mana, lá vào mộ, nhường lượt, không tính lượt rút", () => {
  const s = board({ myRes: [pile(ones[0])], myHand: [spells[0]], foeRes: [pile(ones[1]), pile(ones[2])], foeHand: [spells[1]] });
  assert.equal(D.purgeReady(s, 0), true);
  const next = D.castSpell(s, 0, null);
  assert.equal(next.players[0].orb, 3, next.live);
  assert.ok(next.players[0].spent.includes(K));
  assert.equal(count(next.players[0]), 2, "mình rút lại 2");
  assert.equal(count(next.players[1]), 3, "đối thủ rút lại 3");
  assert.equal(next.players[0].draws, 0);
  assert.equal(next.players[1].draws, 0);
  assert.equal(next.discard.drops.length, 5);
  assert.equal(next.players[0].monsterDeck.length + next.players[0].spellDeck.length, 18, "bộ mình bớt 2");
  assert.equal(next.players[1].monsterDeck.length + next.players[1].spellDeck.length, 17, "bộ đối thủ bớt 3");
  assert.ok((next.shuffles?.[0] ?? 0) > 0 && (next.shuffles?.[1] ?? 0) > 0, "có xáo bài");
  assert.equal(next.turn, 1);
});

test("Lá bị xé không về bộ, không vào mộ", () => {
  const s = board({ foeHand: [spells[1]] });
  const next = D.castSpell(s, 0, null);
  assert.ok(!next.players[1].spent.includes(spells[1]));
});

test("Bộ bài ít hơn thì rút hết số còn lại", () => {
  const s = board({ foeHand: [spells[0], spells[1], spells[0]], deck: 1 });
  const next = D.castSpell(s, 0, null);
  assert.equal(count(next.players[1]), 2);
});

test("Nam châm vừa chịu từ lực trong lượt ở lại, không bị xé", () => {
  const s = board({ foeRes: [pile(MAG, { jolt: 5 }), pile(MAG, { jolt: 4 })] });
  const next = D.castSpell(s, 0, null);
  const p = next.players[1];
  assert.equal(count(p), 2, "1 giữ + 1 rút lại");
  assert.equal(p.reserve[0].id, MAG);
  assert.equal(p.reserve[0].jolt, 5);
  assert.equal(next.discard.drops.length, 1);
});

test("Không bên nào có lá để xé thì không dùng được", () => {
  const s = board();
  assert.equal(D.purgeReady(s, 0), false);
  const next = D.castSpell(s, 0, null);
  assert.equal(next.players[0].hand.length, 1);
  assert.equal(next.turn, 0);
});

test("Chỉ mình có lá: vẫn dùng được", () => {
  assert.equal(D.purgeReady(board({ myHand: [spells[0]] }), 0), true);
});

test("Không dùng ngoài lượt chính", () => {
  const s = board({ foeHand: [spells[0]] });
  assert.equal(D.purgeReady({ ...s, turn: 1 }, 0), false);
  assert.equal(D.purgeReady({ ...s, step: "respond" }, 0), false);
});

test("Lá đã lộ bị xé thì hết lộ", () => {
  const s = board({ foeHand: [spells[0]] });
  s.players[1].shown = [spells[0]];
  const next = D.castSpell(s, 0, null);
  assert.deepEqual(next.players[1].shown ?? [], []);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "ALL PASS");
process.exit(failed ? 1 : 0);
