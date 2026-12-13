// Luật Lá chắn phản đòn mới (chủ game 08/12): skill đa mục tiêu gây sát thương bị phản toàn vẹn (sát thương + hiệu ứng),
// đảo chiều nguyên vùng về phe chủ quái (kể cả chính nó), không chọn lại mục tiêu; skill đơn mục tiêu gây 40% sát thương
// gốc (làm tròn) lên mọi quái thú phe chủ quái (không vào người chơi), chỉ sát thương. Nắng ấm lên và skill không gây
// sát thương không phản được. Chủ quái không phải trả lại mana.
// Chạy từ thư mục repo: node scripts/reflect-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const SHIELD = "la-chan-phan-don";
const ONE = "khong-lo-mot-mat";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, ...(slot >= 3 ? { row: "back" } : {}), dim: false, used: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, copy: false, ...extra };
};
const field = (list) => Array.from({ length: 6 }, (_, i) => list.find((row) => row[0] === i)?.[1] ?? null);

/** Phe 0 đang ra skill (đã chờ trong chuỗi) nhắm phe 1; phe 1 cầm Lá chắn phản đòn. */
function board({ casterSide = [], foeSide = [], caster, target = null, index = 0, extra = null }) {
  const s = D.createDuel({ monsters: [ONE, ONE, ONE], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand: [], tolls: [], reserve: [], order: undefined, spent: [], field: field(casterSide), orb: 5, flask: 0, stars: 3, hp: 20 }
      : { ...p, hand: [SHIELD], tolls: [false], reserve: [], order: undefined, spent: [], field: field(foeSide), orb: 3, flask: 0, stars: 3, hp: 20 },
  );
  return {
    ...s, players, turn: 0, round: 0, skipped: [false, false], step: "respond",
    pending: { kind: "beam", caster, target, index, extra },
    hold: { priority: 1, passed: [false, false], blocker: null, blockerSkill: false, armed: null, seed: 12345 },
    counterAsk: null, upkeep: null,
  };
}

function finish(s) {
  let next = s;
  for (let i = 0; i < 8 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
}

const hp = (s, uid) => {
  for (const side of [0, 1]) {
    const m = s.players[side].field.find((x) => x?.uid === uid);
    if (m) return m.hp;
  }
  return 0;
};
const sideHp = (s, side) => s.players[side].field.reduce((sum, m) => sum + (m ? m.hp : 0), 0);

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

test("Đơn mục tiêu (Triều lên 4 phép): 40% = 2 lên mọi quái phe chủ (trừ thủ phép), không vào người chơi", () => {
  const s = board({
    casterSide: [[0, mon("c", "trai-tim-hai-long", 0)], [1, mon("a", ONE, 1)], [3, mon("b", ONE, 3)]],
    foeSide: [[0, mon("f", ONE, 0, { hp: 9, maxHp: 9 })]],
    caster: "c", target: "f", index: 0,
  });
  assert.equal(D.reboundReady(s), true);
  const cast = D.castSpell(s, 0, null);
  assert.equal(cast.pending?.back, true, cast.live);
  assert.equal(cast.pending?.wide, false);
  const done = finish(cast);
  assert.equal(hp(done, "f"), 9, "quái bị nhắm không mất máu");
  assert.equal(hp(done, "c"), 6 - 1, "Trái tim hải long thủ phép 1: mất 1");
  assert.equal(hp(done, "a"), 3 - 2);
  assert.equal(hp(done, "b"), 3 - 2, "cả hàng sau cũng trúng");
  assert.equal(done.players[0].hp, 20, "không vào người chơi");
  assert.equal(done.players[1].hp, 20);
});

test("Đơn mục tiêu không phản hiệu ứng: Kim châm của Ong khổng lồ không làm tê liệt phe chủ", () => {
  const s = board({
    casterSide: [[0, mon("c", "ong-khong-lo", 0, { hp: 5, maxHp: 5 })], [1, mon("a", ONE, 1)]],
    foeSide: [[0, mon("f", ONE, 0)]],
    caster: "c", target: "f", index: 0,
  });
  assert.equal(D.reboundReady(s), true, "Ong khổng lồ phản được");
  const done = finish(D.castSpell(s, 0, null));
  const a = done.players[0].field.find((m) => m?.uid === "a");
  assert.equal(a?.stun ?? 0, 0, "không tê liệt");
  assert.equal(hp(done, "a"), 3 - 1, "2 sát thương phép x 40% = 1");
  assert.equal(done.players[1].field.find((m) => m?.uid === "f")?.stun ?? 0, 0);
});

test("Đa mục tiêu (Địa ngục lửa): đảo chiều đúng hàng về phe chủ, trúng cả chính nó; phe dùng lá không mất máu", () => {
  const s = board({
    casterSide: [[0, mon("c", "loi-nguyen-cua-rong", 0)], [1, mon("a", ONE, 1)], [3, mon("b", ONE, 3)]],
    foeSide: [[0, mon("f", ONE, 0, { hp: 9, maxHp: 9 })], [2, mon("g", ONE, 2, { hp: 9, maxHp: 9 })]],
    caster: "c", target: "f", index: 0,
  });
  const cast = D.castSpell(s, 0, null);
  assert.equal(cast.pending?.wide, true, cast.live);
  const done = finish(cast);
  assert.equal(hp(done, "f"), 9);
  assert.equal(hp(done, "g"), 9);
  assert.equal(hp(done, "c"), 4 - 2, "chính nó trúng 2 chuẩn");
  assert.equal(hp(done, "a"), 3 - 2, "cùng hàng trước trúng");
  assert.equal(hp(done, "b"), 3, "hàng sau không trúng");
  assert.equal(done.players[0].field.find((m) => m?.uid === "c")?.abroad, undefined, "không còn dấu sân bên kia");
});

test("Đa mục tiêu ngẫu nhiên (Súng phóng lựu): 5 quả bom rơi hết vào phe chủ quái", () => {
  const s = board({
    casterSide: [[0, mon("c", "may-nem-bom-hinh-nhen", 0, { hp: 9, maxHp: 9 })], [1, mon("a", ONE, 1, { hp: 9, maxHp: 9 })]],
    foeSide: [[0, mon("f", ONE, 0, { hp: 9, maxHp: 9 })], [1, mon("g", ONE, 1, { hp: 9, maxHp: 9 })]],
    caster: "c", target: "f", index: 0,
  });
  const done = finish(D.castSpell(s, 0, null));
  assert.equal(sideHp(done, 1), 18, "phe dùng lá không mất máu");
  assert.ok(sideHp(done, 0) < 18, `phe chủ quái mất máu (${sideHp(done, 0)})`);
});

test("Đa mục tiêu kèm hiệu ứng (Thổi độc): phe chủ trúng sát thương và dính độc", () => {
  const s = board({
    casterSide: [[0, mon("c", "ngai-khong-lo", 0, { hp: 9, maxHp: 9 })], [1, mon("a", ONE, 1, { hp: 9, maxHp: 9 })]],
    foeSide: [[0, mon("f", ONE, 0, { hp: 9, maxHp: 9 })]],
    caster: "c", target: "f", index: 0,
  });
  const done = finish(D.castSpell(s, 0, null));
  assert.equal(hp(done, "f"), 9);
  const a = done.players[0].field.find((m) => m?.uid === "a");
  assert.ok(a.hp < 9, "đồng minh của chủ trúng");
  assert.ok(a.poison, "dính độc");
});

test("Cò quay (Thương quản long): đảo về phe chủ, phe dùng lá không mất máu, không kẹt vòng quay", () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const s = board({
      casterSide: [[0, mon("c", "thuong-quan-long", 0, { hp: 20, maxHp: 20 })], [1, mon("a", ONE, 1, { hp: 20, maxHp: 20 })]],
      foeSide: [[0, mon("f", ONE, 0, { hp: 20, maxHp: 20 })]],
      caster: "c", target: "f", index: 0,
    });
    const cast = D.castSpell({ ...s, hold: { ...s.hold, seed } }, 0, null);
    assert.equal(cast.pending?.wide, true, cast.live);
    const done = finish(cast);
    assert.equal(sideHp(done, 1), 20, `seed ${seed}: phe dùng lá không mất máu`);
    assert.equal(done.reel ?? null, null, `seed ${seed}: không kẹt vòng quay`);
    assert.equal(done.step, "main");
  }
});

test("Nắng ấm lên và skill không gây sát thương: không phản được", () => {
  const sun = board({ casterSide: [[0, mon("c", D.BREEZE, 0)]], foeSide: [[0, mon("f", ONE, 0)]], caster: "c", target: null, index: 0 });
  assert.equal(D.reboundReady(sun), false);
  const disarm = board({ casterSide: [[0, mon("c", D.DISARMER, 0)]], foeSide: [[0, mon("f", ONE, 0)]], caster: "c", target: "f", index: 0 });
  assert.equal(D.reboundReady(disarm), false);
  const tried = D.castSpell(disarm, 0, null);
  assert.deepEqual(tried.players[1].hand, [SHIELD], "lá không mất");
});

test("Không cần chọn mục tiêu; chủ quái trả mana skill như dùng thường, thiếu mana vẫn bị phản", () => {
  const s = board({
    casterSide: [[0, mon("c", "rong-con", 0, { hp: 9, maxHp: 9, mdef: 0 })]],
    foeSide: [[0, mon("f", ONE, 0)]],
    caster: "c", target: "f", index: 0,
  });
  const done = finish(D.castSpell(s, 0, null));
  assert.equal(done.players[0].orb, 4, "Hơi thở rồng 1 mana");
  const broke = { ...s, players: [{ ...s.players[0], orb: 0 }, s.players[1]] };
  const poor = finish(D.castSpell(broke, 0, null));
  assert.equal(poor.players[0].orb, 0);
  assert.ok(hp(poor, "c") < 9, "vẫn bị phản");
  const wide = board({ casterSide: [[0, mon("c", "loi-nguyen-cua-rong", 0)]], foeSide: [[0, mon("f", ONE, 0)]], caster: "c", target: "f", index: 0 });
  const wideDone = finish(D.castSpell({ ...wide, players: [{ ...wide.players[0], orb: 0 }, wide.players[1]] }, 0, null));
  assert.equal(wideDone.players[0].orb, 0);
  assert.equal(hp(wideDone, "c"), 4 - 2, "đa mục tiêu thiếu mana vẫn nổ ngược");
  assert.equal(wideDone.players[1].orb, 3, "mana phe dùng lá giữ nguyên");
});

test("Giáp cơ khí vẫn phản theo luật cũ (vào chính quái thi triển)", () => {
  const s = board({
    casterSide: [[0, mon("c", "trai-tim-hai-long", 0)], [1, mon("a", ONE, 1)]],
    foeSide: [[0, mon("f", ONE, 0, { atk: 40 })]],
    caster: "c", target: "f", index: 0,
  });
  const plated = { ...s, players: [s.players[0], { ...s.players[1], hand: ["giap-co-khi"], tolls: [false] }] };
  const cast = D.castSpell(plated, 0, "f");
  const done = finish(cast);
  assert.equal(hp(done, "a"), 3, "đồng minh của chủ không trúng");
  assert.ok(hp(done, "c") < 6, "chính quái thi triển trúng");
});

await server.close();
console.log(failed ? `${failed} bài lỗi` : "Tất cả bài đạt");
process.exit(failed ? 1 : 0);
