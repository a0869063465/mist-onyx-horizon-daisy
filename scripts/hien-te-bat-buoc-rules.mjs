// Lá bắt buộc hiến tế (chủ game 26/12): Triệu hồi ác ma (phải ký khế ước, hiến ít nhất 1, tối đa 2) và Rồng trắng mắt xanh
// (hiến ít nhất 1, tối đa 3; Tế lễ: 1 cần 7 sao, 2 cần 6 sao, 3 cần 5 sao). Đếm theo điểm sao như mọi hiến tế lúc triệu hồi (22/12).
// Chạy từ thư mục repo: node scripts/hien-te-bat-buoc-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const G = await server.ssrLoadModule("/src/lib/glow.ts");
const K = await server.ssrLoadModule("/src/lib/keywords.ts");
const S = await server.ssrLoadModule("/src/lib/skill-book.ts");
const E = await server.ssrLoadModule("/src/lib/card-edits.ts");

const { DEMON, WHITE_DRAGON: DRAGON } = D;
const A = "khong-lo-mot-mat";
const TOKEN = "te-le-cua-ac-quy";
const byStars = (n) => C.MONSTERS.find((c) => c.stars === n && !D.mustOffer(c.id) && !c.still && c.id !== "hiep-si-ho-ve" && c.id !== "te-giac-be-con")?.id ?? (n === 7 ? DRAGON : null);
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, blocksLeft: 1, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, stance: "attack", stanceUsed: false, ...extra };
};
const pile = (id, extra = {}) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp, ...extra });
const signed = pile(DEMON, { pactCut: 1, pactSigned: true });
const fed = (stars) => stars.map((n, slot) => mon(`s${slot}`, n === 0 ? TOKEN : byStars(n), slot, { atk: 1, def: 0, mdef: 0, hp: 2, maxHp: 2 }));
function board({ mine = [], theirs = [], reserve = [], stars = 7, orb = 5, hp = 20, turn = 0, spellDeck = ["bay-thu"], hand = [] } = {}) {
  const s = D.createDuel({ monsters: [A, A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const row = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, hand: i === turn ? hand : [], tolls: i === turn ? hand.map(() => false) : [], reserve: i === turn ? reserve : [], field: row(i === turn ? mine : theirs), orb, flask: 0, stars, starGems: 0, hp: i === turn ? hp : 20, summons: 0, draws: 1, env: undefined, sea: false, spent: [], monsterDeck: [], spellDeck: i === turn ? spellDeck : [], spellTax: i === turn ? spellDeck.map(() => false) : [], order: undefined, shown: undefined }));
  return { ...s, players, turn, round: turn, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const uids = (n) => Array.from({ length: n }, (_, i) => `s${i}`);
const on = (s, id, side = 0) => s.players[side].field.find((m) => m?.cardId === id && !m.uid.startsWith("s")) ?? null;
/** Hiến hết `fed`, đáp vào ô trống đầu tiên của hàng `back` hay hàng trước. */
const vow = (held, stars, playerStars, slot = 5, extra = {}) => D.summonVow(board({ mine: fed(stars), reserve: [held], stars: playerStars, ...extra }), 0, slot, uids(stars.length));

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Chỉ số và dữ liệu keyword Hiến tế", () => {
  const pick = (id) => { const c = C.monsterCard(id); return [c.stars, c.gems, c.atk, c.def, c.mdef, c.hp]; };
  assert.deepEqual(pick(DRAGON), [7, 1, 8, 4, 4, 8]);
  assert.deepEqual(pick(DEMON), [5, 1, 6, 0, 1, 4]);
  assert.deepEqual([DEMON, DRAGON, A, D.RA].map(K.offerMin), [1, 1, 0, 0]);
  for (const id of [DEMON, DRAGON]) {
    assert.ok(K.shownKeywordsOf(id).includes("hien-te-thuong"));
    assert.equal(K.keywordText("hien-te-thuong", id), "Ta cần hiến tế ít nhất 1 quái thú để ra sân.");
    assert.deepEqual(E.monsterAsks?.(id) ?? [], []);
  }
  for (const card of C.MONSTERS) assert.equal(K.keywordsOf(card.id).includes("hien-te-thuong"), K.offerMin(card.id) > 0, card.id);
});

test("Chữ lá tách đúng skill, giá skill không đọc nhầm 'Sao 5 mana 1'", () => {
  const demon = S.skillsOf(DEMON, C.monsterCard(DEMON).skill);
  assert.deepEqual(demon.map((row) => row.name), ["Khế ước ác ma", "Sấm địa ngục"]);
  assert.match(demon[0].text, /6 máu của người chơi/);
  assert.doesNotMatch(demon[0].text, /2 lượt|tự động biến mất/);
  assert.equal(S.skillCost(demon[0].text), "");
  const dragon = S.skillsOf(DRAGON, C.monsterCard(DRAGON).skill);
  assert.deepEqual(dragon.map((row) => row.name), ["Tế lễ", "Cầu sấm ánh sáng"]);
  assert.match(dragon[0].text, /giảm thêm 1 sao/);
  assert.equal(S.skillCost(dragon[1].text), "1");
});

test("Không triệu hồi thường, không Ẩn, kể cả 7 sao và còn ô trống", () => {
  for (const held of [signed, pile(DEMON), pile(DRAGON)]) {
    const s = board({ reserve: [held] });
    for (const next of [D.summon(s, 0, 0), D.summonHidden(s, 0, 0), D.summonVow(s, 0, 0, [])]) assert.equal(next.players[0].reserve.length, 1);
    assert.equal(G.summonGlow(s, 0, 0), false, "không có quái hiến thì không sáng");
  }
  assert.match(D.summon(board({ reserve: [pile(DRAGON)] }), 0, 0).live, /cần hiến tế ít nhất 1 quái thú/);
  assert.match(D.summon(board({ reserve: [pile(DEMON)] }), 0, 0).live, /cần ký khế ước/);
});

test("Ác ma: đủ 5 sao mà chưa ký thì vẫn không ra sân", () => {
  for (const stars of [5, 7]) {
    const n = vow(pile(DEMON), [1], stars);
    assert.equal(on(n, DEMON), null);
    assert.match(n.live, /cần ký khế ước/);
    assert.equal(n.players[0].field.filter(Boolean).length, 1, "vật tế còn nguyên");
  }
  // Giảm sao nhờ lá khác (Ma thuật đa chiều) không thay được khế ước.
  assert.equal(on(vow(pile(DEMON, { pactCut: 1 }), [1], 7), DEMON), null);
});

test("Ác ma: ký rồi cần 4 sao, 1 mana, hiến 1 hoặc 2 quái, không quá 2", () => {
  const one = vow(signed, [1], 4);
  assert.ok(on(one, DEMON), one.live);
  assert.equal(one.players[0].orb, 4);
  assert.equal(one.players[0].field.filter(Boolean).length, 1, "vật tế đã rời sân");
  assert.ok(on(vow(signed, [1, 1], 4), DEMON), "2 quái 1 sao");
  assert.ok(on(vow(signed, [4], 4), DEMON), "1 quái 4 sao");
  assert.match(vow(signed, [1], 3).live, /Cần 4 sao/);
  for (const stars of [[1, 1, 1], [4, 1], [7]]) assert.match(vow(signed, stars, 7).live, /quá số quy định/, String(stars));
});

test("Ký khế ước rồi triệu hồi trong cùng ván: 6 máu, giảm 1 sao, 1 lá phép", () => {
  const s = board({ mine: fed([1]), reserve: [pile(DEMON)], stars: 4, orb: 1 });
  assert.equal(G.pactGlow(s, 0, 0), true);
  assert.equal(G.summonGlow(s, 0, 0), false);
  let n = D.signPact(s, 0, "bay-thu");
  assert.deepEqual([n.players[0].hp, n.players[0].orb, n.players[0].hand], [14, 1, ["bay-thu"]]);
  n = { ...n, turn: 0 };
  assert.equal(G.summonGlow(n, 0, 0), true);
  assert.ok(on(D.summonVow(n, 0, 5, ["s0"]), DEMON));
});

test("Rồng trắng (Tế lễ): hiến 1 cần 7 sao, 2 cần 6, 3 cần 5; không quá 3", () => {
  for (const [count, need] of [[1, 7], [2, 6], [3, 5]]) {
    const feeds = Array(count).fill(1);
    const ok = vow(pile(DRAGON), feeds, need);
    assert.ok(on(ok, DRAGON), `${count} quái, ${need} sao: ${ok.live}`);
    assert.equal(ok.players[0].orb, 4, "1 mana");
    const short = vow(pile(DRAGON), feeds, need - 1);
    assert.equal(on(short, DRAGON), null);
    assert.match(short.live, new RegExp(`Cần ${need} sao`));
  }
  assert.match(vow(pile(DRAGON), [1, 1, 1, 1], 7).live, /quá số quy định/);
});

test("Tế lễ đếm theo điểm sao như mọi hiến tế: 1 quái 4 sao như 2, 1 quái 7 sao như 3, 1 quái 3 sao (1,5) làm tròn 2", () => {
  assert.ok(on(vow(pile(DRAGON), [4], 6), DRAGON));
  assert.equal(on(vow(pile(DRAGON), [4], 5), DRAGON), null);
  assert.ok(vow(pile(DRAGON), [7], 5).players[0].summons === 1);
  assert.ok(on(vow(pile(DRAGON), [3], 6), DRAGON));
  assert.ok(on(vow(pile(DRAGON), [4, 1], 5), DRAGON));
});

test("Vẫn cộng chỉ số thưởng như hiến tế quái thường, mức tối đa theo sao gốc", () => {
  for (const [held, id, stars, ps, level] of [[signed, DEMON, [1], 4, 1], [signed, DEMON, [1, 1], 4, 2], [pile(DRAGON), DRAGON, [1], 7, 1], [pile(DRAGON), DRAGON, [1, 1], 6, 2], [pile(DRAGON), DRAGON, [1, 1, 1], 5, 3]]) {
    for (const slot of [5, 2]) {
      const feeds = fed(stars);
      const s = board({ mine: feeds, reserve: [held], stars: ps });
      const land = slot === 2 && feeds[2] ? 2 : slot;
      const m = on(D.summonVow(s, 0, land, uids(stars.length)), id);
      const base = C.monsterCard(id);
      const gift = D.vowReward(level, land >= 3);
      assert.deepEqual([m.atk, m.def, m.mdef, m.hp, m.skillUp ?? 0], [base.atk + gift.atk, base.def + gift.guard, base.mdef + gift.guard, base.hp + gift.hp, gift.skill], `${id} ${stars} ô ${land}`);
    }
  }
  assert.deepEqual([D.vowCap(DEMON), D.vowCap(DRAGON)], [2, 3]);
});

test("Glow và nút Hiến tế: Rồng trắng 5 sao chỉ sáng khi đủ 3 điểm", () => {
  const glow = (stars, ps) => G.summonGlow(board({ mine: fed(stars), reserve: [pile(DRAGON)], stars: ps }), 0, 0);
  assert.deepEqual([glow([1, 1], 5), glow([1, 1, 1], 5), glow([1], 6), glow([1, 1], 6), glow([1], 7), glow([0], 7)], [false, true, false, true, true, false]);
  const s = board({ mine: fed([1, 1, 1, 1]), reserve: [pile(DRAGON)], stars: 5 });
  assert.equal(D.offerWays(s, 0, s.players[0].reserve[0]).length, 4 + 6 + 4, "mọi tập 1 đến 3 con");
  assert.equal(D.leastStars(s, 0, s.players[0].reserve[0]), 5);
  assert.equal(D.offerBar(s, 0, s.players[0].reserve[0]), null);
  const few = board({ mine: fed([1]), reserve: [pile(DRAGON)], stars: 5 });
  assert.match(D.offerBar(few, 0, few.players[0].reserve[0]), /Cần 7 sao/);
  // Sân đầy: vật tế nhường ô.
  const full = board({ mine: fed([1, 1, 1, 1, 1, 1]), reserve: [pile(DRAGON)], stars: 5 });
  assert.equal(G.summonGlow(full, 0, 0), true);
  assert.ok(on(D.summonVow(full, 0, 0, ["s0", "s1", "s2"]), DRAGON));
});

test("Token không hiến được, thiếu mana không ra sân, mỗi vòng 1 lần triệu hồi", () => {
  assert.match(vow(pile(DRAGON), [0], 7).live, /Quái token/);
  assert.equal(on(vow(pile(DRAGON), [1], 7, 5, { orb: 0 }), DRAGON), null);
  const s = board({ mine: fed([1]), reserve: [pile(DRAGON)] });
  assert.equal(on(D.summonVow({ ...s, players: s.players.map((p) => ({ ...p, summons: 1 })) }, 0, 5, ["s0"]), DRAGON), null);
});

test("Hoán đổi và Phủ sương mù không đưa lá bắt buộc hiến tế ra sân (như lá thần)", () => {
  const p = board({ reserve: [signed] }).players[0];
  for (const id of [DEMON, DRAGON, D.RA, D.OBELISK]) assert.equal(D.canBring(p, id === DEMON ? signed : pile(id)), false, id);
  assert.equal(D.canBring(p, pile(A)), true);
});

test("Ra sân rồi: ác ma không có câu hỏi duy trì; về tay giữ dấu đã ký, vẫn phải hiến tế lại", () => {
  const done = vow(signed, [1], 4);
  assert.equal(on(done, DEMON).pactSigned, true);
  assert.equal(done.upkeep ?? null, null);
  const back = board({ mine: fed([1]), reserve: [{ ...pile(DEMON), pactCut: 1, pactSigned: true, saved: on(done, DEMON) }], stars: 4 });
  assert.equal(on(D.summon(back, 0, 5), DEMON), null);
  assert.ok(on(D.summonVow(back, 0, 5, ["s0"]), DEMON));
  assert.equal(D.pactReady(back, 0, 0), false);
});

test("Máy: biết ký khế ước, hiến 1 quái cho ác ma, hiến đủ 3 cho Rồng trắng lúc 5 sao", () => {
  const acts = (opt) => B.mainMoves(board({ turn: 1, ...opt }));
  assert.ok(acts({ mine: fed([1]), reserve: [pile(DEMON)], stars: 4 }).some((m) => m.act[0] === "pact" && m.s.players[1].hp === 14));
  assert.ok(acts({ mine: fed([1]), reserve: [signed], stars: 4 }).some((m) => m.act[0] === "vow" && on(m.s, DEMON, 1)));
  const dragon = acts({ mine: fed([1, 1, 1]), reserve: [pile(DRAGON)], stars: 5 }).filter((m) => m.act[0] === "vow");
  assert.ok(dragon.length && dragon.every((m) => m.act[3].split(",").length === 3 && on(m.s, DRAGON, 1)));
  assert.equal(acts({ mine: fed([1, 1]), reserve: [pile(DRAGON)], stars: 5 }).filter((m) => m.act[0] === "vow").length, 0);
});

console.log(failed ? `hien-te-bat-buoc-rules: ${failed} bài hỏng` : "hien-te-bat-buoc-rules: đạt hết");
await server.close();
process.exit(failed ? 1 : 0);
