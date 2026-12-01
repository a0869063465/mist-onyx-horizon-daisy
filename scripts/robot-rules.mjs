// Luật Robot mini (chủ game 29/11): Cứu bồ khi chính nó được triệu hồi.
// Chạy từ thư mục repo: node scripts/robot-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");

const R = "robot-mini";
const A = "khong-lo-mot-mat";
const B = "may-chem";
const C = "rong-con";
const X = "te-giac-be-con";
const SPELLS = ["hap-thu-ma-phap", "vong-xoay-bao-ho"];

/** Trận Test: deck `monsters`, tay có 1 Robot mini, bộ bài quái = deck trừ 1 Robot. */
function board(monsters, extra = {}) {
  let s = D.createDuel({ monsters, spells: SPELLS }, "test");
  const pile = [...monsters];
  pile.splice(pile.indexOf(R), 1);
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, reserve: [{ id: R, hp: 1, maxHp: 1 }], hand: [], tolls: [], monsterDeck: pile.map((id) => ({ id, hp: 3, maxHp: 3 })), order: undefined, stars: 1, orb: 3, field: Array(6).fill(null), summons: 0, ...extra }
      : { ...p, field: Array(6).fill(null) },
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

test("Deck 6 quái 3 loại (ngoài Robot): triệu hồi Robot thì mời chọn 3 loại", () => {
  const s = board([R, R, A, A, B, B, C, C]);
  const next = D.summon(s, 0, 0);
  assert.ok(next.players[0].field[0]?.cardId === R, next.log?.[0]);
  assert.deepEqual([...(next.rescueAsk?.[0]?.picks ?? [])].sort(), [A, B, C].sort());
  assert.equal(next.rescueAsk[0].side, 0);
});

test("Chọn 1 quái: lên tay, bộ bài bớt 1, xáo bài, hết câu hỏi", () => {
  const s = D.summon(board([R, A, A, B, C]), 0, 0);
  const deckBefore = s.players[0].monsterDeck.length;
  const shuf = s.shuffles?.[0] ?? 0;
  const next = D.answerRescue(s, B);
  assert.equal(next.rescueAsk ?? null, null);
  assert.ok(next.players[0].reserve.some((c) => c.id === B));
  assert.equal(next.players[0].monsterDeck.length, deckBefore - 1);
  assert.equal(next.players[0].monsterDeck.filter((c) => c.id === B).length, 0);
  assert.equal(next.shuffles[0], shuf + 1);
  assert.equal(next.players[0].order.filter((k) => k === "monster").length, next.players[0].monsterDeck.length);
});

test("Deck 8 quái 3 loại ngoài Robot (chủ game 01/12): vẫn mời", () => {
  const next = D.summon(board([R, A, A, A, B, B, B, C, C]), 0, 0);
  assert.equal(next.rescueAsk?.[0]?.picks.length, 3);
});

test("Deck 9 quái ngoài Robot: không mời", () => {
  const next = D.summon(board([R, A, A, A, B, B, B, C, C, C]), 0, 0);
  assert.equal(next.rescueAsk ?? null, null);
});

test("Deck 4 loại ngoài Robot: không mời", () => {
  const next = D.summon(board([R, A, B, C, X]), 0, 0);
  assert.equal(next.rescueAsk ?? null, null);
});

test("Bản sao Robot không tính vào số quái: 3 Robot + 6 quái 3 loại vẫn mời", () => {
  const next = D.summon(board([R, R, R, A, A, B, B, C, C]), 0, 0);
  assert.equal(next.rescueAsk?.[0]?.picks.length, 3);
});

test("Loại đã rút hết khỏi bộ bài thì không mời loại đó", () => {
  let s = board([R, A, B, C]);
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, monsterDeck: p.monsterDeck.filter((c) => c.id !== C) } : p)) };
  const next = D.summon(s, 0, 0);
  assert.deepEqual([...next.rescueAsk[0].picks].sort(), [A, B].sort());
});

test("Hết giờ (null): lấy ngẫu nhiên 1 loại hợp lệ", () => {
  const s = D.summon(board([R, A, B]), 0, 0);
  const next = D.answerRescue(s, null);
  assert.equal(next.players[0].reserve.filter((c) => c.id === A || c.id === B).length, 1);
});

test("Quái khác được triệu hồi thì không chạy Cứu bồ", () => {
  let s = board([R, A, B]);
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, reserve: [{ id: A, hp: 3, maxHp: 3 }] } : p)) };
  const next = D.summon(s, 0, 0);
  assert.equal(next.players[0].field[0]?.cardId, A);
  assert.equal(next.rescueAsk ?? null, null);
});

test("Còn câu hỏi Cứu bồ thì chưa nhường lượt; trả lời xong mới nhường", () => {
  const s = D.summon(board([R, A, B]), 0, 0);
  assert.equal(s.turn, 0);
  const next = D.answerRescue(s, A);
  assert.equal(next.turn, 1);
});

test("Máy chọn lá dùng được (đủ sao, mana, ô trống) thay vì lá chưa đủ sao", () => {
  // Máy là bên 1: dựng câu hỏi cho bên 1 với 2 lựa chọn: quái 1 sao và quái 3 sao, máy có 1 sao.
  let s = board([R, A, X]);
  const three = "dau-si-bo-tot";
  s = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, stars: 1, orb: 3, monsterDeck: [{ id: three, hp: 6, maxHp: 6 }, { id: X, hp: 2, maxHp: 2 }], order: undefined } : p)), rescueAsk: [{ side: 1, uid: "x", picks: [three, X] }] };
  const next = D.aiAnswerAsk({ ...s, mode: "ai" });
  assert.ok(next.players[1].reserve.some((c) => c.id === X));
  assert.ok(!next.players[1].reserve.some((c) => c.id === three));
});

const L = "long-than-hoan";
/** Robot mini lên sân (đã trả lời Cứu bồ nếu có), tay có Long thần hoàn, đủ sao/mana, nhường lượt đã xong: vẫn là lượt bên 0. */
function afterRobot(monsters, extra = {}) {
  let s = board(monsters, { stars: 2, orb: 5, ...extra });
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, reserve: [...p.reserve, { id: L, hp: 4, maxHp: 4 }] } : p)) };
  s = D.summon(s, 0, 0);
  if (s.rescueAsk?.length) s = D.answerRescue(s, s.rescueAsk[0].picks[0]);
  return { ...s, turn: 0, step: "main", pending: null, hold: null };
}
const dragonAt = (s) => s.players[0].reserve.findIndex((c) => c.id === L);

test("Long thần hoàn trên tay: triệu hồi thêm lần thứ 2 trong lượt sau Robot mini, vẫn tốn 1 mana", () => {
  const s = afterRobot([R, A, B, L]);
  assert.equal(s.players[0].summons, 1);
  assert.equal(s.players[0].extraSummon, true);
  const orb = s.players[0].orb;
  const next = D.summon(s, dragonAt(s), 1);
  assert.equal(next.players[0].field[1]?.cardId, L, next.log?.[0]);
  assert.equal(next.players[0].orb, orb - 1);
  assert.equal(next.players[0].extraSummon, false);
});

test("Cách A: bộ bài không đạt điều kiện Cứu bồ (4 loại) vẫn được triệu hồi thêm Long thần hoàn", () => {
  const s = afterRobot([R, A, B, C, X]);
  assert.equal(s.rescueAsk ?? null, null);
  const next = D.summon(s, dragonAt(s), 1);
  assert.equal(next.players[0].field[1]?.cardId, L);
});

test("Lượt thêm chỉ cho Long thần hoàn, quái khác vẫn bị chặn", () => {
  let s = afterRobot([R, A, B, L]);
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, reserve: [...p.reserve, { id: X, hp: 3, maxHp: 3 }] } : p)) };
  const at = s.players[0].reserve.findIndex((c) => c.id === X);
  const next = D.summon(s, at, 1);
  assert.equal(next.players[0].field[1] ?? null, null);
});

test("Chỉ 1 lần thêm: Long thần hoàn thứ 2 không triệu hồi được nữa", () => {
  let s = afterRobot([R, A, B, L]);
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, reserve: [...p.reserve, { id: L, hp: 4, maxHp: 4 }] } : p)) };
  s = D.summon(s, dragonAt(s), 1);
  s = { ...s, turn: 0, step: "main", pending: null, hold: null };
  const next = D.summon(s, dragonAt(s), 2);
  assert.equal(next.players[0].field[2] ?? null, null);
});

test("Vẫn cần đủ 2 sao", () => {
  const s = afterRobot([R, A, B, L], { stars: 1 });
  const next = D.summon(s, dragonAt(s), 1);
  assert.equal(next.players[0].field[1] ?? null, null);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
