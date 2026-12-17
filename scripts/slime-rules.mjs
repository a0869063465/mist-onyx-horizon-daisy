// Luật Slime hồi sinh (chủ game 08/12): Thế mạng = tự chặn thay mọi mục tiêu + hồi sinh, duy trì mana bằng số lần hồi sinh. node scripts/slime-rules.mjs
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

const S = "slime-hoi-sinh";
const A = "khong-lo-mot-mat";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, row: slot < 3 ? undefined : "back", dim: false, used: false, ...extra };
};

function board({ myField = [], foeField = [], orb = 5 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list.find((m) => m.slot === i)?.mon ?? null);
  const players = s.players.map((p, i) => ({ ...p, field: field(i === 0 ? myField : foeField), orb, flask: 0, stars: 3, draws: 0, hand: [], tolls: [] }));
  return { ...s, mode: "test", players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3 };
}

const at = (s, side, uid) => s.players[side].field.find((m) => m?.uid === uid) ?? null;
const slimes = (s, side) => s.players[side].field.map((m, i) => (m?.cardId === S ? { ...m, slot: i } : null)).filter(Boolean);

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
function settle(s) {
  let n = s;
  for (let i = 0; i < 10 && n.step === "respond" && n.hold; i += 1) n = D.passResponse(n);
  return n;
}

test("Lá có trong catalog: 1 sao, 1 mana, 0/0/0/1", () => {
  const c = C.monsterCard(S);
  assert.deepEqual([c.stars, c.gems, c.atk, c.def, c.mdef, c.hp], [1, 1, 0, 0, 0, 1]);
});

test("Tự chặn thay cho quái HÀNG TRƯỚC bị đánh, Slime đứng hàng sau", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("a", A, 0, { atk: 2 }) }], foeField: [{ slot: 0, mon: mon("f", A, 0, { hp: 9, maxHp: 9 }) }, { slot: 3, mon: mon("s", S, 3) }] });
  const next = D.attackMonster(s, "a", "f");
  assert.equal(next.hold?.blocker, "s", next.live + " | " + next.log.join(" | "));
  const done = settle(next);
  assert.equal(at(done, 1, "f").hp, 9, "quái được che không mất máu");
});

test("Tự chặn thay cho người chơi", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("a", A, 0, { atk: 2 }) }], foeField: [{ slot: 4, mon: mon("s", S, 4) }] });
  const hp = s.players[1].hp;
  const next = D.attackFace(s, "a");
  assert.equal(next.hold?.blocker, "s", next.live);
  assert.equal(settle(next).players[1].hp, hp);
});

test("Chết thì hồi sinh ngay tại ô cũ với chỉ số gốc, đếm 1 lần hồi sinh, không vào mộ", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("a", A, 0, { atk: 2 }) }], foeField: [{ slot: 0, mon: mon("f", A, 0, { hp: 9, maxHp: 9 }) }, { slot: 3, mon: mon("s", S, 3, { atk: 3, maxHp: 4, hp: 1, def: 1 }) }] });
  const done = settle(D.attackMonster(s, "a", "f"));
  const list = slimes(done, 1);
  assert.equal(list.length, 1, done.log.join(" | "));
  const [r] = list;
  assert.equal(r.slot, 3, "đúng ô cũ");
  assert.deepEqual([r.hp, r.maxHp, r.atk, r.def, r.slimeLives], [1, 1, 0, 0, 1]);
  assert.ok(!(done.players[1].spent ?? []).includes(S), "không vào mộ");
});

function revivedBoard(lives, orb) {
  const s = board({ foeField: [], myField: [], orb });
  return { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, orb, field: [null, null, null, mon("s-r1", S, 3, { slimeLives: lives }), null, null] } : p)) };
}

test("Đầu lượt của chủ: duy trì tốn mana bằng số lần đã hồi sinh", () => {
  const s = revivedBoard(2, 5);
  const turned = D.endTurn(s);
  assert.equal(turned.turn, 1);
  assert.equal(turned.upkeep, "s-r1", "hỏi duy trì");
  assert.equal(D.upkeepCost(turned), 2);
  const orb = turned.players[1].orb;
  const kept = D.answerUpkeep(turned, true);
  assert.equal(kept.players[1].orb, orb - 2);
  assert.ok(at(kept, 1, "s-r1"));
  assert.equal(kept.upkeep, null);
  // Cùng lượt chung, lượt sau của chủ không hỏi lại.
  const again = D.endTurn({ ...kept, turn: 1 });
  const back = D.endTurn({ ...again, turn: 0, step: "main", pending: null, hold: null });
  assert.notEqual(back.upkeep, "s-r1", "không hỏi lại trong cùng lượt chung");
});

test("Không đủ mana thì vào mộ; chưa hồi sinh lần nào thì không hỏi", () => {
  const poor = D.endTurn(revivedBoard(9, 0));
  const gone = D.answerUpkeep(poor, true);
  assert.equal(at(gone, 1, "s-r1"), null);
  assert.ok((gone.players[1].spent ?? []).includes(S), "vào mộ");
  const fresh = D.endTurn(revivedBoard(0, 5));
  assert.equal(fresh.upkeep, null);
});

test("Sang lượt chung mới thì phải trả duy trì lại", () => {
  let s = D.answerUpkeep(D.endTurn(revivedBoard(1, 5)), true);
  assert.ok(at(s, 1, "s-r1")?.slimeKept);
  const clock = s.clock ?? 1;
  for (let i = 0; i < 6 && (s.clock ?? 1) === clock; i += 1) {
    if (s.upkeep) s = D.answerUpkeep(s, true);
    s = D.endTurn({ ...s, gemCap: null, gemWarn: null });
  }
  assert.notEqual(s.clock ?? 1, clock, "đã sang lượt chung mới");
  for (let i = 0; i < 4 && s.upkeep !== "s-r1"; i += 1) s = D.endTurn({ ...s, gemCap: null, gemWarn: null });
  assert.equal(s.upkeep, "s-r1", "lượt chung mới hỏi duy trì lại: " + s.live);
});

test("Slime bị nhắm chính nó thì không tự chặn cho mình; Slime đã hành động thì không chặn", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("a", A, 0, { atk: 2 }) }], foeField: [{ slot: 0, mon: mon("s", S, 0) }] });
  assert.notEqual(D.attackMonster(s, "a", "s").hold?.blocker, "s");
  const tired = board({ myField: [{ slot: 0, mon: mon("a", A, 0, { atk: 2 }) }], foeField: [{ slot: 0, mon: mon("f", A, 0, { hp: 9, maxHp: 9 }) }, { slot: 3, mon: mon("s", S, 3, { dim: true }) }] });
  assert.notEqual(D.attackMonster(tired, "a", "f").hold?.blocker, "s");
});

test("Chết lần 2 thì đếm 2 lần hồi sinh", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("a", A, 0, { atk: 2 }) }], foeField: [{ slot: 0, mon: mon("f", A, 0, { hp: 9, maxHp: 9 }) }, { slot: 3, mon: mon("s-r1", S, 3, { slimeLives: 1 }) }] });
  const done = settle(D.attackMonster(s, "a", "f"));
  const [r] = slimes(done, 1);
  assert.equal(r?.slimeLives, 2, done.log.join(" | "));
});

await server.close();
if (failed) {
  console.log(`${failed} FAIL`);
  process.exit(1);
}
console.log("ALL PASS");
