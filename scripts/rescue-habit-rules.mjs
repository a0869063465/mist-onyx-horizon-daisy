// Máy học Cứu bồ theo người chơi + lịch sử ván giữ đủ vòng/số skill (16/12).
// Chạy từ thư mục repo: node scripts/rescue-habit-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");
const H = await server.ssrLoadModule("/src/lib/habit-book.ts");
const M = await server.ssrLoadModule("/src/lib/match-history.ts");
const LOG = await server.ssrLoadModule("/src/lib/duel-log.ts");

const R = "robot-mini";
const L = "long-than-hoan";
const A = "khong-lo-mot-mat";
const BIG = "may-chem";

function memStore() {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}
const ev = (n, extra) => ({ n, id: `e${n}`, actor: 0, ok: true, target: null, hp: [20, 20], orb: [3, 3], stars: [3, 3], end: null, cause: null, auto: false, hit: null, ...extra });
const saved = (events, store) => {
  const res = M.rememberMatch({ id: `g${Math.random()}`, startedAt: 1, endedAt: 2, mode: "ai", winner: 0, decks: null, log: [], events }, store);
  assert.equal(res.ok, true, JSON.stringify(res));
};

/** Bàn Vs Máy có câu hỏi Cứu bồ cho bên `side`, mời các lá `picks` (đều có trong bộ quái). */
function rescueBoard(side, picks) {
  let s = D.createDuel({ monsters: [...picks, A], spells: ["hap-thu-ma-phap"] }, "test");
  const players = s.players.map((p, i) => ({ ...p, field: Array(6).fill(null), reserve: [], monsterDeck: [...picks, A].map((id) => ({ id })), stars: 7, orb: 5 }));
  return { ...s, mode: "ai", players, turn: side, step: "main", pending: null, hold: null, events: [], rescueAsk: [{ side, uid: "x", picks }] };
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

test("Lịch sử lưu rồi đọc lại vẫn giữ vòng và số skill (chuỗi 2 nước học được)", () => {
  const store = memStore();
  for (let g = 0; g < 2; g += 1) {
    const events = [];
    let n = 0;
    for (let t = 0; t < 3; t += 1) {
      const clock = t * 2 + 1;
      events.push(ev(++n, { kind: "summon", cardId: R, clock }));
      events.push(ev(++n, { kind: "skill", cardId: R, skill: 1, clock }));
      events.push(ev(++n, { kind: "end-turn", cardId: null, clock }));
    }
    saved(events, store);
  }
  const loaded = M.loadMatchHistory(store);
  assert.equal(loaded.length, 2);
  const skill = loaded[0].events.find((e) => e.kind === "skill");
  assert.equal(skill.clock, 1);
  assert.equal(skill.skill, 1);
  const book = H.learnBook(loaded);
  assert.ok(book.uni[`skill:${R}:1`], "skill 1 phải được học đúng số");
  assert.equal(book.bi[`summon:${R}`]?.[`skill:${R}:1`], 6, "chuỗi triệu hồi Robot → Lắp ghép phải được học");
});

test("Trả lời Cứu bồ ghi sự kiện rescue (lá mời + lá chọn), hết giờ ghi tự động", () => {
  const picks = [L, BIG];
  const chose = D.answerRescue(rescueBoard(0, picks), L);
  const row = chose.events.find((e) => e.kind === "rescue");
  assert.ok(row);
  assert.equal(row.cardId, L);
  assert.deepEqual([...row.offer].sort(), [...picks].sort());
  assert.equal(row.auto, false);
  const timed = D.answerRescue(rescueBoard(0, picks), null);
  assert.equal(timed.events.find((e) => e.kind === "rescue").auto, true);
});

test("Sổ đọc lựa chọn Cứu bồ qua lưu/đọc lại; hết giờ không được học; không cắt chuỗi", () => {
  const store = memStore();
  const events = [
    ev(1, { kind: "summon", cardId: R, clock: 1 }),
    ev(2, { kind: "rescue", cardId: L, offer: [L, BIG], clock: 1 }),
    ev(3, { kind: "skill", cardId: R, skill: 1, clock: 1 }),
    ev(4, { kind: "rescue", cardId: L, offer: [L, BIG], clock: 3 }),
    ev(5, { kind: "rescue", cardId: BIG, offer: [L, BIG], clock: 5, auto: true }),
  ];
  saved(events, store);
  const book = H.learnBook(M.loadMatchHistory(store));
  assert.deepEqual(book.uni[`rescue:${L}`], { pick: 2, seen: 2 });
  assert.deepEqual(book.uni[`rescue:${BIG}`], { pick: 0, seen: 2 });
  assert.equal(H.rescueTaste(book, L), 1);
  assert.equal(H.rescueTaste(book, BIG), 0);
  assert.equal(book.bi[`summon:${R}`]?.[`skill:${R}:1`], 1);
});

test("Nhật ký trận: Cứu bồ chỉ hiện lá lấy lên tay (chủ game 25/12), đối thủ chỉ thấy lưng lá", () => {
  const s = D.answerRescue(rescueBoard(0, [R, A]), R);
  const seenBy = (viewer) => LOG.buildLog(s, viewer).flatMap((r) => r.blocks.flatMap((b) => b.lines)).flatMap((line) => line.moves.map((move) => [line.act, move.from, move.to, move.card.id]));
  assert.deepEqual(seenBy(0), [["effect", "deck", "hand", R]]);
  assert.deepEqual(seenBy(1), [["effect", "deck", "hand", null]]);
});

test("Máy Cứu bồ: không sổ thì lấy lá mạnh nhất; người chơi hay chọn Robot mini thì máy bắt chước", () => {
  const picks = [R, A];
  const pickOf = (s) => s.events.find((e) => e.kind === "rescue").cardId;
  B.setHabitBook(null);
  assert.equal(pickOf(D.aiAnswerAsk(rescueBoard(1, picks))), A, "không sổ: Khổng lồ 1 mắt mạnh hơn (cùng 1 sao)");
  const book = H.emptyBook();
  book.uni[`rescue:${R}`] = { pick: 3, seen: 3 };
  book.uni[`rescue:${A}`] = { pick: 0, seen: 3 };
  B.setHabitBook(book);
  assert.equal(pickOf(D.aiAnswerAsk(rescueBoard(1, picks))), R);
  B.setHabitBook(null);
  assert.equal(pickOf(D.aiAnswerAsk(rescueBoard(1, picks))), A, "bỏ sổ thì về cách chọn cũ");
});

test("Thói quen không thắng nổi lá mạnh hơn 2 sao (Robot mini 1 sao vs Long thần hoàn 3 sao)", () => {
  const book = H.emptyBook();
  book.uni[`rescue:${R}`] = { pick: 5, seen: 5 };
  B.setHabitBook(book);
  const s = D.aiAnswerAsk(rescueBoard(1, [R, L]));
  B.setHabitBook(null);
  assert.equal(s.events.find((e) => e.kind === "rescue").cardId, L);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "ALL PASS");
process.exit(failed ? 1 : 0);
