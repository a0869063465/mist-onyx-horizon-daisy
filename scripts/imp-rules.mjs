// Luật Rình rập của Tiểu quỷ tinh nghịch (chủ game 03/12). Chạy từ thư mục repo: node scripts/imp-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { bamOk } from "./bam-ok.mjs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = bamOk(await server.ssrLoadModule("/src/lib/duel.ts"));
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const IMP = "tieu-quy-tinh-nghich";
const A = "khong-lo-mot-mat";
const B = "phu-thuy-ti-hon";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, ...extra };
};

/** Bên 0 có Tiểu quỷ; bên 1 (đối thủ) đang giữ quyền. */
function board({ myField = [], foeField = [], turn = 1 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list.find((m) => m.slot === i)?.mon ?? null);
  const players = s.players.map((p, i) => ({ ...p, field: field(i === 0 ? myField : foeField), orb: 5, flask: 0, stars: 3, draws: 0 }));
  return { ...s, players, turn, round: turn, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null };
}

function withRandom(value, fn) {
  const real = Math.random;
  Math.random = () => value;
  try {
    return fn();
  } finally {
    Math.random = real;
  }
}

const hp = (s, side, uid) => s.players[side].field.find((m) => m?.uid === uid)?.hp ?? 0;
const lurked = (s) => s.log.some((line) => line.includes("Rình rập"));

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

test("Đối thủ rút bài, dính bẫy: Tiểu quỷ đánh quái đối thủ ít máu nhất", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("i1", IMP, 0) }], foeField: [{ slot: 0, mon: mon("f1", A, 0, { hp: 7, maxHp: 7 }) }, { slot: 1, mon: mon("f2", B, 1, { hp: 5, maxHp: 5, def: 0 }) }] });
  const next = withRandom(0, () => D.draw(s));
  assert.ok(lurked(next), next.live);
  assert.equal(hp(next, 1, "f2"), 1, "con 5 máu mất 4");
  assert.equal(hp(next, 1, "f1"), 7);
  assert.equal(next.impHit?.target, "f2");
});

test("Không dính (75%): không có đòn", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("i1", IMP, 0) }], foeField: [{ slot: 1, mon: mon("f2", B, 1, { hp: 5, maxHp: 5, def: 0 }) }] });
  const next = withRandom(0.9, () => D.draw(s));
  assert.ok(!lurked(next));
  assert.equal(hp(next, 1, "f2"), 5);
});

test("Đối thủ hết quái: đánh vào người chơi đối thủ 4 máu", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("i1", IMP, 0) }] });
  const before = s.players[1].hp;
  const next = withRandom(0, () => D.draw(s));
  assert.equal(next.players[1].hp, before - 4);
  assert.equal(next.impHit?.target, null);
});

test("Hoà máu: chọn con chịu sát thương nhiều hơn (con thủ 0 thay vì thủ 3)", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("i1", IMP, 0) }], foeField: [{ slot: 0, mon: mon("f1", A, 0, { hp: 5, maxHp: 5, def: 3 }) }, { slot: 1, mon: mon("f2", A, 1, { hp: 5, maxHp: 5, def: 0 }) }] });
  const next = withRandom(0, () => D.draw(s));
  assert.equal(next.impHit?.target, "f2");
  assert.equal(hp(next, 1, "f1"), 5);
});

test("Quái ẩn mình không bị chọn", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("i1", IMP, 0) }], foeField: [{ slot: 0, mon: mon("f1", A, 0, { hp: 1, maxHp: 1, lurk: { left: 2 } }) }, { slot: 1, mon: mon("f2", A, 1, { hp: 6, maxHp: 6, def: 0 }) }] });
  const next = withRandom(0, () => D.draw(s));
  assert.equal(next.impHit?.target, "f2");
});

test("Hành động của chính phe Tiểu quỷ không tính", () => {
  const s = board({ turn: 0, myField: [{ slot: 0, mon: mon("i1", IMP, 0) }], foeField: [{ slot: 1, mon: mon("f2", B, 1, { hp: 5, maxHp: 5, def: 0 }) }] });
  const next = withRandom(0, () => D.draw(s));
  assert.ok(!lurked(next));
});

test("Tiểu quỷ ẩn mình hoặc bị Giải giới: không chạy; bị choáng vẫn chạy", () => {
  const foe = [{ slot: 1, mon: mon("f2", B, 1, { hp: 5, maxHp: 5, def: 0 }) }];
  const hidden = withRandom(0, () => D.draw(board({ myField: [{ slot: 0, mon: mon("i1", IMP, 0, { lurk: { left: 2 } }) }], foeField: foe })));
  assert.ok(!lurked(hidden), "ẩn mình");
  const disarmed = withRandom(0, () => D.draw(board({ myField: [{ slot: 0, mon: mon("i1", IMP, 0, { disarm: { left: 2 } }) }], foeField: foe })));
  assert.ok(!lurked(disarmed), "Giải giới");
  const stunned = withRandom(0, () => D.draw(board({ myField: [{ slot: 0, mon: mon("i1", IMP, 0, { stun: 2 }) }], foeField: foe })));
  assert.ok(lurked(stunned), "choáng vẫn chạy");
});

test("2 Tiểu quỷ: mỗi con tung riêng, cả 2 cùng đánh", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("i1", IMP, 0) }, { slot: 1, mon: mon("i2", IMP, 1) }], foeField: [{ slot: 1, mon: mon("f2", A, 1, { hp: 9, maxHp: 9, def: 0 }) }] });
  const next = withRandom(0, () => D.draw(s));
  assert.equal(hp(next, 1, "f2"), 1);
});

function settle(s) {
  let next = s;
  for (let i = 0; i < 8 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
}

test("Đối thủ đánh chết Tiểu quỷ: bẫy huỷ, không có đòn", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("i1", IMP, 0) }], foeField: [{ slot: 0, mon: mon("f1", A, 0, { atk: 9, hp: 9, maxHp: 9 }) }] });
  const next = withRandom(0, () => settle(D.attackMonster(s, "f1", "i1")));
  assert.equal(hp(next, 0, "i1"), 0, next.live);
  assert.ok(!lurked(next));
});

test("Đối thủ đánh quái khác: đòn xong rồi Tiểu quỷ mới đánh", () => {
  const s = board({ myField: [{ slot: 0, mon: mon("i1", IMP, 0) }, { slot: 1, mon: mon("m2", A, 1, { hp: 20, maxHp: 20 }) }], foeField: [{ slot: 0, mon: mon("f1", A, 0, { atk: 2, def: 0, hp: 9, maxHp: 9 }) }] });
  const declared = withRandom(0, () => D.attackMonster(s, "f1", "m2"));
  assert.ok(!lurked(declared), "chưa đánh lúc đòn còn chờ trong chuỗi");
  const next = withRandom(0, () => settle(declared));
  assert.ok(lurked(next), next.log.slice(-4).join(" | "));
  const order = next.log.findIndex((line) => line.includes("Rình rập"));
  assert.ok(order === next.log.length - 1 || next.log.slice(order + 1).every((line) => !line.includes("Không lồ")), "đòn Rình rập sau đòn của đối thủ");
});

await server.close();
console.log(failed ? `${failed} FAIL` : "OK");
process.exit(failed ? 1 : 0);
