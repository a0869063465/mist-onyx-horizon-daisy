// Sóng ma pháp lan tỏa (chủ game 12/12): phép chậm 1 mana, chọn Phù Thuỷ Áo Đen, 3 ấn rồi sát thương phép diện rộng. node scripts/wave-rules.mjs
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

const MAGE = "nha-ao-thuat-bong-toi";
const A = "khong-lo-mot-mat";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};

function board({ myField = [], foeField = [], orb = 3 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, hand: i === 0 ? ["mua-ma-thuat"] : [], tolls: i === 0 ? [false] : [], field: field(i === 0 ? myField : foeField), orb, flask: 0, stars: 2 }));
  return { ...s, players, turn: 0, round: 0, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
function settle(s) {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
}
/** Hết lượt chung: cả hai bên bỏ lượt. */
function endRound(s) {
  const clock = s.clock ?? 1;
  for (let i = 0; i < 4 && (s.clock ?? 1) === clock; i += 1) s = settle(D.endTurn({ ...s, gemCap: null, gemWarn: null }));
  assert.notEqual(s.clock ?? 1, clock, `hết lượt chung: ${s.live} turn ${s.turn} step ${s.step} skipped ${s.skipped} upkeep ${s.upkeep}`);
  return s;
}

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

const WAVE = "song-ma-phap-lan-toa";
const withWave = (s) => ({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, hand: [WAVE], tolls: [false] } : p)) });
const foe3 = () => [
  mon("a", A, 0, { atk: 1, hp: 20, maxHp: 20, def: 0, mdef: 0 }),
  mon("b", A, 1, { atk: 2, hp: 21, maxHp: 21, def: 0, mdef: 0 }),
  mon("c", A, 2, { atk: 3, hp: 22, maxHp: 22, def: 0, mdef: 0 }),
  mon("d", A, 3, { atk: 4, hp: 23, maxHp: 23, def: 0, mdef: 0 }),
];

test("Thi triển: tốn 1 mana, mở chuỗi (phép chậm), Phù Thuỷ Áo Đen xám ngay; 1 ấn từ nội tại", () => {
  let s = withWave(board({ myField: [mon("m", MAGE, 0)], foeField: foe3() }));
  s = D.castSpell(s, 0, null);
  assert.equal(s.step, "respond", s.live);
  assert.equal(s.players[0].orb, 2);
  assert.ok(find(s, "m").dim, "Phù Thuỷ Áo Đen xám");
  assert.equal(s.players[1].field.filter((m) => m?.rune).length, 1, "nội tại khắc 1 ấn lúc thi triển");
});

test("Nổ: tổng 3 ấn lên 3 quái mạnh nhất, ấn nổ 160% (3 → 5), quái không ấn nhận 3; không đánh người chơi", () => {
  let s = withWave(board({ myField: [mon("m", MAGE, 0)], foeField: foe3() }));
  const hp = s.players[1].hp;
  s = settle(D.castSpell(s, 0, null));
  assert.equal(find(s, "d").hp, 23 - 5, s.live);
  assert.equal(find(s, "c").hp, 22 - 5);
  assert.equal(find(s, "b").hp, 21 - 5);
  assert.equal(find(s, "a").hp, 20 - 3, "quái yếu nhất không có ấn");
  assert.ok(s.players[1].field.every((m) => !m?.rune), "ấn nổ rồi mất");
  assert.equal(s.players[1].hp, hp, "không đánh người chơi");
});

test("Ít quái: ấn không cộng dồn, thiếu quái thì bỏ", () => {
  let s = withWave(board({ myField: [mon("m", MAGE, 0)], foeField: [mon("a", A, 0, { hp: 20, maxHp: 20, mdef: 0 })] }));
  s = settle(D.castSpell(s, 0, null));
  assert.equal(find(s, "a").hp, 20 - 5, s.live);
});

test("Thủ phép chặn hết thì thủ phép về 0 trong 5 lượt", () => {
  let s = withWave(board({ myField: [mon("m", MAGE, 0)], foeField: [mon("a", A, 0, { hp: 20, maxHp: 20, mdef: 9 })] }));
  s = settle(D.castSpell(s, 0, null));
  assert.equal(find(s, "a").nullMdef, 5, s.live);
});

test("Không có Phù Thuỷ Áo Đen hành động được (đã xám): không dùng được, không mất mana", () => {
  let s = withWave(board({ myField: [mon("m", MAGE, 0, { dim: true })], foeField: foe3() }));
  const next = D.castSpell(s, 0, null);
  assert.equal(next.players[0].orb, 3);
  assert.ok(next.players[0].hand.includes(WAVE));
});

test("Hai Phù Thuỷ Áo Đen: phải chọn; chọn con thứ hai thì con đó xám", () => {
  let s = withWave(board({ myField: [mon("m", MAGE, 0), mon("n", MAGE, 1)], foeField: foe3() }));
  assert.ok(D.castSpell(s, 0, null).players[0].hand.includes(WAVE), "chưa chọn thì chưa dùng");
  s = D.castSpell(s, 0, null, false, "n");
  assert.ok(find(s, "n").dim && !find(s, "m").dim, s.live);
});

test("Phù Thuỷ Áo Đen rời sân trước khi nổ: phép không có tác dụng", () => {
  let s = withWave(board({ myField: [mon("m", MAGE, 0)], foeField: foe3() }));
  s = D.castSpell(s, 0, null);
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map(() => null) } : p)) };
  s = settle(s);
  assert.equal(find(s, "a").hp, 20, s.live);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "ALL PASS");
process.exit(failed ? 1 : 0);
