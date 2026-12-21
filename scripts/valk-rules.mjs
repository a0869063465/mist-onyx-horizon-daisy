// Chiến binh nam châm Valkyrion (chủ game 16/12). node scripts/valk-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const V = D.VALK;
const PLAIN = "soi-con";

const mon = (uid, cardId, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, dim: false, used: false, ...extra };
};
const brute = (uid, atk, extra = {}) => mon(uid, PLAIN, { atk, def: 0, mdef: 0, hp: 20, maxHp: 20, ...extra });
function board(mine, theirs, extra = {}) {
  const s = D.createDuel({ monsters: ["soi-con", "soi-con", "soi-con"], spells: ["hap-thu-ma-phap"] }, "test");
  const field = (rows) => {
    const f = Array.from({ length: 6 }, () => null);
    for (const [slot, m] of rows) f[slot] = { ...m, ...(slot >= 3 ? { row: "back" } : {}) };
    return f;
  };
  const players = s.players.map((p, i) => ({ ...p, field: field(i === 0 ? mine : theirs), orb: 3, flask: 0, stars: 6, draws: 0, hand: [], reserve: [], tolls: [], ...(extra[i] ?? {}) }));
  return { ...s, mode: "test", players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3, clock: 1 };
}
function settle(n) {
  for (let i = 0; i < 8 && n.step === "respond" && n.hold; i += 1) n = D.passResponse(n);
  return n;
}
const find = (s, uid) => s.players.flatMap((p) => p.field).find((m) => m?.uid === uid) ?? null;
const slotOf = (s, side, uid) => s.players[side].field.findIndex((m) => m?.uid === uid);
const stats = (s, uid) => {
  const side = s.players[0].field.some((m) => m?.uid === uid) ? 0 : 1;
  return D.visibleStats(find(s, uid), s.players[side].field);
};
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (e) { failed += 1; console.log("FAIL", name, "\n ", e.stack.split("\n").slice(0, 3).join("\n ")); }
}

test("Chỉ số mới (chủ game 17/12): 1 công, 1 thủ, 1 thủ phép, 8 máu", () => {
  const c = C.monsterCard(V);
  assert.deepEqual([c.atk, c.def, c.mdef, c.hp], [1, 1, 1, 8]);
  assert.equal(D.skillManaCost(V), 1);
});

test("Hoán vị từ trường đổi hàng quái địch: 1 mana, không tính hành động, Điện lưu +1 công +0,5 thủ và thủ phép (làm tròn), hồi 1 máu", () => {
  let s = board([[0, mon("v", V, { hp: 5 })]], [[0, brute("x", 1)]]);
  s = D.useSkill(s, "v", "x", D.VALK_SWAP_SKILL, false, "row");
  assert.equal(slotOf(s, 1, "x"), 3, s.live);
  assert.equal(s.players[0].orb, 2, "tiêu hao 1 mana");
  const v = find(s, "v");
  assert.equal(v.used || v.dim ? "used" : "free", "free");
  assert.equal(v.hp, 6);
  const st = stats(s, "v");
  assert.deepEqual([st.atk, st.def, st.mdef], [2, 2, 2]);
  assert.equal(s.turn, 0, "không nhường lượt");
  const again = D.useSkill(s, "v", "x", D.VALK_SWAP_SKILL, false, "row");
  assert.equal(slotOf(again, 1, "x"), 3, "mỗi lượt 1 lần");
  assert.equal(again.players[0].orb, 2);
  assert.equal(D.valkSwapReady(s, "v"), false);
});

test("Hoán vị từ trường: chọn tối đa 2 quái địch khác nhau, mỗi con một cách; 1 mana cho cả lần; Điện lưu tính cả 2", () => {
  let s = board([[0, mon("v", V)]], [[0, brute("x", 1)], [1, brute("y", 1, { hp: 6 })], [2, brute("z", 1)]]);
  assert.equal(D.valkSwapReady(s, "v"), true);
  const both = D.useSkill(s, "v", null, D.VALK_SWAP_SKILL, false, "x=row:5,y=hand");
  assert.equal(slotOf(both, 1, "x"), 5, both.live);
  assert.equal(find(both, "y"), null);
  assert.equal(both.players[1].reserve.at(-1).hp, 6);
  assert.equal(both.players[0].orb, 2, "1 mana cho cả lần");
  assert.equal(stats(both, "v").atk, 1 + 2, "2 quái đổi vị trí: +2 công");
  assert.deepEqual(both.skill?.hits, ["x", "y"]);
  const three = D.useSkill(s, "v", null, D.VALK_SWAP_SKILL, false, "x=row,y=row,z=row");
  assert.equal(slotOf(three, 1, "x"), 0, "quá 2 con thì không làm");
  assert.equal(three.players[0].orb, 3);
  const same = D.useSkill(s, "v", null, D.VALK_SWAP_SKILL, false, "x=row,x=hand");
  assert.equal(slotOf(same, 1, "x"), 0, "trùng con thì không làm");
  const bad = D.useSkill(s, "v", null, D.VALK_SWAP_SKILL, false, "x=row,q=hand");
  assert.equal(slotOf(bad, 1, "x"), 0, "một con không làm được thì cả lần không làm, không mất mana");
  assert.equal(bad.players[0].orb, 3);
  const one = D.useSkill(s, "v", null, D.VALK_SWAP_SKILL, false, "z=hand");
  assert.equal(find(one, "z"), null, "1 con theo dạng uid=cách");
});

test("Hoán vị từ trường: thiếu mana thì không dùng được; Ảo thần không bị đẩy về tay", () => {
  let s = board([[0, mon("v", V)]], [[0, brute("x", 1)]], { 0: { orb: 0, flask: 2 } });
  assert.equal(D.valkSwapReady(s, "v"), false);
  const n = D.useSkill(s, "v", "x", D.VALK_SWAP_SKILL, false, "row");
  assert.equal(slotOf(n, 1, "x"), 0);
  let g = board([[0, mon("v", V)]], [[0, mon("ra", "duc-than-long-ra", { hp: 6, maxHp: 6 })]]);
  const h = D.useSkill(g, "v", "ra", D.VALK_SWAP_SKILL, false, "hand");
  assert.ok(find(h, "ra"), "Ảo thần không về tay");
  assert.equal(h.players[0].orb, 3);
});

test("Đẩy về tay: giữ máu và bất lợi, không vào mộ", () => {
  let s = board([[0, mon("v", V)]], [[1, brute("x", 1, { hp: 7, stun: 1 })]]);
  s = D.useSkill(s, "v", "x", D.VALK_SWAP_SKILL, false, "hand");
  assert.equal(find(s, "x"), null);
  const held = s.players[1].reserve.at(-1);
  assert.equal(held.id, PLAIN);
  assert.equal(held.hp, 7);
  assert.equal(held.saved.stun, 1);
  assert.equal((s.players[1].spent ?? []).includes(PLAIN), false);
});

test("Đòn đánh tay xong thì công về 1; xuyên chặn hạ quái thì sát thương dư vào người chơi", () => {
  let s = board([[0, mon("v", V, { valk: { atk: 6, guard: 0 } })]], [[0, brute("x", 0, { hp: 3, maxHp: 3 })]]);
  const hp = s.players[1].hp;
  s = settle(D.attackMonster(s, "v", "x"));
  if (s.counterAsk) s = settle(D.skipCounter(s));
  assert.equal(find(s, "x"), null);
  assert.equal(s.players[1].hp, hp - 4, s.log.slice(-3).join(" | "));
  // Quái địch vừa chết (sân → mộ) cũng là đổi vị trí: +1 công sau khi đã reset.
  assert.equal(stats(s, "v").atk, 2);
});

test("Không đánh trả, không Trả đòn", () => {
  let s = board([[0, brute("x", 2)]], [[0, mon("v", V)]]);
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  s = settle(D.attackMonster(s, "x", "v"));
  assert.equal(s.counterAsk ?? null, null);
  assert.equal(find(s, "x").hp, 20);
});

test("Chặn đòn: phản toàn bộ thủ + thủ phép thành sát thương phép lên kẻ ra đòn, phòng ngự cộng thêm mất", () => {
  let s = board([[0, brute("x", 1)]], [[0, mon("v", V, { valk: { atk: 0, guard: 2 } })]]);
  s = D.attackFace(s, "x");
  assert.equal(s.step, "respond");
  s = D.assignBlock(s, "v");
  s = settle(s);
  assert.equal(find(s, "x").hp, 20 - 6, s.log.slice(-4).join(" | "));
  assert.equal(find(s, "v").valk.guard, 0);
  assert.equal(find(s, "v").valkBrace, undefined);
});

test("Safe mode: máu dưới 4 thì tách 3 nam châm theo hàng đề xuất, không chạy Khi triệu hồi", () => {
  let s = board([[0, brute("x", 7)]], [[0, mon("v", V)]]);
  s = settle(D.attackMonster(s, "x", "v"));
  if (s.counterAsk) s = settle(D.skipCounter(s));
  assert.equal(find(s, "v"), null, s.log.slice(-3).join(" | "));
  const ids = s.players[1].field.filter(Boolean).map((m) => m.cardId).sort();
  assert.deepEqual(ids, [D.MAG_ALPHA, D.MAG_BETA, D.MAG_GRAMMA].sort());
  assert.equal((s.magnetAsk ?? []).length, 0);
  assert.equal((s.players[1].spent ?? []).includes(V), false);
});

test("Safe mode thiếu ô: con hết ô về tay", () => {
  const fill = [1, 2, 3, 4, 5].map((slot) => [slot, brute(`f${slot}`, 0)]);
  let s = board([[0, mon("v", V, { hp: 5 })], ...fill.slice(0, 4)], [[0, brute("z", 4)]]);
  s = { ...s, turn: 1, round: 1 };
  s = settle(D.attackMonster(s, "z", "v"));
  if (s.counterAsk) s = settle(D.skipCounter(s));
  assert.equal(find(s, "v"), null, s.log.slice(-3).join(" | "));
  const onField = s.players[0].field.filter((m) => m && [D.MAG_ALPHA, D.MAG_BETA, D.MAG_GRAMMA].includes(m.cardId)).length;
  const inHand = s.players[0].reserve.filter((r) => [D.MAG_ALPHA, D.MAG_BETA, D.MAG_GRAMMA].includes(r.id)).length;
  assert.equal(onField, 2, "ô Valkyrion + ô 5 còn trống");
  assert.equal(inHand, 1);
});

test("Dung hợp Alpha + Beta + Gramma ra Valkyrion (cần 6 sao)", () => {
  let s = board([], []);
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, reserve: [D.MAG_ALPHA, D.MAG_BETA, D.MAG_GRAMMA].map((id) => { const c = C.monsterCard(id); return { id, hp: c.hp, maxHp: c.hp }; }) } : p)) };
  const n = D.fuseSet(s, 0, V, 0);
  assert.equal(n.players[0].field[0]?.cardId, V, n.live);
  const low = D.fuseSet({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, stars: 5 } : p)) }, 0, V, 0);
  assert.equal(low.players[0].field[0], null);
});

await server.close();
if (failed) { console.log(`${failed} FAIL`); process.exit(1); }
console.log("valk-rules: all pass");
