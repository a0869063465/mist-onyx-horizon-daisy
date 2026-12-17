// Luật Tê giáp phi thú: Giáp thép + Phi thú (chủ game 04/12). Chạy từ thư mục repo: node scripts/te-giap-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D0 = await server.ssrLoadModule("/src/lib/duel.ts");
// Giải phóng ma lực lúc bấm chuyển lượt (chủ game 10/12) không phải đề tài của bài này: tự trả lời Không rồi chuyển lượt.
const D = { ...D0, endTurn: (s) => { let n = D0.endTurn(s); for (let i = 0; i < 4 && n.gemEnd && n.gemCap === n.turn; i += 1) n = D0.endTurn(D0.answerGemCap(n, false)); return n; } };
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const T = "te-giap-phi-thu";
const A = "khong-lo-mot-mat";
const B = "phu-thuy-ti-hon";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, row: slot < 3 ? undefined : "back", dim: false, used: false, ...extra };
};

/** Bên 0 (người chơi) giữ quyền và token tấn công. */
function board({ myField = [], foeField = [], orb = 5, mode = "test" } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, mode);
  const field = (list) => Array.from({ length: 6 }, (_, i) => list.find((m) => m.slot === i)?.mon ?? null);
  const players = s.players.map((p, i) => ({ ...p, field: field(i === 0 ? myField : foeField), orb, flask: 0, stars: 3, draws: 0 }));
  return { ...s, mode, players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3 };
}

const at = (s, side, uid) => s.players[side].field.find((m) => m?.uid === uid) ?? null;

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

/** Giải chuỗi: cả hai bên bỏ quyền tới khi chuỗi hết. */
function settle(s) {
  let n = s;
  for (let i = 0; i < 8 && n.step === "respond" && n.hold; i += 1) n = D.passResponse(n);
  return n;
}

test("Giáp thép: bị đánh tay nhắm vào thì trừ 1 mana chủ, +2 thủ +2 thủ phép +2 máu", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("a", A, 0, { atk: 2 }) }], foeField: [{ slot: 0, mon: mon("t", T, 0) }] });
  const next = D.attackMonster(s, "a", "t");
  const t = at(next, 1, "t");
  assert.equal(next.players[1].orb, 4, next.live);
  assert.deepEqual([t.def, t.mdef, t.maxHp, t.hp], [2, 2, 3, 3]);
});

test("Giáp thép: còn sống sau khi chuỗi nổ thì nhận lại mana", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("a", A, 0, { atk: 2 }) }], foeField: [{ slot: 0, mon: mon("t", T, 0) }] });
  const done = settle(D.attackMonster(s, "a", "t"));
  const t = at(done, 1, "t");
  assert.ok(t && t.hp > 0, "còn sống");
  assert.equal(done.players[1].orb, 5);
  assert.equal(t.plate.n, 1, "buff giữ tới hết lượt");
});

test("Giáp thép: chết thì không nhận lại mana", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("a", A, 0, { atk: 9 }) }], foeField: [{ slot: 0, mon: mon("t", T, 0) }] });
  const done = settle(D.attackMonster(s, "a", "t"));
  assert.equal(at(done, 1, "t"), null);
  assert.equal(done.players[1].orb, 4);
});

test("Giáp thép: hết mana thì không kích", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("a", A, 0, { atk: 2 }) }], foeField: [{ slot: 0, mon: mon("t", T, 0) }] });
  s.players[1] = { ...s.players[1], orb: 0 };
  const next = D.attackMonster(s, "a", "t");
  assert.equal(at(next, 1, "t").hp, 1);
});

test("Giáp thép: bị giải giới thì không kích", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("a", A, 0, { atk: 2 }) }], foeField: [{ slot: 0, mon: mon("t", T, 0, { disarm: { left: 2 } }) }] });
  const next = D.attackMonster(s, "a", "t");
  assert.equal(next.players[1].orb, 5);
});

test("Phi thú: đứng hàng sau bay đỡ cho quái hàng trước", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("a", A, 0, { atk: 2 }) }], foeField: [{ slot: 0, mon: mon("x", B, 0) }, { slot: 3, mon: mon("t", T, 3) }] });
  const aimed = D.attackMonster(s, "a", "x");
  const blocked = D.assignBlock(aimed, "t");
  assert.equal(blocked.hold?.blocker, "t", blocked.live);
  assert.equal(at(blocked, 1, "t").hp, 3, "Giáp thép kích khi thành mục tiêu thay");
  const done = settle(blocked);
  assert.equal(at(done, 1, "x").hp, C.monsterCard(B).hp, "quái được đỡ không mất máu");
  assert.ok(at(done, 1, "t"), "vẫn đứng ô cũ");
  assert.equal(done.players[1].field[3]?.uid, "t");
});

test("Phi thú: đứng hàng sau không đỡ cho người chơi", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("a", A, 0, { atk: 2 }) }], foeField: [{ slot: 3, mon: mon("t", T, 3) }] });
  const aimed = D.attackFace(s, "a");
  const blocked = D.assignBlock(aimed, "t");
  assert.notEqual(blocked.hold?.blocker, "t");
});

test("Quái thường hàng sau vẫn không chặn được, quái hàng trước vẫn không ai chặn hộ", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("a", A, 0, { atk: 2 }) }], foeField: [{ slot: 0, mon: mon("x", B, 0) }, { slot: 1, mon: mon("y", B, 1) }, { slot: 3, mon: mon("z", B, 3) }] });
  const aimed = D.attackMonster(s, "a", "x");
  assert.notEqual(D.assignBlock(aimed, "z").hold?.blocker, "z");
  assert.notEqual(D.assignBlock(aimed, "y").hold?.blocker, "y");
});

test("Giáp thép: hết lượt chung thì mất buff, máu không vượt máu gốc", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("a", A, 0, { atk: 2 }) }], foeField: [{ slot: 0, mon: mon("t", T, 0) }] });
  let n = settle(D.attackMonster(s, "a", "t"));
  for (let i = 0; i < 6 && at(n, 1, "t")?.plate; i += 1) n = settle(D.endTurn({ ...n, counterAsk: null }));
  const t = at(n, 1, "t");
  assert.equal(t.plate, undefined);
  assert.deepEqual([t.def, t.mdef, t.maxHp, t.hp], [0, 0, 1, 1]);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "OK");
process.exit(failed ? 1 : 0);
