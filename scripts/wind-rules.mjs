// Thần gió, Nổi gió (chủ game 08/12): skill chậm, 1 mana trả lúc xác nhận; thổi 1 quái thú hoặc 1 lá tường thành của đối
// thủ về bộ bài đối thủ (tường về như lá chưa dùng), xáo, đối thủ rút 1 lá. Không vào mộ, không chặn được.
// Chạy từ thư mục repo: node scripts/wind-rules.mjs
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
// Phe 1 cầm Thần gió ở lượt chính; phe 0 là đối thủ bị thổi.
function board({ hand0 = [], orb = 5, foe = {} } = {}) {
  const s = D.createDuel({ monsters: [A, A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho", "suoi-nguon-sinh-menh"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, hand: i === 0 ? hand0 : [], tolls: [], reserve: [], field: field(i === 0 ? [big("m0", 0, { hp: 2 }), big("m1", 1)] : [mon("gio", "than-gio", 0)]), orb: i === 1 ? orb : 5, flask: 0, stars: 3, hp: 20, env: undefined, sea: false, ...(i === 0 ? foe : {}) }));
  return { ...s, players, turn: 1, round: 1, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
const settle = (s) => { for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s); return s; };
const pile = (p) => p.monsterDeck.length + p.spellDeck.length;
const held = (p) => p.reserve.length + p.hand.length;
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Xác nhận: skill chậm lên hàng chờ, trả 1 mana ngay, không chặn được", () => {
  const s = D.useSkill(board(), "gio", "m0", 0);
  assert.equal(s.step, "respond", s.live);
  assert.equal(s.players[1].orb, 4, "trả 1 mana lúc xác nhận");
  assert.match(D.assignBlock(s, "m1").live, /không chặn được/);
});

test("Thổi quái: rời sân về bộ bài đối thủ (giữ máu), đối thủ rút 1 lá, không vào mộ, chỉ tốn 1 mana", () => {
  const start = board();
  const s = settle(D.useSkill(start, "gio", "m0", 0));
  assert.equal(find(s, "m0"), null, s.live);
  assert.ok(find(s, "m1"), "quái khác còn");
  assert.equal(pile(s.players[0]), pile(start.players[0]), "bộ +1 rồi rút 1");
  assert.equal(held(s.players[0]), held(start.players[0]) + 1, "đối thủ rút 1 lá");
  const kept = [...s.players[0].monsterDeck, ...s.players[0].reserve].filter((p) => p.id === A && p.hp === 2 && !p.saved);
  assert.equal(kept.length, 1, "quái về bộ giữ máu 2, không trạng thái");
  assert.deepEqual(s.players[0].spent ?? [], start.players[0].spent ?? [], "không vào mộ");
  assert.equal(s.players[1].orb, 4, "tổng chỉ 1 mana");
  assert.equal(find(s, "gio").used, true, "Nổi gió là 1 hành động");
});

test("Thổi Gương phòng hộ: tường mất, lá về bộ như lá chưa dùng, đối thủ rút 1 lá", () => {
  const start = board({ foe: { mirror: 3 } });
  const s = settle(D.useSkill(start, "gio", null, 0, false, "wall"));
  assert.equal(s.players[0].mirror, 0, s.live);
  const p = s.players[0];
  const inDeck = p.spellDeck.flatMap((id, i) => (id === "guong-phong-ho" ? [Boolean(p.spellTax?.[i])] : []));
  const inHand = p.hand.flatMap((id, i) => (id === "guong-phong-ho" ? [Boolean(p.tolls?.[i])] : []));
  assert.deepEqual([...inDeck, ...inHand], [false], "đúng 1 lá, chưa dùng");
  assert.equal(held(p), held(start.players[0]) + 1);
});

test("Thổi Giải thoát linh hồn: tường mất, lá về bộ", () => {
  const start = board({ foe: { soulWall: true } });
  const s = settle(D.useSkill(start, "gio", null, 0, false, "soul"));
  assert.ok(!s.players[0].soulWall, s.live);
  const p = s.players[0];
  assert.equal([...p.spellDeck, ...p.hand].filter((id) => id === "giai-thoat-linh-hon").length, 1);
});

test("Bị Hấp thụ ma pháp nuốt: không thổi, 1 mana vẫn mất", () => {
  let s = D.useSkill(board({ hand0: ["hap-thu-ma-phap"] }), "gio", "m0", 0);
  s = settle(D.castSpell(s, 0, null));
  assert.ok(find(s, "m0"), s.live);
  assert.equal(s.players[1].orb, 4);
});

test("Không có tường hoặc không đủ mana thì không lên hàng chờ", () => {
  assert.notEqual(D.useSkill(board(), "gio", null, 0, false, "wall").step, "respond");
  assert.notEqual(D.useSkill(board({ orb: 0 }), "gio", "m0", 0).step, "respond");
});

await server.close();
if (failed) process.exit(1);
