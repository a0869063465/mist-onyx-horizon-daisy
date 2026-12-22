// Thân rồng bầu trời Osiris + bảng hiến tế mới (chủ game 15/12).
// Bảng hiến (22/12): 3 sao 1, 4–5 sao 2, 6–7 sao 3, 8 sao 4 (tối đa); lá Ảo thần bắt buộc hiến đủ, không triệu hồi thường.
// Thưởng theo hàng, cộng dồn theo mức, hiến 4 nhân đôi. Osiris: công = máu = X = 2 × (số lá trên tay + 1), đổi liên tục.
// Chạy từ thư mục repo: node scripts/osiris-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D0 = await server.ssrLoadModule("/src/lib/duel.ts");
const D = { ...D0, endTurn: (s) => { let n = D0.endTurn(s); for (let i = 0; i < 4 && n.gemEnd && n.gemCap === n.turn; i += 1) n = D0.endTurn(D0.answerGemCap(n, false)); return n; } };
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const OSI = "than-rong-bau-troi-osiris";
const A = "khong-lo-mot-mat";
const TWIN = "ma-phap-nhan-doi";
const DOOM = "huy-diet";
const STORM = "sam-set-tan-the";
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const tough = (uid, slot, extra = {}) => mon(uid, A, slot, { atk: 0, def: 0, mdef: 0, hp: 20, maxHp: 20, ...extra });
const osi = (uid, slot, x, extra = {}) => mon(uid, OSI, slot, { atk: x, hp: x, maxHp: x, osiX: x, ...extra });
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
function board({ myField = [], foeField = [], hand = [], foeHand = [], reserve = [], foeReserve = [], turn = 0, stars = 7 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({
    ...p,
    hand: i === 0 ? [...hand] : [...foeHand],
    tolls: (i === 0 ? hand : foeHand).map(() => false),
    reserve: (i === 0 ? reserve : foeReserve).map(pile),
    monsterDeck: Array.from({ length: 6 }, () => pile(A)),
    spellDeck: [],
    spellTax: [],
    order: undefined,
    field: field(i === 0 ? myField : foeField),
    orb: 3,
    flask: 0,
    stars,
    starGems: 0,
    hp: 30,
    spent: [],
    summons: 0,
    env: undefined,
    sea: false,
  }));
  return { ...s, players, turn, round: turn, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
function settle(s) {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
}
function endRound(s) {
  const clock = s.clock ?? 1;
  for (let i = 0; i < 4 && (s.clock ?? 1) === clock; i += 1) s = settle(D.endTurn({ ...s, gemCap: null, gemWarn: null }));
  assert.notEqual(s.clock ?? 1, clock, `hết lượt chung: ${s.live}`);
  return s;
}
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}
const byStars = (n) => C.MONSTERS.find((c) => c.stars === n && !D0.godCard(c.id))?.id;

test("Bảng hiến tối đa (22/12): 1–2 sao 0, 3 sao 1, 4–5 sao 2, 6–7 sao 3, 8 sao 4", () => {
  const want = { 1: 0, 2: 0, 3: 1, 4: 2, 5: 2, 6: 3, 7: 3 };
  for (const [n, cap] of Object.entries(want)) {
    const id = byStars(Number(n));
    if (id) assert.equal(D0.vowCap(id), cap, `${n} sao (${id})`);
  }
  assert.equal(D0.vowCap(OSI), 4);
  assert.equal(D0.vowNeed(OSI), 4);
  assert.equal(D0.vowNeed(byStars(5)), 0, "quái thường không bắt buộc");
});

test("Thưởng theo hàng, cộng dồn theo mức, hiến 4 nhân đôi", () => {
  assert.deepEqual(D0.vowReward(1, false), { hp: 2, atk: 0, skill: 0, guard: 0, mend: 0, pierce: false });
  assert.deepEqual(D0.vowReward(3, false), { hp: 2, atk: 1, skill: 1, guard: 1, mend: 1, pierce: false });
  assert.deepEqual(D0.vowReward(1, true), { hp: 0, atk: 1, skill: 1, guard: 0, mend: 0, pierce: false });
  assert.deepEqual(D0.vowReward(3, true), { hp: 2, atk: 2, skill: 2, guard: 0, mend: 0, pierce: true });
  assert.deepEqual(D0.vowReward(4, false), { hp: 4, atk: 2, skill: 2, guard: 2, mend: 2, pierce: false });
  assert.deepEqual(D0.vowReward(4, true), { hp: 4, atk: 4, skill: 4, guard: 0, mend: 0, pierce: true });
});

test("Osiris không triệu hồi thường được", () => {
  const s = board({ reserve: [OSI] });
  const n = D.summon(s, 0, 0);
  assert.ok(!n.players[0].field.some((m) => m?.cardId === OSI), n.live);
});

test("Osiris hiến 3 thì bị từ chối, hiến 4 thì lên sân với X đúng và thưởng hàng trước x2", () => {
  const field = [tough("a", 0), tough("b", 1), tough("c", 2), tough("d", 3)];
  const s = board({ myField: field, reserve: [OSI], hand: [TWIN, TWIN] });
  const three = D.summonVow(s, 0, 0, ["a", "b", "c"]);
  assert.ok(!three.players[0].field.some((m) => m?.cardId === OSI), "hiến 3 phải bị từ chối");
  const four = D.summonVow(s, 0, 0, ["a", "b", "c", "d"]);
  const o = four.players[0].field.find((m) => m?.cardId === OSI);
  assert.ok(o, four.live);
  // Tay còn 2 lá → X = 6; thưởng hàng trước hiến 4: +4 máu, +2 công, +2 sát thương skill, +2 phòng ngự, tự hồi 2.
  assert.equal(o.osiX, 6);
  assert.equal(o.atk, 8);
  assert.equal(o.maxHp, 10);
  assert.equal(o.hp, 10);
  assert.equal(o.def, 3);
  assert.equal(o.mdef, 3);
  assert.equal(o.skillUp, 2);
  assert.equal(o.vowMend, 2);
  assert.ok(!o.vowPierce);
});

test("Hiến 4 ở hàng sau: xuyên chặn, +4 công", () => {
  const field = [tough("a", 0), tough("b", 1), tough("c", 2), tough("d", 3)];
  const s = board({ myField: field, reserve: [OSI], hand: [] });
  const n = D.summonVow(s, 0, 3, ["a", "b", "c", "d"]);
  const o = n.players[0].field.find((m) => m?.cardId === OSI);
  assert.ok(o, n.live);
  assert.equal(o.osiX, 2);
  assert.equal(o.atk, 6);
  assert.equal(o.vowPierce, true);
});

test("X đổi theo số lá trên tay (dùng 1 lá: X 6 → 4)", () => {
  let s = board({ myField: [osi("o", 0, 6)], hand: [TWIN, TWIN] });
  s = { ...D.castSpell(s, 0), turn: 0 };
  const o = find(s, "o");
  assert.equal(o.osiX, 4, s.live);
  assert.equal(o.atk, 4);
  assert.equal(o.maxHp, 4);
  assert.equal(o.hp, 4);
});

test("Lôi điện: đối thủ triệu hồi thì quái mới bị phong ấn, cuối lượt nổ 5 sát thương chuẩn", () => {
  let s = board({ myField: [osi("o", 0, 2)], foeReserve: [A], turn: 1, stars: 3 });
  s = D.summon(s, 0, 0);
  const fresh = s.players[1].field.find((m) => m?.cardId === A);
  assert.ok(fresh, s.live);
  assert.equal(fresh.thunder, 0);
  assert.equal(fresh.used, true);
  s = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, field: p.field.map((m) => (m?.uid === fresh.uid ? { ...m, hp: 9, maxHp: 9, def: 4, mdef: 4 } : m)) } : p)) };
  s = endRound(s);
  const after = find(s, fresh.uid);
  assert.equal(after?.hp, 4, s.live);
  assert.equal(after.thunder, undefined);
});

test("Sấm từ siêu dẫn lên quái địch: X (công) + sát thương skill thành sát thương chuẩn, 0 mana", () => {
  let s = board({ myField: [osi("o", 0, 6, { skillUp: 1 })], foeField: [tough("f", 0, { def: 9, mdef: 9 })], hand: [TWIN, TWIN] });
  const orb = s.players[0].orb;
  s = settle(D.declareSkill(s, "o", "f", 2));
  assert.equal(find(s, "f").hp, 13, s.live);
  assert.equal(s.players[0].orb, orb);
});

test("Tay trống thì X = 2", () => {
  let s = board({ myField: [osi("o", 0, 6)], foeField: [tough("f", 0)] });
  s = settle(D.declareSkill(s, "o", "f", 2));
  assert.equal(find(s, "o").atk, 2, s.live);
  assert.equal(find(s, "f").hp, 18);
});

test("Sấm từ siêu dẫn lên người chơi đối thủ", () => {
  let s = board({ myField: [osi("o", 0, 6)], foeField: [tough("f", 0)], hand: [TWIN, TWIN] });
  s = settle(D.declareSkill(s, "o", null, 2));
  assert.equal(s.players[1].hp, 24, s.live);
});

test("Ảo thần: Huỷ diệt của đối thủ vô hiệu", () => {
  let s = board({ myField: [osi("o", 0, 6)], hand: [TWIN, TWIN], foeHand: [DOOM], turn: 1 });
  s = settle(D.castSpell(s, 0, "o"));
  assert.ok(find(s, "o"), s.live);
  assert.ok(!s.players[0].spent.includes(OSI));
});

test("Ảo thần: phép sát thương của đối thủ vô hiệu", () => {
  let s = board({ myField: [osi("o", 0, 6), tough("a", 1)], hand: [TWIN, TWIN], foeHand: [STORM], turn: 1, stars: 3 });
  s = settle(D.castSpell(s, 0, null));
  assert.equal(find(s, "o").hp, 6, s.live);
  assert.ok(find(s, "a").hp < 20, "đồng minh thường vẫn mất máu");
});

test("Ảo thần: cuối lượt gỡ choáng và bất lợi", () => {
  let s = board({ myField: [osi("o", 0, 6, { stun: 3 })], hand: [TWIN, TWIN] });
  s = endRound(s);
  assert.equal(find(s, "o").stun, 0, s.live);
});

test("Thưởng hiến hàng trước mức 3: tự hồi máu cuối lượt", () => {
  let s = board({ myField: [osi("o", 0, 6, { hp: 3, vowMend: 1 })], hand: [TWIN, TWIN] });
  s = endRound(s);
  assert.equal(find(s, "o").hp, 4, s.live);
});

await server.close();
console.log(failed ? `${failed} bài lỗi` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
