// Luật Thay đổi trái tim (C1a, chủ game 19/12): phép chậm 1 mana. Chọn 1 quái đồng minh và 1 kẻ địch từ 2 sao trở xuống;
// phép nổ thì 2 quái hoán đổi ô và đổi chủ, được cấp lại đầy đủ hành động, dùng tuỳ ý (kể cả hiến tế, ngoại lệ luật vòng)
// tới hết lượt chung rồi về chủ cũ, ô cũ (bị chiếm thì ô trống đầu tiên cùng hàng). Không tính quái token; quái địch ẩn
// mình không chọn được; phép còn chờ mà 1 trong 2 quái hết hợp lệ thì cả phép mất hiệu lực.
// Chạy từ thư mục repo: node scripts/change-heart-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const S = await server.ssrLoadModule("/src/lib/spell-kinds.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");

const H = "thay-doi-trai-tim";
const ONE = "may-chem"; // 1 sao, không skill
const TWO = "mo-voi-ma-mut"; // 2 sao
const THREE = "ke-giam-ho-linh-hon"; // 3 sao
const SIX = "mat-do-tan-pha"; // 6 sao (không còn chọn được làm đồng minh)
const FOUR = "dau-si-bo-tot"; // 4 sao, hiến được 1 quái

const mon = (uid, cardId, slot) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, ...(slot >= 3 ? { row: "back" } : {}), dim: false, used: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, copy: false };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);

function board({ myField = [], foeField = [], orb = 3, stars = 2, myHand = [], foeHand = [], foeStars = 2 } = {}) {
  const s = D.createDuel({ monsters: [ONE, ONE, ONE], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand: [H], tolls: [false], reserve: myHand.map(pile), order: undefined, spent: [], field: field(myField), orb, flask: 0, stars, summons: 0 }
      : { ...p, hand: [], tolls: [], reserve: foeHand.map(pile), order: undefined, spent: [], field: field(foeField), orb: 3, flask: 0, stars: foeStars, summons: 0 },
  );
  return { ...s, players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}

function pass(s) {
  let next = s;
  for (let i = 0; i < 6 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
}

const resolve = (s, ally, foe) => pass(D.castSpell(s, 0, foe, false, ally));

const where = (s, uid) => {
  for (const side of [0, 1]) {
    const slot = s.players[side].field.findIndex((m) => m?.uid === uid);
    if (slot >= 0) return { side, slot, mon: s.players[side].field[slot] };
  }
  return null;
};

/** Hết lượt chung: cả hai bên bấm chuyển lượt. */
function endRound(s) {
  let next = D.endTurn(s);
  next = D.endTurn(next);
  return next;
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

test("Lá có trong catalog: phép chậm 1 mana, vào gói/kho (không ở WAITING_CARDS)", () => {
  const card = C.spellCard(H);
  assert.ok(card, "có lá");
  assert.equal(card.gems, 1);
  assert.equal(S.spellSpeed(H), "slow");
  assert.ok(!C.WAITING_CARDS.has(H));
  assert.ok(C.SPELLS.some((c) => c.id === H));
});

test("Mục tiêu: cả đồng minh lẫn địch chỉ từ 2 sao trở xuống, không token, không ẩn mình", () => {
  const s = board({
    myField: [mon("a2", TWO, 0), mon("a6", SIX, 3), { ...mon("ac", ONE, 1), copy: true }, { ...mon("ken", ONE, 2), cardId: "ken-ngai" }],
    foeField: [mon("f1", ONE, 0), mon("f2", TWO, 1), mon("f3", THREE, 2), { ...mon("fl", ONE, 3), lurk: { left: 2 } }, { ...mon("fc", TWO, 4), copy: true }, { ...mon("mu", ONE, 5), cardId: "mu" }],
  });
  assert.deepEqual(D.changeAllies(s, 0), ["a2"], "bản sao và Kén ngài không chọn được");
  assert.deepEqual(D.changeFoes(s, 0).sort(), ["f1", "f2"], "3 sao, ẩn mình, bản sao, Mũ không chọn được");
  assert.equal(D.changeReady(s, 0, 0), true);
});

test("Quái token không sao (Chân kén, Tế lễ của ác quỷ, linh hồn bị đánh cắp) không chọn được (chủ game 19/12)", () => {
  const s = board({
    myField: [mon("a1", ONE, 0), { ...mon("ak", ONE, 1), cardId: "chan-ken" }, { ...mon("aw", ONE, 2), wraith: { of: "zz" } }],
    foeField: [mon("f1", ONE, 0), { ...mon("ft", ONE, 1), cardId: "te-le-cua-ac-quy" }, { ...mon("fk", ONE, 2), cardId: "chan-ken" }],
  });
  assert.deepEqual(D.changeAllies(s, 0), ["a1"]);
  assert.deepEqual(D.changeFoes(s, 0), ["f1"]);
});

test("Thiếu 1 trong 2 mục tiêu thì không dùng được, không trừ gì", () => {
  const noFoe = board({ myField: [mon("a", ONE, 0)], foeField: [mon("f3", THREE, 0)] });
  assert.equal(D.changeReady(noFoe, 0, 0), false);
  const tried = D.castSpell(noFoe, 0, "f3", false, "a");
  assert.equal(tried.players[0].hand.length, 1);
  assert.equal(tried.players[0].orb, 3);
  const noAlly = board({ myField: [{ ...mon("t", ONE, 0), copy: true }], foeField: [mon("f1", ONE, 0)] });
  assert.equal(D.changeReady(noAlly, 0, 0), false);
  const poor = board({ myField: [mon("a", ONE, 0)], foeField: [mon("f1", ONE, 0)], orb: 0 });
  assert.equal(D.changeReady(poor, 0, 0), false, "không đủ mana");
});

test("Thi triển: trừ 1 mana, chờ trong chuỗi (chưa đổi); nổ thì hoán đổi ô, đổi chủ, cấp lại hành động", () => {
  const s = board({ myField: [null, { ...mon("a", TWO, 1), used: true, dim: true, knack: 1 }], foeField: [null, null, null, null, { ...mon("f", TWO, 4), used: true, dim: true }] });
  const cast = D.castSpell(s, 0, "f", false, "a");
  assert.equal(cast.step, "respond", "phép chậm mở chuỗi");
  assert.equal(cast.players[0].orb, 2);
  assert.equal(cast.pending.cardId, H);
  assert.equal(where(cast, "a").side, 0, "chưa nổ thì chưa đổi");
  assert.ok(cast.players[0].spent.includes(H), "lá vào mộ");
  const done = pass(cast);
  const a = where(done, "a");
  const f = where(done, "f");
  assert.deepEqual([a.side, a.slot], [1, 4], "đồng minh sang đúng ô của địch");
  assert.deepEqual([f.side, f.slot], [0, 1], "địch sang đúng ô của đồng minh");
  assert.deepEqual(a.mon.mind, { from: 0, slot: 1, heart: true });
  assert.deepEqual(f.mon.mind, { from: 1, slot: 4, heart: true });
  for (const m of [a.mon, f.mon]) {
    assert.equal(m.used, false);
    assert.equal(m.dim, false);
    assert.equal(m.knack, undefined);
  }
  assert.equal(a.mon.row, "back", "đồng minh sang hàng sau theo ô mới");
  assert.equal(f.mon.row, undefined, "địch sang hàng trước theo ô mới");
});

test("Không gỡ khống chế: quái đang choáng vẫn choáng sau khi đổi", () => {
  const s = board({ myField: [mon("a", ONE, 0)], foeField: [{ ...mon("f", ONE, 0), stun: 1, chain: 1 }] });
  const done = resolve(s, "a", "f");
  const f = where(done, "f");
  assert.equal(f.side, 0);
  assert.equal(f.mon.stun, 1);
  assert.equal(f.mon.chain, 1);
});

test("Ngoại lệ luật vòng: bên không giữ token vẫn tấn công được bằng quái vừa đổi chủ, quái thường thì không", () => {
  const s = board({ myField: [mon("a", ONE, 0), mon("me", ONE, 1)], foeField: [mon("f", ONE, 0), mon("fo", ONE, 1)] });
  const done = resolve(s, "a", "f");
  assert.equal(done.turn, 1, "phép chậm xong nhường lượt");
  assert.equal(D.attackRound(done), 0, "token vẫn ở bên dùng phép");
  assert.equal(D.heartFree(where(done, "a").mon), true);
  const ROUND = "Chưa đến vòng của bạn, không được tấn công";
  const plain = D.attackMonster(done, "fo", "me");
  assert.ok(plain.live.includes(ROUND), `quái thường của bên không giữ token không đánh được: ${plain.live}`);
  assert.ok(D.attackFace(done, "fo").live.includes(ROUND));
  const borrowed = D.attackMonster(done, "a", "me");
  assert.ok(!borrowed.live.includes(ROUND));
  assert.ok(borrowed.pending?.kind === "melee" || borrowed.players[0].field[1]?.hp !== done.players[0].field[1].hp, "quái đổi chủ đánh được");
  const face = D.attackFace(done, "a");
  assert.ok(!face.live.includes(ROUND));
  assert.ok(face.pending || face.players[0].hp !== done.players[0].hp, "quái đổi chủ đánh người chơi được");
});

test("Ngoại lệ luật vòng cho skill gây sát thương: quái đổi chủ dùng được ở vòng không giữ token", () => {
  const s = board({ myField: [mon("a", "rong-con", 0), mon("me", ONE, 1)], foeField: [mon("f", ONE, 0), mon("fo", "rong-con", 1)] });
  const done = resolve(s, "a", "f");
  assert.equal(done.turn, 1);
  const ROUND = "Chưa đến vòng của bạn, không được tấn công";
  assert.ok(D.declareSkill(done, "fo", "me", 0).live.includes(ROUND), "quái thường không dùng được");
  const shot = D.declareSkill(done, "a", "me", 0);
  assert.ok(!shot.live.includes(ROUND));
  assert.ok(shot.step === "respond" || shot.players[1].orb !== done.players[1].orb, "quái đổi chủ dùng được skill");
});

test("Hết lượt chung: cả hai về đúng ô cũ bên chủ cũ, hết dấu đổi chủ", () => {
  const s = board({ myField: [null, mon("a", ONE, 1)], foeField: [null, null, mon("f", TWO, 2)] });
  const next = endRound(resolve(s, "a", "f"));
  const a = where(next, "a");
  const f = where(next, "f");
  assert.deepEqual([a.side, a.slot], [0, 1]);
  assert.deepEqual([f.side, f.slot], [1, 2]);
  assert.equal(a.mon.mind, undefined);
  assert.equal(f.mon.mind, undefined);
});

test("Ô cũ bị chiếm lúc về: vào ô trống đầu tiên cùng hàng", () => {
  const s = board({ myField: [null, mon("a", ONE, 1)], foeField: [mon("f", ONE, 0)] });
  let next = resolve(s, "a", "f");
  // Quái mượn `f` (đang ở ô 1 bên mình) bị thay bằng 1 quái mới của mình ở đúng ô 1.
  const me = next.players[0];
  next = { ...next, players: [{ ...me, field: me.field.map((m, i) => (i === 1 ? mon("n", ONE, 1) : m)) }, next.players[1]] };
  next = endRound(next);
  const a = where(next, "a");
  assert.deepEqual([a.side, a.slot], [0, 0], "ô 0 là ô trống đầu tiên hàng trước");
});

test("Phép còn chờ mà quái địch chết: cả phép mất hiệu lực, không ai đổi chủ", () => {
  const s = board({ myField: [mon("a", ONE, 0)], foeField: [mon("f", ONE, 0)] });
  const cast = D.castSpell(s, 0, "f", false, "a");
  const foe = cast.players[1];
  const gone = { ...cast, players: [cast.players[0], { ...foe, field: foe.field.map((m) => (m?.uid === "f" ? null : m)) }] };
  const done = pass(gone);
  assert.equal(where(done, "a").side, 0, "đồng minh không bị đổi");
  assert.equal(where(done, "a").mon.mind, undefined);
  assert.equal(done.players[0].orb, 2, "mana đã trả không hoàn");
});

test("Phép còn chờ mà đồng minh rời sân: cả phép mất hiệu lực", () => {
  const s = board({ myField: [mon("a", ONE, 0)], foeField: [mon("f", ONE, 0)] });
  const cast = D.castSpell(s, 0, "f", false, "a");
  const me = cast.players[0];
  const gone = { ...cast, players: [{ ...me, field: me.field.map((m) => (m?.uid === "a" ? null : m)) }, cast.players[1]] };
  const done = pass(gone);
  assert.equal(where(done, "f").side, 1);
  assert.equal(where(done, "f").mon.mind, undefined);
});

test("Phép còn chờ mà quái địch lên từ 3 sao: cả phép mất hiệu lực", () => {
  const s = board({ myField: [mon("a", ONE, 0)], foeField: [mon("f", ONE, 0)] });
  const cast = D.castSpell(s, 0, "f", false, "a");
  const foe = cast.players[1];
  const grown = { ...cast, players: [cast.players[0], { ...foe, field: foe.field.map((m) => (m?.uid === "f" ? { ...m, cardId: THREE } : m)) }] };
  const done = pass(grown);
  assert.equal(where(done, "a").side, 0);
  assert.equal(where(done, "f").side, 1);
});

test("Đang mượn mà 1 quái chết: lá vào mộ chủ gốc, quái còn lại vẫn về chủ cũ lúc hết lượt", () => {
  const s = board({ myField: [mon("a", ONE, 0)], foeField: [mon("f", ONE, 0)] });
  let next = resolve(s, "a", "f");
  assert.equal(next.turn, 1);
  // Đối thủ dùng Huỷ diệt lên quái đang mượn của mình (đồng minh `a` của bên 0, đang ở sân bên 1).
  next = { ...next, players: [{ ...next.players[0], hand: ["huy-diet"], tolls: [false], orb: 3 }, next.players[1]], turn: 0 };
  next = pass(D.castSpell(next, 0, "a"));
  assert.equal(where(next, "a"), null, "đã chết");
  assert.ok(next.players[0].spent.includes(ONE), "mộ chủ gốc (bên 0) có lá");
  assert.ok(!next.players[1].spent.includes(ONE), "mộ bên đang giữ không có");
  next = endRound({ ...next, turn: next.turn });
  const f = where(next, "f");
  assert.deepEqual([f.side, f.slot], [1, 0], "quái còn lại vẫn về chủ cũ");
  assert.equal(f.mon.mind, undefined);
});

test("Hiến tế quái mượn được: lá vào mộ chủ gốc", () => {
  const s = board({ myField: [mon("a", ONE, 0)], foeField: [mon("f", TWO, 0)], orb: 5, stars: 7, myHand: [FOUR] });
  let next = { ...resolve(s, "a", "f"), turn: 0 };
  const slot = where(next, "f").slot;
  const done = D.summonVow(next, 0, slot, ["f"]);
  assert.equal(where(done, "f"), null, "đã bị hiến");
  assert.equal(done.players[0].field[slot]?.cardId, FOUR);
  assert.ok(done.players[1].spent.includes(TWO), "mộ chủ gốc có lá");
});

test("Quái đổi chủ làm nguyên liệu hiến tế được", () => {
  const s = board({ myField: [mon("a2", TWO, 0)], foeField: [mon("f", ONE, 0)], foeHand: [FOUR], foeStars: 7 });
  let next = resolve(s, "a2", "f");
  assert.equal(next.turn, 1);
  next = { ...next, players: [next.players[0], { ...next.players[1], orb: 5 }] };
  const slot = where(next, "a2").slot;
  const done = D.summonVow(next, 0, slot, ["a2"]);
  assert.equal(where(done, "a2"), null, "quái 6 sao bị hiến");
  assert.equal(done.players[1].field[slot]?.cardId, FOUR);
  assert.ok(done.players[0].spent.includes(TWO), "mộ chủ gốc có lá");
});

test("Quái đang đổi chủ không bị chọn lại, không bị Tẩy não", () => {
  const s = board({ myField: [mon("a", ONE, 0), mon("b", ONE, 1)], foeField: [mon("f", ONE, 0), mon("g", ONE, 1)] });
  const done = { ...resolve(s, "a", "f"), turn: 0 };
  assert.ok(!D.changeAllies(done, 0).includes("f"));
  assert.ok(!D.changeFoes(done, 0).includes("a"));
  assert.ok(!D.mindPicks(done, 0).includes("a"));
});

test("Máy dùng lá không kẹt: brainChoose trả nước hợp lệ", () => {
  const s = board({ myField: [mon("a", ONE, 0)], foeField: [mon("f", TWO, 0)] });
  const flipped = { ...s, players: [s.players[1], s.players[0]], turn: 1, round: 1 };
  const act = B.brainChoose(flipped, 300);
  assert.ok(act === null || Array.isArray(act));
});

await server.close();
if (failed) {
  console.log(`${failed} FAIL`);
  process.exit(1);
}
console.log("Thay đổi trái tim: tất cả đạt");
