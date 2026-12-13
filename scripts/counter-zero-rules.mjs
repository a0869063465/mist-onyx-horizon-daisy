// Trả đòn khi quái không có đòn (chủ game 13/12): công 0 và không có skill sát thương dùng lúc phản ứng thì bỏ qua bước
// Trả đòn; có công mà đòn không gây sát thương vẫn được hỏi. Chạy từ thư mục repo: node scripts/counter-zero-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const A = "khong-lo-mot-mat";
const BIRD = "dieu-long-nho";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, row: slot < 3 ? undefined : "back", dim: false, used: false, ...extra };
};

/** Lượt của đối thủ (bên 1, giữ token tấn công), bên 0 có quái ở hàng trước. */
function board({ myField = [], foeField = [], orb = 5 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list.find((m) => m.slot === i)?.mon ?? null);
  const players = s.players.map((p, i) => ({ ...p, field: field(i === 0 ? myField : foeField), orb, flask: 0, stars: 5, draws: 0 }));
  return { ...s, mode: "test", players, turn: 1, round: 1, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3 };
}
const hit = (s, a, b) => {
  let next = D.attackMonster(s, a, b);
  for (let i = 0; i < 4 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
};

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Hộ vệ đá (công 0, không skill) bị đánh còn sống: không có bước Trả đòn, trận đi tiếp", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("g", "ho-ve-da", 0) }], foeField: [{ slot: 0, mon: mon("f", BIRD, 0) }] });
  const next = hit(s, "f", "g");
  const guard = next.players[0].field[0];
  assert.ok(guard && guard.hp > 0, `Hộ vệ đá phải còn sống: ${next.live}`);
  assert.equal(next.counterAsk ?? null, null, "không hỏi Trả đòn");
  assert.equal(next.step, "main");
  assert.equal(next.pending ?? null, null, "không còn chờ gì: trận đi tiếp");
  assert.equal(next.log.some((line) => line.includes("Hộ vệ đá được Trả đòn")), false);
});

test("Quái có công nhưng đòn không gây sát thương (thủ cao) vẫn được Trả đòn", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("w", A, 0, { atk: 1, hp: 9, maxHp: 9 }) }], foeField: [{ slot: 0, mon: mon("f", BIRD, 0, { def: 9, hp: 9, maxHp: 9 }) }] });
  const next = hit(s, "f", "w");
  assert.equal(next.counterAsk?.uid, "w", next.live);
});

test("Quái công 0 có skill sát thương dùng lúc phản ứng (Rồng con) vẫn được hỏi Trả đòn", () => {
  // Rồng con: mọi skill là skill sát thương, không chậm.
  const s = board({ myField: [{ slot: 0, mon: mon("r", "rong-con", 0, { atk: 0, hp: 9, maxHp: 9 }) }], foeField: [{ slot: 0, mon: mon("f", BIRD, 0) }] });
  const next = hit(s, "f", "r");
  assert.equal(next.counterAsk?.uid, "r", next.live);
});

await server.close();
if (failed > 0) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("Tất cả đạt");
