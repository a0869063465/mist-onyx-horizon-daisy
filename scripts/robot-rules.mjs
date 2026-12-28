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
  let s = board(monsters, { stars: 3, orb: 5, ...extra });
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, reserve: [...p.reserve, { id: L, hp: 4, maxHp: 4 }] } : p)) };
  s = D.summon(s, 0, 0);
  if (s.rescueAsk?.length) s = D.answerRescue(s, s.rescueAsk[0].picks[0]);
  return { ...s, turn: 0, step: "main", pending: null, hold: null };
}
const dragonAt = (s) => s.players[0].reserve.findIndex((c) => c.id === L);

test("Long thần hoàn trên tay: triệu hồi thêm lần thứ 2 trong lượt sau Robot mini, vẫn tốn 1 mana", () => {
  const s = afterRobot([R, A, B, L]);
  assert.equal(s.players[0].summons, 1);
  const orb = s.players[0].orb;
  const next = D.summon(s, dragonAt(s), 1);
  assert.equal(next.players[0].field[1]?.cardId, L, next.log?.[0]);
  assert.equal(next.players[0].orb, orb - 1);
  assert.equal(next.players[0].pairUsed, true);
  assert.equal(next.players[0].summons, 1);
});

test("Bộ bài không đạt điều kiện Cứu bồ (4 loại) vẫn được triệu hồi thêm Long thần hoàn", () => {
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

test("Vẫn cần đủ 2 sao (Long thần hoàn 2 sao, chủ game 28/12)", () => {
  const s = afterRobot([R, A, B, L], { stars: 1 });
  const next = D.summon(s, dragonAt(s), 1);
  assert.equal(next.players[0].field[1] ?? null, null);
});

/** Sân bên 0: `mons` theo ô, tay `hand`, đã triệu hồi 1 lần trong lượt. */
function field(mons, hand = [], extra = {}) {
  const s = board([R, A, B, L], { stars: 3, orb: 5, summons: 1, ...extra });
  const row = Array(6).fill(null);
  mons.forEach((id, i) => {
    if (!id) return;
    const card = { robot: [0, 2, 2, 3], dragon: [2, 1, 1, 4] }[id === R ? "robot" : id === L ? "dragon" : "x"] ?? [2, 0, 0, 3];
    row[i] = { uid: `u${i}`, cardId: id, atk: card[0], def: card[1], mdef: card[2], hp: card[3], maxHp: card[3], stun: 0, row: i < 3 ? "front" : "back", dim: false, used: false, ...(id === L ? { dragon: { last: s.clock ?? 1 } } : {}) };
  });
  return { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, field: row, reserve: hand.map((id) => ({ id, hp: 3, maxHp: 3 })) } : p)) };
}

test("Robot mini chỉ số mới (13/12): 0 công, 3 thủ, 3 thủ phép, 1 máu", () => {
  const s = D.summon(board([R, A, B, C, X]), 0, 0);
  const robot = s.players[0].field[0];
  assert.deepEqual([robot.atk, robot.def, robot.mdef, robot.hp], [0, 3, 3, 1]);
});

test("Long thần hoàn trên sân: triệu hồi thêm Robot mini (lượt sau, đã triệu hồi 1 lần)", () => {
  const s = field([L], [R]);
  const next = D.summon(s, 0, 1);
  assert.equal(next.players[0].field[1]?.cardId, R, next.log?.[0]);
  assert.equal(next.players[0].pairUsed, true);
});

test("Robot mini trên sân từ trước: triệu hồi thêm Long thần hoàn ở lượt sau", () => {
  const s = field([R], [L]);
  const next = D.summon(s, 0, 1);
  assert.equal(next.players[0].field[1]?.cardId, L, next.log?.[0]);
});

test("Không có lá kia trên sân thì không triệu hồi thêm", () => {
  const s = field([A], [R]);
  const next = D.summon(s, 0, 1);
  assert.equal(next.players[0].field[1] ?? null, null);
});

test("Chỉ 1 lần: Long thần trên sân, triệu hồi thêm Robot rồi Robot thứ 2 bị chặn", () => {
  let s = field([L], [R, R]);
  s = D.summon(s, 0, 1);
  s = { ...s, turn: 0, step: "main", pending: null, hold: null, rescueAsk: null };
  const next = D.summon(s, 0, 2);
  assert.equal(next.players[0].field[2] ?? null, null);
});

test("Lắp ghép: Long thần +1 công +1 máu, Robot đứng nguyên ô và không hành động được, không nhường lượt", () => {
  const s = field([R, L]);
  assert.equal(D.dockReady(s, "u0"), true);
  const next = D.dockRobot(s, "u0", "u1");
  const [robot, dragon] = next.players[0].field;
  assert.equal(robot?.dock, "u1");
  assert.deepEqual([dragon.atk, dragon.hp, dragon.maxHp], [3, 5, 5]);
  assert.equal(next.turn, 0);
  assert.equal(D.cannotAct(robot), true);
  assert.equal(D.dockReady(next, "u0"), false);
});

test("Nhiều Robot gắn 1 Long thần: cộng dồn; Robot chết thì Long thần mất phần đó", () => {
  let s = field([R, L, R]);
  s = D.dockRobot(s, "u0", "u1");
  s = D.dockRobot(s, "u2", "u1");
  assert.deepEqual([s.players[0].field[1].atk, s.players[0].field[1].maxHp], [4, 6]);
  // Robot u2 bị hạ: dọn khỏi sân rồi cho chuỗi settle chạy qua một việc.
  const gone = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map((m) => (m?.uid === "u2" ? null : m)) } : p)) };
  const after = D.endTurn(gone);
  const dragon = after.players[0].field[1] ?? after.players[0].field.find((m) => m?.cardId === L);
  assert.equal(dragon.atk, 3);
  assert.equal(dragon.maxHp, 5);
});

test("Long thần rời sân: Robot đang lắp về tay (lá mới, đủ máu)", () => {
  let s = field([R, L]);
  s = D.dockRobot(s, "u0", "u1");
  const gone = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map((m) => (m?.uid === "u1" ? null : m)) } : p)) };
  const after = D.endTurn(gone);
  assert.equal(after.players[0].field.some((m) => m?.cardId === R), false);
  const back = after.players[0].reserve.find((c) => c.id === R);
  assert.ok(back);
  assert.equal(back.hp, 1);
});

test("Cứu bồ chọn Long thần hoàn (13/12): +1 mana và +1 mana mộ", () => {
  const s = D.summon(board([R, A, B, L], { orb: 2, flask: 0, starGems: 0 }), 0, 0);
  const before = s.players[0];
  const next = D.answerRescue(s, L);
  const p = next.players[0];
  assert.ok(p.reserve.some((c) => c.id === L));
  assert.equal(p.orb + p.flask, before.orb + before.flask + 1);
  assert.equal(p.stars, before.stars);
  assert.equal(p.starGems, before.starGems + 1);
});

test("Cứu bồ chọn Long thần hoàn khi cầu đầy: mana dư vào bình", () => {
  let s = D.summon(board([R, A, B, L]), 0, 0);
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, orb: 3, flask: 0 } : p)) };
  const next = D.answerRescue(s, L);
  assert.equal(next.players[0].orb, 3);
  assert.equal(next.players[0].flask, 1);
});

test("Cứu bồ chọn quái khác: không thêm mana", () => {
  const s = D.summon(board([R, A, B, L]), 0, 0);
  const p0 = s.players[0];
  const next = D.answerRescue(s, A);
  assert.equal(next.players[0].orb, p0.orb);
  assert.equal(next.players[0].flask, p0.flask);
  assert.equal(next.players[0].starGems, p0.starGems);
});

test("Lắp ghép (13/12): Robot đang lắp có thủ và thủ phép về 0", () => {
  const s = D.dockRobot(field([R, L]), "u0", "u1");
  const robot = s.players[0].field[0];
  const seen = D.visibleStats(robot, s.players[0].field);
  assert.deepEqual([seen.def, seen.mdef], [0, 0]);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
