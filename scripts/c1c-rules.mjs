// Luật Đánh cắp linh hồn (C1c, chủ game 19/12): phép chậm 2 mana, nhắm 1 quái đối thủ. Linh hồn thành token bên người dùng
// lá, cùng hàng với quái gốc: token không sao, đủ kỹ năng + công, thủ/thủ phép 0, máu 1. Quái gốc bị giải giới + trói chân tới khi
// linh hồn chết (rồi trở về, giữ máu hiện tại); quái gốc chết thì linh hồn mất; linh hồn chết không vào mộ. Không nhắm quái
// ẩn mình, token, quái đang bị đánh cắp; giải trừ không gỡ được.
// Chạy từ thư mục repo: node scripts/c1c-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");

const S = D.STEAL_CARD;
const ONE = "khong-lo-mot-mat"; // 1 sao 3/1/0/3
const BULL = "dau-si-bo-tot"; // 4 sao 5/1/3/6

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, ...(slot >= 3 ? { row: "back" } : {}), dim: false, used: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, copy: false, ...extra };
};
const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);

function board({ myField = [], foeField = [], orb = 3, myHand = [S], foeHand = [] } = {}) {
  const s = D.createDuel({ monsters: [ONE, ONE, ONE], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand: myHand, tolls: myHand.map(() => false), reserve: [], order: undefined, spent: [], field: field(myField), orb, flask: 0, stars: 4, summons: 0 }
      : { ...p, hand: foeHand, tolls: foeHand.map(() => false), reserve: [], order: undefined, spent: [], field: field(foeField), orb: 3, flask: 0, stars: 4, summons: 0 },
  );
  return { ...s, players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}

function settle(s) {
  let next = s;
  for (let i = 0; i < 8 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
}

function steal(s, target, index = 0) {
  return settle(D.castSpell(s, index, target));
}

const where = (s, uid) => {
  for (const side of [0, 1]) {
    const slot = s.players[side].field.findIndex((m) => m?.uid === uid);
    if (slot >= 0) return { side, slot, mon: s.players[side].field[slot] };
  }
  return null;
};
const soulOf = (s, uid) => s.players.flatMap((p) => p.field).find((m) => m?.wraith?.of === uid) ?? null;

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

test("Phép chậm 2 mana: mở chuỗi, trừ 2 mana, lá vào mộ; nổ thì linh hồn về đúng ô cùng hàng", () => {
  const s = board({ foeField: [null, mon("f1", BULL, 1)] });
  assert.equal(D.stealReady(s, 0), true);
  assert.deepEqual(D.stealPicks(s, 0), ["f1"]);
  const cast = D.castSpell(s, 0, "f1");
  assert.equal(cast.step, "respond", "phép chậm mở chuỗi");
  assert.equal(cast.players[0].orb, 1);
  assert.ok((cast.players[0].spent ?? []).includes(S), "lá vào mộ lúc dùng");
  assert.equal(soulOf(cast, "f1"), null, "chưa nổ thì chưa có linh hồn");
  const done = settle(cast);
  const soul = soulOf(done, "f1");
  assert.ok(soul, "có linh hồn");
  const at = where(done, soul.uid);
  assert.equal(at.side, 0);
  assert.equal(at.slot, 1, "đúng ô cùng hàng");
});

test("Linh hồn: cùng lá, công như quái gốc, thủ/thủ phép 0, máu 1, hành động như quái mới triệu hồi", () => {
  const strong = mon("f1", BULL, 0, { atk: 7 });
  const done = steal(board({ foeField: [strong] }), "f1");
  const soul = soulOf(done, "f1");
  assert.equal(soul.cardId, BULL);
  assert.equal(soul.atk, 7, "công hiện có của quái gốc");
  assert.equal(soul.hp, 1);
  assert.equal(soul.maxHp, 1);
  const shown = D.visibleStats(soul, done.players[0].field);
  assert.equal(shown.def, 0);
  assert.equal(shown.mdef, 0);
  assert.equal(soul.dim, false);
  assert.ok(!soul.used);
  assert.equal(D.cannotAct(soul), false);
  assert.equal(done.players[0].summons, 0, "không tính lượt triệu hồi");
});

test("Quái gốc ở yên sân đối thủ, bị giải giới và trói chân", () => {
  const done = steal(board({ foeField: [mon("f1", BULL, 0, { atk: 7 })] }), "f1");
  const at = where(done, "f1");
  assert.equal(at.side, 1);
  assert.equal(at.slot, 0);
  assert.ok(at.mon.disarm, "giải giới");
  assert.equal(at.mon.atk, 5, "giải giới: về chỉ số gốc");
  assert.equal(at.mon.reft, soulOf(done, "f1").uid);
  assert.equal(D.cannotAct(at.mon), true, "trói chân: không hành động, không chặn");
});

test("Hàng sau: linh hồn đứng hàng sau; ô trùng bị chiếm thì ô trống gần nhất cùng hàng", () => {
  const done = steal(board({ myField: [null, null, null, null, mon("m4", ONE, 4)], foeField: [null, null, null, null, mon("f4", BULL, 4)] }), "f4");
  const at = where(done, soulOf(done, "f4").uid);
  assert.equal(at.side, 0);
  assert.ok(at.slot === 3 || at.slot === 5, `ô ${at.slot}`);
  assert.equal(at.mon.row, "back");
});

test("Hàng cùng bên mình hết ô: không nhắm được, không trừ mana", () => {
  const s = board({ myField: [mon("m0", ONE, 0), mon("m1", ONE, 1), mon("m2", ONE, 2)], foeField: [mon("f0", BULL, 0), null, null, mon("f3", BULL, 3)] });
  assert.deepEqual(D.stealPicks(s, 0), ["f3"], "chỉ quái hàng sau (bên mình hàng sau còn ô)");
  const tried = D.castSpell(s, 0, "f0");
  assert.equal(tried.step, "main");
  assert.equal(tried.players[0].orb, 3);
});

test("Thiếu mana: không dùng được", () => {
  const s = board({ orb: 1, foeField: [mon("f0", BULL, 0)] });
  assert.equal(D.stealReady(s, 0), false);
  assert.equal(D.castSpell(s, 0, "f0").players[0].orb, 1);
});

test("Không nhắm quái ẩn mình, token (Tế lễ của ác quỷ, Mũ), quái đang bị đánh cắp, linh hồn", () => {
  const hidden = mon("f0", BULL, 0, { lurk: { left: 3 } });
  const altar = { ...mon("f1", ONE, 1), cardId: D.ALTAR_TOKEN, atk: 0, def: 0, mdef: 0 };
  const hat = { ...mon("f2", ONE, 2), cardId: "mu" };
  const taken = mon("f3", BULL, 3, { reft: "x" });
  const soul = mon("f4", BULL, 4, { wraith: { of: "zz" }, hp: 1, maxHp: 1 });
  const s = board({ foeField: [hidden, altar, hat, taken, soul] });
  assert.deepEqual(D.stealPicks(s, 0), []);
  assert.equal(D.stealReady(s, 0), false);
  assert.equal(D.castSpell(s, 0, "f0").players[0].orb, 3);
});

test("Linh hồn là token không sao (chủ game 19/12): không làm quái 1 sao để hiến (Long thần hoàn), không làm vật hiến Nghi thức", () => {
  const done = steal(board({ foeField: [mon("f1", ONE, 0)] }), "f1");
  const soul = soulOf(done, "f1");
  assert.ok(soul, done.live);
  assert.ok(!D.dragonOfferPicks(done, 0, "zz").includes(soul.uid), "linh hồn không phải quái 1 sao");
  assert.ok(!D.chaosOffers(done, 0).includes(`f:${soul.uid}`), "linh hồn không trong 1-3 sao");
});

test("Linh hồn bị tiêu diệt: biến mất, không vào mộ; quái gốc trở về, giữ máu hiện tại", () => {
  let s = steal(board({ foeField: [mon("f0", BULL, 0, { hp: 4 }), mon("f1", BULL, 1)] }), "f0");
  const soul = soulOf(s, "f0");
  const graves = [s.players[0].spent.length, s.players[1].spent.length];
  s = { ...s, turn: 1, round: 1, step: "main", pending: null, hold: null };
  s = settle(D.attackMonster(s, "f1", soul.uid));
  assert.equal(where(s, soul.uid), null, "linh hồn đã mất");
  assert.deepEqual([s.players[0].spent.length, s.players[1].spent.length], graves, "không vào mộ bên nào");
  const back = where(s, "f0").mon;
  assert.equal(back.reft, undefined);
  assert.equal(back.disarm, undefined);
  assert.equal(back.hp, 4, "giữ máu hiện tại");
  assert.equal(D.cannotAct(back), false);
});

test("Quái gốc chết: linh hồn biến mất, không vào mộ", () => {
  let s = steal(board({ myField: [mon("m0", BULL, 0, { atk: 9 })], foeField: [null, mon("f1", ONE, 1)] }), "f1");
  const soul = soulOf(s, "f1");
  assert.ok(soul);
  s = { ...s, turn: 0, round: 0, step: "main", pending: null, hold: null };
  s = settle(D.attackMonster(s, "m0", "f1"));
  assert.equal(where(s, "f1"), null, "quái gốc chết");
  assert.equal(where(s, soul.uid), null, "linh hồn mất theo");
  assert.ok(s.players[1].spent.includes(ONE), "quái gốc vào mộ chủ nó");
  assert.ok(!s.players[0].spent.includes(ONE), "linh hồn không vào mộ người dùng lá");
});

test("Hết vòng không gỡ: quái gốc vẫn bị giải giới và trói chân", () => {
  let s = steal(board({ foeField: [mon("f0", BULL, 0)] }), "f0");
  for (let i = 0; i < 4; i += 1) s = D.endTurn(s);
  const at = where(s, "f0").mon;
  assert.ok(at.reft, "vẫn bị đánh cắp");
  assert.ok(at.disarm, "vẫn giải giới");
  assert.ok(soulOf(s, "f0"), "linh hồn còn");
});

test("Giải trừ (Mưa ma thuật của đối thủ) không gỡ được", () => {
  let s = steal(board({ foeField: [mon("f0", BULL, 0)], foeHand: ["mua-ma-thuat"] }), "f0");
  s = { ...s, turn: 1, round: 1, step: "main", pending: null, hold: null };
  s = settle(D.castSpell(s, 0, null));
  assert.ok(!s.players[1].hand.includes("mua-ma-thuat"), "đối thủ đã dùng Mưa ma thuật");
  const at = where(s, "f0").mon;
  assert.ok(at.reft && at.disarm, "vẫn bị giải giới + trói chân");
});

test("Khiên phép đỡ trọn: không có linh hồn, quái gốc không bị đánh cắp, khiên mất", () => {
  const s = steal(board({ foeField: [mon("f0", BULL, 0, { spellWard: 2 })] }), "f0");
  assert.equal(soulOf(s, "f0"), null);
  const at = where(s, "f0").mon;
  assert.equal(at.reft, undefined);
  assert.equal(at.disarm, undefined);
  assert.equal(at.spellWard, undefined);
  assert.equal(s.players[0].field.filter(Boolean).length, 0, "sân mình không còn linh hồn");
});

test("Máy dùng được Đánh cắp linh hồn khi có lợi", () => {
  const s0 = board({ foeField: [mon("p0", BULL, 0, { atk: 7 })] });
  // Đổi vai: máy (bên 1) cầm lá, người chơi (bên 0) có quái mạnh.
  const players = [
    { ...s0.players[0], hand: [], tolls: [], field: field([mon("p0", BULL, 0, { atk: 7 })]) },
    { ...s0.players[1], hand: [S], tolls: [false], field: field([]), orb: 3 },
  ];
  const s = { ...s0, players, mode: "ai", turn: 1, round: 1 };
  assert.equal(D.stealReady(s, 1), true);
  const act = B.brainChoose(s, 3000);
  assert.deepEqual(act?.slice(0, 3), ["spell", 0, "p0"], `máy chọn ${JSON.stringify(act)}`);
});

await server.close();
if (failed) {
  console.log(`${failed} bài sai`);
  process.exit(1);
}
console.log("Tất cả bài đúng");
