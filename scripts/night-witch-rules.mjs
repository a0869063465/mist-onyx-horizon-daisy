// Luật Nữ Phù Thuỷ Bóng Đêm (chủ game 14/12): Hắc thuật sư tập sự (1 mana, chọn 1 trong 3 lá phép hắc thuật, không tính hành
// động), Ấn chú hắc thuật (đếm mọi skill đồng minh, đủ 3 thì khắc ấn), Quả cầu bóng đêm (0 mana, 3 sát thương phép, chủ quái chịu
// 50% sát thương thật), Học trò (bắt chước Phù Thuỷ Áo Đen). Chạy từ thư mục repo: node scripts/night-witch-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { bamOk } from "./bam-ok.mjs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = bamOk(await server.ssrLoadModule("/src/lib/duel.ts"));
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const WITCH = "nu-phu-thuy-bong-dem";
const MAGE = "nha-ao-thuat-bong-toi";
const HEX = "hac-thuat-cong-kich";
const A = "khong-lo-mot-mat";
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
function board({ myField = [], foeField = [], turn = 0, hand = [], round = turn } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({
    ...p,
    hand: i === 0 ? [...hand] : [],
    tolls: i === 0 ? hand.map(() => false) : [],
    reserve: [],
    spellDeck: [],
    spellTax: [],
    order: undefined,
    field: field(i === 0 ? myField : foeField),
    orb: 3,
    flask: 0,
    stars: 4,
    hp: 30,
    spent: [],
    env: undefined,
    sea: false,
    mageHand: i === 0 && hand.includes(HEX) ? { ids: [HEX], left: 2 } : undefined,
  }));
  return { ...s, players, turn, round, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
function settle(s) {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
}
const foe = (uid, slot, hp, extra = {}) => mon(uid, A, slot, { mdef: 0, def: 0, hp, maxHp: hp, ...extra });

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.stack.split("\n").slice(0, 3).join("\n  ")); }
}

test("Catalog: 4 sao, 0 mana, 1/0/2/5, đủ 4 skill", () => {
  const c = C.monsterCard(WITCH);
  assert.ok(c);
  assert.deepEqual([c.stars, c.gems, c.atk, c.def, c.mdef, c.hp], [4, 0, 1, 0, 2, 5]);
  for (const name of ["Hắc thuật sư tập sự", "Ấn chú hắc thuật", "Quả cầu bóng đêm", "Học trò"]) assert.ok(c.skill.includes(`__**${name}**__`), name);
  assert.equal(D.skillManaCost(WITCH), 0);
  assert.equal(D.nightTutorCost(), 1);
});

test("Quả cầu bóng đêm: 0 mana, 3 sát thương phép trừ thủ phép, chủ quái chịu 50% (làm tròn), phù thuỷ xám", () => {
  let s = board({ myField: [mon("w", WITCH, 0)], foeField: [foe("f0", 0, 20, { mdef: 1 })] });
  s = settle(D.declareSkill(s, "w", "f0", 0));
  assert.equal(find(s, "f0").hp, 18);
  assert.equal(s.players[1].hp, 29);
  assert.equal(s.players[0].orb, 3);
  assert.ok(find(s, "w").dim || find(s, "w").used);
});

test("Quả cầu bóng đêm lên người chơi: chịu đủ 3", () => {
  let s = board({ myField: [mon("w", WITCH, 0)], foeField: [] });
  s = settle(D.declareSkill(s, "w", null, 0));
  assert.equal(s.players[1].hp, 27);
});

test("Quả cầu bóng đêm là phép hắc thuật: quái có ấn chịu 160% (5), ấn mất, chủ chịu 3", () => {
  let s = board({ myField: [mon("w", WITCH, 0)], foeField: [foe("f0", 0, 20, { rune: true })] });
  s = settle(D.declareSkill(s, "w", "f0", 0));
  assert.equal(find(s, "f0").hp, 15);
  assert.ok(!find(s, "f0").rune);
  assert.equal(s.players[1].hp, 27);
});

test("Hắc thuật sư tập sự: trả 1 mana, không xám, mời 3 lá khác nhau, chọn lên tay, mỗi lượt 1 lần", () => {
  let s = board({ myField: [mon("w", WITCH, 0)], foeField: [foe("f0", 0, 20)] });
  s = D.startNightTutor(s, "w");
  assert.equal(s.players[0].orb, 2);
  assert.ok(s.tutorAsk);
  assert.equal(s.tutorAsk.picks.length, 3);
  assert.equal(new Set(s.tutorAsk.picks).size, 3);
  // Chủ game 16/12: Nữ Phù Thuỷ Bóng Đêm thuộc nhóm phù thuỷ áo đen nên Ngàn lưỡi dao, Hắc thuật công kích được mời khi có cô.
  assert.ok(!find(s, "w").dim && !find(s, "w").used);
  const pick = s.tutorAsk.picks[1];
  s = D.answerNightTutor(s, pick);
  assert.equal(s.tutorAsk, null);
  assert.deepEqual(s.players[0].hand, [pick]);
  assert.equal(s.turn, 0, "không nhường lượt");
  const again = D.startNightTutor(s, "w");
  assert.equal(again.tutorAsk ?? null, null);
  assert.equal(again.players[0].orb, 2);
});

test("Hắc thuật sư tập sự: không đủ mana thì không dùng được; hết giờ chọn ngẫu nhiên", () => {
  let s = board({ myField: [mon("w", WITCH, 0)] });
  s = { ...s, players: [{ ...s.players[0], orb: 0, flask: 0 }, s.players[1]] };
  assert.equal(D.nightTutorReady(s, "w"), false);
  s = { ...s, players: [{ ...s.players[0], orb: 1 }, s.players[1]] };
  s = D.answerNightTutor(D.startNightTutor(s, "w"), null);
  assert.equal(s.players[0].hand.length, 1);
});

test("Ấn chú hắc thuật: skill thứ 3 của đồng minh khắc ấn lên kẻ địch mạnh nhất, đếm về 0", () => {
  let s = board({ myField: [mon("w", WITCH, 0, { tally: 2 })], foeField: [foe("f0", 0, 30), foe("f1", 1, 10)] });
  s = settle(D.declareSkill(s, "w", "f1", 0));
  assert.equal(find(s, "w").tally, 0);
  assert.ok(find(s, "f0").rune, "quái mạnh nhất có ấn");
});

test("Ấn chú hắc thuật: Hắc thuật sư tập sự cũng tính là kích hoạt skill", () => {
  let s = board({ myField: [mon("w", WITCH, 0, { tally: 1 })], foeField: [foe("f0", 0, 30)] });
  s = D.startNightTutor(s, "w");
  assert.equal(find(s, "w").tally, 2);
});

test("Ấn chú hắc thuật: Trả đòn của đồng minh được đếm", () => {
  let s = board({ myField: [mon("w", WITCH, 0, { tally: 2 }), mon("a", A, 1)], foeField: [foe("f0", 0, 30, { atk: 1 })], turn: 0 });
  s = { ...s, counterAsk: { uid: "a", from: "f0" } };
  s = D.pickCounter(s, "phys");
  assert.equal(find(s, "w").tally, 0);
  assert.ok(find(s, "f0").rune);
});

test("Học trò: Hắc thuật công kích khắc ấn + nội tại Hắc pháp sư thì cô khắc theo; Quả cầu lên quái có ấn thì cô bắn quái có ấn còn lại mạnh nhất", () => {
  let s = board({
    myField: [mon("m", MAGE, 0), mon("w", WITCH, 1)],
    foeField: [foe("f0", 0, 30), foe("f1", 1, 25), foe("f2", 2, 20), foe("f3", 3, 15)],
    hand: [HEX],
  });
  s = D.castSpell(s, 0, "f0", false, "m");
  // Lá khắc f0, Học trò khắc f1; nội tại Hắc pháp sư khắc f2, Học trò khắc f3.
  for (const uid of ["f0", "f1", "f2", "f3"]) assert.ok(find(s, uid).rune, `${uid} có ấn`);
  s = settle(s);
  assert.equal(find(s, "f0").hp, 30 - 8, "Quả cầu bóng tối 5 × 160% = 8");
  assert.ok(!find(s, "f1").rune, "Học trò bắn f1 (quái có ấn còn lại mạnh nhất)");
  assert.equal(find(s, "f1").hp, 20, "3 × 160% = 5");
  assert.equal(s.nightEcho?.shots?.[0]?.aim, "f1");
  assert.ok(!find(s, "w").dim && !find(s, "w").used, "Học trò không xám");
});

test("Học trò: ông bắn quái không có ấn thì cô bắn y như vậy; ông bắn người chơi thì cô bắn người chơi", () => {
  let s = board({ myField: [mon("m", MAGE, 0), mon("w", WITCH, 1)], foeField: [foe("f0", 0, 30), foe("f1", 1, 25)] });
  s = settle(D.declareSkill(s, "m", "f1", 0));
  assert.equal(s.nightEcho?.shots?.[0]?.aim, "f1");
  assert.equal(find(s, "f1").hp, 25 - 5 - 3);
  let t = board({ myField: [mon("m", MAGE, 0), mon("w", WITCH, 1)], foeField: [foe("f0", 0, 30)] });
  const hp = t.players[1].hp;
  t = settle(D.declareSkill(t, "m", null, 0));
  assert.equal(t.nightEcho?.shots?.[0]?.aim, null);
  assert.equal(t.players[1].hp, hp - 5 - 3);
});

test("Học trò: ông bắn quái có ấn mà không còn quái có ấn khác thì cô bắn người chơi", () => {
  let s = board({ myField: [mon("m", MAGE, 0), mon("w", WITCH, 1)], foeField: [foe("f0", 0, 30, { rune: true }), foe("f1", 1, 25)] });
  s = settle(D.declareSkill(s, "m", "f0", 0));
  assert.equal(s.nightEcho?.shots?.[0]?.aim, null);
  assert.equal(find(s, "f1").hp, 25);
});

test("Học trò: bị choáng thì không bắt chước", () => {
  let s = board({ myField: [mon("m", MAGE, 0), mon("w", WITCH, 1, { stun: 1 })], foeField: [foe("f0", 0, 30)] });
  s = settle(D.declareSkill(s, "m", "f0", 0));
  assert.equal(s.nightEcho ?? null, null);
});

test("Phù Thuỷ Áo Đen (chủ game 15/12): Quả cầu bóng tối, chủ quái chịu đúng sát thương quái gánh sau thủ phép", () => {
  let s = board({ myField: [mon("m", MAGE, 0)], foeField: [foe("f0", 0, 20, { mdef: 2 })] });
  const hp = s.players[1].hp;
  s = settle(D.declareSkill(s, "m", "f0", 0));
  assert.equal(find(s, "f0").hp, 17);
  assert.equal(s.players[1].hp, hp - 3);
});

await server.close();
if (failed) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("Tất cả đạt");
