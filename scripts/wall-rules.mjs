// Vệ binh khiên lớn, Che chắn (chủ game 14/12). node scripts/wall-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const WALL = "ve-binh-khien-lon";

const mon = (uid, cardId, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, dim: false, used: false, row: "front", ...extra };
};
function board(mine, theirs) {
  const s = D.createDuel({ monsters: ["soi-con", "soi-con", "soi-con"], spells: ["hap-thu-ma-phap"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, field: field(i === 0 ? mine : theirs), orb: 0, flask: 0, stars: 4, draws: 0, hand: [], tolls: [] }));
  return { ...s, mode: "test", players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3 };
}
const settle = (n) => {
  for (let i = 0; i < 8 && n.step === "respond" && n.hold; i += 1) n = D.passResponse(n);
  return n;
};
const wallOf = (n) => n.players[1].field.find((m) => m?.cardId === WALL);
function cover(s, attacker) {
  let n = D.attackFace(s, attacker);
  assert.equal(n.step, "respond", n.live);
  n = D.assignBlock(n, "w");
  return n;
}
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (e) { failed += 1; console.log("FAIL", name, "\n ", e.message); }
}

test("Che chắn đòn đánh vào người: không xám, đòn xong mới mất 2 thủ + 2 thủ phép", () => {
  const s = board([mon("a", "soi-con")], [mon("w", WALL)]);
  const n0 = cover(s, "a");
  assert.equal(wallOf(n0).dim, false, "chặn không tốn hành động");
  assert.equal(wallOf(n0).def, 4, "chưa mất khi đòn còn chờ");
  const n = settle(n0);
  const w = wallOf(n);
  assert.equal(w.dim, false);
  assert.equal(w.def, 2);
  assert.equal(w.mdef, 2);
  assert.equal(w.wallCovers, 1);
  assert.equal(n.players[1].hp, s.players[1].hp, "người chơi không mất máu");
});

test("Tối đa 2 lần mỗi lượt; lần 2 thủ về 0; lần 3 bị từ chối", () => {
  let s = board([mon("a", "soi-con"), mon("b", "soi-con"), mon("c", "soi-con")], [mon("w", WALL)]);
  s = settle(cover(s, "a"));
  s = { ...s, turn: 0, step: "main" };
  s = settle(cover(s, "b"));
  const w = wallOf(s);
  assert.equal(w.def, 0);
  assert.equal(w.mdef, 0);
  assert.equal(w.wallCovers, 2);
  const n = D.assignBlock(D.attackFace({ ...s, turn: 0, step: "main" }, "c"), "w");
  assert.match(n.live ?? "", /đã che chắn 2 lần/);
});

test("Lần thứ 3 trong lượt sau khi phòng ngự đã 0: phần âm thành sát thương chuẩn", () => {
  let s = board([mon("a", "soi-con")], [mon("w", WALL, { def: 1, mdef: 1, wallCovers: 1 })]);
  s = settle(cover(s, "a"));
  const w = wallOf(s);
  assert.equal(w.def, 0);
  assert.equal(w.mdef, 0);
  assert.equal(w.hp, 6 - 2, "âm 1 thủ + 1 thủ phép = 2 sát thương chuẩn");
});

test("Hết lượt chung: hồi đúng 2 thủ + 2 thủ phép đã mất, đếm lần về 0", () => {
  let s = board([mon("a", "soi-con")], [mon("w", WALL, { def: 0, mdef: 0, wallCovers: 2, wallLost: { p: 4, s: 4 } })]);
  s = D.endTurn(s);
  s = D.endTurn({ ...s, step: "main" });
  const w = wallOf(s);
  assert.equal(w.def, 2);
  assert.equal(w.mdef, 2);
  assert.ok(!w.wallCovers);
  assert.deepEqual(w.wallLost, { p: 2, s: 2 });
});

await server.close();
console.log(failed ? `${failed} bài lỗi` : "wall-rules đạt");
process.exit(failed ? 1 : 0);
