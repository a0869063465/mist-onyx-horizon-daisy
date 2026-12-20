// Luật Bào mòn sinh mệnh (chủ game 14/12): phép siêu tốc 0 mana. Bỏ 1 lá khác trên tay để kích hoạt, lá lên ô thành như
// tường thành, đánh ra đã đếm 1 (chủ game 19/12). Mỗi lượt chung đối thủ cầm token tấn công thì đếm +1, đếm bằng hoặc hơn số lá trên tay đối thủ thì đối thủ
// bỏ toàn bộ bài trên tay, lá vào mộ.
// Chạy từ thư mục repo: node scripts/bao-mon-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const K = await server.ssrLoadModule("/src/lib/spell-kinds.ts");

const W = "bao-mon-sinh-menh";
const A = "khong-lo-mot-mat";
const X = "hap-thu-ma-phap";
const Y = "vong-xoay-bao-ho";
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
function board({ myHand = [W, X], myReserve = [pile(A)], foeHand = [X, Y], foeReserve = [pile(A)], myField = [], foeField = [], turn = 0, round = 0, wither } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: [X, Y] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({
    ...p,
    hand: i === 0 ? myHand : foeHand,
    tolls: (i === 0 ? myHand : foeHand).map(() => false),
    reserve: i === 0 ? myReserve : foeReserve,
    field: field(i === 0 ? myField : foeField),
    orb: 0,
    flask: 0,
    stars: 3,
    hp: 20,
    spent: [],
    env: undefined,
    sea: false,
    ...(i === 0 && wither != null ? { wither } : {}),
  }));
  return { ...s, players, turn, round, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
function settle(s) {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
}
/** Hết lượt chung: cả hai bên bỏ lượt (không để mana đủ hỏi Giải phóng ma lực, không để tay quá 7). */
function endRound(s) {
  const clock = s.clock ?? 1;
  for (let i = 0; i < 4 && (s.clock ?? 1) === clock; i += 1) {
    const players = s.players.map((p) => ({ ...p, orb: 0, flask: 0 }));
    s = settle(D.endTurn({ ...s, players, gemCap: null, gemWarn: null }));
  }
  assert.notEqual(s.clock ?? 1, clock, `hết lượt chung: ${s.live}`);
  return { ...s, trimAsk: null };
}
const handSize = (p) => p.hand.length + p.reserve.length;

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Lá có trong catalog: 0 mana, siêu tốc", () => {
  assert.equal(C.spellCard(W)?.gems, 0);
  assert.equal(K.spellSpeed(W), "super");
});

test("Lượt chính: bỏ 1 lá đã chọn, lá lên ô thành với bộ đếm có sẵn 1, không vào mộ", () => {
  let s = board();
  assert.ok(D.witherReady(s, 0));
  assert.deepEqual(D.witherPicks(s, 0, 0), ["r:0", "s:1"]);
  s = D.castSpell(s, 0, "r:0");
  assert.equal(s.players[0].wither, 1, s.live);
  assert.deepEqual(s.players[0].hand, [X]);
  assert.equal(s.players[0].reserve.length, 0, "quái bị bỏ");
  assert.ok(!s.players[0].spent.includes(W), "lá nằm ở ô thành, không vào mộ");
  assert.equal(s.discard?.drops?.[0]?.card, A, "hiệu ứng bỏ lá");
});

test("Bỏ lá phép đứng trước: chỉ số lá này lùi đúng, không mất nhầm lá", () => {
  let s = board({ myHand: [X, W, Y], myReserve: [] });
  s = D.castSpell(s, 1, "s:0");
  assert.equal(s.players[0].wither, 1, s.live);
  assert.deepEqual(s.players[0].hand, [Y]);
});

test("Không tự bỏ chính nó; tay chỉ còn lá này thì không dùng được", () => {
  let s = board();
  const self = D.castSpell(s, 0, "s:0");
  assert.equal(self.players[0].wither, undefined);
  assert.deepEqual(self.players[0].hand, [W, X]);
  s = board({ myHand: [W], myReserve: [] });
  assert.ok(!D.witherReady(s, 0));
  const lone = D.castSpell(s, 0, null);
  assert.equal(lone.players[0].wither, undefined);
  assert.deepEqual(lone.players[0].hand, [W]);
});

test("Đã có Bào mòn sinh mệnh trên sân thì không dùng lá thứ hai", () => {
  const s = board({ myHand: [W, X], wither: 1 });
  assert.ok(!D.witherReady(s, 0));
  const next = D.castSpell(s, 0, "s:1");
  assert.equal(next.players[0].wither, 1);
  assert.deepEqual(next.players[0].hand, [W, X]);
});

test("Đếm +1 chỉ ở lượt chung đối thủ cầm token; đủ số thì đối thủ bỏ hết bài, lá vào mộ", () => {
  // Đối thủ 4 lá trên tay (3 phép + 1 quái). Đánh ra thật để bộ đếm bắt đầu từ 1.
  let s = board({ myHand: [W, X], myReserve: [], foeHand: [X, Y, X], round: 0 });
  s = D.castSpell(s, 0, "s:1");
  assert.equal(s.players[0].wither, 1, s.live);
  s = endRound(s); // token sang đối thủ: đếm 2
  assert.equal(s.round, 1);
  assert.equal(s.players[0].wither, 2, s.live);
  s = endRound(s); // token về mình: không đếm
  assert.equal(s.players[0].wither, 2);
  s = endRound(s); // token sang đối thủ: đếm 3 (< 4)
  assert.equal(s.players[0].wither, 3);
  assert.equal(handSize(s.players[1]), 4);
  s = endRound(s);
  s = endRound(s); // đếm 4 >= 4: nổ
  assert.equal(s.players[0].wither, undefined, s.live);
  assert.equal(handSize(s.players[1]), 0, "đối thủ bỏ toàn bộ bài trên tay");
  assert.ok(s.players[0].spent.includes(W), "lá vào mộ");
  assert.equal(s.discard?.drops?.length, 4);
});

test("Có sẵn 1 số đếm: đối thủ 2 lá trên tay thì nổ ngay lượt đầu của đối thủ (đếm 2)", () => {
  let s = board({ myHand: [W, X], myReserve: [], foeHand: [X], round: 0 });
  s = D.castSpell(s, 0, "s:1");
  assert.equal(s.players[0].wither, 1, s.live);
  assert.ok(!s.players[0].spent.includes(W), "đánh ra chưa so, không nổ ngay");
  assert.equal(handSize(s.players[1]), 2);
  s = endRound(s); // token sang đối thủ: đếm 2 >= 2: nổ
  assert.equal(s.players[0].wither, undefined, s.live);
  assert.equal(handSize(s.players[1]), 0);
  assert.ok(s.players[0].spent.includes(W));
});

test("Tay đối thủ 0 lá: không nổ, vẫn đếm", () => {
  let s = board({ myHand: [X], myReserve: [], foeHand: [], foeReserve: [], wither: 4, round: 0 });
  s = endRound(s);
  assert.equal(s.players[0].wither, 5);
  assert.ok(!s.players[0].spent.includes(W));
});

test("Dùng trong chuỗi khi có quyền đáp: nổ ngay, chuỗi vẫn chờ", () => {
  let s = board({ myField: [mon("m0", A, 0)], foeField: [mon("f0", A, 0)], foeHand: ["soi-xich-dia-nguc", X], turn: 1, round: 1 });
  s = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, orb: 3 } : p)) };
  s = D.castSpell(s, 0, "m0");
  assert.equal(s.step, "respond", s.live);
  assert.equal(s.hold?.priority, 0);
  assert.ok(D.witherReady(s, 0));
  s = D.castSpell(s, 0, "r:0");
  assert.equal(s.players[0].wither, 1, s.live);
  assert.equal(s.step, "respond");
});

test("Pháo kích phá Bào mòn sinh mệnh: lá vào mộ chủ nó", () => {
  const { hit, ...shell } = D.catapultShell("a|wither");
  assert.deepEqual(shell, { ammo: "a", wall: false, soul: false, borrow: false, wither: true, souls: false });
  // Tường bị bắn lấy từ danh sách tường chung (chủ game 20/12).
  assert.equal(hit?.key, "wither");
});

await server.close();
if (failed) { console.log(`${failed} FAIL`); process.exit(1); }
console.log("bao-mon-rules: tất cả đạt");
