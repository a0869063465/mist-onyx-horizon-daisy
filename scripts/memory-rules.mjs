// Luật Gương ký ức (chủ game 29/11): phép ngoài giao tranh, bản sao đầy đủ quái trong mộ lên tay.
// Chạy từ thư mục repo: node scripts/memory-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const G = "guong-ky-uc";
const ONE = "khong-lo-mot-mat";
const THREE = "dau-si-bo-tot";
const FIVE = C.MONSTERS.find((m) => m.stars === 5)?.id;
const FORM = "te-giac-chien-binh";

function board(spent, orb = 3, extra = {}) {
  const s = D.createDuel({ monsters: [ONE, ONE, ONE], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const players = s.players.map((p, i) => (i === 0 ? { ...p, hand: [G], tolls: [false], reserve: [], spent, orb, flask: 0, stars: 1, ...extra } : p));
  return { ...s, players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}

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

test("Mộ có quái: lựa chọn là các quái (không trùng, bỏ lá phép)", () => {
  const s = board([ONE, "hap-thu-ma-phap", ONE, THREE]);
  assert.deepEqual(D.memoryPicks(s, 0), [ONE, THREE]);
  assert.ok(D.memoryReady(s, 0));
});

test("Quái 1 sao: 0 mana, bản sao đầy đủ máu lên tay, quái trong mộ vẫn còn, lá vào mộ, nhường lượt", () => {
  const s = board([ONE]);
  const next = D.castSpell(s, 0, ONE);
  const copy = next.players[0].reserve.find((c) => c.id === ONE);
  assert.ok(copy, next.log?.[0]);
  assert.equal(copy.hp, C.monsterCard(ONE).hp);
  assert.equal(copy.maxHp, C.monsterCard(ONE).hp);
  assert.equal(next.players[0].orb, 3);
  assert.ok(next.players[0].spent.includes(ONE));
  assert.ok(next.players[0].spent.includes(G));
  assert.equal(next.players[0].hand.length, 0);
  assert.equal(next.turn, 1);
});

test("Quái 3 sao: tốn thêm 1 mana; thiếu mana thì không dùng được", () => {
  const ok = D.castSpell(board([THREE], 1), 0, THREE);
  assert.equal(ok.players[0].orb, 0);
  assert.ok(ok.players[0].reserve.some((c) => c.id === THREE));
  const poor = board([THREE], 0);
  assert.equal(D.castSpell(poor, 0, THREE).players[0].hand.length, 1);
});

test("Quái 5 sao trong bộ: tốn thêm 2 mana (nếu có lá 5 sao trong bộ)", () => {
  if (!FIVE) return;
  assert.equal(D.memoryFee(FIVE), 2);
});

test("Quái tiến hoá (lá ngoài bộ): không tốn thêm", () => {
  assert.equal(D.memoryFee(FORM), 0);
  const next = D.castSpell(board([FORM], 0), 0, FORM);
  assert.ok(next.players[0].reserve.some((c) => c.id === FORM));
});

test("Mộ không có quái, hoặc chọn quái không có trong mộ: không dùng được", () => {
  const empty = board(["hap-thu-ma-phap"]);
  assert.ok(!D.memoryReady(empty, 0));
  assert.equal(D.castSpell(empty, 0, ONE).players[0].hand.length, 1);
  assert.equal(D.castSpell(board([ONE]), 0, THREE).players[0].hand.length, 1);
});

test("Không dùng trong chuỗi phản ứng", () => {
  const s = { ...board([ONE]), step: "respond", hold: { priority: 0, passed: [false, false], blocker: null, blockerSkill: false, armed: null }, pending: { kind: "face", attacker: "x" } };
  assert.ok(!D.memoryReady(s, 0));
  const next = D.castSpell(s, 0, ONE);
  assert.equal(next.players[0].hand.length, 1);
});

test("Mộ đối thủ không tính", () => {
  const s = board([]);
  const foe = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, spent: [THREE] } : p)) };
  assert.deepEqual(D.memoryPicks(foe, 0), []);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
