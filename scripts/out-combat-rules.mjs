// Phép và skill ngoài giao tranh (chủ game 03/12): dùng xong ở lượt chính KHÔNG nhường lượt. Phép thường vẫn nhường.
// Chạy từ thư mục repo: node scripts/out-combat-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const A = "khong-lo-mot-mat";
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, ...extra };
};
function board({ hand = [], field = [], foeField = [mon("f1", A, 0)], spent = [], reserve = [A] } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const row = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand, tolls: hand.map(() => false), reserve: reserve.map(pile), monsterDeck: [A, A, A].map(pile), spellDeck: ["phuc-kich", "phuc-kich"], order: undefined, field: row(field), spent, orb: 5, flask: 0, stars: 5, draws: 1 }
      : { ...p, hand: ["hoan-doi"], tolls: [false], reserve: [pile(A)], field: row(foeField), orb: 3, flask: 0, stars: 2 },
  );
  return { ...s, players, turn: 0, round: 1, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}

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
const usedCard = (s, n, id) => s.players[0].hand.filter((x) => x === id).length < n.players[0].hand.filter((x) => x === id).length || n.players[0].spent.includes(id);

test("Dấu ấn phượng hoàng: không nhường lượt", () => {
  const s = board({ hand: ["dau-an-phuong-hoang"] });
  const n = D.castSpell(s, 0, null);
  assert.ok(!n.players[0].hand.includes("dau-an-phuong-hoang"), n.live);
  assert.equal(n.turn, 0);
  assert.equal(n.step, "main");
});

test("Gương ký ức: không nhường lượt", () => {
  const s = board({ hand: ["guong-ky-uc"], spent: [A] });
  const pick = D.memoryPicks ? D.memoryPicks(s, 0)[0] : A;
  const n = D.castSpell(s, 0, pick ?? A);
  assert.ok(!n.players[0].hand.includes("guong-ky-uc"), n.live);
  assert.equal(n.turn, 0);
});

test("Con mắt thấu sự thật: không nhường lượt", () => {
  const s = board({ hand: ["con-mat-thau-su-that"] });
  const n = D.castSpell(s, 0, null);
  assert.ok(!n.players[0].hand.includes("con-mat-thau-su-that"), n.live);
  assert.equal(n.turn, 0);
});

test("Bảo hộ (siêu tốc): không nhường lượt", () => {
  const s = board({ hand: ["bao-ho"], field: [mon("m1", A, 0)] });
  const n = D.castSpell(s, 0, "m1");
  assert.ok(!n.players[0].hand.includes("bao-ho"), n.live);
  assert.equal(n.turn, 0);
});

test("Suối nguồn sinh mệnh (siêu tốc): không nhường lượt", () => {
  const s = board({ hand: ["suoi-nguon-sinh-menh"], field: [mon("m1", A, 0, { hp: 3 })] });
  const n = D.castSpell(s, 0, "m1");
  assert.notEqual(n.players, s.players, n.live);
  assert.equal(n.turn, 0);
});

test("Động viên (Harpie chị cả): không nhường lượt", () => {
  const s = board({ field: [mon("h1", "harpie-chi-ca", 0), mon("m1", A, 1)] });
  const n = D.useSkill(s, "h1", "m1", D.SISTER_SKILL);
  assert.notEqual(n.players, s.players, n.live);
  assert.equal(n.turn, 0, n.live);
});

test("Máu chiến (Harpie chị thứ): không nhường lượt", () => {
  const s = board({ field: [mon("h1", "harpie-chi-thu", 0), mon("m1", A, 1)] });
  const n = D.useSkill(s, "h1", "m1", D.SISTER_SKILL);
  assert.notEqual(n.players, s.players, n.live);
  assert.equal(n.turn, 0, n.live);
});

test("Sinh mệnh mới (Quả trứng sinh mệnh): không nhường lượt", () => {
  const s = board({ field: [mon("e1", D.EGG, 0)], hand: ["phuc-kich"] });
  const n = D.useSkill(s, "e1", null, 0, false, "s:0");
  assert.notEqual(n.players, s.players, n.live);
  assert.equal(n.turn, 0, n.live);
});

await server.close();
if (failed) {
  console.log(`${failed} FAIL`);
  process.exit(1);
}
console.log("ALL PASS");
