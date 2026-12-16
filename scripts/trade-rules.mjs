// Luật Trao đổi (chủ game 14/12): phép ngoài giao tranh 0 mana. Hai bên lộ diện mọi lá trên tay, mỗi bên chọn kín 1 lá
// trên tay bên kia, đổi cùng lúc, rồi chủ lá rút 1 lá miễn phí. Một bên hết lá trên tay thì không dùng được.
// Chạy từ thư mục repo: node scripts/trade-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const T = "trao-doi";
const byStars = (n) => C.MONSTERS.find((c) => c.stars === n && !C.WAITING_CARDS.has(c.id)).id;
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });

function board({ myHand = [T, "phuc-kich"], myReserve = [], foeReserve = [], foeHand = ["hoan-doi"], deck = ["hap-thu-ma-phap"] } = {}) {
  const s = D.createDuel({ monsters: [byStars(1), byStars(1), byStars(1)], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = Array.from({ length: 6 }, () => null);
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand: myHand, tolls: myHand.map(() => false), reserve: myReserve.map(pile), monsterDeck: [], spellDeck: deck, spellTax: deck.map(() => false), order: undefined, field, orb: 3, flask: 0, stars: 3, spent: [], draws: 0 }
      : { ...p, hand: foeHand, tolls: foeHand.map(() => false), reserve: foeReserve.map(pile), field, orb: 3, flask: 0, stars: 3, spent: [] },
  );
  return { ...s, players, turn: 0, round: 2, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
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

test("Lá có trong catalog, 0 mana, ngoài giao tranh", () => {
  assert.ok(C.spellCard(T));
  assert.equal(C.spellCard(T).gems, 0);
  assert.ok(C.SPELLS.some((c) => c.id === T), "có trong bộ lá thường");
});

test("Dùng: lá vào mộ, hai tay lộ diện, mở bảng chọn, chưa nhường lượt", () => {
  const s = board({ foeReserve: [byStars(3)] });
  const next = D.castSpell(s, 0, null);
  assert.ok(next.players[0].spent.includes(T), next.live);
  assert.deepEqual(next.tradeAsk, { side: 0, picks: [null, null] });
  assert.deepEqual(next.players[0].shown, ["phuc-kich"]);
  assert.equal(next.players[1].shown.length, 2);
  assert.equal(next.turn, 0);
});

test("Một bên chọn xong thì chưa đổi; đủ hai bên thì đổi cùng lúc, chủ lá rút 1, rồi nhường lượt", () => {
  const mon = byStars(3);
  const s = D.castSpell(board({ foeReserve: [mon] }), 0, null);
  const half = D.answerTrade(s, 0, "r:0");
  assert.deepEqual(half.tradeAsk.picks, ["r:0", null]);
  assert.equal(half.players[0].reserve.length, 0, "chưa đổi");
  assert.equal(D.answerTrade(half, 0, "s:0"), half, "đã chọn thì không chọn lại");
  const done = D.answerTrade(half, 1, "s:0");
  assert.equal(done.tradeAsk, null);
  assert.equal(done.players[0].reserve[0]?.id, mon, "quái đối thủ về tay mình");
  assert.ok(done.players[1].hand.includes("phuc-kich"), "đối thủ lấy Phục kích");
  assert.ok(done.players[0].hand.includes("hap-thu-ma-phap"), "rút 1 lá");
  assert.ok(!done.players[0].hand.includes("phuc-kich"));
  assert.equal(done.players[1].reserve.length, 0);
  assert.equal(done.players[0].draws ?? 0, 0, "không tính lượt rút");
  assert.equal(done.turn, 1, "nhường lượt");
});

test("Chọn không hợp lệ (hết giờ) thì lấy ngẫu nhiên", () => {
  const s = D.castSpell(board({ foeHand: ["hoan-doi", "bao-ho"] }), 0, null);
  const done = D.answerTrade(D.answerTrade(s, 1, null), 0, null);
  assert.equal(done.tradeAsk, null);
  assert.equal(done.players[0].hand.length, 2, "1 lá lấy + 1 lá rút");
  assert.equal(done.players[1].hand.length, 2);
});

test("Tay mình chỉ còn lá Trao đổi thì không dùng được", () => {
  const s = board({ myHand: [T] });
  assert.equal(D.tradeReady(s, 0), false);
  const next = D.castSpell(s, 0, null);
  assert.ok(next.players[0].hand.includes(T));
  assert.ok(!next.tradeAsk);
});

test("Tay đối thủ trống thì không dùng được", () => {
  const s = board({ foeHand: [] });
  assert.equal(D.tradeReady(s, 0), false);
  assert.ok(!D.castSpell(s, 0, null).tradeAsk);
});

test("Không dùng ngoài lượt chính", () => {
  const s = { ...board(), turn: 1 };
  assert.equal(D.tradeReady(s, 0), false);
});

test("Lá phép có phụ phí giữ dấu khi đổi sang", () => {
  const s0 = board();
  const s = { ...s0, players: [s0.players[0], { ...s0.players[1], tolls: [true] }] };
  const done = D.answerTrade(D.answerTrade(D.castSpell(s, 0, null), 0, "s:0"), 1, "s:0");
  const at = done.players[0].hand.indexOf("hoan-doi");
  assert.ok(at >= 0);
  assert.equal(done.players[0].tolls[at], true);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "ALL PASS");
process.exit(failed ? 1 : 0);
