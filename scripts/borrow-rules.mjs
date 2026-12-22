// Luật Mượn xác hoàn hồn (chủ game 14/12). Chạy: node scripts/borrow-rules.mjs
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
const BORROW = "muon-xac-hoan-hon";
const B = "rong-con";
const A = "khong-lo-mot-mat";
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
function board({ myField = [], foeField = [], turn = 0, deck = 5, hand = [DEAL, BORROW], grave = [B], orb = 2 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({
    ...p,
    hand: i === 0 ? hand : [],
    tolls: i === 0 ? hand.map(() => false) : [],
    reserve: [],
    monsterDeck: i === 0 ? Array.from({ length: deck }, () => pile(A)) : p.monsterDeck,
    spellDeck: i === 0 ? [] : p.spellDeck,
    spellTax: i === 0 ? [] : p.spellTax,
    order: undefined,
    field: field(i === 0 ? myField : foeField),
    orb: i === 0 ? orb : 2,
    flask: 0,
    stars: 3,
    hp: 20,
    spent: i === 0 ? [...grave] : [],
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
const kill = (s, uid) => settle(D.castSpell(s, s.players[0].hand.indexOf(DEAL), uid));

test("Lá có trong catalog: 1 mana, phép phản ứng", () => {
  assert.equal(C.spellCard(BORROW)?.gems, 1);
  assert.equal(K.spellSpeed(BORROW), "fast");
});

test("Không dùng thẳng từ tay được", () => {
  const s = board({ myField: [mon("m0", A, 0)], foeField: [mon("f0", A, 0)] });
  const next = D.castSpell(s, 1, null);
  assert.equal(next.players[0].hand.length, 2);
});

test("Đồng minh hy sinh: hỏi, chỉ mời quái đã nằm mộ từ trước", () => {
  const s = kill(board({ myField: [mon("m0", A, 0)], foeField: [mon("f0", A, 0)] }), "m0");
  assert.ok(s.borrowAsk, s.live);
  assert.equal(s.borrowAsk.side, 0);
  assert.deepEqual(s.borrowAsk.picks, [B]);
  assert.equal(s.borrowAsk.slot, 0);
});

test("Hết ô thành: đồng minh hy sinh không được mời dùng lá (chủ game 22/12)", () => {
  const s = board({ myField: [mon("m0", A, 0)], foeField: [mon("f0", A, 0)] });
  const put = (sigils) => ({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, sigils } : p)) });
  assert.ok(!kill(put(12), "m0").borrowAsk);
  assert.ok(kill(put(10), "m0").borrowAsk);
});

test("Chọn quái: về đúng ô, máu = máu gốc đồng minh chết, thủ + thủ phép 0, lá án ngữ", () => {
  let s = kill(board({ myField: [mon("m0", A, 0)], foeField: [mon("f0", A, 0)] }), "m0");
  s = D.answerBorrow(s, B);
  assert.equal(s.borrowAsk, null);
  const back = s.players[0].field[0];
  assert.equal(back?.cardId, B);
  assert.equal(back.hp, C.monsterCard(A).hp);
  assert.equal(back.maxHp, C.monsterCard(A).hp);
  const v = D.visibleStats(back, s.players[0].field);
  assert.equal(v.def, 0);
  assert.equal(v.mdef, 0);
  assert.equal(s.players[0].borrowWall, back.uid);
  assert.ok(!s.players[0].hand.includes(BORROW), "lá rời tay");
  assert.ok(!s.players[0].spent.includes(B), "quái rời mộ");
  assert.equal(s.players[0].orb, 1, "trả 1 mana");
});

test("Chọn Không: giữ lá, không có quái về", () => {
  let s = kill(board({ myField: [mon("m0", A, 0)], foeField: [mon("f0", A, 0)] }), "m0");
  s = D.answerBorrow(s, null);
  assert.equal(s.borrowAsk, null);
  assert.ok(s.players[0].hand.includes(BORROW));
  assert.equal(s.players[0].field[0], null);
});

test("Mộ không có quái nào khác: không hỏi", () => {
  const s = kill(board({ myField: [mon("m0", A, 0)], foeField: [mon("f0", A, 0)], grave: [] }), "m0");
  assert.equal(s.borrowAsk ?? null, null);
});

test("Không đủ mana: không hỏi", () => {
  const s = kill(board({ myField: [mon("m0", A, 0)], foeField: [mon("f0", A, 0)], orb: 0 }), "m0");
  assert.equal(s.borrowAsk ?? null, null);
});

test("Quái mượn xác chết: lá tường vào mộ", () => {
  let s = kill(board({ myField: [mon("m0", A, 0)], foeField: [mon("f0", A, 0)], hand: [DEAL, BORROW, DEAL] }), "m0");
  s = D.answerBorrow(s, B);
  const uid = s.players[0].borrowWall;
  s = kill({ ...s, turn: 0 }, uid);
  assert.equal(s.players[0].borrowWall, undefined);
  assert.ok(s.players[0].spent.includes(BORROW));
});

test("Lá tường bị Nổi gió thổi đi: quái mượn xác chết theo, lá về bộ", () => {
  let s = kill(board({ myField: [mon("m0", A, 0)], foeField: [mon("f0", A, 0)] }), "m0");
  s = D.answerBorrow(s, B);
  const uid = s.players[0].borrowWall;
  const players = s.players.map((p, i) => (i === 1 ? { ...p, field: [mon("gio", "than-gio", 0), ...p.field.slice(1)], orb: 3 } : p));
  s = { ...s, players, turn: 1, step: "main", pending: null, hold: null };
  s = settle(D.useSkill(s, "gio", null, 0, false, "borrow"));
  assert.equal(s.players[0].borrowWall, undefined, s.live);
  assert.ok(!s.players[0].field.some((m) => m?.uid === uid && m.hp > 0), "quái chết theo");
});

const RA = "duc-than-long-ra";
test("Ra: mượn xác vẫn là hồi sinh, được mời; máu = -2 + máu mượn + vật tế, cần > 0, sống 1 lượt", () => {
  const f = (uid, slot) => mon(uid, A, slot, { atk: 2, def: 1, mdef: 1, hp: 4, maxHp: 4 });
  let s = kill(board({ myField: [mon("m0", A, 0), f("f1", 1), f("f2", 2)], foeField: [mon("g0", A, 0)], grave: [RA] }), "m0");
  assert.ok(s.borrowAsk && s.borrowAsk.picks.includes(RA), s.live);
  const base = C.monsterCard(A).hp;
  assert.equal(D.borrowPreviewHp(s, 0, s.borrowAsk.hp, []), -2 + base);
  const withFeed = D.borrowPreviewHp(s, 0, s.borrowAsk.hp, ["f1", "f2"]);
  assert.equal(withFeed, -2 + base + 4);
  s = D.answerBorrow(s, RA, ["f1", "f2"]);
  const ra = s.players[0].field[0];
  assert.equal(ra?.cardId, RA, s.live);
  assert.equal(ra.hp, withFeed);
  assert.equal(ra.revive, 1);
  assert.equal(s.players[0].field[1], null);
  assert.equal(s.players[0].field[2], null);
  assert.equal(s.players[0].borrowWall, ra.uid);
});

test("Ra: máu không dương thì không hồi sinh, lá và mana giữ nguyên", () => {
  let s = kill(board({ myField: [mon("m0", "slime-hoi-sinh", 0)], foeField: [mon("g0", A, 0)], grave: [RA] }), "m0");
  if (!s.borrowAsk) return;
  const orb = s.players[0].orb;
  s = D.answerBorrow(s, RA, []);
  assert.equal(s.players[0].field[0], null);
  assert.equal(s.players[0].orb, orb);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "ALL PASS");
process.exit(failed ? 1 : 0);
