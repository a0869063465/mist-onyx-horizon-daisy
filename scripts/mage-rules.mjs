// Hắc pháp sư (chủ game 07/12): tạo 2 lá phép, đổi sau 2 lượt, ấn chú hắc thuật 160% với phép bóng tối. node scripts/mage-rules.mjs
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
const POOL = ["hop-ma-thuat", "ong-ma-phap", "ngan-dao", "song-ma-phap-lan-toa", "hac-thuat-cong-kich", "hac-thuat-ma-tran", "mu-ma-phap", "bi-kip-ma-thuat", "linh-hon-bat-diet"];
const mageCards = (s, side = 0) => s.players[side].mageHand?.ids ?? [];
/** Hắc pháp sư (chủ game 15/12): chọn 1 trong 3 cho từng lá; trả về lá đã chọn. */
function choose(s, chosen = []) {
  for (let i = 0; i < 4 && s.mageAsk; i += 1) {
    assert.equal(s.mageAsk.picks.length, 3, "mời 3 lá");
    assert.equal(new Set(s.mageAsk.picks).size, 3, "3 lá khác nhau");
    const id = s.mageAsk.picks[1];
    chosen.push(id);
    s = D.answerMage(s, id);
  }
  return s;
}

test("Triệu hồi (bước settle bất kỳ): chủ có 2 lá phép Hắc pháp sư trên tay, đếm 2 lượt", () => {
  let s = board({ myField: [mon("m", MAGE, 0)], foeField: [mon("f", A, 0)] });
  s = endRound(s);
  assert.ok(s.mageAsk && s.mageAsk.side === 0 && s.mageAsk.left === 2, "bảng chọn tự hiện, cần 2 lá: " + JSON.stringify(s.mageAsk));
  assert.equal(mageCards(s).length, 0, "chưa tạo lá ngẫu nhiên");
  const chosen = [];
  s = choose(s, chosen);
  assert.equal(chosen.length, 2, "2 bảng liên tiếp");
  const held = mageCards(s);
  assert.deepEqual(held, chosen, "đúng lá đã chọn: " + JSON.stringify(s.players[0].mageHand));
  for (const id of held) assert.ok(POOL.includes(id) && s.players[0].hand.includes(id));
});

test("Hết giờ (null): lấy ngẫu nhiên 1 trong 3 lá đang mời", () => {
  let s = board({ myField: [mon("m", MAGE, 0)], foeField: [mon("f", A, 0)] });
  s = endRound(s);
  const picks = s.mageAsk.picks;
  s = D.answerMage(s, null);
  assert.ok(picks.includes(mageCards(s)[0]));
  assert.ok(s.mageAsk && s.mageAsk.left === 1);
});

test("Dùng phép: khắc ấn lên quái mạnh nhất phe địch (cộng chỉ số), lần sau lên quái còn lại, quái ẩn cũng khắc", () => {
  let s = board({ myField: [mon("m", MAGE, 0)], foeField: [mon("weak", A, 0, { atk: 1, hp: 2, def: 0, mdef: 0 }), mon("big", A, 1, { atk: 5, hp: 9, shade: true })] });
  s = settle(D.castSpell(s, 0, null));
  assert.ok(find(s, "big")?.rune, "quái mạnh nhất có ấn: " + s.live);
  assert.ok(!find(s, "weak")?.rune);
  s = { ...s, turn: 0, step: "main", players: s.players.map((p, i) => (i === 0 ? { ...p, hand: [...p.hand, "mua-ma-thuat"], orb: 5 } : p)) };
  s = settle(D.castSpell(s, s.players[0].hand.lastIndexOf("mua-ma-thuat"), null));
  assert.ok(find(s, "weak")?.rune, "ấn thứ 2 lên quái còn lại: " + s.live);
});

test("Không có Hắc pháp sư: dùng phép không khắc ấn", () => {
  let s = board({ myField: [mon("x", A, 0)], foeField: [mon("f", A, 0)] });
  s = settle(D.castSpell(s, 0, null));
  assert.ok(!find(s, "f")?.rune);
});

test("Ấn + phép bóng tối (Quả cầu bóng tối): 160% sát thương phép gốc rồi mất ấn; Quả cầu không còn đánh dấu cũ", () => {
  let s = board({ myField: [mon("m", MAGE, 0)], foeField: [mon("f", A, 0, { hp: 30, maxHp: 30, mdef: 0, rune: true })] });
  s = settle(D.useSkill(s, "m", "f", 0));
  const f = find(s, "f");
  assert.equal(f.hp, 30 - 8, "5 x 1,6 = 8: " + s.live);
  assert.ok(!f.rune && !f.dusk);
});

test("Ấn + sát thương phép không phải bóng tối: không kích", () => {
  let s = board({ myField: [mon("w", "phu-thuy-ti-hon", 0)], foeField: [mon("f", A, 0, { hp: 30, maxHp: 30, mdef: 0, rune: true })] });
  const before = find(s, "f").hp;
  s = settle(D.useSkill(s, "w", "f", 0));
  assert.ok(find(s, "f").rune, "ấn còn: " + s.live);
  assert.ok(find(s, "f").hp < before);
});

test("Hắc hoả cháy mỗi lượt kích ấn", () => {
  let s = board({ foeField: [mon("f", A, 0, { hp: 30, maxHp: 30, mdef: 0, blaze: true, rune: true })] });
  s = endRound(s);
  const f = find(s, "f");
  assert.equal(f.hp, 30 - 2, "1 x 1,6 làm tròn = 2: " + s.live);
  assert.ok(!f.rune);
});

test("Dùng hết lá thì được trao lại đủ 2; hết 2 lượt thì đổi lá", () => {
  let s = board({ myField: [mon("m", MAGE, 0)], foeField: [mon("f", A, 0)] });
  s = choose(endRound(s));
  assert.equal(mageCards(s).length, 2);
  const p = s.players[0];
  const gone = mageCards(s)[0];
  const hand = [...p.hand]; hand.splice(hand.indexOf(gone), 1);
  s = settle(D.endTurn({ ...s, gemCap: null, gemWarn: null, players: s.players.map((q, i) => (i === 0 ? { ...q, hand } : q)) }));
  assert.ok(s.mageAsk && s.mageAsk.left === 1, "còn 1 lá thì mời chọn 1 lá: " + JSON.stringify({ ask: s.mageAsk, held: s.players[0].mageHand, live: s.live }));
  s = choose(s);
  assert.equal(mageCards(s).length, 2, "trao lại: " + JSON.stringify(s.players[0].mageHand));
  const seen = [s.players[0].mageHand.left];
  for (let i = 0; i < 4; i += 1) { s = choose(endRound(s)); seen.push(s.players[0].mageHand.left); }
  assert.ok(seen.join(",").includes("1,2"), "đếm về 1 rồi đổi lá, đếm lại 2: " + seen);
  assert.equal(mageCards(s).length, 2);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "ALL PASS");
process.exit(failed ? 1 : 0);
