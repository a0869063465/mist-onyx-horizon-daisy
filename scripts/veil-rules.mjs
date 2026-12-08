// Luật Màn che phù thuỷ (chủ game 07/12): phép phản ứng 1 mana. Quái địch tấn công người chơi (đánh thường hoặc skill vào người)
// thì chờ trong chuỗi; chuỗi nổ: triệu hồi Nhà ảo thuật bóng tối từ tay (trước) hoặc xấp, vào hàng khuyên dùng, rồi bắn Quả cầu
// bóng tối miễn mana vào kẻ tấn công; đòn vẫn đi tiếp nếu kẻ đó còn sống. Cần đủ sao, cần ô trống. Nhà ảo thuật ở mộ thì lá thành
// phép ngoài giao tranh: lấy nó từ mộ lên tay (và chế độ phản ứng tắt).
// Chạy từ thư mục repo: node scripts/veil-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const V = D.VEIL_CARD;
const M = D.DARK_MAGE;
const A = "khong-lo-mot-mat";
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, ...extra };
};
const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);

// Bên 0 cầm Màn che phù thuỷ; bên 1 có Khổng lồ 1 mắt (thêm máu để sống qua quả cầu) đang tới lượt.
function board({ reserve = [M], deck = [], spent = [], stars = 6, mine = [], turn = 1, foeHp = 12 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hp: 30, hand: [V], tolls: [false], reserve: reserve.map(pile), monsterDeck: deck.map(pile), spent, field: field(mine), orb: 3, flask: 0, stars, draws: 1 }
      : { ...p, hp: 30, hand: [], tolls: [], reserve: [], field: field([mon("g1", A, 0, { hp: foeHp, maxHp: foeHp })]), orb: 3, flask: 0, stars: 2 },
  );
  return { ...s, players, turn, round: turn, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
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
const drain = (s) => {
  let next = s;
  for (let i = 0; i < 6 && (next.pending || next.hold) && !next.counterAsk; i++) next = D.passResponse(next);
  return next;
};
const wizard = (s) => s.players[0].field.findIndex((u) => u?.cardId === M);

test("Khổng lồ đánh vào người: Màn che dùng được, chờ trong chuỗi", () => {
  const s = D.attackFace(board(), "g1");
  assert.equal(s.step, "respond", s.live);
  assert.equal(D.veilReady(s, 0), true);
  const cast = D.castSpell(s, 0);
  assert.equal(cast.players[0].hand.length, 0);
  assert.ok(cast.players[0].spent.includes(V), "lá vào mộ");
  assert.equal(cast.players[0].orb, 2, "trả 1 mana");
  assert.ok(cast.hold?.veil, cast.live);
  assert.equal(wizard(cast), -1, "chưa lên sân khi chưa nổ chuỗi");
});

test("Chuỗi nổ: Nhà ảo thuật lên hàng sau (khuyên dùng) từ tay, Quả cầu miễn mana vào Khổng lồ, chủ nó chịu 5", () => {
  const s = D.castSpell(D.attackFace(board(), "g1"), 0);
  const orb = s.players[0].orb;
  const next = drain(s);
  const at = wizard(next);
  assert.ok(at >= 3, `ô ${at}`);
  assert.equal(next.players[0].reserve.length, 0, "lấy từ tay");
  assert.equal(next.players[0].orb, orb, "quả cầu miễn mana");
  const g = next.players[1].field.find((u) => u?.uid === "g1");
  assert.ok(g, "Khổng lồ còn sống");
  assert.equal(g.hp, 12 - Math.max(0, 5 - C.monsterCard(A).mdef), next.live);
  assert.equal(next.players[1].hp, 25, "chủ Khổng lồ chịu 5");
});

test("Kẻ tấn công còn sống thì đòn vẫn vào người chơi (phù thuỷ không chặn)", () => {
  const next = drain(D.castSpell(D.attackFace(board(), "g1"), 0));
  assert.ok(next.players[0].hp < 30, `máu ${next.players[0].hp}`);
});

test("Quả cầu hạ kẻ tấn công thì đòn mất", () => {
  const next = drain(D.castSpell(D.attackFace(board({ foeHp: 3 }), "g1"), 0));
  assert.ok(!next.players[1].field.some((u) => u?.uid === "g1"));
  assert.equal(next.players[0].hp, 30);
});

test("Không có trên tay thì lấy từ xấp quái", () => {
  const next = drain(D.castSpell(D.attackFace(board({ reserve: [], deck: [A, M] }), "g1"), 0));
  assert.ok(wizard(next) >= 0);
  assert.equal(next.players[0].monsterDeck.length, 1);
});

test("Thiếu sao, hết ô trống, hoặc không còn Nhà ảo thuật: không dùng được", () => {
  assert.equal(D.veilReady(D.attackFace(board({ stars: 5 }), "g1"), 0), false, "thiếu sao");
  const full = Array.from({ length: 6 }, (_, i) => mon(`m${i}`, A, i));
  assert.equal(D.veilReady(D.attackFace(board({ mine: full }), "g1"), 0), false, "hết ô");
  assert.equal(D.veilReady(D.attackFace(board({ reserve: [] }), "g1"), 0), false, "không còn");
});

test("Skill vào người chơi (Cầu sấm) cũng kích được, quả cầu bắn kẻ dùng skill", () => {
  const b = board();
  const foe = { ...b.players[1], field: field([mon("w1", "phu-thuy-ti-hon", 0, { hp: 12, maxHp: 12 })]) };
  const s = D.declareSkill({ ...b, players: [b.players[0], foe] }, "w1", null, 0);
  assert.equal(s.step, "respond", JSON.stringify(s.log?.slice?.(-2) ?? s.live));
  assert.equal(D.veilReady(s, 0), true, JSON.stringify(s.pending));
  const next = drain(D.castSpell(s, 0));
  assert.ok(wizard(next) >= 0);
  assert.ok(next.players[1].field.find((u) => u?.uid === "w1").hp < 12);
});

test("Đánh vào quái (không phải người chơi) thì không dùng được", () => {
  const s = D.attackMonster(board({ mine: [mon("a0", A, 0)] }), "g1", "a0");
  assert.equal(s.step, "respond", s.live);
  assert.equal(D.veilReady(s, 0), false);
});

test("Nhà ảo thuật ở mộ: phản ứng tắt; lượt chính lấy nó lên tay, lá vào mộ, nhường lượt", () => {
  const atk = D.attackFace(board({ reserve: [], spent: [M] }), "g1");
  assert.equal(D.veilReady(atk, 0), false, "phản ứng tắt khi ở mộ");
  const main = board({ reserve: [], spent: [M], turn: 0 });
  assert.equal(D.veilReady(main, 0), true);
  const next = D.castSpell(main, 0);
  assert.ok(next.players[0].reserve.some((p) => p.id === M), next.live);
  assert.ok(!next.players[0].spent.includes(M));
  assert.ok(next.players[0].spent.includes(V));
  assert.equal(next.players[0].orb, 2);
  assert.equal(next.turn, 1, "nhường lượt như phép ngoài giao tranh");
});

test("Ở mộ nhưng không phải lượt chính của mình: không dùng được", () => {
  assert.equal(D.veilReady(board({ reserve: [], spent: [M], turn: 1 }), 0), false);
});

await server.close();
if (failed) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("Tất cả đạt");
