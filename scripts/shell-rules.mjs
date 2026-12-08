// Pháo kích (chủ game 08/12): đạn hy sinh ngay lúc xác nhận dùng skill, chỉ nằm lại chờ hiệu ứng nổ. Bị Hấp thụ ma pháp
// nuốt hay bị chặn thì đạn vẫn mất. Pháo kích là 1 hành động: dùng rồi thì Rùa đã hành động.
// Chạy từ thư mục repo: node scripts/shell-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const A = "khong-lo-mot-mat";
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const big = (uid, slot, extra) => mon(uid, A, slot, { hp: 10, maxHp: 10, def: 0, mdef: 0, ...extra });
// Phe 1 cầm Rùa ở lượt chính; phe 0 có thể cầm Hấp thụ ma pháp.
function board(hand0 = []) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, hand: i === 0 ? hand0 : [], tolls: [], field: field(i === 0 ? [big("m0", 0)] : [mon("rua", "rua-may-ban-da", 0), big("a1", 1), big("a2", 2)]), orb: 5, flask: 0, stars: 3, hp: 20, env: undefined, sea: false }));
  return { ...s, players, turn: 1, round: 1, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
const settle = (s) => { for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s); return s; };
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Xác nhận: đạn đánh dấu đã hy sinh, vẫn nằm trên sân chờ nổ", () => {
  const s = D.useSkill(board(), "rua", null, 0, false, "a1");
  assert.equal(s.step, "respond");
  assert.equal(find(s, "a1")?.shell, true);
});

test("Nổ bình thường: đạn mất, người chơi đối thủ mất máu", () => {
  const s = settle(D.useSkill(board(), "rua", null, 0, false, "a1"));
  assert.equal(find(s, "a1"), null);
  assert.ok(s.players[0].hp < 20);
});

test("Bị Hấp thụ ma pháp nuốt: không có sát thương, đạn vẫn mất", () => {
  let s = D.useSkill(board(["hap-thu-ma-phap"]), "rua", null, 0, false, "a1");
  s = settle(D.castSpell(s, 0, null));
  assert.equal(s.players[0].hp, 20);
  assert.equal(find(s, "a1"), null);
  assert.ok(find(s, "a2"), "quái khác không bị ảnh hưởng");
});

test("Pháo kích là 1 hành động: không bắn phát thứ hai trong vòng", () => {
  let s = settle(D.useSkill(board(), "rua", null, 0, false, "a1"));
  assert.equal(find(s, "rua")?.used, true);
  s = D.useSkill({ ...s, turn: 1, step: "main" }, "rua", null, 0, false, "a2");
  assert.ok(find(s, "a2") && !find(s, "a2").shell, "đạn thứ hai không bị tiêu");
});

await server.close();
if (failed) process.exit(1);
