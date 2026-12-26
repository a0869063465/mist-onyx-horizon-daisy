// Vua sương mù, Phủ sương mù (chủ game 08/12): skill nổ ngay, 1 mana. Đổi 1 quái đồng minh khác trên sân với 1 trong tối đa
// 2 lá quái trong bộ bài có máu chênh lệch với MÁU HIỆN TẠI của nó không quá 2; lá mới vào đúng ô, trạng thái úp (ẩn mình,
// 5 sao không ẩn); quái cũ về bộ thành lá không trạng thái, chỉ giữ máu đã mất (chủ game 22/12), bộ xáo; không vào mộ, không tính lượt triệu hồi.
// Chạy từ thư mục repo: node scripts/fog-rules.mjs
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
const pile = (id, hp) => ({ id, hp, maxHp: Math.max(hp, C.monsterCard(id).hp) });
// Phe 0 cầm Vua sương mù, 6 máu hiện tại của đồng minh m0 = 4. Bộ có lá máu 3, 5 (hợp), 9 (không hợp), 4 5★ (hợp, không ẩn được).
function board({ deck = [pile("rong-con", 3), pile("rong-con", 5), pile("rong-con", 9)], orb = 5 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, hand: [], tolls: [], reserve: [], field: field(i === 0 ? [mon("fog", "vua-suong-mu", 0), mon("m0", A, 1, { hp: 4, maxHp: 10 })] : [mon("e0", A, 0)]), monsterDeck: i === 0 ? deck : p.monsterDeck, order: undefined, orb: 5, flask: 0, stars: 3, hp: 20, env: undefined, sea: false }));
  const ready = { ...s, players: players.map((p, i) => (i === 0 ? { ...p, orb } : p)), turn: 0, round: 1, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
  return ready;
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? null;
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Dùng: trả 1 mana, hỏi chọn trong tối đa 2 lá hợp (máu chênh ≤ 2 so với máu hiện tại 4)", () => {
  const s = D.useSkill(board(), "fog", "m0", 0);
  assert.ok(s.fogAsk, s.live);
  assert.equal(s.players[0].orb, 4);
  assert.equal(s.fogAsk.picks.length, 2);
  const hps = s.fogAsk.picks.map((i) => s.players[0].monsterDeck[i].hp).sort();
  assert.deepEqual(hps, [3, 5], "lá máu 9 không hợp");
});

test("Chọn: quái cũ về bộ (máu 4 đang vượt máu trên lá thì về bằng máu trên lá), lá mới vào đúng ô trong trạng thái úp, không vào mộ", () => {
  let s = D.useSkill(board(), "fog", "m0", 0);
  const pick = s.fogAsk.picks.find((i) => s.players[0].monsterDeck[i].hp === 5);
  s = D.answerFog(s, pick);
  assert.equal(s.fogAsk ?? null, null);
  assert.equal(find(s, "m0"), null);
  const now = s.players[0].field[1];
  assert.equal(now.cardId, "rong-con");
  assert.equal(now.hp, 5);
  assert.ok(now.lurk, "úp");
  assert.equal(s.players[0].monsterDeck.filter((p) => p.id === A && p.hp === C.monsterCard(A).hp && !p.saved).length >= 1, true, "Khổng lồ về bộ");
  assert.deepEqual(s.players[0].spent ?? [], [], "không vào mộ");
  assert.equal(s.players[0].summons, 0, "không tính lượt triệu hồi");
});

test("Hết giờ (null): chọn ngẫu nhiên 1 lá hợp", () => {
  let s = D.useSkill(board(), "fog", "m0", 0);
  s = D.answerFog(s, null);
  assert.ok([3, 5].includes(s.players[0].field[1].hp));
});

test("Không có lá hợp trong bộ: không dùng được, không mất mana", () => {
  const s = D.useSkill(board({ deck: [pile("rong-con", 9)] }), "fog", "m0", 0);
  assert.equal(s.fogAsk ?? null, null);
  assert.equal(s.players[0].orb, 5);
});

test("Không tự đổi chính Vua sương mù; thiếu mana thì không dùng", () => {
  assert.equal(D.useSkill(board(), "fog", "fog", 0).fogAsk ?? null, null);
  assert.equal(D.useSkill(board({ orb: 0 }), "fog", "m0", 0).fogAsk ?? null, null);
});

test("Lá 5 sao hợp máu vào sân hiện mặt (5 sao không ẩn)", () => {
  const five = C.MONSTERS?.find?.((c) => c.stars >= 5 && !D.mustOffer(c.id)) ?? null;
  if (!five) return;
  let s = D.useSkill(board({ deck: [pile(five.id, 4)] }), "fog", "m0", 0);
  s = D.answerFog(s, s.fogAsk.picks[0]);
  assert.equal(s.players[0].field[1].cardId, five.id);
  assert.ok(!s.players[0].field[1].lurk, "5 sao không úp");
});

await server.close();
if (failed) process.exit(1);
