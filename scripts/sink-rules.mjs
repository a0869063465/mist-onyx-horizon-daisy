// Thủ âm (chủ game 13/12): thủ/thủ phép xuống dưới 0 thì về 0, phần âm thành sát thương chuẩn lên chính quái đó. node scripts/sink-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const DINO = "khung-long-vay-kiem";

const mon = (uid, cardId, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, dim: false, used: false, ...extra };
};
function board(mine, theirs, orbs = [1, 0]) {
  const s = D.createDuel({ monsters: ["soi-con", "soi-con", "soi-con"], spells: ["hap-thu-ma-phap"] }, "test");
  const field = (m) => Array.from({ length: 6 }, (_, i) => (i === 0 ? m : null));
  const players = s.players.map((p, i) => ({ ...p, field: field(i === 0 ? mine : theirs), orb: orbs[i], flask: 0, stars: 4, draws: 0, hand: [], tolls: [] }));
  return { ...s, mode: "test", players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3 };
}
function fight(s, a, d) {
  let n = D.attackMonster(s, a, d);
  for (let i = 0; i < 6 && n.step === "respond" && n.hold; i += 1) n = D.passResponse(n);
  return n;
}
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (e) { failed += 1; console.log("FAIL", name, "\n ", e.message); }
}

test("Quái thủ 1 đánh Khủng long vãy kiếm: thủ về 0, chịu 1 sát thương chuẩn, không còn thủ âm", () => {
  const n = fight(board(mon("w", "khong-lo-mot-mat"), mon("d", DINO)), "w", "d");
  const w = n.players[0].field[0];
  assert.equal(w.def, 0);
  assert.equal(w.hp, 2);
  assert.match(n.log.join(" "), /chịu 1 sát thương chuẩn/);
});

test("Sói con (thủ 0, 1 máu) đánh Khủng long vãy kiếm hết mana: chết vì 2 sát thương chuẩn, khủng long không mất máu", () => {
  const n = fight(board(mon("w", "soi-con"), mon("d", DINO)), "w", "d");
  assert.equal(n.players[0].field[0], null);
  assert.equal(n.players[1].field[0].hp, 5);
  assert.match(n.log.join(" "), /chịu 2 sát thương chuẩn/);
});

test("Thủ đủ lớn thì không mất máu thêm", () => {
  const n = fight(board(mon("w", "khong-lo-mot-mat", { def: 4, hp: 9, maxHp: 9 }), mon("d", DINO)), "w", "d");
  const w = n.players[0].field[0];
  assert.equal(w.def, 2);
  assert.equal(w.hp, 9);
});

await server.close();
console.log(failed ? `${failed} bài lỗi` : "sink-rules đạt");
process.exit(failed ? 1 : 0);
