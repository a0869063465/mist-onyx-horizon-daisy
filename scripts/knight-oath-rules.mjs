// Lời thề của ba hiệp sĩ (chủ game 13/12). Chạy từ thư mục repo: node scripts/knight-oath-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const KING = "hiep-si-cua-vua";
const QUEEN = "hiep-si-cua-hau";
const GUARD = "hiep-si-ho-ve";
const FILL = "khong-lo-mot-mat";
const pile = (id) => { const hp = C.MONSTERS.find((m) => m.id === id).hp; return { id, hp, maxHp: hp }; };

let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log("ok  ", name);
  } catch (error) {
    failed += 1;
    console.log("FAIL", name, "\n    ", error.message);
  }
}

/** Sân phe 0 dựng bằng testGrant: `mine` = {ô: id}. */
function board({ mine = {}, reserve = [], deck = [], stars = 3, // 18/12: hiệp sĩ vua/hậu lên 3 sao
  orb = 5 } = {}) {
  let s = D.createDuel({ monsters: [FILL], spells: [] }, "test");
  const field = Array(6).fill(null);
  for (const [slot, id] of Object.entries(mine)) {
    s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, field: Array(6).fill(null) } : p)) }, 0, id, true);
    field[Number(slot)] = { ...s.players[0].field[0], dim: false, ...(Number(slot) >= 3 ? { row: "back" } : {}) };
  }
  const monsterDeck = deck.map(pile);
  return {
    ...s, turn: 0, round: 0, step: "main", pending: null, hold: null, counterAsk: null, upkeep: null,
    players: s.players.map((p, i) => (i === 0 ? { ...p, field, stars, orb, flask: 0, summons: 0, reserve: reserve.map(pile), monsterDeck, order: monsterDeck.map(() => "monster"), spellDeck: [], hand: [] } : p)),
  };
}
const me = (s) => s.players[0];
const count = (s, id) => me(s).field.filter((m) => m?.cardId === id).length;

test("Hiệp sĩ hộ vệ là lá 4 sao (mỗi bộ 1 con), chưa đủ 4 sao thì triệu hồi như quái 3 sao", () => {
  assert.equal(C.MONSTERS.find((m) => m.id === GUARD).stars, 4);
  assert.equal(C.copyCap(GUARD), 1);
});

test("Hiệp sĩ hộ vệ cần 3 sao: 2 sao không triệu hồi được, kể cả có hiệp sĩ khác", () => {
  const s = D.summon(board({ mine: { 0: KING }, reserve: [GUARD], stars: 2 }), 0, 1);
  assert.equal(count(s, GUARD), 0, s.live);
  const ok = D.summon(board({ mine: { 0: KING }, reserve: [GUARD], stars: 3 }), 0, 1);
  assert.equal(count(ok, GUARD), 1, ok.live);
});

test("Vua có sẵn, triệu hồi hậu: Hộ vệ trên tay và trong bộ tự xuất trận, không tốn mana, vào hàng trước", () => {
  const s0 = board({ mine: { 3: KING }, reserve: [QUEEN, GUARD], deck: [GUARD, FILL] });
  const s = D.summon(s0, 0, 4);
  assert.equal(count(s, QUEEN), 1, s.live);
  assert.equal(count(s, GUARD), 2, s.log.join("\n"));
  assert.equal(me(s).orb, s0.players[0].orb - 1, "chỉ trả mana của hậu");
  assert.ok(me(s).field.every((m, slot) => m?.cardId !== GUARD || slot < 3), "Hộ vệ ở hàng trước");
  assert.equal(me(s).reserve.some((p) => p.id === GUARD), false);
  assert.equal(me(s).monsterDeck.some((p) => p.id === GUARD), false);
  assert.match(s.log.join("\n"), /Lời thề/);
  assert.equal(me(s).summons, 1, "không tính thêm lượt triệu hồi");
});

test("Chỉ 1 hiệp sĩ khác (vua) thì Hộ vệ không tự xuất trận", () => {
  const s = D.summon(board({ mine: {}, reserve: [KING, GUARD] }), 0, 0);
  assert.equal(count(s, GUARD), 0);
});

test("Huyền bí và bản Hộ vệ khác không tính là hiệp sĩ khác", () => {
  const s = D.summon(board({ mine: { 0: GUARD, 1: "hiep-si-huyen-bi" }, reserve: [KING, GUARD], stars: 3 }), 0, 2);
  assert.equal(count(s, GUARD), 1, s.log.join("\n"));
});

// Hiệp sĩ hộ vệ bỏ keyword Hộ vệ (chủ game 17/12, phiên I): không còn bị ép hàng trước, hàng trước đầy thì xuống hàng sau.
test("Hàng trước đầy thì Hộ vệ tự xuất trận xuống hàng sau", () => {
  const s = D.summon(board({ mine: { 0: KING, 1: FILL, 2: FILL }, reserve: [QUEEN, GUARD] }), 0, 3);
  assert.equal(count(s, QUEEN), 1, s.live);
  assert.equal(count(s, GUARD), 1);
  assert.ok(me(s).field.findIndex((m) => m?.cardId === GUARD) >= 3, "Hộ vệ ở hàng sau");
});

test("Bạn đủ 4 sao: Hộ vệ tự xuất trận ở dạng 4 sao (+1 thủ, +1 thủ phép, +3 máu)", () => {
  const base = C.MONSTERS.find((m) => m.id === GUARD);
  const s = D.summon(board({ mine: { 0: KING }, reserve: [QUEEN, GUARD], stars: 4 }), 0, 1);
  const g = me(s).field.find((m) => m?.cardId === GUARD);
  assert.ok(g, s.live);
  assert.equal(g.def, base.def + 1);
  assert.equal(g.mdef, base.mdef + 1);
  assert.equal(g.hp, base.hp + 3);
  assert.equal(g.level, 2);
});

test("Hộ vệ đã ở sân, bạn lên 4 sao thì tự nâng lên 4 sao một lần", () => {
  const base = C.MONSTERS.find((m) => m.id === GUARD);
  let s = board({ mine: { 0: GUARD }, reserve: [FILL, FILL], stars: 3 });
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, stars: 4 } : p)) };
  s = D.summon(s, 0, 1);
  const g = me(s).field[0];
  assert.equal(g.hp, base.hp + 3, s.log.join("\n"));
  assert.equal(g.level, 2);
  s = { ...s, summons: 0, players: s.players.map((p, i) => (i === 0 ? { ...p, summons: 0 } : p)) };
  s = D.summon(s, 0, 2);
  assert.equal(me(s).field[0].hp, base.hp + 3, "không cộng lần 2");
});

function swordAt(s, uid) {
  return D.answerSword({ ...s, swordAsk: { uid, kind: "face" } }, true);
}

test("Hậu dùng Kiếm lần đầu: gọi vua từ bộ bài lên tay; lần sau không gọi nữa", () => {
  const s0 = board({ mine: { 0: QUEEN }, deck: [FILL, KING, FILL] });
  const s = swordAt(s0, me(s0).field[0].uid);
  assert.ok(me(s).reserve.some((p) => p.id === KING), s.log.join("\n"));
  assert.equal(me(s).monsterDeck.some((p) => p.id === KING), false);
  const field = me(s).field.find((m) => m?.cardId === QUEEN);
  assert.equal(field?.vowed, true);
});

test("Vua dùng Kiếm, hậu đã có trên tay: rút 1 lá miễn phí", () => {
  const s0 = board({ mine: { 0: KING }, reserve: [QUEEN], deck: [FILL, FILL] });
  const s = swordAt(s0, me(s0).field[0].uid);
  assert.equal(me(s).reserve.length, 2, s.log.join("\n"));
  assert.match(s.log.join("\n"), /rút 1 lá/);
});

test("Vua dùng Kiếm, hậu đã ở sân: rút 1 lá", () => {
  const s0 = board({ mine: { 0: KING, 1: QUEEN }, deck: [FILL, FILL] });
  const s = swordAt(s0, me(s0).field[0].uid);
  assert.equal(me(s).reserve.length, 1, s.log.join("\n"));
});

test("Vua giương Khiên lần đầu khi bị đánh: gọi hậu từ bộ bài", () => {
  let s = board({ mine: { 0: KING }, deck: [FILL, QUEEN] });
  s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, field: Array(6).fill(null) } : p)) }, 1, FILL, true);
  const foe = { ...s.players[1].field[0], dim: false, atk: 3 };
  s = { ...s, turn: 1, round: 1, players: s.players.map((p, i) => (i === 1 ? { ...p, field: [foe, null, null, null, null, null] } : p)) };
  s = D.passResponse(D.attackMonster(s, foe.uid, me(s).field[0].uid));
  assert.ok(me(s).reserve.some((p) => p.id === QUEEN), s.log.join("\n"));
});

await server.close();
if (failed) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("Tất cả đạt");
