// Máy học bắt chước người chơi (chủ game 16/12): sổ thói quen + nước Lắp ghép của máy.
// Chạy từ thư mục repo: node scripts/habit-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");
const H = await server.ssrLoadModule("/src/lib/habit-book.ts");

const R = "robot-mini";
const L = "long-than-hoan";
const A = "khong-lo-mot-mat";

/** Trận Vs Máy, lượt chính của máy (bên 1): sân máy có `mons`, đối thủ có `foes`. */
function machineBoard(mons, foes = []) {
  let s = D.createDuel({ monsters: [R, L, A, A], spells: ["hap-thu-ma-phap"] }, "test");
  const row = (list, side) => {
    const out = Array(6).fill(null);
    list.forEach((id, i) => {
      const stats = id === R ? [0, 3, 3, 1] : id === L ? [2, 1, 1, 4] : [2, 0, 0, 3];
      out[i] = { uid: `s${side}u${i}`, cardId: id, atk: stats[0], def: stats[1], mdef: stats[2], hp: stats[3], maxHp: stats[3], stun: 0, row: i < 3 ? "front" : "back", dim: false, used: false, ...(id === L ? { dragon: { last: s.clock ?? 1 } } : {}) };
    });
    return out;
  };
  const players = s.players.map((p, i) => ({ ...p, field: row(i === 1 ? mons : foes, i), reserve: [], hand: [], stars: 3, orb: 3, summons: 1, draws: 1 }));
  return { ...s, mode: "ai", players, turn: 1, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, events: [] };
}

/** Một ván giả trong lịch sử: mỗi lượt người chơi triệu hồi Robot, triệu hồi Long thần, rồi Lắp ghép. */
function comboGame(turns = 3) {
  const events = [];
  let n = 0;
  const push = (clock, kind, cardId, skill) => events.push({ n: ++n, id: `e${n}`, actor: 0, kind, ok: true, cardId, target: null, hp: [20, 20], orb: [3, 3], stars: [3, 3], end: null, cause: null, auto: false, hit: null, clock, ...(skill !== undefined ? { skill } : {}) });
  for (let t = 0; t < turns; t += 1) {
    const clock = t * 2 + 1;
    push(clock, "summon", R);
    push(clock, "summon", L);
    push(clock, "skill", R, 1);
    push(clock, "end-turn", null);
  }
  return { id: "g", version: 1, mode: "ai", startedAt: 0, endedAt: 1, winner: 0, result: "win", decks: null, log: [], events };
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

test("Máy có nước Lắp ghép khi Robot mini và Long thần hoàn cùng trên sân", () => {
  const s = machineBoard([R, L]);
  assert.equal(D.dockReady(s, "s1u0"), true);
  const moves = B.mainMoves(s);
  const dock = moves.find((m) => m.act[0] === "skill" && m.act[1] === "s1u0" && m.act[3] === 1);
  assert.ok(dock, "không thấy nước Lắp ghép");
  assert.equal(dock.s.players[1].field[0].dock, "s1u1");
});

test("Tên nước theo lá: Lắp ghép là skill:robot-mini:1", () => {
  const s = machineBoard([R, L]);
  assert.equal(B.actSig(s, ["skill", "s1u0", "s1u1", 1, true, null]), "skill:robot-mini:1");
  assert.equal(B.actSig(s, ["hit", "s1u1", "x"]), "attack-monster:long-than-hoan");
});

test("Sổ học chuỗi trong cùng lượt: Robot → Long thần → Lắp ghép", () => {
  const book = H.learnBook([comboGame(3), comboGame(2)]);
  assert.equal(book.games, 2);
  assert.equal(book.uni["skill:robot-mini:1"].pick, 5);
  assert.equal(book.bi["summon:robot-mini"]["summon:long-than-hoan"], 5);
  assert.equal(book.bi["summon:long-than-hoan"]["skill:robot-mini:1"], 5);
  // Lượt kết thúc thì cắt chuỗi: không có Lắp ghép → Robot của lượt sau.
  assert.equal(book.bi["skill:robot-mini:1"], undefined);
});

test("Điểm cộng: có trần, chuỗi đúng cao hơn nước lẻ, không có sổ thì 0", () => {
  const book = H.learnBook([comboGame(3)]);
  const alone = H.habitBonus(book, "skill:robot-mini:1", null);
  const chained = H.habitBonus(book, "skill:robot-mini:1", "summon:long-than-hoan");
  assert.ok(alone > 0);
  assert.ok(chained > alone);
  assert.ok(chained <= H.HABIT_CAP);
  assert.equal(H.habitBonus(null, "skill:robot-mini:1", null), 0);
  assert.equal(H.habitBonus(book, "spell:bao-ho", null), 0);
});

test("Ván cũ không có clock: vẫn đếm nước, không nối chuỗi", () => {
  const game = comboGame(1);
  game.events = game.events.map(({ clock, ...rest }) => rest);
  const book = H.learnBook([game]);
  assert.equal(book.uni["summon:robot-mini"].pick, 1);
  assert.deepEqual(book.bi, {});
});

test("Có look: nước bày ra mà không chọn làm giảm tỉ lệ", () => {
  const game = comboGame(1);
  const options = [{ id: "skill:u0:1:u1", kind: "skill", cardId: R }, { id: "attack-face:u1", kind: "attack-face", cardId: L }];
  game.events = game.events.map((e) => (e.kind === "summon" && e.cardId === L ? { ...e, look: { options, pick: "x" } } : e));
  const book = H.learnBook([game]);
  assert.equal(book.uni["attack-face:long-than-hoan"].seen, 1);
  assert.equal(book.uni["attack-face:long-than-hoan"].pick, 0);
  assert.equal(book.uni["skill:robot-mini:1"].seen, 2);
});

test("Máy có sổ Lắp ghép: nước đầu là Lắp ghép, không có sổ vẫn chọn được nước hợp lệ", () => {
  const s = machineBoard([R, L], [A]);
  B.setHabitBook(null);
  const plain = B.brainChoose(s, 400);
  assert.ok(plain, "máy không chọn gì");
  console.log("  không sổ, máy chọn:", JSON.stringify(plain));
  B.setHabitBook(H.learnBook([comboGame(3), comboGame(3)]));
  const act = B.brainChoose(s, 400);
  B.setHabitBook(null);
  assert.deepEqual(act.slice(0, 4), ["skill", "s1u0", "s1u1", 1], `máy chọn ${JSON.stringify(act)} (không sổ: ${JSON.stringify(plain)})`);
});

await server.close();
console.log(failed ? `${failed} bài lỗi` : "Tất cả bài đạt");
process.exit(failed ? 1 : 0);
