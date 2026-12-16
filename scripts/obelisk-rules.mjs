// Cự thần binh Obelisk (chủ game 15/12): quái 8 sao 0 mana 6/2/2/6. Cần đúng 4 quái hiến tế để triệu hồi. Ảo thần: miễn
// nhiễm phép sát thương và mọi phép/skill tiêu diệt, cuối lượt chung mất hết bất lợi, tấn công tắt bị động mục tiêu.
// Xuyên chặn. Cú đấm hủy diệt của thần (hiến 1 quái + 1 mana): đòn đánh tay kế sát thương chuẩn 200% công. Nguồn năng
// lượng linh hồn tối đa (hiến 2 quái): đòn đánh tay kế lan toàn bộ quái địch. Mỗi lần nạp 1 chiêu.
// Chạy từ thư mục repo: node scripts/obelisk-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const OB = "cu-than-binh-obelisk";
const A = "khong-lo-mot-mat";
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const big = (uid, slot, extra) => mon(uid, A, slot, { hp: 10, maxHp: 10, def: 0, mdef: 0, atk: 1, ...extra });
const ob = (uid = "ob", extra) => mon(uid, OB, 0, extra);
function board({ myField = [], foeField = [], hand = [], foeHand = [], reserve = [], orb = 5, stars = 8, turn = 0, foeHp = 20 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, hand: i === 0 ? hand : foeHand, tolls: [], reserve: i === 0 ? reserve : [], spent: [], field: field(i === 0 ? myField : foeField), orb, flask: 0, stars, summons: 0, hp: i === 0 ? 20 : foeHp, env: undefined, sea: false }));
  return { ...s, players, turn, round: turn, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
function settle(s) {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
}
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}
const four = () => [big("a0", 0), big("a1", 1), big("a2", 2), big("a3", 3)];

test("Lá trong catalog: 8 sao 0 mana 6/2/2/6", () => {
  const c = C.monsterCard(OB);
  assert.deepEqual([c.stars, c.gems, c.atk, c.def, c.mdef, c.hp], [8, 0, 6, 2, 2, 6]);
  assert.equal(D.vowCap(OB), 4);
});

test("Không triệu hồi thường được, hiến 3 quái cũng không, hiến đúng 4 thì ra và không có thưởng", () => {
  let s = board({ myField: four(), reserve: [{ id: OB, hp: 6, maxHp: 6 }] });
  assert.match(D.summon(s, 0, 4).live, /hiến tế đúng 4/);
  assert.match(D.summonVow(s, 0, 0, ["a0", "a1", "a2"]).live, /hiến tế đúng 4/);
  s = D.summonVow(s, 0, 0, ["a0", "a1", "a2", "a3"]);
  const god = s.players[0].field.find((m) => m?.cardId === OB);
  assert.ok(god, "Obelisk lên sân");
  assert.deepEqual([god.atk, god.def, god.hp], [6, 2, 6], "không cộng thưởng hiến tế");
  assert.equal(s.players[0].field.filter(Boolean).length, 1);
});

test("Cú đấm: hiến 1 quái + 1 mana, không tính hành động; đòn kế sát thương chuẩn 200% công", () => {
  let s = board({ myField: [ob(), big("a1", 1)], foeField: [big("f0", 0, { def: 5, hp: 20, maxHp: 20 })] });
  assert.ok(D.godSkillReady(s, "ob", D.GOD_PUNCH_SKILL));
  s = D.useSkill(s, "ob", null, D.GOD_PUNCH_SKILL, false, "a1");
  assert.equal(find(s, "a1"), null, "quái hiến rời sân");
  assert.equal(s.players[0].orb, 4, "trả 1 mana");
  assert.equal(find(s, "ob").godPunch, true);
  assert.ok(!find(s, "ob").used, "không tính hành động");
  assert.ok(!D.godSkillReady(s, "ob", D.GOD_WAVE_SKILL), "đã nạp 1 chiêu thì không nạp chiêu kia");
  s = { ...s, turn: 0, round: 0 };
  s = settle(D.attackMonster(s, "ob", "f0"));
  assert.equal(find(s, "f0").hp, 8, "12 sát thương chuẩn, bỏ qua thủ 5");
  assert.ok(!find(s, "ob").godPunch, "đòn xong thì hết chiêu");
});

test("Cú đấm đánh thẳng vào người chơi: 200% công", () => {
  let s = board({ myField: [ob("ob", { godPunch: true })] });
  s = settle(D.attackFace(s, "ob"));
  assert.equal(s.players[1].hp, 8);
});

test("Nguồn năng lượng: hiến 2 quái, đòn kế lan toàn bộ quái địch, dư vào người chơi, không đánh người khi còn quái", () => {
  let s = board({ myField: [ob(), big("a1", 1), big("a2", 2)], foeField: [big("f0", 0, { def: 1 }), big("f1", 1, { hp: 2, maxHp: 2 }), big("f2", 3, { def: 2 })] });
  s = D.useSkill(s, "ob", null, D.GOD_WAVE_SKILL, false, "a1,a2");
  assert.equal(find(s, "ob").godWave, true);
  assert.equal(s.players[0].orb, 5, "không tốn mana");
  s = { ...s, turn: 0, round: 0 };
  assert.match(D.attackFace(s, "ob").live, /chỉ đánh lan quái thú địch/);
  s = settle(D.attackMonster(s, "ob", "f0"));
  assert.equal(find(s, "f0").hp, 5, "6 - 1 thủ");
  assert.equal(find(s, "f1"), null, "quái 2 máu bị hạ");
  assert.equal(find(s, "f2").hp, 6, "6 - 2 thủ");
  assert.equal(s.players[1].hp, 16, "Xuyên chặn: dư 4 vào người chơi");
  assert.ok(!find(s, "ob").godWave);
  assert.equal(find(s, "ob").hp, 6, "không bị đánh trả");
});

test("Xuyên chặn khi đánh thường hạ quái", () => {
  let s = board({ myField: [ob()], foeField: [big("f0", 0, { hp: 2, maxHp: 2 })] });
  s = settle(D.attackMonster(s, "ob", "f0"));
  assert.equal(s.players[1].hp, 16);
});

test("Miễn nhiễm Huỷ diệt: không chọn được Obelisk", () => {
  let s = board({ turn: 1, myField: [ob()], foeHand: ["huy-diet"] });
  s = { ...s, round: 1 };
  const out = D.castSpell(s, 0, "ob");
  assert.ok(find(out, "ob"), "Obelisk còn");
  assert.equal(find(out, "ob").hp, 6);
});

test("Miễn nhiễm Sấm sét tận thế (phép sát thương lan)", () => {
  let s = board({ turn: 1, myField: [ob(), big("a1", 1)], foeHand: ["sam-set-tan-the"] });
  s = { ...s, round: 1 };
  s = settle(D.castSpell(s, 0, null));
  assert.equal(find(s, "ob").hp, 6, "Obelisk nguyên máu");
});

test("Mùi máu và Linh thể không chọn được Obelisk", () => {
  const s = board({ turn: 1, myField: [ob(), big("a1", 1)], foeField: [big("f0", 0)] });
  assert.ok(!D.scentPicks(s, 1).includes("ob"));
  assert.ok(!D.spiritFoes(s, 1).includes("ob"));
});

test("Cuối lượt chung mất hết bất lợi", () => {
  let s = board({ orb: 0, myField: [ob("ob", { stun: 2, chain: 3, gag: 3, disarm: { keep: {}, cut: 0 } })], foeField: [big("f0", 0)] });
  s = D.endTurn(s);
  assert.equal(find(s, "ob").stun, 2, "giữa lượt chung chưa dọn");
  s = D.endTurn(s);
  const god = find(s, "ob");
  assert.equal(god.stun, 0);
  assert.equal(god.gag, 0);
  assert.equal(god.chain, 0);
  assert.ok(!god.disarm, "hết Giải giới");
});

await server.close();
if (failed) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("obelisk-rules: tất cả đạt");
