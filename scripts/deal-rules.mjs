// Luật Giao kèo với ác quỷ (chủ game 08/12): phép phản ứng 0 mana. Hy sinh 1 quái thú đồng minh (tính là chết, hiệu ứng
// chết vẫn chạy) để rút 2 lá bài. Lượt chính mở chuỗi như phép nhanh; trong chuỗi nổ ngay.
// Chạy từ thư mục repo: node scripts/deal-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const K = await server.ssrLoadModule("/src/lib/spell-kinds.ts");

const DEAL = "giao-keo-voi-ac-quy";
const A = "khong-lo-mot-mat";
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
function board({ myField = [], foeField = [], turn = 0, deck = 5 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({
    ...p,
    hand: i === 0 ? [DEAL] : [],
    tolls: i === 0 ? [false] : [],
    reserve: [],
    monsterDeck: i === 0 ? Array.from({ length: deck }, () => pile(A)) : p.monsterDeck,
    spellDeck: i === 0 ? [] : p.spellDeck,
    spellTax: i === 0 ? [] : p.spellTax,
    order: undefined,
    field: field(i === 0 ? myField : foeField),
    orb: 2,
    flask: 0,
    stars: 3,
    hp: 20,
    spent: [],
    env: undefined,
    sea: false,
  }));
  return { ...s, players, turn, round: 2, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
function settle(s) {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
}
const handSize = (p) => p.hand.length + p.reserve.length;

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Lá có trong catalog: 0 mana, phép phản ứng (nhanh)", () => {
  assert.equal(C.spellCard(DEAL)?.gems, 0);
  assert.equal(K.spellSpeed(DEAL), "fast");
});

test("Lượt chính: mở chuỗi, chuỗi nổ thì quái hy sinh vào mộ và rút 2 lá", () => {
  let s = board({ myField: [mon("m0", A, 0)], foeField: [mon("f0", A, 0)] });
  assert.deepEqual(D.dealPicks(s, 0), ["m0"]);
  s = D.castSpell(s, 0, "m0");
  assert.equal(s.step, "respond", s.live);
  assert.equal(s.players[0].hand.length, 0, "lá rời tay");
  s = settle(s);
  assert.equal(find(s, "m0"), null, "quái bị hy sinh");
  assert.equal(handSize(s.players[0]), 2, "rút 2 lá");
  assert.equal(s.players[0].monsterDeck.length, 3);
  assert.ok(s.players[0].spent.includes(DEAL), "lá vào mộ");
});

test("Không có quái đồng minh: không dùng được, không mất lá", () => {
  const s = board({ foeField: [mon("f0", A, 0)] });
  assert.deepEqual(D.dealPicks(s, 0), []);
  const next = D.castSpell(s, 0, null);
  assert.equal(next.players[0].hand.length, 1);
});

test("Không chọn được quái đối thủ làm vật hy sinh", () => {
  const s = board({ myField: [mon("m0", A, 0)], foeField: [mon("f0", A, 0)] });
  const next = D.castSpell(s, 0, "f0");
  assert.equal(next.players[0].hand.length, 1);
  assert.ok(find(next, "f0"));
});

test("Bộ còn 1 lá: rút 1 lá", () => {
  let s = board({ myField: [mon("m0", A, 0)], deck: 1 });
  s = settle(D.castSpell(s, 0, "m0"));
  assert.equal(find(s, "m0"), null);
  assert.equal(handSize(s.players[0]), 1);
});

test("Trong chuỗi (skill đối thủ nhắm quái mình): dùng được, nổ ngay", () => {
  let s = { ...board({ turn: 1, myField: [mon("m0", A, 0, { hp: 10, maxHp: 10 })], foeField: [mon("f0", "rong-con", 0)] }), round: 1 };
  s = D.declareSkill(s, "f0", "m0", 0);
  assert.equal(s.step, "respond", s.live);
  assert.ok(D.castSpell(s, 0, "m0") !== s);
  const next = D.castSpell(s, 0, "m0");
  assert.equal(find(next, "m0"), null, "hy sinh ngay trong chuỗi");
  assert.equal(handSize(next.players[0]), 2);
});

test("L3 (16/12): đối thủ đang đánh quái mình, hy sinh đúng quái đó: đòn vào ô trống không làm gì, không kẹt, quái tấn công vẫn xám", () => {
  let s = { ...board({ turn: 1, myField: [mon("m0", A, 0), mon("m1", A, 1)], foeField: [mon("f0", A, 0)] }), round: 1 };
  s = D.attackMonster(s, "f0", "m0");
  assert.equal(s.step, "respond", s.live);
  s = D.castSpell(s, 0, "m0");
  assert.equal(find(s, "m0"), null);
  s = settle(s);
  assert.equal(s.step, "main");
  assert.equal(s.pending, null);
  assert.equal(s.hold, null);
  assert.ok(find(s, "f0").used, "quái tấn công tính đã hành động");
  assert.equal(find(s, "m1").hp, C.monsterCard(A).hp, "đòn không chuyển sang quái khác");
  assert.equal(s.players[0].hp, 20, "đòn không vào người chơi");
  assert.equal(s.turn, 0, "lượt về người chơi");
});

await server.close();
if (failed) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("Tất cả bài đều qua.");
