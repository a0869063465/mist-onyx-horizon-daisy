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
const FIVE = C.MONSTERS.find((m) => m.stars >= 7)?.id; // thang sao mới 06/12: 7–8 sao tốn thêm 2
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

test("Quái 1 sao: 0 mana, bản sao đầy đủ máu lên tay, quái trong mộ vẫn còn, lá vào mộ, không nhường lượt (chủ game 03/12)", () => {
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
  assert.equal(next.turn, D.OUT_COMBAT_YIELDS ? 1 : 0);
});

test("Quái 3 sao: tốn thêm 1 mana; thiếu mana thì không dùng được", () => {
  const ok = D.castSpell(board([THREE], 1), 0, THREE);
  assert.equal(ok.players[0].orb, 0);
  assert.ok(ok.players[0].reserve.some((c) => c.id === THREE));
  const poor = board([THREE], 0);
  assert.equal(D.castSpell(poor, 0, THREE).players[0].hand.length, 1);
});

test("Quái 7–8 sao trong bộ: tốn thêm 2 mana (nếu có lá 7–8 sao trong bộ)", () => {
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

test("Quái về tay/bộ bài (Thu hồi quái thú) không vào mộ; quái chết thì vào mộ", () => {
  let s = D.createDuel({ monsters: [ONE, "may-chem", "rong-con"], spells: ["thu-hoi-quai-thu", "hap-thu-ma-phap"] }, "test");
  s = D.testGrant(s, 0, "may-chem", true);
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, hand: ["thu-hoi-quai-thu"], tolls: [false], orb: 5, spent: [] } : p)), turn: 0, step: "main", hold: null, pending: null, upkeep: null };
  const back = D.castSpell(s, 0, null);
  assert.ok(!back.players[0].spent.includes("may-chem"), JSON.stringify(back.players[0].spent));
  let k = D.testGrant({ ...s, players: s.players.map((p) => ({ ...p, field: Array(6).fill(null) })) }, 0, ONE, true);
  k = D.testGrant(k, 1, "may-chem", true);
  const mine = k.players[0].field.find(Boolean);
  k = { ...k, players: k.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map((m) => (m ? { ...m, hp: 1, maxHp: 1, def: 0, atk: 0 } : m)) } : { ...p, field: p.field.map((m) => (m ? { ...m, atk: 9, dim: false } : m)) })), turn: 1, round: 1, skipped: [false, false], step: "main", hold: null, pending: null, counterAsk: null };
  const foe = k.players[1].field.find(Boolean);
  const hit = D.passResponse(D.attackMonster(k, foe.uid, mine.uid));
  assert.ok(hit.players[0].spent.includes(ONE), hit.live);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
