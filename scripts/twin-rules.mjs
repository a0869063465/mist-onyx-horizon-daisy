// Luật Ma pháp nhân đôi (chủ game 14/12): phép ngoài giao tranh 0 mana. Skill bấm hoặc phép kế tiếp của chủ lá thi triển
// thành công thì được thi triển thêm 1 lần (mục tiêu mới, không tốn mana); không được thì rút 1 lá; bị chặn thì rút 1 lá.
// Chạy từ thư mục repo: node scripts/twin-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const K = await server.ssrLoadModule("/src/lib/spell-kinds.ts");

const TWIN = "ma-phap-nhan-doi";
const DEAL = "giao-keo-voi-ac-quy";
const EAT = "hap-thu-ma-phap";
const A = "khong-lo-mot-mat";
const DRAGON = "rong-con";
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
function board({ myField = [], foeField = [], hand = [TWIN, DEAL], foeHand = [], orb = 2, foeOrb = 2 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: [EAT, "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({
    ...p,
    hand: i === 0 ? [...hand] : [...foeHand],
    tolls: (i === 0 ? hand : foeHand).map(() => false),
    reserve: [],
    monsterDeck: Array.from({ length: 6 }, () => pile(A)),
    spellDeck: [],
    spellTax: [],
    order: undefined,
    field: field(i === 0 ? myField : foeField),
    orb: i === 0 ? orb : foeOrb,
    flask: 0,
    stars: 3,
    starGems: 0,
    hp: 20,
    spent: [],
    env: undefined,
    sea: false,
  }));
  return { ...s, players, turn: 0, round: 0, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
function settle(s) {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
}
const size = (p) => p.hand.length + p.reserve.length;
// Phép ngoài giao tranh nhường lượt (OUT_COMBAT_YIELDS): giả như đối thủ bỏ qua, quyền về lại người dùng.
const arm = (s) => ({ ...D.castSpell(s, 0), turn: 0 });

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Lá có trong catalog: 0 mana, phép ngoài giao tranh", () => {
  assert.equal(C.spellCard(TWIN)?.gems, 0);
  assert.equal(K.spellSpeed(TWIN), "buff");
});

test("Dùng lá: vào mộ, chờ skill/phép kế tiếp", () => {
  const s = D.castSpell(board({ myField: [mon("m0", A, 0)], foeField: [mon("f0", A, 0)] }), 0);
  assert.equal(s.players[0].twin, 1, s.live);
  assert.ok(s.players[0].spent.includes(TWIN));
  assert.deepEqual(s.players[0].hand, [DEAL]);
});

test("Phép kế tiếp thành công: bản sao lên tay, giữ quyền, lần hai không tốn mana và không nhân đôi nữa", () => {
  let s = board({ myField: [mon("m0", A, 0), mon("m1", A, 1)], foeField: [mon("f0", A, 0)] });
  s = arm(s);
  s = settle(D.castSpell(s, 0, "m0"));
  assert.equal(find(s, "m0"), null, "hy sinh lần 1");
  assert.equal(s.players[0].twinNext?.kind, "spell", s.live);
  assert.equal(s.players[0].hand.filter((id) => id === DEAL).length, 1, "bản sao trên tay");
  assert.equal(s.turn, 0, "giữ quyền");
  const orb = s.players[0].orb;
  const at = s.players[0].hand.lastIndexOf(DEAL);
  s = settle(D.castSpell(s, at, "m1"));
  assert.equal(find(s, "m1"), null, "hy sinh lần 2");
  assert.equal(s.players[0].orb, orb, "không tốn mana");
  assert.equal(s.players[0].twinNext, undefined);
  assert.equal(s.players[0].twinWatch, undefined);
  assert.ok(!s.players[0].hand.includes(DEAL));
});

test("Lần hai không còn mục tiêu hợp lệ: tự huỷ, rút 1 lá", () => {
  let s = board({ myField: [mon("m0", A, 0)], foeField: [mon("f0", A, 0)] });
  s = arm(s);
  const before = size(s.players[0]);
  s = settle(D.castSpell(s, 0, "m0"));
  assert.equal(s.players[0].twinNext, undefined, s.live);
  assert.ok(!s.players[0].hand.includes(DEAL), `không có bản sao: ${JSON.stringify(s.players[0].hand)} ${s.log.slice(-3).join(" / ")}`);
  // Giao kèo rút 2, Ma pháp nhân đôi rút thêm 1; lá Giao kèo đã rời tay.
  assert.equal(size(s.players[0]), before - 1 + 2 + 1, s.live);
});

test("Lần đầu bị Hấp thụ ma pháp nuốt: rút 1 lá, không có lần hai", () => {
  let s = board({ myField: [mon("m0", A, 0), mon("m1", A, 1)], foeField: [mon("f0", A, 0)], foeHand: [EAT] });
  s = arm(s);
  s = D.castSpell(s, 0, "m0");
  assert.equal(s.step, "respond", s.live);
  const before = size(s.players[0]);
  s = D.castSpell(s, 0);
  s = settle(s);
  assert.ok(find(s, "m0"), "Giao kèo bị nuốt: quái còn");
  assert.equal(s.players[0].twinNext, undefined);
  assert.equal(size(s.players[0]), before + 1, s.live);
});

test("Lần hai đang mở mà làm việc khác (bỏ lượt): mất, rút 1 lá", () => {
  let s = board({ myField: [mon("m0", A, 0), mon("m1", A, 1)], foeField: [mon("f0", A, 0)] });
  s = arm(s);
  s = settle(D.castSpell(s, 0, "m0"));
  assert.ok(s.players[0].twinNext);
  const before = size(s.players[0]);
  s = D.endTurn(s);
  assert.equal(s.players[0].twinNext, undefined, s.live);
  assert.ok(!s.players[0].hand.includes(DEAL), "bản sao tự huỷ");
  assert.equal(size(s.players[0]), before - 1 + 1);
});

test("Skill bấm: quái được bấm lại đúng skill đó, không tốn mana", () => {
  let s = board({ hand: [TWIN], myField: [mon("m0", DRAGON, 0)], foeField: [mon("f0", A, 0), mon("f1", A, 1)], orb: 3 });
  s = arm(s);
  s = settle(D.declareSkill(s, "m0", "f0", 0));
  assert.equal(s.players[0].orb, 2, `lần 1 tốn 1 mana: ${s.live}`);
  assert.equal(s.players[0].twinNext?.kind, "skill", s.live);
  assert.equal(s.turn, 0);
  const hp1 = find(s, "f1").hp;
  s = settle(D.declareSkill(s, "m0", "f1", 0));
  assert.ok(find(s, "f1") === null || find(s, "f1").hp < hp1, s.live);
  assert.equal(s.players[0].orb, 2, "lần 2 không tốn mana");
  assert.equal(s.players[0].twinNext, undefined);
  assert.ok(find(s, "m0").used || find(s, "m0").dim, "quái vẫn đã hành động");
});

test("Phép của đối thủ không bị nhân đôi", () => {
  let s = board({ myField: [mon("m0", A, 0)], foeField: [mon("f0", A, 0)], foeHand: [DEAL] });
  s = D.castSpell(s, 0);
  assert.equal(s.turn, 1);
  s = settle(D.castSpell(s, 0, "f0"));
  assert.equal(s.players[0].twin, 1, s.live);
  assert.equal(s.players[1].twinNext, undefined);
});

await server.close();
console.log(failed ? `${failed} bài lỗi` : "Đạt hết");
process.exit(failed ? 1 : 0);
