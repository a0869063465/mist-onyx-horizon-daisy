// Luật Cổng không gian GX-01 (chủ game 07/12): tự lên sân với "Bộ bài độc nhất", mở cổng cuối lượt chung, Khoá không gian L-03.
// Chạy từ thư mục repo: node scripts/gate-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D0 = await server.ssrLoadModule("/src/lib/duel.ts");
// Giải phóng ma lực lúc bấm chuyển lượt (chủ game 10/12) không phải đề tài của bài này: tự trả lời Không rồi chuyển lượt.
const D = { ...D0, endTurn: (s) => { const n = D0.endTurn(s); return n.gemEnd && n.gemCap === n.turn ? D0.answerGemCap(n, false) : n; } };

const GATE = "cong-khong-gian-gx-01";
const UNIQUE = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con", "sangan", "khong-lo-mac-giap", "ga-he-dang-so"], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho", "huy-diet", "thoi-bay"] };
const DOUBLE = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con", "khong-lo-mot-mat"], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] };

const fresh = (deck = UNIQUE, foe = DOUBLE) => {
  const s = D.createDuel(deck, "test", foe);
  return { ...s, turn: 0, round: 0, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null };
};
const ids = (p) => [...p.reserve.map((c) => c.id), ...p.hand];
const total = (p) => p.reserve.length + p.hand.length + p.monsterDeck.length + p.spellDeck.length;
const endRound = (s) => D.endTurn(D.endTurn(s));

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

test("Bộ bài độc nhất: Cổng tự lên sân, 3 lần khoá; bộ có lá trùng thì không", () => {
  const s = fresh();
  assert.equal(s.players[0].env, GATE);
  assert.deepEqual(s.players[0].gate, { left: 3, held: [] });
  assert.notEqual(s.players[1].env, GATE);
  assert.equal(s.players[1].gate, undefined);
  assert.ok(!s.players[0].spellDeck.includes(GATE) && !s.players[0].hand.includes(GATE), "Cổng không nằm trong xấp/tay");
});

test("Mở cổng cuối lượt chung: bỏ hết tay về xấp, rút lại đúng số đó, chỉ chủ lá", () => {
  const s = fresh();
  const n = ids(s.players[0]).length;
  const foeHand = ids(s.players[1]);
  const before = total(s.players[0]);
  const next = endRound(s);
  assert.equal(ids(next.players[0]).length, n, next.log.at(-1));
  assert.equal(total(next.players[0]), before, "không mất/thêm lá");
  assert.deepEqual(ids(next.players[1]), foeHand, "đối thủ không bị đụng");
  assert.deepEqual(next.gateOpen?.sides.map(({ side, n }) => ({ side, n })), [{ side: 0, n }]);
  assert.ok(next.log.some((line) => line.includes("Mở cổng")));
});

test("Lá khoá giữ lại qua nhiều lần mở cổng, tốn 1 lần", () => {
  let s = fresh();
  const id = ids(s.players[0])[0];
  s = D.toggleGateLock(s, 0, id);
  assert.equal(s.players[0].gate.left, 2);
  assert.ok(D.gateLocked(s.players[0], id));
  for (let k = 0; k < 3; k += 1) {
    s = endRound(s);
    assert.ok(ids(s.players[0]).includes(id), `vòng ${k + 1}: lá khoá còn trên tay`);
    assert.ok(D.gateLocked(s.players[0], id), "khoá vĩnh viễn");
  }
  assert.equal(s.players[0].gate.left, 2);
});

test("Mở rồi khoá lại đúng lá đó trước lần mở cổng kế: không tốn; sau lần mở cổng thì tốn", () => {
  let s = fresh();
  const id = ids(s.players[0])[0];
  s = D.toggleGateLock(s, 0, id);
  s = D.toggleGateLock(s, 0, id);
  assert.ok(!D.gateLocked(s.players[0], id));
  s = D.toggleGateLock(s, 0, id);
  assert.equal(s.players[0].gate.left, 2, "khoá lại miễn phí");
  s = D.toggleGateLock(s, 0, id);
  s = endRound(s);
  // Lá không khoá nên có thể đã về xấp; nếu còn trên tay thì khoá lại phải tốn.
  if (ids(s.players[0]).includes(id)) {
    s = D.toggleGateLock(s, 0, id);
    assert.equal(s.players[0].gate.left, 1);
  }
});

test("Hết 3 lần thì không khoá thêm được", () => {
  let s = fresh();
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, gate: { left: 0, held: [] } } : p)) };
  const id = ids(s.players[0])[0];
  assert.equal(D.gateLockable(s, 0, id), false);
  assert.equal(D.toggleGateLock(s, 0, id), s);
});

test("Lá phép do quái tạo (Harpie, Long thần) không bị bỏ, không tính vào số rút", () => {
  let s = fresh();
  // Long thần hoàn + Harpie Lady trên sân để lá chúng tạo còn ở lại tay (luật cũ: chủ rời sân thì lá biến mất).
  s = D.testGrant(D.testGrant(s, 0, "long-than-hoan", true), 0, "my-dieu-nhan", true);
  const wile = D.WILE_CARDS.armor;
  const p = s.players[0];
  s = { ...s, players: s.players.map((pl, i) => (i === 0 ? { ...p, hand: [...p.hand, wile, D.DRAGON_TRANSFORM], tolls: [...(p.tolls ?? p.hand.map(() => false)), false, false] } : pl)) };
  const n = ids(s.players[0]).length - 2;
  const next = endRound(s);
  assert.ok(next.players[0].hand.includes(wile) && next.players[0].hand.includes(D.DRAGON_TRANSFORM));
  assert.deepEqual(next.gateOpen?.sides.map(({ side, n }) => ({ side, n })), [{ side: 0, n }]);
  assert.equal(D.gateLockable(next, 0, wile), false, "lá do quái tạo không cần khoá");
});

test("Lá khoá rời tay thì mất khoá", () => {
  let s = fresh();
  const id = s.players[0].hand[0] ?? null;
  if (!id) return;
  s = D.toggleGateLock(s, 0, id);
  const p = s.players[0];
  s = { ...s, players: s.players.map((pl, i) => (i === 0 ? { ...p, hand: p.hand.slice(1), tolls: (p.tolls ?? []).slice(1) } : pl)) };
  s = D.toggleGateLock(s, 0, ids(s.players[0])[0] ?? "x");
  assert.ok(!s.players[0].gate.held.includes(id));
});

await server.close();
if (failed) {
  console.log(`${failed} FAIL`);
  process.exit(1);
}
console.log("OK");
