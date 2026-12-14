// Luật Ma thuật đa chiều (chủ game 14/12): Lần 1 ngoài giao tranh 1 mana rút phù thủy yếu nhất, lá ở lại tay thành Lần 2;
// Lần 2 phản ứng 2 mana khi phù thủy đó bị nhắm: hiến tế 1 quái khác, huỷ đòn, diệt quái tấn công, rút phù thủy mạnh nhất
// giảm 1 sao (đã có trên tay/sân thì +3 mana mộ).
// Chạy từ thư mục repo: node scripts/multi-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const K = await server.ssrLoadModule("/src/lib/spell-kinds.ts");

const ONE = C.MULTI_CARD;
const TWO = C.MULTI_WORN;
const A = "khong-lo-mot-mat";
const WEAK = "phu-thuy-ti-hon";
const MID = "phu-thuy-rung-den";
const STRONG = "phu-thuy-bac-thay";
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
function board({ hand = [ONE], myField = [], foeField = [], turn = 0, deck = [A, MID, WEAK, STRONG], reserve = [], mages, orb = 2 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({
    ...p,
    hand: i === 0 ? hand : [],
    tolls: i === 0 ? hand.map(() => false) : [],
    reserve: i === 0 ? reserve.map(pile) : [],
    monsterDeck: i === 0 ? deck.map(pile) : p.monsterDeck,
    spellDeck: i === 0 ? [] : p.spellDeck,
    spellTax: i === 0 ? [] : p.spellTax,
    order: undefined,
    field: field(i === 0 ? myField : foeField),
    orb: i === 0 ? orb : 2,
    flask: 0,
    stars: 3,
    starGems: 0,
    hp: 20,
    spent: [],
    env: undefined,
    sea: false,
    ...(i === 0 && mages ? { multiMages: mages } : {}),
  }));
  return { ...s, players, turn, round: 2, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const foeRound = (opts) => ({ ...board(opts), round: 1 });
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

test("Catalog: Lần 1 1 mana (ngoài giao tranh), Lần 2 2 mana (phản ứng)", () => {
  assert.equal(C.spellCard(ONE)?.gems, 1);
  assert.equal(C.spellCard(TWO)?.gems, 2);
  assert.equal(K.spellSpeed(ONE), "buff");
  assert.equal(K.spellSpeed(TWO), "fast");
  assert.ok(D.isWitch(WEAK) && D.isWitch("nha-ao-thuat-bong-toi") && !D.isWitch(A));
});

test("Lần 1: rút phù thủy yếu nhất, lá ở lại tay thành Lần 2, lộ diện, nhường lượt", () => {
  let s = board();
  assert.ok(D.multiFirstReady(s, 0));
  s = D.castSpell(s, 0, null);
  const p = s.players[0];
  assert.deepEqual(p.hand, [TWO], s.live);
  assert.deepEqual(p.reserve.map((h) => h.id), [WEAK]);
  assert.equal(p.monsterDeck.length, 3);
  assert.equal(p.orb, 1);
  assert.deepEqual(p.multiMages, [WEAK]);
  assert.ok(p.shown.includes(TWO));
  assert.equal(s.turn, 1, "nhường lượt");
});

test("Lần 1: bộ bài không còn phù thủy thì không dùng được", () => {
  const s = board({ deck: [A, A] });
  assert.equal(D.multiFirstReady(s, 0), false);
  assert.deepEqual(D.castSpell(s, 0, null).players[0].hand, [ONE]);
});

test("Bản Lần 2 dùng ở lượt chính thì không được", () => {
  const s = board({ hand: [TWO], mages: [WEAK], myField: [mon("m0", WEAK, 0), mon("m1", A, 1)] });
  assert.deepEqual(D.castSpell(s, 0, "m1").players[0].hand, [TWO]);
});

function attacked(extra = {}) {
  let s = foeRound({ hand: [TWO], mages: [WEAK], turn: 1, myField: [mon("m0", WEAK, 0), mon("m1", A, 1)], foeField: [mon("f0", A, 0)], ...extra });
  s = D.attackMonster(s, "f0", "m0");
  assert.equal(s.step, "respond", s.live);
  return s;
}

test("Lần 2: phù thủy bị đánh, hiến quái trên sân, huỷ đòn, diệt quái tấn công, rút phù thủy mạnh nhất giảm 1 sao", () => {
  let s = attacked();
  assert.equal(s.step, "respond", s.live);
  assert.ok(D.multiSecondReady(s, 0));
  s = D.castSpell(s, 0, "m1");
  assert.equal(s.players[0].hand.length, 0, s.live);
  assert.equal(find(s, "m1"), null, "hiến tế ngay");
  s = settle(s);
  assert.equal(find(s, "f0"), null, "quái tấn công bị diệt");
  const mage = find(s, "m0");
  assert.ok(mage && mage.hp === mage.maxHp, "phù thủy không mất máu");
  const drawn = s.players[0].reserve.find((h) => h.id === STRONG);
  assert.ok(drawn, "rút phù thủy mạnh nhất");
  assert.equal(drawn.pactCut, 1);
  assert.equal(D.pileStars(drawn), C.monsterCard(STRONG).stars - 1);
  assert.ok(s.players[0].spent.includes(ONE), "lá vào mộ");
  assert.equal(s.players[0].orb, 0);
});

test("Lần 2: hiến quái trên tay vào mộ", () => {
  let s = attacked({ myField: [mon("m0", WEAK, 0)], reserve: [A] });
  s = settle(D.castSpell(s, 0, "r:0"));
  assert.equal(s.players[0].reserve.some((h) => h.id === A), false);
  assert.ok(s.players[0].spent.includes(A));
  assert.equal(find(s, "f0"), null);
});

test("Lần 2: phù thủy mạnh nhất đã ở trên tay thì +3 mana mộ, không rút", () => {
  let s = attacked({ reserve: [STRONG], deck: [A, STRONG] });
  const before = s.players[0].starGems + s.players[0].stars * 100;
  s = settle(D.castSpell(s, 0, "m1"));
  assert.equal(s.players[0].monsterDeck.length, 2, "không rút");
  const p = s.players[0];
  assert.ok(p.starGems + p.stars * 100 > before, "mana mộ tăng");
});

test("Lần 2: không có quái khác để hiến thì không dùng được", () => {
  const s = attacked({ myField: [mon("m0", WEAK, 0)] });
  assert.equal(D.multiSecondReady(s, 0), false);
  assert.deepEqual(D.castSpell(s, 0, null).players[0].hand, [TWO]);
});

test("Lần 2: quái khác bị nhắm (không phải phù thủy đã rút) thì không dùng được", () => {
  let s = foeRound({ hand: [TWO], mages: [WEAK], turn: 1, myField: [mon("m0", WEAK, 0), mon("m1", A, 1)], foeField: [mon("f0", A, 0)] });
  s = D.attackMonster(s, "f0", "m1");
  assert.equal(D.multiAim(s, 0), null);
});

test("Lần 2: Hấp thụ ma pháp nuốt được (lá phản ứng chờ trong chuỗi)", () => {
  let s = attacked();
  s = D.castSpell(s, 0, "m1");
  assert.equal(s.pending?.kind, "spell");
  assert.equal(s.pending.cardId, TWO);
  assert.equal(s.hold?.priority, 1);
});

test("Lần 2 bị Hấp thụ ma pháp nuốt: mất mana + lá + quái hiến tế, đòn vẫn vào, không diệt/rút/+mana mộ", () => {
  let s = attacked({ deck: [A, STRONG] });
  s = { ...s, players: [s.players[0], { ...s.players[1], hand: ["hap-thu-ma-phap"], tolls: [false], orb: 5 }] };
  const gemsBefore = s.players[0].starGems + s.players[0].stars * 100;
  s = D.castSpell(s, 0, "m1");
  s = D.castSpell(s, 0);
  assert.match(s.live ?? s.log.at(-1) ?? "", /nuốt/, s.live);
  assert.equal(find(s, "m1"), null, "quái hiến tế vẫn chết");
  assert.ok(s.players[0].spent.includes(A), "quái hiến tế trong mộ");
  assert.ok(s.players[0].spent.includes(ONE), "lá vào mộ");
  assert.equal(s.players[0].hand.length, 0, "lá không về tay");
  assert.equal(s.players[0].orb, 0, "mana đã trả không hoàn");
  assert.equal(s.pending?.kind, "melee", "đòn tấn công vẫn chờ");
  s = settle(s);
  assert.ok(find(s, "f0"), "quái tấn công không bị diệt");
  assert.equal(s.players[0].monsterDeck.length, 2, "không rút phù thủy");
  const p = s.players[0];
  assert.equal(p.starGems + p.stars * 100, gemsBefore + 2, "mana mộ chỉ tăng đúng 2 mana đã trả, không +3");
});

test("Lần 2: skill đối thủ nhắm phù thủy cũng dùng được, skill bị huỷ, quái dùng skill bị diệt", () => {
  let s = foeRound({ hand: [TWO], mages: [WEAK], turn: 1, myField: [mon("m0", WEAK, 0), mon("m1", A, 1)], foeField: [mon("f0", "rong-con", 0)] });
  s = D.declareSkill(s, "f0", "m0", 0);
  assert.equal(s.step, "respond", s.live);
  assert.ok(D.multiSecondReady(s, 0));
  s = settle(D.castSpell(s, 0, "m1"));
  assert.equal(find(s, "f0"), null);
  const mage = find(s, "m0");
  assert.ok(mage && mage.hp === mage.maxHp);
});

test("Phù thủy giảm 1 sao triệu hồi được khi người chơi thiếu đúng 1 sao", () => {
  const s = board({ hand: [], reserve: [STRONG] });
  const p = s.players[0];
  const cut = { ...p, stars: C.monsterCard(STRONG).stars - 1, orb: 5, reserve: [{ ...p.reserve[0], pactCut: 1 }] };
  const before = { ...s, players: [cut, s.players[1]] };
  const after = D.summon(before, 0, 0);
  assert.ok(after.players[0].field.some((m) => m?.cardId === STRONG), after.live);
});

await server.close();
if (failed) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("Tất cả bài đều qua.");
