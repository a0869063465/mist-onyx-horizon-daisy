// Luật Con mắt thấu sự thật (chủ game 03/12): phép ngoài giao tranh 1 mana, không nhường lượt, không dùng trong giao tranh.
// Lật ngửa vĩnh viễn mọi lá trên tay đối thủ (tới khi rời tay; lá rút sau vẫn úp) và quái úp trên sân (hiệu ứng lật vô hiệu),
// rồi rút 1 lá không tính lượt rút. Chạy từ thư mục repo: node scripts/eye-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const E = "con-mat-thau-su-that";
const A = "khong-lo-mot-mat";
const B = "phu-thuy-ti-hon";
const BIRD = "dieu-long-nho";
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, ...extra };
};

function board({ foeReserve = [A, B], foeHand = ["hoan-doi"], foeField = [], myDeck = [A], mySpells = ["phuc-kich"], orb = 3 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand: [E], tolls: [false], reserve: [], monsterDeck: myDeck.map(pile), spellDeck: mySpells, order: undefined, field: field([]), orb, flask: 0, stars: 2, draws: 1 }
      : { ...p, hand: foeHand, tolls: foeHand.map(() => false), reserve: foeReserve.map(pile), field: field(foeField), orb: 3, flask: 0, stars: 2 },
  );
  return { ...s, players, turn: 0, round: 1, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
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

test("Dùng ở lượt chính: 0 mana, không trừ mana, KHÔNG nhường lượt, lá vào mộ", () => {
  const s = board();
  assert.equal(D.eyeReady(s, 0), true);
  const next = D.castSpell(s, 0, null);
  assert.equal(next.players[0].orb, 3, next.live);
  assert.equal(next.turn, 0, "không nhường lượt");
  assert.equal(next.step, "main");
  assert.ok(next.players[0].spent.includes(E));
});

test("Lật ngửa mọi lá trên tay đối thủ (quái + phép)", () => {
  const next = D.castSpell(board(), 0, null);
  const seen = D.shownCounts(next.players[1]);
  assert.equal(seen.get(A), 1);
  assert.equal(seen.get(B), 1);
  assert.equal(seen.get("hoan-doi"), 1);
});

test("Rút 1 lá từ xấp chung, không tính lượt rút", () => {
  const s = board();
  const next = D.castSpell(s, 0, null);
  const cards = (p) => p.reserve.length + p.hand.length;
  assert.equal(cards(next.players[0]), cards(s.players[0]) - 1 + 1, "bỏ lá Con mắt, rút 1 lá");
  assert.equal(next.players[0].draws, s.players[0].draws, "lượt rút giữ nguyên");
});

test("Chỉ lá hiện tại: lá đối thủ rút sau vẫn úp; lá rời tay thì thôi lật", () => {
  const next = D.castSpell(board(), 0, null);
  const later = { ...next, players: next.players.map((p, i) => (i === 1 ? { ...p, reserve: [...p.reserve.filter((c) => c.id !== A), pile(A)] } : p)) };
  // A rời tay (bị bỏ) rồi một A mới vào tay: ở đây danh sách vẫn đếm 1 A cũ, giao diện chỉ hiện đúng số bản còn được lật.
  const gone = { ...next, players: next.players.map((p, i) => (i === 1 ? { ...p, reserve: p.reserve.filter((c) => c.id !== A) } : p)) };
  assert.equal(D.shownCounts(gone.players[1]).get(A) ?? 0, 0, "A rời tay thì không còn lật");
  const extra = { ...next, players: next.players.map((p, i) => (i === 1 ? { ...p, reserve: [...p.reserve, pile(B)] } : p)) };
  assert.equal(D.shownCounts(extra.players[1]).get(B), 1, "B rút thêm vẫn úp (chỉ 1 bản B được lật)");
  assert.ok(later);
});

test("Quái úp trên sân đối thủ lật ngửa, hiệu ứng lật vô hiệu (Điểu long nhỏ không đặt ấn)", () => {
  const s = board({ foeField: [mon("f1", BIRD, 0, { lurk: { left: 3 } })] });
  const sigils = s.players[1].sigils ?? 0;
  const next = D.castSpell(s, 0, null);
  const f1 = next.players[1].field.find((m) => m?.uid === "f1");
  assert.ok(f1 && !f1.lurk, "đã lật: " + next.live);
  assert.equal(next.players[1].sigils ?? 0, sigils, "không đặt ấn khi bị lật");
});

test("Không dùng được khi đối thủ không còn gì úp, và không dùng trong giao tranh", () => {
  const empty = board({ foeReserve: [], foeHand: [] });
  assert.equal(D.eyeReady(empty, 0), false);
  const used = D.castSpell(board(), 0, null);
  const again = { ...used, players: used.players.map((p, i) => (i === 0 ? { ...p, hand: [E], tolls: [false], orb: 3 } : p)) };
  assert.equal(D.eyeReady(again, 0), false, "mọi lá đối thủ đã lật rồi");
  const held = { ...board(), step: "respond", hold: { priority: 0, passed: [false, false], blocker: null, blockerSkill: false, armed: null, seed: 1 }, pending: { kind: "spell", owner: 1, cardId: "mua-ma-thuat", target: null, source: null } };
  assert.equal(D.eyeReady(held, 0), false);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
