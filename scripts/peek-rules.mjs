// Luật Rồng canh pháo đài (chủ game 07/12): Lộ diện lật ngửa vĩnh viễn quái trên tay đối thủ (như Con mắt thấu sự thật,
// tới khi rời tay; quái rút sau vẫn úp; lá phép không lật), nhường lượt; Hoả cầu giảm 2 thủ phép rồi gây 2 sát thương phép.
// Chạy từ thư mục repo: node scripts/peek-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const R = "rong-phun-hoa-cau";
const A = "khong-lo-mot-mat";
const B = "phu-thuy-ti-hon";
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, ...extra };
};

function board({ foeReserve = [A, B], foeHand = ["hoan-doi"], foeField = [], orb = 3, mode = "test" } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, mode);
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand: [], tolls: [], reserve: [], field: field([mon("r1", R, 0), mon("a1", A, 1)]), orb, flask: 0, stars: 3, draws: 1 }
      : { ...p, hand: foeHand, tolls: foeHand.map(() => false), reserve: foeReserve.map(pile), field: field(foeField), orb: 3, flask: 0, stars: 2 },
  );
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

const peek = (s) => D.passResponse(D.useSkill(s, "r1", null, 0));
const settle = (s) => {
  let next = D.useSkill(s, "r1", null, 0);
  for (let i = 0; i < 4 && (next.pending || next.hold); i++) next = D.passResponse(next);
  return next;
};

test("Lộ diện: lật ngửa mọi quái trên tay đối thủ, không lật lá phép", () => {
  const next = settle(board());
  const seen = D.shownCounts(next.players[1]);
  assert.equal(seen.get(A), 1, next.live);
  assert.equal(seen.get(B), 1);
  assert.equal(seen.get("hoan-doi") ?? 0, 0, "lá phép vẫn úp");
});

test("Lộ diện: không còn bảng xem 1 lần (glimpse), có peekRise đếm số quái", () => {
  const next = settle(board());
  assert.equal(next.glimpse, null);
  assert.equal(next.peekRise?.n, 2);
  assert.equal(next.peekRise?.side, 0);
});

test("Lộ diện: nhường lượt (như skill ngoài giao tranh), rồng đã hành động", () => {
  const next = settle(board());
  assert.equal(next.turn, 1, next.live);
  const r = next.players[0].field.find((m) => m?.uid === "r1");
  assert.ok(r.used || r.dim);
});

test("Lộ diện: quái rút sau vẫn úp; quái rời tay thì hết lật", () => {
  const s = settle(board());
  const foe = s.players[1];
  const more = { ...foe, reserve: [...foe.reserve.slice(1), pile("may-chem")] };
  const seen = D.shownCounts(more);
  assert.equal(seen.get(B), 1);
  assert.equal(seen.get(A) ?? 0, 0, "A rời tay thì không còn lật");
  assert.equal(seen.get("may-chem") ?? 0, 0, "quái rút sau vẫn úp");
});

test("Lộ diện: áp cả khi máy (phe 1) dùng lên người chơi", () => {
  const s0 = board({ mode: "ai" });
  const swap = { ...s0, players: [s0.players[1], s0.players[0]], turn: 1, round: 1 };
  const fixed = { ...swap, players: [{ ...swap.players[0] }, swap.players[1]] };
  let next = D.useSkill(fixed, "r1", null, 0);
  for (let i = 0; i < 4 && (next.pending || next.hold); i++) next = D.passResponse(next);
  const seen = D.shownCounts(next.players[0]);
  assert.equal(seen.get(A), 1, next.live);
});

test("Hoả cầu vào quái: giảm 2 thủ phép rồi gây 2 sát thương phép", () => {
  const s = board({ foeField: [mon("x", A, 0, { mdef: 2, hp: 9, maxHp: 9 })] });
  let next = D.useSkill(s, "r1", "x", 1);
  for (let i = 0; i < 4 && (next.pending || next.hold); i++) next = D.passResponse(next);
  const x = next.players[1].field.find((m) => m?.uid === "x");
  assert.equal(x.mdef, 0, next.live);
  assert.equal(x.hp, 7, next.live);
});

test("Hoả cầu vào người chơi: 2 sát thương phép", () => {
  const s = board();
  const hp = s.players[1].hp;
  let next = D.useSkill(s, "r1", null, 1);
  for (let i = 0; i < 4 && (next.pending || next.hold); i++) next = D.passResponse(next);
  assert.equal(next.players[1].hp, hp - 2, next.live);
});

test("Rồng canh pháo đài máu 4", () => {
  assert.equal(C.monsterCard(R).hp, 4);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "OK");
process.exit(failed ? 1 : 0);
