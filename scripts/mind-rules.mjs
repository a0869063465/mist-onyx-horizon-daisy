// Luật Tẩy não (chủ game 06/12): phép chậm, lấy 1 quái đối thủ về sân mình (cùng hàng) tới hết lượt chung. Mana 1 với quái
// dưới 4 sao, từ 4 sao thêm 1 mana mỗi sao (6 sao = 4 mana). Quái từ 4 sao bị tẩy não không làm nguyên liệu hiến tế/dung
// hợp. Chết hoặc rời sân thì mất luôn, vào mộ chủ gốc.
// Chạy từ thư mục repo: node scripts/mind-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const M = "tay-nao";
const ONE = "khong-lo-mot-mat"; // 1 sao
const SIX = "mat-do-tan-pha"; // 6 sao
const FOUR = "dau-si-bo-tot"; // 4 sao, hiến được 1 quái

const mon = (uid, cardId, slot) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, ...(slot >= 3 ? { row: "back" } : {}), dim: false, used: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, copy: false };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);

function board({ myField = [], foeField = [], orb = 3, stars = 2, myHand = [] } = {}) {
  const s = D.createDuel({ monsters: [ONE, ONE, ONE], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand: [M], tolls: [false], reserve: myHand.map(pile), order: undefined, spent: [], field: field(myField), orb, flask: 0, stars, summons: 0 }
      : { ...p, hand: [], tolls: [], reserve: [], order: undefined, spent: [], field: field(foeField), orb: 3, flask: 0, stars: 2 },
  );
  return { ...s, players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}

function resolve(s, target) {
  let next = D.castSpell(s, 0, target);
  for (let i = 0; i < 6 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
}

const where = (s, uid) => {
  for (const side of [0, 1]) {
    const slot = s.players[side].field.findIndex((m) => m?.uid === uid);
    if (slot >= 0) return { side, slot, mon: s.players[side].field[slot] };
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

test("Mana: dưới 4 sao 1, 4 sao 2, 5 sao 3, 6 sao 4, 8 sao 6", () => {
  assert.deepEqual([1, 3, 4, 5, 6, 8].map(D.mindCost), [1, 1, 2, 3, 4, 6]);
});

test("Quái 1 sao: trừ 1 mana, chờ trong chuỗi, nổ thì về đúng ô cùng hàng sân mình", () => {
  const s = board({ foeField: [null, mon("f1", ONE, 1)] });
  assert.equal(D.mindReady(s, 0), true);
  const cast = D.castSpell(s, 0, "f1");
  assert.equal(cast.step, "respond", "phép chậm mở chuỗi");
  assert.equal(cast.players[0].orb, 2);
  assert.equal(where(cast, "f1").side, 1, "chưa nổ thì chưa sang");
  const done = resolve(s, "f1");
  const at = where(done, "f1");
  assert.equal(at.side, 0);
  assert.equal(at.slot, 1);
  assert.deepEqual(at.mon.mind, { from: 1, slot: 1 });
  assert.equal(done.players[1].field[1], null);
});

test("Quái 6 sao cần 4 mana: 3 mana thì không dùng được, không trừ gì", () => {
  const s = board({ foeField: [mon("f6", SIX, 0)] });
  assert.equal(D.mindReady(s, 0), false);
  const next = D.castSpell(s, 0, "f6");
  assert.equal(next.players[0].hand.length, 1);
  assert.equal(next.players[0].orb, 3);
  const rich = board({ foeField: [mon("f6", SIX, 0)], orb: 4 });
  const done = resolve(rich, "f6");
  assert.equal(done.players[0].orb, 0);
  assert.equal(where(done, "f6").side, 0);
});

test("Hết chỗ cùng hàng thì không dùng được; hàng kia còn chỗ cũng không tính", () => {
  const s = board({ myField: [mon("a", ONE, 0), mon("b", ONE, 1), mon("c", ONE, 2)], foeField: [mon("f1", ONE, 0), null, null, mon("fb", ONE, 3)] });
  const picks = D.mindPicks(s, 0);
  assert.ok(!picks.includes("f1"), "hàng trước đầy");
  assert.ok(picks.includes("fb"), "hàng sau còn chỗ");
  const next = D.castSpell(s, 0, "f1");
  assert.equal(next.players[0].hand.length, 1);
});

test("Ô cùng số bị chiếm thì vào ô trống gần nhất cùng hàng", () => {
  const s = board({ myField: [null, mon("a", ONE, 1)], foeField: [null, mon("f1", ONE, 1)] });
  const done = resolve(s, "f1");
  const at = where(done, "f1");
  assert.equal(at.side, 0);
  assert.ok([0, 2].includes(at.slot));
});

test("Hết lượt chung: quái về đúng ô cũ bên chủ gốc, hết dấu tẩy não", () => {
  const s = board({ foeField: [null, mon("f1", ONE, 1)] });
  let next = resolve(s, "f1");
  next = D.endTurn(next);
  next = D.endTurn(next);
  const at = where(next, "f1");
  assert.equal(at.side, 1);
  assert.equal(at.slot, 1);
  assert.equal(at.mon.mind, undefined);
});

test("Chết lúc bị tẩy não (Huỷ diệt của đối thủ): mất luôn, vào mộ chủ gốc", () => {
  const s = board({ foeField: [null, mon("f1", ONE, 1)] });
  let next = resolve(s, "f1");
  assert.equal(next.turn, 1);
  next = { ...next, players: [next.players[0], { ...next.players[1], hand: ["huy-diet"], tolls: [false], orb: 3 }] };
  next = D.castSpell(next, 0, "f1");
  for (let i = 0; i < 6 && next.step === "respond"; i += 1) next = D.passResponse(next);
  assert.equal(where(next, "f1"), null, "không còn trên sân");
  assert.ok(next.players[1].spent.includes(ONE), "mộ chủ gốc có lá");
  assert.ok(!next.players[0].spent.includes(ONE), "mộ phe giữ không có");
  next = D.endTurn({ ...next, turn: next.turn });
  next = D.endTurn(next);
  assert.equal(where(next, "f1"), null, "hết lượt cũng không về");
});

test("Quái 6 sao bị tẩy não không làm nguyên liệu hiến tế", () => {
  const s = board({ foeField: [mon("f6", SIX, 0)], orb: 6, stars: 7, myHand: [FOUR] });
  let next = resolve(s, "f6");
  assert.equal(next.turn, 1, "phép chậm xong thì nhường lượt");
  next = { ...next, turn: 0 };
  const slot = where(next, "f6").slot;
  const tried = D.summonVow(next, 0, slot, ["f6"]);
  assert.equal(where(tried, "f6")?.side, 0, "quái 6 sao còn nguyên");
  assert.equal(tried.players[0].reserve.length, 1, "lá chưa ra sân");
});

test("Quái 1 sao bị tẩy não làm nguyên liệu hiến tế được, lá vào mộ chủ gốc", () => {
  const s = board({ foeField: [null, mon("f1", ONE, 1)], orb: 4, stars: 7, myHand: [FOUR] });
  let next = { ...resolve(s, "f1"), turn: 0 };
  const slot = where(next, "f1").slot;
  const done = D.summonVow(next, 0, slot, ["f1"]);
  assert.equal(where(done, "f1"), null, "đã bị hiến: ");
  assert.equal(done.players[0].field[slot]?.cardId, FOUR);
  assert.ok(done.players[1].spent.includes(ONE), "mộ chủ gốc có lá");
  assert.ok(!done.players[0].spent.includes(ONE), "mộ phe giữ không có");
});

test("Quái đang bị tẩy não không bị tẩy não lại; quái úp không nhắm được", () => {
  const s = board({ foeField: [{ ...mon("h", ONE, 0), lurk: { left: 2 } }, { ...mon("x", ONE, 1), mind: { from: 0, slot: 1 } }] });
  assert.deepEqual(D.mindPicks(s, 0), []);
});

await server.close();
if (failed) {
  console.log(`${failed} FAIL`);
  process.exit(1);
}
console.log("Tẩy não: tất cả đạt");
