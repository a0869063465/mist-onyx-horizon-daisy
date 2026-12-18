// Luật Kiếm phong ấn thẻ bài (chủ game 14/12): phép ngoài giao tranh 0 mana. Xé 1 lá ngẫu nhiên trên tay đối thủ
// (quái dự bị lẫn phép), như Gặt hồn. Tay đối thủ trống thì không dùng được. Dùng xong nhường lượt như phép buff.
// Chạy từ thư mục repo: node scripts/seal-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const K = "kiem-phong-an-the-bai";
const byStars = (n) => C.MONSTERS.find((c) => c.stars === n && !C.WAITING_CARDS.has(c.id)).id;
const byGems = (n) => C.SPELLS.find((c) => c.gems === n && c.id !== K && !C.WAITING_CARDS.has(c.id)).id;
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });

function board({ foeReserve = [], foeHand = [], orb = 3 } = {}) {
  const s = D.createDuel({ monsters: [byStars(1), byStars(1), byStars(1)], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = Array.from({ length: 6 }, () => null);
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand: [K], tolls: [false], reserve: [], field, orb, flask: 0, stars: 3, spent: [] }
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

test("Lá có trong catalog, 0 mana, là phép ngoài giao tranh (nhóm buff)", () => {
  assert.ok(C.SPELLS.some((c) => c.id === K), "nằm trong SPELLS (gói/kho/album)");
  assert.equal(C.spellCard(K).gems, 0);
});

test("Dùng: không tốn mana, lá vào mộ, đối thủ mất đúng 1 lá, có hiệu ứng bỏ bài, nhường lượt", () => {
  const s = board({ foeReserve: [byStars(3)], foeHand: [byGems(1), byGems(2)] });
  assert.equal(D.sealReady(s, 0), true);
  const next = D.castSpell(s, 0, null);
  assert.equal(next.players[0].orb, 3, next.live);
  assert.equal(next.players[0].hand.length, 0);
  assert.ok(next.players[0].spent.includes(K));
  const left = next.players[1].reserve.length + next.players[1].hand.length;
  assert.equal(left, 2, "mất đúng 1 lá");
  assert.equal(next.discard?.drops?.length, 1);
  assert.equal(next.discard.drops[0].side, 1);
  assert.equal(next.turn, 1, "nhường lượt như phép buff");
  assert.ok(next.log.some((l) => /bị xé .+ \(1 lá ngẫu nhiên/.test(l.text ?? l)), "có dòng thông báo");
});

test("Ngẫu nhiên: xé được cả quái dự bị lẫn phép", () => {
  const seen = new Set();
  for (let i = 0; i < 60; i += 1) {
    const next = D.castSpell(board({ foeReserve: [byStars(3)], foeHand: [byGems(1)] }), 0, null);
    seen.add(next.players[1].reserve.length === 0 ? "r" : "s");
  }
  assert.deepEqual([...seen].sort(), ["r", "s"]);
});

test("Tay đối thủ trống: không dùng được, lá còn trên tay, không nhường lượt", () => {
  const s = board();
  assert.equal(D.sealReady(s, 0), false);
  const next = D.castSpell(s, 0, null);
  assert.equal(next.players[0].hand.length, 1);
  assert.equal(next.turn, 0);
});

test("Không dùng được ngoài lượt chính của mình (lượt đối thủ, đang có đòn chờ)", () => {
  const s = board({ foeHand: [byGems(1)] });
  assert.equal(D.sealReady({ ...s, turn: 1 }, 0), false);
  assert.equal(D.sealReady({ ...s, step: "respond" }, 0), false);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "ALL PASS");
process.exit(failed ? 1 : 0);
