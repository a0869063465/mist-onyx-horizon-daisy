// Luật Linh thể (chủ game 08/12): phép phản ứng 0 mana. Dùng linh hồn của 1 quái đồng minh (chết, vào mộ),
// gây 5 sát thương chuẩn lên 1 quái địch bất kỳ (giữ mục tiêu gốc).
// Chạy từ thư mục repo: node scripts/spirit-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const K = "linh-the";
const MAGE = "nha-ao-thuat-bong-toi";
const ONE = "khong-lo-mot-mat";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, ...(slot >= 3 ? { row: "back" } : {}), dim: false, used: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, copy: false, ...extra };
};
const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);

function board({ myField = [], foeField = [], myHand = [K], foeHand = [], orb = 3 } = {}) {
  const s = D.createDuel({ monsters: [ONE, ONE, ONE], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand: myHand, tolls: myHand.map(() => false), reserve: [], order: undefined, spent: [], field: field(myField), orb, flask: 0, stars: 3, summons: 0 }
      : { ...p, hand: foeHand, tolls: foeHand.map(() => false), reserve: [], order: undefined, spent: [], field: field(foeField), orb: 3, flask: 0, stars: 3 },
  );
  return { ...s, players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}

function resolve(s) {
  let next = s;
  for (let i = 0; i < 6 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
}

const hpOf = (s, uid) => {
  for (const side of [0, 1]) {
    const m = s.players[side].field.find((x) => x?.uid === uid);
    if (m) return m.hp;
  }
  return null;
};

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

const big = () => mon("f1", ONE, 0, { hp: 9, maxHp: 9, def: 5, mdef: 5 });

const inGrave = (s, side, uid) => !s.players[side].field.some((x) => x?.uid === uid);

test("Thiếu đồng minh hoặc quái địch: không dùng được", () => {
  assert.equal(D.spiritReady(board({ foeField: [big()] }), 0), false);
  assert.equal(D.spiritReady(board({ myField: [mon("a1", ONE, 0)] }), 0), false);
});

test("Lượt chính: hiến đồng minh (chết, rời sân), gây đúng 5 sát thương chuẩn, 0 mana", () => {
  const s = board({ myField: [mon("a1", ONE, 0)], foeField: [big()] });
  const done = resolve(D.castSpell(s, 0, "f1", false, "a1"));
  assert.ok(inGrave(done, 0, "a1"), "đồng minh phải chết");
  assert.equal(hpOf(done, "f1"), 4);
  assert.equal(done.players[0].orb, 3);
  assert.ok(!done.players[0].hand.includes(K));
});

test("Thiếu chọn đồng minh: từ chối, lá còn trên tay", () => {
  const s = board({ myField: [mon("a1", ONE, 0)], foeField: [big()] });
  const cast = D.castSpell(s, 0, "f1");
  assert.ok(cast.players[0].hand.includes(K));
  assert.equal(hpOf(cast, "a1"), mon("a1", ONE, 0).hp);
});

test("Nhắm quái hàng sau / ẩn mình được, không bị che", () => {
  const s = board({ myField: [mon("a1", ONE, 0)], foeField: [mon("f0", ONE, 0, { hp: 9, maxHp: 9 }), null, null, mon("f3", ONE, 3, { hp: 9, maxHp: 9, lurk: { left: 2 } })] });
  const done = resolve(D.castSpell(s, 0, "f3", false, "a1"));
  assert.equal(hpOf(done, "f3"), 4);
  assert.equal(hpOf(done, "f0"), 9);
});

test("Trong chuỗi (phản ứng): dùng được khi đối thủ đang tấn công", () => {
  let s = board({ myField: [mon("a1", ONE, 0)], foeField: [big()] });
  s = { ...s, turn: 1, round: 1 };
  const atk = D.attackMonster ? D.attackMonster(s, "f1", "a1") : s;
  assert.equal(atk.step, "respond", "phải mở được chuỗi");
  const cast = D.castSpell(atk, 0, "f1", false, "a1");
  assert.ok(!cast.players[0].hand.includes(K));
  assert.ok(inGrave(cast, 0, "a1") || hpOf(cast, "a1") === 0);
});

await server.close();
if (failed) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("Tất cả bài đạt");
