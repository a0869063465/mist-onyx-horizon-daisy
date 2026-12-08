// Luật Hắc thuật ma trận (chủ game 08/12): lá ngoài bộ do Hắc pháp sư tạo, phép ngoài giao tranh 1 mana. Xoá hẳn 1 lá
// mạnh nhất trên tay đối thủ (không vào mộ), rồi chọn 1 trong tối đa 6 phép ngẫu nhiên trong bộ lên tay.
// Chạy từ thư mục repo: node scripts/hex-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const H = "hac-thuat-ma-tran";
const byStars = (n) => C.MONSTERS.find((c) => c.stars === n && !C.WAITING_CARDS.has(c.id)).id;
const byGems = (n) => C.SPELLS.find((c) => c.gems === n && !C.WAITING_CARDS.has(c.id)).id;
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });

function board({ foeReserve = [], foeHand = [], mySpells = ["phuc-kich", "hoan-doi"], orb = 3 } = {}) {
  const s = D.createDuel({ monsters: [byStars(1), byStars(1), byStars(1)], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = Array.from({ length: 6 }, () => null);
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand: [H], tolls: [false], reserve: [], monsterDeck: [pile(byStars(1))], spellDeck: mySpells, spellTax: mySpells.map(() => false), order: undefined, field, orb, flask: 0, stars: 3, spent: [] }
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

test("Lá có trong catalog, nằm trong nhóm Hắc pháp sư", () => {
  assert.ok(C.spellCard(H));
  assert.equal(C.spellCard(H).gems, 1);
});

test("Trả 1 mana, lá vào mộ, mở bảng chọn phép, đối thủ mất lá mạnh nhất (không vào mộ)", () => {
  const big = byStars(6);
  const s = board({ foeReserve: [byStars(3), big], foeHand: [byGems(1)] });
  const next = D.castSpell(s, 0, null);
  assert.equal(next.players[0].orb, 2, next.live);
  assert.ok(next.players[0].spent.includes(H));
  assert.deepEqual(next.hexAsk?.side, 0);
  assert.ok(!next.players[1].reserve.some((p) => p.id === big), "quái 6 sao bị xoá");
  assert.equal(next.players[1].reserve.length, 1);
  assert.equal(next.players[1].hand.length, 1);
  assert.ok(!(next.players[1].spent ?? []).includes(big), "xoá hẳn, không vào mộ");
  assert.equal(next.discard?.drops?.[0]?.card, big, "có hiệu ứng bỏ bài");
  assert.equal(next.turn, 0, "chưa nhường khi còn bảng chọn");
});

test("Cùng nhóm thì ưu tiên quái: quái 5 sao thắng phép 2 mana", () => {
  for (let i = 0; i < 10; i += 1) {
    const next = D.castSpell(board({ foeReserve: [byStars(5)], foeHand: [byGems(2)] }), 0, null);
    assert.equal(next.players[1].reserve.length, 0);
    assert.equal(next.players[1].hand.length, 1);
  }
});

test("Phép 3 mana mạnh hơn quái 5 sao; phép 0 mana ngang quái 3 sao (quái bị xoá); quái 1-2 sao yếu nhất", () => {
  let next = D.castSpell(board({ foeReserve: [byStars(5)], foeHand: [byGems(3)] }), 0, null);
  assert.equal(next.players[1].hand.length, 0, "phép 3 mana bị xoá");
  next = D.castSpell(board({ foeReserve: [byStars(3)], foeHand: [byGems(0)] }), 0, null);
  assert.equal(next.players[1].reserve.length, 0, "quái 3 sao bị xoá");
  next = D.castSpell(board({ foeReserve: [byStars(1)], foeHand: [byGems(0)] }), 0, null);
  assert.equal(next.players[1].hand.length, 0, "phép 0 mana mạnh hơn quái 1 sao");
});

test("Chọn phép: tối đa 6 loại, lấy lá chọn ra khỏi xấp lên tay, rồi nhường lượt", () => {
  const spells = C.SPELLS.filter((c) => !C.WAITING_CARDS.has(c.id)).slice(0, 9).map((c) => c.id);
  const s = board({ foeHand: [byGems(1)], mySpells: [...spells, spells[0]] });
  const next = D.castSpell(s, 0, null);
  assert.equal(next.hexAsk.picks.length, 6);
  assert.equal(new Set(next.hexAsk.picks).size, 6);
  const pick = next.hexAsk.picks[0];
  const before = next.players[0].spellDeck.filter((id) => id === pick).length;
  const done = D.answerHex(next, pick);
  assert.equal(done.hexAsk, null);
  assert.ok(done.players[0].hand.includes(pick));
  assert.equal(done.players[0].spellDeck.filter((id) => id === pick).length, before - 1);
  assert.equal(done.players[0].spellDeck.length, next.players[0].spellDeck.length - 1);
  assert.equal(done.players[0].tolls.length, done.players[0].hand.length);
  assert.equal(done.turn, 1, "dùng xong nhường lượt");
});

test("Đối thủ hết bài: vẫn dùng được, chỉ chọn phép", () => {
  const next = D.castSpell(board(), 0, null);
  assert.equal(next.hexAsk?.side, 0);
  assert.equal(next.players[0].orb, 2);
});

test("Bộ hết phép: vẫn xoá được, không mở bảng chọn, nhường lượt", () => {
  const next = D.castSpell(board({ foeReserve: [byStars(4)], mySpells: [] }), 0, null);
  assert.equal(next.hexAsk ?? null, null);
  assert.equal(next.players[1].reserve.length, 0);
  assert.equal(next.turn, 1);
});

test("Không dùng trong chuỗi / ngoài lượt mình", () => {
  const s = { ...board({ foeReserve: [byStars(4)] }), turn: 1 };
  const next = D.castSpell(s, 0, null);
  assert.equal(next.players[0].hand.length, 1);
});

await server.close();
if (failed) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("Tất cả bài đạt");
