// Quái ĐÃ HÀNH ĐỘNG trong lượt chung này (đã đánh, đã dùng skill tính hành động) thì không chặn được (chủ game 28/12: "chính con kuriboh
// đó thì k được, luật nào cho chặn, nó chỉ chớp vàng, và đã hành động, nên k kéo chặn được"). Sang lượt chung mới chặn lại được. Quái chỉ
// mới chặn, chỉ Trả đòn, chỉ Điều động, dùng skill không tính hành động hay còn lần hành động của Tháo vát thì không bị luật này chặn.
// Chạy từ thư mục repo: node scripts/da-hanh-dong-chan-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");
const G = await server.ssrLoadModule("/src/lib/glow.ts");

const X = "khong-lo-mot-mat";
const KURI = "cuc-bong-ma-quai";
const [ALPHA, BETA, GRAMMA] = ["chien-binh-nam-cham-alpha", "chien-binh-nam-cham-beta", "chien-binh-nam-cham-gramma"];
const DRAGON = "mat-xanh-huy-diet";
const NO = /đã hành động nên không chặn được/;

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
const foes = () => [mon("f0", X, 0, { atk: 2, hp: 40, maxHp: 40 }), mon("f1", X, 1, { atk: 2, hp: 40, maxHp: 40 })];
/** Phe `me` cầm `mine`; tới lượt phe `me`. */
function board(mine, { me = 0, mode = "test" } = {}) {
  const s = D.createDuel({ monsters: [X, X, X], spells: ["hap-thu-ma-phap"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({
    ...p, hand: [], tolls: [], reserve: [], monsterDeck: [ALPHA, BETA, GRAMMA, X].map(pile), spent: [GRAMMA], order: undefined,
    field: field(i === me ? mine : foes()), orb: 5, flask: 0, stars: 7, starGems: 0, draws: 1, summons: 0, hp: 40,
  }));
  return { ...s, mode, players, turn: me, round: me, turns: 3, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null };
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
function settle(s) {
  for (let i = 0; i < 12; i += 1) {
    if (s.counterAsk) s = D.skipCounter(s);
    else if (s.magnetAsk?.length) s = D.answerMagnet(s, null);
    else if (s.step === "respond") s = D.passResponse(s);
    else break;
  }
  return s;
}
/** Đối thủ của phe `me` lao thẳng vào người chơi phe `me`, đang chờ phe `me` đáp. */
function rush(s, me = 0) {
  const n = D.attackFace({ ...s, turn: 1 - me, round: 1 - me, step: "main", magnetAsk: null }, "f0");
  assert.equal(n.step, "respond", n.live);
  return n;
}
/** `uid` bị từ chối chặn ở mọi cửa: luật, chặn nhánh, chớp vàng. */
function shut(s, uid) {
  const n = D.assignBlock(s, uid);
  assert.match(n.live, NO);
  assert.equal(n.hold, s.hold, "không đổi hold");
  assert.equal(n.players, s.players);
  assert.deepEqual(G.blockWays(s, 0, uid), []);
  assert.equal(G.blockGlow(s, 0, uid), false, "không chớp vàng");
}
function open(s, uid) {
  assert.equal(G.blockGlow(s, 0, uid), true, `chớp vàng: ${D.assignBlock(s, uid).live}`);
  assert.equal(D.assignBlock(s, uid).hold?.blocker, uid);
}

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

const multiplied = (opts) => settle(D.declareSkill(board([mon("k", KURI, 0)], opts), "k", null, 0));

test("Kuriboh chưa hành động: chặn được, chớp vàng", () => open(rush(board([mon("k", KURI, 0)])), "k"));

test("Kuriboh đã dùng Cấp số nhân, chưa đánh: không chặn được, không chớp vàng", () => {
  const s = multiplied();
  assert.ok(D.actedThisRound(s, "k") && find(s, "k").used && !find(s, "k").dim, s.live);
  assert.equal(D.blockSpent(s, find(s, "k")), true);
  shut(rush(s), "k");
});

test("Sang lượt mới: Kuriboh chặn lại được", () => {
  let s = multiplied();
  const clock = s.clock;
  for (let i = 0; i < 6 && s.clock === clock; i += 1) s = settle(D.endTurn({ ...s, gemCap: null, gemWarn: null }));
  assert.ok(s.clock > clock);
  s = { ...s, gemCap: null, gemWarn: null, upkeep: null };
  assert.equal(D.blockSpent(s, find(s, "k")), false);
  open(rush(s), "k");
});

test("Kuriboh mới tách ra khi con đã dùng Cấp số nhân chết: chặn được", () => {
  const s = multiplied();
  const cells = s.players[1].field.map((m) => (m?.uid === "f1" ? { ...m, atk: 30 } : m));
  const hit = settle(D.attackMonster({ ...s, turn: 1, round: 1, players: [s.players[0], { ...s.players[1], field: cells }] }, "f1", "k"));
  const born = hit.players[0].field.filter((m) => m?.cardId === KURI && m.uid !== "k");
  assert.ok(born.length >= 1, hit.live);
  open(rush(hit), born[0].uid);
});

test("Nam châm Alpha, Beta, Gramma và Rồng trắng mắt xanh đã dùng skill: không chặn được", () => {
  const cases = [
    [ALPHA, (s) => D.declareSkill(s, "m", "f0", 1)],
    [BETA, (s) => D.declareSkill(s, "m", "a", 1)],
    [GRAMMA, (s) => D.declareSkill(s, "m", "f0", 1)],
    [DRAGON, (s) => D.declareSkill(s, "m", null, 0)],
  ];
  for (const [id, go] of cases) {
    const s = settle(go(board([mon("m", id, 0, { hp: 20, maxHp: 20 }), mon("a", ALPHA, 1)])));
    assert.ok(find(s, "m").used && !find(s, "m").dim, `${id}: ${s.live}`);
    shut(rush(s), "m");
  }
});

test("Chỉ dùng skill không tính hành động (Siêu giáp của Giáp thú địa lôi): vẫn chặn được", () => {
  const s = settle(D.declareSkill(board([mon("g", "giap-thu-dia-loi", 0, { hp: 20, maxHp: 20 })]), "g", null, 0));
  assert.equal(D.actedThisRound(s, "g"), false, s.live);
  open(rush(s), "g");
});

test("Tháo vát: hành động 1 lần thì còn chặn được, hết 2 lần thì không", () => {
  const acted = { clock: 3, uids: ["m"] };
  const id = C.MONSTERS.find((c) => D.knackOf?.({ cardId: c.id }))?.id ?? X;
  open(rush({ ...board([mon("m", id, 0, { knack: 1 })]), actedNow: acted }), "m");
  shut(rush({ ...board([mon("m", id, 0, { knack: 1, used: true })]), actedNow: acted }), "m");
});

test("Chỉ mới có một trong hai sổ (dính Ấn lôi điện chỉ `used`; đã chặn, bị Dụ dỗ chỉ sổ hành động): luật này không chặn", () => {
  assert.doesNotMatch(D.assignBlock(rush(board([mon("m", X, 0, { used: true })])), "m").live, NO);
  assert.doesNotMatch(D.assignBlock(rush({ ...board([mon("m", X, 0)]), actedNow: { clock: 3, uids: ["m"] } }), "m").live, NO);
});

test("Trả đòn không tính là đã hành động: còn chặn được theo luật cũ", () => {
  let s = D.attackMonster({ ...board([mon("m", X, 0, { hp: 30, maxHp: 30 })]), turn: 1, round: 1 }, "f0", "m");
  for (let i = 0; i < 8 && !s.counterAsk && s.step === "respond"; i += 1) s = D.passResponse(s);
  assert.ok(s.counterAsk, s.live);
  s = settle(D.pickCounter(s, "phys"));
  assert.equal(D.blockSpent(s, find(s, "m")), false);
});

test("Máy: Kuriboh của máy đã dùng Cấp số nhân thì cả hai bộ não đều không cử chặn và không đứng máy", () => {
  const s = rush(multiplied({ me: 1, mode: "ai" }), 1);
  assert.match(D.assignBlock(s, "k").live, NO);
  const act = B.brainChoose(s, 100);
  assert.ok(act && act[0] !== "block", JSON.stringify(act));
  let n = s;
  for (let i = 0; i < 8 && n.step === "respond" && n.hold?.priority === 1; i += 1) {
    const step = D.aiStep(n);
    assert.notEqual(step, n);
    assert.doesNotMatch(step.live, NO);
    n = step;
  }
  assert.ok(n.step !== "respond" || n.hold?.priority !== 1, "máy đáp xong");
});

await server.close();
if (failed) process.exit(1);
console.log("Tất cả đạt");
