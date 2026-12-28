// Luật Hắc thuật công kích (chủ game 12/12): lá ngoài bộ do Hắc pháp sư tạo, siêu tốc 1 mana. Chọn Phù Thuỷ Áo Đen, khắc ấn chú
// lên 1 quái địch rồi phù thuỷ dùng Quả cầu bóng tối lên đúng quái đó (vào chuỗi như skill thường, ấn làm quả cầu mạnh 160%).
// Không tính là hành động của phù thuỷ, như Tấn công thần tốc (chủ game 28/12).
// Không còn Phù Thuỷ Áo Đen thì lá tự xé. Chạy từ thư mục repo: node scripts/hex-atk-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const K = await server.ssrLoadModule("/src/lib/spell-kinds.ts");

const HEX = "hac-thuat-cong-kich";
const MAGE = "nha-ao-thuat-bong-toi";
const WITCH = "nu-phu-thuy-bong-dem";
const A = "khong-lo-mot-mat";
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
function board({ myField = [], foeField = [], turn = 0, hand = [HEX], round = turn } = {}) {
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
    stars: 3,
    hp: 30,
    spent: [],
    env: undefined,
    sea: false,
    mageHand: i === 0 ? { ids: hand.filter((id) => id === HEX), left: 2 } : undefined,
  }));
  return { ...s, players, turn, round, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
function settle(s) {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
}
const foes = () => [mon("f0", A, 0, { mdef: 0, hp: 30, maxHp: 30 }), mon("f1", A, 1, { mdef: 0, hp: 30, maxHp: 30 })];

/** Phù thuỷ `uid` không bị tính là đã hành động: không xám, không ghi sổ. */
function idle(s, uid) {
  const m = find(s, uid);
  assert.ok(m && !m.dim && !m.used && !D.actedThisRound(s, uid), `${uid} không tính là đã hành động: ${s.live}`);
}

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Lá có trong catalog: 1 mana, siêu tốc, nằm trong nhóm Hắc pháp sư", () => {
  assert.equal(C.spellCard(HEX)?.gems, 1);
  assert.equal(K.spellSpeed(HEX), "super");
});

test("Dùng: khắc ấn lên mục tiêu, Quả cầu bóng tối của phù thuỷ vào chuỗi nhắm đúng quái đó", () => {
  let s = board({ myField: [mon("m0", MAGE, 0)], foeField: foes() });
  assert.ok(D.hexAtkReady(s, 0));
  assert.deepEqual(D.hexAtkMages(s, 0), ["m0"]);
  s = D.castSpell(s, 0, "f0", false, "m0");
  assert.equal(s.step, "respond", s.live);
  assert.equal(s.pending?.kind, "beam");
  assert.equal(s.pending?.caster, "m0");
  assert.equal(s.pending?.target, "f0");
  assert.equal(find(s, "f0").rune, true, "mục tiêu có ấn");
  assert.ok(s.players[0].spent.includes(HEX), "lá vào mộ");
  assert.equal(s.players[0].orb, 2, "trả 1 mana");
});

test("Nội tại Hắc pháp sư khắc ấn lên quái khác mục tiêu", () => {
  let s = board({ myField: [mon("m0", MAGE, 0)], foeField: foes() });
  s = D.castSpell(s, 0, "f0", false, "m0");
  assert.equal(find(s, "f1").rune, true, s.live);
});

test("Quả cầu kích ấn: sát thương lớn hơn quả cầu thường, ấn mất, phù thuỷ KHÔNG tính là đã hành động (chủ game 28/12)", () => {
  let plain = board({ myField: [mon("m0", MAGE, 0)], foeField: foes(), hand: [] });
  plain = settle(D.declareSkill(plain, "m0", "f0", 0));
  const base = 30 - find(plain, "f0").hp;
  let s = board({ myField: [mon("m0", MAGE, 0)], foeField: foes() });
  s = settle(D.castSpell(s, 0, "f0", false, "m0"));
  const hit = 30 - find(s, "f0").hp;
  assert.ok(base > 0, `quả cầu thường gây ${base}`);
  assert.ok(hit > base, `có ấn ${hit} > thường ${base}`);
  assert.ok(!find(s, "f0").rune, "ấn đã nổ");
  idle(s, "m0");
  const own = settle(D.declareSkill({ ...s, turn: 0, round: 0 }, "m0", "f1", 0));
  assert.ok(find(own, "f1").hp < find(s, "f1").hp, `phù thuỷ vẫn dùng skill của mình được: ${own.live}`);
  assert.ok(D.actedThisRound(own, "m0"));
});

test("Không có Phù Thuỷ Áo Đen: không dùng được, không trả mana, không có quả cầu", () => {
  const s = board({ myField: [mon("m0", A, 0)], foeField: foes() });
  assert.equal(D.hexAtkReady(s, 0), false);
  const next = D.castSpell(s, 0, "f0", false, "m0");
  assert.equal(next.players[0].orb, 3);
  assert.notEqual(next.pending?.kind, "beam");
  assert.ok(!find(next, "f0").rune);
});

test("Phù thuỷ đã hành động: vẫn chọn được như Tấn công thần tốc, quả cầu nổ thật, vẫn là đã hành động (chủ game 28/12)", () => {
  for (const id of [MAGE, WITCH]) {
    const first = settle(D.declareSkill(board({ myField: [mon("m0", id, 0)], foeField: foes() }), "m0", "f1", 0));
    assert.ok(find(first, "m0").used && find(first, "m0").dim && D.actedThisRound(first, "m0"), first.live);
    let s = { ...first, turn: 0, round: 0 };
    assert.deepEqual(D.hexAtkMages(s, 0), ["m0"]);
    s = settle(D.castSpell(s, s.players[0].hand.indexOf(HEX), "f0", false, "m0"));
    assert.ok(find(s, "f0").hp < 30, s.live);
    assert.ok(find(s, "m0").used && find(s, "m0").dim && D.actedThisRound(s, "m0"), "đã hành động từ trước thì giữ nguyên");
  }
});

test("Siêu ma đạo kiếm sĩ ra đòn vì lá, cả lượt chính lẫn trong chuỗi: không xám, không tính là đã hành động", () => {
  const KNIGHT = "sieu-ma-dao-kiem-si";
  for (const target of ["f0", "face"]) {
    const s = D.castSpell(board({ myField: [mon("k0", KNIGHT, 0)], foeField: foes() }), 0, target, false, "k0");
    assert.ok(target === "face" ? s.players[1].hp < 30 : find(s, "f0").hp < 30, s.live);
    idle(s, "k0");
  }
  let r = board({ myField: [mon("k0", KNIGHT, 0), mon("m1", A, 1, { hp: 30, maxHp: 30 })], foeField: foes(), turn: 1, round: 1 });
  r = settle(D.castSpell(D.attackMonster(r, "f1", "m1"), 0, "f0", false, "k0"));
  assert.ok(find(r, "f0").hp < 30, r.live);
  idle(r, "k0");
});

test("Phù Thuỷ Áo Đen rời sân: lá trên tay tự xé vào mộ", () => {
  let s = board({ myField: [mon("m0", MAGE, 0, { hp: 1, maxHp: 7, mdef: 0, def: 0 })], foeField: [mon("f0", A, 0, { atk: 9 })], turn: 1 });
  s = settle(D.attackMonster ? D.attackMonster(s, "f0", "m0") : s);
  assert.equal(find(s, "m0"), null, `phù thuỷ chết: ${s.live}`);
  assert.ok(!s.players[0].hand.includes(HEX), "lá bị xé");
  assert.ok(s.players[0].spent.includes(HEX), "lá vào mộ");
});

test("Lượt đối thủ cầm token (vòng của đối thủ): vẫn dùng được, quả cầu vẫn vào chuỗi", () => {
  let s = board({ myField: [mon("m0", MAGE, 0)], foeField: foes(), round: 1 });
  assert.ok(D.hexAtkReady(s, 0));
  s = D.castSpell(s, 0, "f0", false, "m0");
  assert.equal(s.pending?.kind, "beam", s.live);
  assert.equal(s.pending?.caster, "m0");
});

test("Phù thuỷ bị khống chế hoặc Gươm ánh sáng: không chọn được", () => {
  for (const extra of [{ stun: 2 }, { gag: 3 }, { cage: 2 }, { thunder: 1, dim: true, used: true }, { curse: true, dim: true }]) {
    const s = board({ myField: [mon("m0", MAGE, 0, extra)], foeField: foes() });
    assert.deepEqual(D.hexAtkMages(s, 0), [], JSON.stringify(extra));
    assert.equal(D.hexAtkReady(s, 0), false);
  }
});

test("Trong chuỗi (đối thủ tấn công): lá chờ, chuỗi nổ thì khắc ấn và bắn quả cầu", () => {
  let s = board({ myField: [mon("m0", MAGE, 0), mon("m1", A, 1, { hp: 30, maxHp: 30 })], foeField: foes(), turn: 1, round: 1 });
  s = D.attackMonster(s, "f1", "m1");
  assert.equal(s.step, "respond", s.live);
  assert.equal(s.hold?.priority, 0, "mình giữ quyền đáp");
  assert.ok(D.hexAtkReady(s, 0));
  s = D.castSpell(s, 0, "f0", false, "m0");
  assert.ok(s.hold?.hexAtk, s.live);
  idle(s, "m0");
  assert.equal(find(s, "f0").rune, true, "khắc ấn lúc dùng lá");
  assert.equal(find(s, "f1").rune, true, "nội tại khắc quái khác");
  s = settle(s);
  assert.ok(find(s, "f0").hp < 30, `quả cầu trúng: ${s.live}`);
  assert.ok(!find(s, "f0").rune, "ấn đã nổ");
  idle(s, "m0");
});

test("Nhắm người chơi (chủ game 13/12): không khắc ấn, Quả cầu bay vào người chơi; nội tại vẫn khắc ấn lên quái địch", () => {
  let s = board({ myField: [mon("m0", MAGE, 0)], foeField: foes() });
  assert.ok(D.hexAtkFoes(s, 0).includes("face"));
  s = D.castSpell(s, 0, "face", false, "m0");
  assert.equal(s.pending?.kind, "beam", s.live);
  assert.equal(s.pending?.target, null);
  assert.ok(s.players[0].spent.includes(HEX));
  const runes = s.players[1].field.filter((m) => m?.rune).length;
  assert.equal(runes, 1, "chỉ ấn của nội tại");
  s = settle(s);
  assert.ok(s.players[1].hp < 30, `người chơi mất máu: ${s.live}`);
});

test("Nhắm người chơi khi đối thủ hết quái, trong chuỗi cũng bắn vào người", () => {
  let s = board({ myField: [mon("m0", MAGE, 0)], foeField: [] });
  assert.deepEqual(D.hexAtkFoes(s, 0), ["face"]);
  assert.ok(D.hexAtkReady(s, 0));
  s = settle(D.castSpell(s, 0, "face", false, "m0"));
  assert.ok(s.players[1].hp < 30, s.live);
  let r = board({ myField: [mon("m0", MAGE, 0), mon("m1", A, 1, { hp: 30, maxHp: 30 })], foeField: foes(), turn: 1, round: 1 });
  r = D.attackMonster(r, "f1", "m1");
  r = D.castSpell(r, 0, "face", false, "m0");
  assert.equal(r.hold?.hexAtk?.target, "face", r.live);
  r = settle(r);
  assert.ok(r.players[1].hp < 30, `quả cầu vào người: ${r.live}`);
});

// Gc3 (chủ game 19/12): lá dùng cho MỌI phù thuỷ hắc thuật trong nhóm (Phù Thuỷ Áo Đen, Nữ Phù Thuỷ Bóng Đêm, Siêu ma đạo
// kiếm sĩ), cả lượt chính (ngoài giao tranh) lẫn trong chuỗi. Luật đã đúng; lỗi không sáng ở lượt chính nằm ở giao diện.
test("Gc3: Nữ Phù Thuỷ Bóng Đêm, lượt chính (ngoài giao tranh): dùng được, khắc ấn, Quả cầu bóng đêm vào chuỗi đúng mục tiêu", () => {
  let s = board({ myField: [mon("w0", WITCH, 0)], foeField: foes() });
  assert.ok(D.hexAtkReady(s, 0));
  assert.deepEqual(D.hexAtkMages(s, 0), ["w0"]);
  s = D.castSpell(s, 0, "f0", false, "w0");
  assert.equal(s.pending?.kind, "beam", s.live);
  assert.equal(s.pending?.caster, "w0");
  assert.equal(s.pending?.target, "f0");
  assert.equal(find(s, "f0").rune, true);
  assert.ok(s.players[0].spent.includes(HEX));
  s = settle(s);
  assert.ok(find(s, "f0").hp < 30, s.live);
  idle(s, "w0");
});

test("Gc3: Nữ Phù Thuỷ Bóng Đêm lấy lá bằng Hắc thuật sư tập sự rồi dùng ngay trong lượt chính", () => {
  // 3 lá mời ngẫu nhiên: thử lại tới khi có Hắc thuật công kích (lá phải nằm trong bể mời khi chỉ có Nữ Phù Thuỷ).
  const start = board({ myField: [mon("w0", WITCH, 0)], foeField: foes(), hand: [] });
  let s = D.startNightTutor(start, "w0");
  for (let i = 0; i < 200 && !s.tutorAsk?.picks.includes(HEX); i += 1) s = D.startNightTutor(start, "w0");
  assert.ok(s.tutorAsk?.picks.includes(HEX), "lá được mời khi chỉ có Nữ Phù Thuỷ");
  s = D.answerNightTutor(s, HEX);
  assert.ok(D.hexAtkReady(s, 0));
  s = D.castSpell(s, s.players[0].hand.indexOf(HEX), "f0", false, "w0");
  assert.equal(s.pending?.kind, "beam", s.live);
});

test("Gc3: Nữ Phù Thuỷ Bóng Đêm trong chuỗi (đối thủ tấn công): lá chờ, chuỗi nổ thì khắc ấn và bắn", () => {
  let s = board({ myField: [mon("w0", WITCH, 0), mon("m1", A, 1, { hp: 30, maxHp: 30 })], foeField: foes(), turn: 1, round: 1 });
  s = D.attackMonster(s, "f1", "m1");
  assert.ok(D.hexAtkReady(s, 0), s.live);
  s = D.castSpell(s, 0, "f0", false, "w0");
  assert.ok(s.hold?.hexAtk, s.live);
  s = settle(s);
  assert.ok(find(s, "f0").hp < 30, s.live);
});

test("Gc3: Nữ Phù Thuỷ Bóng Đêm nhắm người chơi ở lượt chính", () => {
  let s = board({ myField: [mon("w0", WITCH, 0)], foeField: foes() });
  s = settle(D.castSpell(s, 0, "face", false, "w0"));
  assert.ok(s.players[1].hp < 30, s.live);
});

await server.close();
console.log(failed ? `${failed} bài lỗi` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
