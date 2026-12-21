// Liên kết sức mạnh (chủ game 17/12): siêu tốc 0 mana, chọn đồng minh có nhóm liên kết, lấy 1 lá khác trong nhóm còn trong
// bộ bài lên tay. Chạy từ thư mục repo: node scripts/link-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const L = "lien-ket-suc-manh";
const A = "chien-binh-nam-cham-alpha", B = "chien-binh-nam-cham-beta", G = "chien-binh-nam-cham-gramma", V = "chien-binh-nam-cham-valkyrion";
const TI = "phu-thuy-ti-hon", TAP = "phu-thuy-tap-su", BAC = "phu-thuy-bac-thay";
const DECK = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con"], spells: ["vong-xoay-bao-ho", "soi-xich-dia-nguc"] };
function board(mine, theirs, deck = []) {
  let s = D.createDuel(DECK, "test");
  for (const [side, spots] of [[0, mine], [1, theirs]]) {
    const field = Array(6).fill(null);
    for (const [slot, id] of Object.entries(spots)) {
      s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, field: Array(6).fill(null) } : p)) }, side, id, true);
      field[Number(slot)] = { ...s.players[side].field[0], dim: false };
    }
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field, hand: [], tolls: [], reserve: [], orb: 5, flask: 0, stars: 4 } : p)) };
  }
  const pile = (id) => ({ id });
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, monsterDeck: [...deck.map(pile), ...p.monsterDeck.filter((h) => !deck.includes(h.id))] } : p)) };
  return { ...s, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const give = (s, side, ids) => ({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, hand: [...p.hand, ...ids], tolls: [...(p.tolls ?? []), ...ids.map(() => false)] } : p)) });
const at = (s, side, slot) => s.players[side].field[slot];
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Alpha trên sân, Beta + Gramma trong bộ: chọn 1 loại lên tay, 0 mana, không nhường lượt", () => {
  let s = give(board({ 0: A }, { 0: "khong-lo-mot-mat" }, [B, G]), 0, [L]);
  assert.ok(D.linkReady(s, 0));
  const cast = D.castSpell(s, 0, at(s, 0, 0).uid);
  assert.deepEqual([...cast.linkAsk.picks].sort(), [B, G].sort(), cast.live);
  assert.equal(cast.players[0].orb, 5);
  assert.ok(!cast.players[0].hand.includes(L));
  const done = D.answerLink(cast, G);
  assert.equal(done.linkAsk, null);
  assert.ok(done.players[0].reserve.some((h) => h.id === G), done.live);
  assert.ok(!done.players[0].monsterDeck.some((h) => h.id === G));
  assert.equal(done.turn, 0);
});

test("Lá cùng loại trong nhóm lấy được (chủ game 21/12): nhóm chỉ còn chính nó trong bộ thì vẫn sáng", () => {
  const s = give(board({ 0: A }, { 0: "khong-lo-mot-mat" }, [A]), 0, [L]);
  assert.deepEqual(D.linkPicks(s.players[0], A), [A]);
  assert.equal(D.linkReady(s, 0), true);
});

test("Quái không có nhóm thì không chọn được", () => {
  const s = give(board({ 0: "khong-lo-mot-mat" }, { 0: "may-chem" }, []), 0, [L]);
  assert.equal(D.linkReady(s, 0), false);
});

test("Quái dung hợp trên sân lấy được nguyên liệu; quái dung hợp không bao giờ được lấy", () => {
  const s = board({ 0: V, 1: TI }, { 0: "khong-lo-mot-mat" }, [A, TI]);
  assert.deepEqual(D.linkPicks(s.players[0], V), [A]);
  assert.deepEqual(D.linkPicks(s.players[0], TI), [TI], "lá cùng loại lấy được (21/12)");
  const t = board({ 0: TAP }, { 0: "khong-lo-mot-mat" }, [TI]);
  assert.deepEqual(D.linkPicks(t.players[0], TAP), [TI]);
  const u = board({ 0: BAC }, { 0: "khong-lo-mot-mat" }, []);
  assert.deepEqual(D.linkPicks(u.players[0], BAC), []);
});

test("Kiếm sĩ diệt rồng không lấy Nữ Phù Thuỷ Bóng Đêm; Siêu ma đạo kiếm sĩ lấy được cả hai nhóm", () => {
  const s = board({ 0: "kiem-si-diet-rong", 1: "sieu-ma-dao-kiem-si" }, { 0: "khong-lo-mot-mat" }, ["nu-phu-thuy-bong-dem", "nha-ao-thuat-bong-toi"]);
  assert.deepEqual(D.linkPicks(s.players[0], "kiem-si-diet-rong"), ["nha-ao-thuat-bong-toi"]);
  assert.deepEqual(D.linkPicks(s.players[0], "sieu-ma-dao-kiem-si").sort(), ["nha-ao-thuat-bong-toi", "nu-phu-thuy-bong-dem"].sort());
});

test("Hết giờ (null) lấy ngẫu nhiên trong các lựa chọn", () => {
  let s = give(board({ 0: A }, { 0: "khong-lo-mot-mat" }, [B]), 0, [L]);
  const done = D.answerLink(D.castSpell(s, 0, at(s, 0, 0).uid), null);
  assert.ok(done.players[0].reserve.some((h) => h.id === B), done.live);
});

test("Trong chuỗi: dùng khi giữ quyền đáp, chuỗi đợi bảng chọn xong", () => {
  let s = board({ 0: "khong-lo-mot-mat" }, { 0: A }, []);
  s = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, monsterDeck: [{ id: B }, ...p.monsterDeck] } : p)) };
  s = give(s, 1, [L]);
  const swung = D.attackMonster(s, at(s, 0, 0).uid, at(s, 1, 0).uid);
  assert.equal(swung.hold?.priority, 1, swung.live);
  assert.ok(D.linkReady(swung, 1));
  const cast = D.castSpell(swung, swung.players[1].hand.indexOf(L), at(s, 1, 0).uid);
  assert.equal(cast.linkAsk?.side, 1, cast.live);
  const done = D.answerLink(cast, B);
  assert.ok(done.players[1].reserve.some((h) => h.id === B), done.live);
});

console.log(failed ? `link-rules: ${failed} bài lỗi` : "link-rules: đạt");
await server.close();
process.exit(failed ? 1 : 0);
