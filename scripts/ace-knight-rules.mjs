// Hiệp sĩ át chủ bài (chủ game 17/12, đổi từ Hiệp sĩ huyền bí): Kiếm, Khiên, Điều động. node scripts/ace-knight-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { bamOk } from "./bam-ok.mjs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = bamOk(await server.ssrLoadModule("/src/lib/duel.ts"));
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const ACE = "hiep-si-huyen-bi";
const PLAIN = "soi-con";

const mon = (uid, cardId, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, dim: false, used: false, ...extra };
};
const brute = (uid, atk, extra = {}) => mon(uid, PLAIN, { atk, def: 0, mdef: 0, hp: 20, maxHp: 20, ...extra });
function board(mine, theirs, turn = 0) {
  const s = D.createDuel({ monsters: ["soi-con", "soi-con", "soi-con"], spells: ["hap-thu-ma-phap"] }, "test");
  const field = (rows) => {
    const f = Array.from({ length: 6 }, () => null);
    for (const [slot, m] of rows) f[slot] = { ...m, ...(slot >= 3 ? { row: "back" } : {}) };
    return f;
  };
  const players = s.players.map((p, i) => ({ ...p, field: field(i === 0 ? mine : theirs), orb: 3, flask: 0, stars: 7, draws: 0, hand: [], tolls: [] }));
  return { ...s, mode: "test", players, turn, round: turn, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3, clock: 3 };
}
function settle(n) {
  for (let i = 0; i < 8 && n.step === "respond" && n.hold; i += 1) n = D.passResponse(n);
  return n;
}
function fight(s, a, d) {
  let n = settle(D.attackMonster(s, a, d));
  if (n.counterAsk) n = settle(D.skipCounter(n));
  return n;
}
const find = (s, uid) => s.players.flatMap((p) => p.field).find((m) => m?.uid === uid) ?? null;
const slotOf = (s, side, uid) => s.players[side].field.findIndex((m) => m?.uid === uid);
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (e) { failed += 1; console.log("FAIL", name, "\n ", e.message); }
}

test("Lá mới: tên Hiệp sĩ át chủ bài, 7 sao, 0 mana, 4/3/3/7", () => {
  const c = C.monsterCard(ACE);
  assert.equal(c.name, "Hiệp sĩ át chủ bài");
  assert.deepEqual([c.stars, c.gems, c.atk, c.def, c.mdef, c.hp], [7, 0, 4, 3, 3, 7]);
});

test("Kiếm: tấn công quái 0 phòng ngự = 4 chuẩn + 3 vật lý + 3 phép = 10", () => {
  const n = fight(board([[0, mon("k", ACE)]], [[3, brute("b", 0)]]), "k", "b");
  assert.equal(find(n, "b").hp, 10, n.log.slice(-3).join(" | "));
});

test("Kiếm: thủ chặn phần vật lý, thủ phép chặn phần phép, chuẩn đi thẳng (thủ 2, thủ phép 1 → 7)", () => {
  const n = fight(board([[0, mon("k", ACE)]], [[3, brute("b", 0, { def: 2, mdef: 1 })]]), "k", "b");
  assert.equal(find(n, "b").hp, 13);
});

test("Kiếm: Trả đòn cũng là ra đòn (quái công 1 đánh vào bị trả 10)", () => {
  let n = settle(D.attackMonster(board([[0, mon("k", ACE)]], [[0, brute("b", 1)]], 1), "b", "k"));
  assert.ok(n.counterAsk, "được hỏi Trả đòn");
  n = settle(D.pickCounter(n, "phys"));
  assert.equal(find(n, "b").hp, 10, n.log.slice(-3).join(" | "));
  assert.equal(find(n, "k").hp, 7);
});

test("Kiếm: đánh thẳng vào người chơi = 10", () => {
  const s = board([[0, mon("k", ACE)]], []);
  let n = settle(D.attackFace(s, "k"));
  assert.equal(n.players[1].hp, s.players[1].hp - 10, n.log.slice(-3).join(" | "));
});

test("Bị Giải giới: đánh thường 4 vật lý", () => {
  const n = fight(board([[0, mon("k", ACE, { disarm: true })]], [[3, brute("b", 0)]]), "k", "b");
  assert.equal(find(n, "b").hp, 16);
});

test("Khiên: đòn 6 vật lý (hơn 5) → tạo lá chắn, không mất máu; đòn thứ hai trong lượt thì không còn khiên", () => {
  let s = board([[0, mon("k", ACE)]], [[3, brute("b", 6)], [4, brute("c", 6)]], 1);
  s = fight(s, "b", "k");
  assert.equal(find(s, "k").hp, 7, s.log.slice(-3).join(" | "));
  assert.equal(find(s, "k").aceShield, 3);
  s = fight({ ...s, turn: 1, step: "main" }, "c", "k");
  assert.equal(find(s, "k").hp, 4, "6 − thủ 3");
});

test("Khiên: đòn 5 vật lý (không hơn 5) → không tạo khiên, chịu 2", () => {
  const n = fight(board([[0, mon("k", ACE)]], [[3, brute("b", 5)]], 1), "b", "k");
  assert.equal(find(n, "k").hp, 5);
  assert.equal(find(n, "k").aceShield, undefined);
});

test("Khiên: lượt chung mới thì được tạo lại", () => {
  let s = board([[0, mon("k", ACE, { aceShield: 2 })]], [[3, brute("b", 6)]], 1);
  s = fight(s, "b", "k");
  assert.equal(find(s, "k").hp, 7);
});

test("Khiên phép: phép gây bất lợi (Thanh gươm ánh sáng) nhắm vào ta → khiên phép đỡ, không dính bất lợi", () => {
  let s = board([[0, mon("k", ACE)]], [[3, brute("b", 1)]], 1);
  s = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, hand: ["thanh-guom-anh-sang"], tolls: [false] } : p)) };
  let n = settle(D.castSpell(s, 0, "k"));
  const k = find(n, "k");
  assert.ok(!(k.gag > 0), `không bị Gươm ánh sáng: ${n.log.slice(-3).join(" | ")}`);
  assert.equal(k.aceShield, 3);
});

test("Điều động: quái đồng minh bị đánh → hiệp sĩ đổi chỗ với nó, đòn rơi vào hiệp sĩ", () => {
  let s = board([[0, mon("k", ACE)], [1, brute("x", 0, { hp: 3, maxHp: 3 })]], [[3, brute("b", 2)]], 1);
  s = D.attackMonster(s, "b", "x");
  assert.equal(s.step, "respond");
  assert.ok(D.canAceDispatch(s, "k"), "được Điều động");
  const orb = s.players[0].orb;
  s = D.aceDispatch(s, "k");
  assert.equal(s.players[0].orb, orb - 1);
  s = D.confirmSwap(s, s.swap.locked, "f:x");
  assert.equal(slotOf(s, 0, "k"), 1);
  assert.equal(slotOf(s, 0, "x"), 0);
  s = settle(s);
  if (s.counterAsk) s = settle(D.skipCounter(s));
  assert.equal(find(s, "x").hp, 3, "đồng minh không mất máu");
});

test("Điều động: chính hiệp sĩ bị nhắm cũng dùng được; không có đồng minh khác thì không", () => {
  let s = board([[0, mon("k", ACE)], [1, brute("x", 0)]], [[3, brute("b", 2)]], 1);
  s = D.attackMonster(s, "b", "k");
  assert.ok(D.canAceDispatch(s, "k"));
  let t = board([[0, mon("k", ACE)]], [[3, brute("b", 2)]], 1);
  t = D.attackMonster(t, "b", "k");
  assert.ok(!D.canAceDispatch(t, "k"));
});

await server.close();
if (failed) {
  console.log(`${failed} FAIL`);
  process.exit(1);
}
console.log("ace-knight-rules: tất cả đạt");
