// Luật Triệu hồi ác ma (chủ game 08/12, sửa 26/12): Khế ước ác ma ký trên tay (6 máu, không tốn mana, lật lá, lấy 1 phép 1 mana
// từ bộ bài, giảm 1 sao triệu hồi, mỗi lần rút chỉ ký 1 lần), ra sân rồi không phải ký lại. Phần bắt buộc hiến tế ở
// `hien-te-bat-buoc-rules.mjs`. Sấm địa ngục: 5 phép, kẻ ẩm thêm 2 chuẩn, lan kẻ ẩm khác chỉ 2 chuẩn.
// Chạy từ thư mục repo: node scripts/pact-rules.mjs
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

const DEMON = "trieu-hoi-ac-ma";
const ONE = "khong-lo-mot-mat";
const ONE_MANA = "bay-thu";
const TWO_PLUS = C.spellCard("hap-thu-ma-phap")?.gems === 1 ? "vong-xoay-bao-ho" : "hap-thu-ma-phap";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, ...(slot >= 3 ? { row: "back" } : {}), dim: false, used: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, copy: false, ...extra };
};
const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
const pile = (id, extra = {}) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp, ...extra });

function board({ myField = [], foeField = [], reserve = [pile(DEMON)], spellDeck = [ONE_MANA, TWO_PLUS], orb = 3, hp = 20, stars = 3 } = {}) {
  const s = D.createDuel({ monsters: [ONE, ONE, ONE], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hp, hand: [], tolls: [], reserve, monsterDeck: [], spellDeck, spellTax: spellDeck.map(() => false), order: undefined, spent: [], field: field(myField), orb, flask: 0, stars, starGems: 0, summons: 0, shown: undefined }
      : { ...p, hand: [], tolls: [], reserve: [], monsterDeck: [], spellDeck: [], spellTax: [], order: undefined, spent: [], field: field(foeField), orb: 3, flask: 0, stars: 3 },
  );
  return { ...s, players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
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
/** Hết 1 lượt chung: bên giữ token bỏ lượt, bên kia bỏ lượt. Câu hỏi duy trì chặn bỏ lượt nên trả lời trước nếu có. */
function round(s, keep = true) {
  let next = s;
  for (let i = 0; i < 4; i += 1) {
    next = { ...next, gemCap: null, gemWarn: null };
    if (next.upkeep) next = D.answerUpkeep(next, keep);
    const before = next.round;
    next = D.endTurn(next);
    if (next.round !== before) break;
  }
  return next;
}

test("ký khế ước: mất 6 máu, không mất mana, lật lá, giảm 1 sao, lấy phép 1 mana từ bộ bài", () => {
  const s = board();
  assert.equal(D.pactReady(s, 0, 0), true);
  const n = D.signPact(s, 0, ONE_MANA);
  const p = n.players[0];
  assert.equal(p.hp, 14);
  assert.equal(p.orb, 3);
  assert.deepEqual(p.hand, [ONE_MANA]);
  assert.ok(!p.spellDeck.includes(ONE_MANA));
  assert.equal(p.reserve[0].pactCut, 1);
  assert.equal(p.reserve[0].pactSigned, true);
  assert.equal(D.pileStars(p.reserve[0]), C.monsterCard(DEMON).stars - 1);
  assert.ok(p.shown?.includes(DEMON));
  assert.equal(n.pactRise?.side, 0);
});

test("phép không phải 1 mana không chọn được (tự chọn phép 1 mana)", () => {
  const n = D.signPact(board(), 0, TWO_PLUS);
  assert.deepEqual(n.players[0].hand, [ONE_MANA]);
});

test("bộ không còn phép 1 mana vẫn ký được, không có phép", () => {
  const n = D.signPact(board({ spellDeck: [TWO_PLUS] }), 0);
  assert.equal(n.players[0].hand.length, 0);
  assert.equal(n.players[0].reserve[0].pactCut, 1);
  assert.equal(n.players[0].hp, 14);
});

test("máu ≤ 6 không ký được (kể cả đúng 6), 7 máu thì được", () => {
  assert.equal(D.pactReady(board({ hp: 7 }), 0, 0), true);
  assert.equal(D.pactReady(board({ hp: 6 }), 0, 0), false);
  const n = D.signPact(board({ hp: 6 }), 0);
  assert.equal(n.players[0].hp, 6);
  assert.equal(n.players[0].reserve[0].pactCut, undefined);
});

test("0 mana vẫn ký được", () => {
  assert.equal(D.pactReady(board({ orb: 0 }), 0, 0), true);
  assert.equal(D.signPact(board({ orb: 0 }), 0).players[0].reserve[0].pactSigned, true);
});

test("mỗi lần rút chỉ ký 1 lần; về bộ bài thì ký lại được", () => {
  const s = board({ reserve: [pile(DEMON, { pactCut: 1, pactSigned: true })] });
  assert.equal(D.pactReady(s, 0, 0), false);
  const back = board({ reserve: [] });
  const deck = { ...back, players: [{ ...back.players[0], monsterDeck: [pile(DEMON, { pactCut: 1, pactSigned: true })] }, back.players[1]] };
  const drawn = D.draw({ ...deck, players: [{ ...deck.players[0], order: ["monster"], spellDeck: [], spellTax: [] }, deck.players[1]] });
  const held = drawn.players[0].reserve.find((card) => card.id === DEMON);
  assert.ok(held, "rút được ác ma");
  assert.equal(held.pactSigned, undefined);
  assert.equal(held.pactCut, 1);
});

test("ra sân rồi không phải ký lại: 3 lượt chung không hỏi, không mất máu và mana", () => {
  const s = board({ reserve: [], myField: [mon("d1", DEMON, 0, { pactCut: 1, pactSigned: true })] });
  let n = s;
  for (let i = 0; i < 3; i += 1) {
    n = round(n);
    assert.equal(n.upkeep ?? null, null);
  }
  assert.equal(n.players[0].field[0]?.cardId, DEMON);
  assert.equal(n.players[0].hp, s.players[0].hp);
});

test("Sấm địa ngục: mục tiêu khô chỉ 5 phép", () => {
  const s = board({ reserve: [], myField: [mon("d1", DEMON, 0)], foeField: [mon("f1", ONE, 0, { hp: 20, maxHp: 20, mdef: 0, def: 0 })] });
  const n = D.useSkill({ ...s, opening: false }, "d1", "f1", 0);
  const f = n.players[1].field[0];
  assert.equal(20 - f.hp, 5);
});

test("Sấm địa ngục: mục tiêu ẩm 5 phép + 2 chuẩn, kẻ ẩm khác chỉ 2 chuẩn, kẻ khô không dính", () => {
  const s = board({
    reserve: [],
    myField: [mon("d1", DEMON, 0)],
    foeField: [mon("f1", ONE, 0, { hp: 20, maxHp: 20, mdef: 1, def: 5, wet: 2 }), mon("f2", ONE, 1, { hp: 20, maxHp: 20, mdef: 3, def: 5, wet: 2 }), mon("f3", ONE, 2, { hp: 20, maxHp: 20, mdef: 0, def: 0 })],
  });
  const n = D.useSkill({ ...s, opening: false }, "d1", "f1", 0);
  const hp = (uid) => n.players[1].field.find((x) => x?.uid === uid)?.hp;
  assert.equal(20 - hp("f1"), 4 + 2, "5 phép − 1 thủ phép + 2 chuẩn");
  assert.equal(20 - hp("f2"), 2, "lan chỉ 2 chuẩn, không trừ thủ");
  assert.equal(hp("f3"), 20);
});

await server.close();
if (failed) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("Tất cả đạt");
