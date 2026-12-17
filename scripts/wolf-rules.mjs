// Luật Lang Nha Bạc: Trăng tròn + Thủ lĩnh (chủ game 04/12, đổi 07/12). Chạy từ thư mục repo: node scripts/wolf-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D0 = await server.ssrLoadModule("/src/lib/duel.ts");
// Giải phóng ma lực lúc bấm chuyển lượt (chủ game 10/12) không phải đề tài của bài này: tự trả lời Không rồi chuyển lượt.
const D = { ...D0, endTurn: (s) => { let n = D0.endTurn(s); for (let i = 0; i < 4 && n.gemEnd && n.gemCap === n.turn; i += 1) n = D0.endTurn(D0.answerGemCap(n, false)); return n; } };
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const WOLF = "lang-nha-bac";
const A = "khong-lo-mot-mat";
const B = "phu-thuy-ti-hon";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, row: slot < 3 ? undefined : "back", dim: false, used: false, ...extra };
};

/** Bên 0 (người chơi) giữ quyền và token tấn công. */
function board({ myField = [], foeField = [], orb = 5, mode = "test" } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, mode);
  const field = (list) => Array.from({ length: 6 }, (_, i) => list.find((m) => m.slot === i)?.mon ?? null);
  const players = s.players.map((p, i) => ({ ...p, field: field(i === 0 ? myField : foeField), orb, flask: 0, stars: 3, draws: 0 }));
  return { ...s, mode, players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3 };
}

const at = (s, side, uid) => s.players[side].field.find((m) => m?.uid === uid) ?? null;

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

const pack = () => ({
  myField: [
    { slot: 0, mon: mon("w", WOLF, 0) },
    { slot: 1, mon: mon("low", B, 1, { atk: 3 }) },
    { slot: 2, mon: mon("high", A, 2, { atk: 5 }) },
  ],
  foeField: [{ slot: 0, mon: mon("f", A, 0, { hp: 9, maxHp: 9 }) }],
});

test("Trăng tròn (chủ game 07/12): tự kích khi lao lên, không tốn mana, +2 công cho nó, đồng minh công thấp hơn công hiện tại (4) được +1", () => {
  const s = board(pack());
  const next = D.attackMonster(s, "w", "f");
  assert.equal(next.players[0].orb, 5, "không tốn mana");
  assert.equal(at(next, 0, "w").atk, 4);
  assert.equal(at(next, 0, "low").atk, 4, "3 < 4 thì +1");
  assert.equal(at(next, 0, "high").atk, 5, "5 không thấp hơn 4");
  assert.deepEqual(next.moonRise?.allies, ["low"]);
  assert.deepEqual(at(next, 0, "low").moon, [{ n: 1, left: 1 }], "phần đồng minh chỉ trong lượt chung đó");
});

test("Trăng tròn kích cả khi hết mana (không còn tốn mana)", () => {
  const s = board({ ...pack(), orb: 0 });
  const next = D.attackFace({ ...s, turns: 5 }, "w");
  assert.equal(next.pending?.kind, "face", next.live);
  assert.equal(at(next, 0, "w").atk, 4);
});

test("Trăng tròn (chủ game 07/12): cả phần của nó lẫn của đồng minh chỉ trong lượt chung đó", () => {
  const s = board(pack());
  const next = D.attackMonster(s, "w", "f");
  assert.deepEqual(at(next, 0, "w").moon, [{ n: 2, left: 1 }]);
  assert.deepEqual(at(next, 0, "low").moon, [{ n: 1, left: 1 }]);
});

test("Hết lượt chung thì mất hết công của Trăng tròn (nó và đồng minh)", () => {
  let s = board({ myField: [{ slot: 0, mon: mon("w", WOLF, 0, { atk: 4, moon: [{ n: 2, left: 1 }], raised: { atk: 2, def: 0, mdef: 0, hp: 0 } }) }, { slot: 1, mon: mon("low", B, 1, { atk: 4, moon: [{ n: 1, left: 1 }], raised: { atk: 1, def: 0, mdef: 0, hp: 0 } }) }], foeField: [] });
  s = D.endTurn(s);
  s = D.endTurn(s);
  assert.equal(at(s, 0, "low").atk, 3, s.live);
  assert.equal(at(s, 0, "w").atk, 2);
  assert.equal(at(s, 0, "w").moon, undefined);
});

test("Bị giải giới: Trăng tròn không chạy", () => {
  const p = pack();
  p.myField[0] = { slot: 0, mon: mon("w", WOLF, 0, { disarm: { left: 2 } }) };
  const s = board(p);
  const next = D.attackMonster(s, "w", "f");
  assert.equal(next.players[0].orb, 5);
  assert.equal(at(next, 0, "w").atk, 2);
});

test("Cộng dồn trong cùng lượt chung: 2 lần kích là 2 lớp riêng", () => {
  let s = board(pack());
  s = D.attackMonster(s, "w", "f");
  const wolf1 = at(s, 0, "w");
  let fresh = board(pack());
  fresh = { ...fresh, players: fresh.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map((m) => (m?.uid === "w" ? { ...wolf1, used: false } : m?.uid === "low" ? at(s, 0, "low") : m)) } : p)) };
  const twice = D.attackMonster(fresh, "w", "f");
  assert.equal(at(twice, 0, "w").atk, 6, "2 + 2 + 2");
  assert.equal(at(twice, 0, "w").moon.length, 2);
  assert.equal(at(twice, 0, "low").atk, 5, "3 +1 +1");
});

test("Thủ lĩnh (chủ game 07/12): trừ 1 mana ngay lúc xác nhận, chờ trong chuỗi, nổ thì gọi 2 Sói con vào hàng trước trước, không tính hành động", () => {
  let s = board({ myField: [{ slot: 1, mon: mon("w", WOLF, 1) }], foeField: [{ slot: 0, mon: mon("f", A, 0) }] });
  assert.equal(D.howlReady(s, "w"), true);
  s = D.useSkill(s, "w", null, D.WOLF_CALL);
  assert.equal(s.step, "respond", s.live);
  assert.equal(s.players[0].orb, 4, "trả 1 mana lúc xác nhận");
  assert.equal(at(s, 0, "w").used, false, "không tính hành động");
  s = D.passResponse(s);
  s = s.step === "respond" ? D.passResponse(s) : s;
  const pups = s.players[0].field.map((m, i) => (m?.cardId === D.WOLF_PUP ? i : -1)).filter((i) => i >= 0);
  assert.deepEqual(pups, [0, 2], s.live);
  assert.equal(s.players[0].orb, 4, "không trừ lần 2 lúc nổ");
});

test("Thủ lĩnh bị Hấp thụ ma pháp nuốt: không có Sói con, vẫn mất 1 mana", () => {
  let s = board({ myField: [{ slot: 1, mon: mon("w", WOLF, 1) }], foeField: [{ slot: 0, mon: mon("f", A, 0) }] });
  s = D.useSkill(s, "w", null, D.WOLF_CALL);
  assert.equal(s.step, "respond", s.live);
  const armed = D.testGrant(s, 1, "hap-thu-ma-phap", false);
  const eaten = D.castSpell(armed, armed.players[1].hand.indexOf("hap-thu-ma-phap"), null);
  assert.equal(eaten.step, "main", eaten.live);
  assert.equal(eaten.players[0].field.filter((m) => m?.cardId === D.WOLF_PUP).length, 0);
  assert.equal(eaten.players[0].orb, 4);
});

test("Hết mana thì Thủ lĩnh không dùng được", () => {
  const s = board({ myField: [{ slot: 1, mon: mon("w", WOLF, 1) }], orb: 0 });
  assert.equal(D.howlReady(s, "w"), false);
});

test("Hết ô trống thì Thủ lĩnh không dùng được", () => {
  const full = [0, 1, 2, 3, 4, 5].map((slot) => ({ slot, mon: slot === 0 ? mon("w", WOLF, 0) : mon(`a${slot}`, B, slot) }));
  const s = board({ myField: full });
  assert.equal(D.howlReady(s, "w"), false);
});

test("Trả đòn không kích Trăng tròn (cả máy)", () => {
  const s = board({ ...pack(), mode: "ai" });
  const flipped = { ...s, turn: 1, round: 1, players: [s.players[1], s.players[0]], countering: 1 };
  const next = D.attackMonster(flipped, "w", "f");
  assert.equal(at(next, 1, "w")?.atk ?? 2, 2);
});

await server.close();
console.log(failed ? `${failed} bài lỗi` : "Đạt hết");
process.exit(failed ? 1 : 0);
