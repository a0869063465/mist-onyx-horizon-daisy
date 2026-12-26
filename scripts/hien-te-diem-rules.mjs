// Điểm hiến tế lúc TRIỆU HỒI, mọi quái (chủ game 22/12): 1–2 sao 1, 3 sao 1,5, 4–5 sao 2, 6 sao 2,5, 7–8 sao 3; không làm tròn;
// Ảo thần cần tổng >= 4; được dư tối đa 0,5 điểm, thưởng tối đa ở mức của lá. Hiến tế sau khi quái đã trên sân (skill Obelisk, Nghi thức...) đếm theo con. Quái token cấm hiến ở mọi chỗ; người chơi tính 2 điểm lúc triệu hồi Ra.
// Chạy từ thư mục repo: node scripts/hien-te-diem-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const { RA, OBELISK: OB, OSIRIS: OSI } = D;
const A = "khong-lo-mot-mat";
const TOKEN = "te-le-cua-ac-quy";
// Lá bắt buộc hiến tế (Triệu hồi ác ma, Rồng trắng mắt xanh) có bài riêng: `hien-te-bat-buoc-rules.mjs`.
const byStars = (n) => C.MONSTERS.find((c) => c.stars === n && !D.mustOffer(c.id) && !D.godCard(c.id) && !c.still && c.id !== "hiep-si-ho-ve" && c.id !== "te-giac-be-con")?.id ?? (n === 7 ? D.WHITE_DRAGON : null);
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, blocksLeft: 1, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, stance: "attack", stanceUsed: false, ...extra };
};
const pileOf = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
/** Vật tế `n` sao, chỉ số 2/1/1/4; uid s<ô>. */
const fed = (stars) => stars.map((n, slot) => mon(`s${slot}`, n === 0 ? TOKEN : byStars(n), slot, { atk: 2, def: 1, mdef: 1, hp: 4, maxHp: 4 }));
function board({ mine = [], theirs = [], reserve = [], hp0 = 16, turn = 0, orb = 5 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho", "suoi-nguon-sinh-menh"] }, "test");
  const row = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, hand: [], tolls: [], reserve: i === turn ? reserve.map(pileOf) : [], field: row(i === turn ? mine : theirs), orb, flask: 0, stars: 7, hp: i === turn ? hp0 : 16, summons: 0, env: undefined, sea: false, spent: [] }));
  return { ...s, players, turn, round: turn, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const god = (s, id, side = 0) => s.players[side].field.find((m) => m?.cardId === id) ?? null;
const uids = (n) => Array.from({ length: n }, (_, i) => `s${i}`);

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Bảng điểm theo sao", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map(D.offerPoint), [0, 1, 1, 1.5, 2, 2, 2.5, 3, 3]);
});

for (const [label, id] of [["Obelisk", OB], ["Osiris", OSI], ["Ra", RA]]) {
  const call = (stars, picks = uids(stars.length)) => {
    const s = board({ mine: fed(stars), reserve: [id] });
    return id === RA ? D.summonRa(s, 0, 0, picks) : D.summonVow(s, 0, 0, picks);
  };
  test(`${label}: đủ 4 điểm thì lên sân, không làm tròn`, () => {
    for (const stars of [[1, 1, 1, 1], [4, 5], [3, 3, 1], [3, 6], [7, 1], [3, 3, 3], [2, 2, 4], [7, 3], [6, 1, 1], [3, 1, 4]]) assert.ok(god(call(stars), id), `${stars}: ${call(stars).live}`);
    for (const stars of [[1, 1, 1], [3, 4], [3, 1, 1], [6, 1], [7], [4, 1]]) assert.equal(god(call(stars), id), null, String(stars));
    assert.match(call([3, 4]).live, /mới được 3,5/);
  });
  test(`${label}: tổng từ 5 trở lên thì không được`, () => {
    for (const stars of [[1, 1, 1, 1, 1], [4, 4, 1], [7, 4], [7, 7], [3, 3, 4]]) {
      const n = call(stars);
      assert.equal(god(n, id), null, String(stars));
      assert.match(n.live, /quá số quy định/);
    }
  });
  test(`${label}: quái token và linh hồn không hiến được`, () => {
    assert.equal(god(call([4, 4, 0]), id), null);
    assert.equal(god(call([1, 1, 1, 0]), id), null);
    const mine = fed([4, 4]);
    mine[1] = { ...mine[1], wraith: { of: "x" } };
    const s = board({ mine, reserve: [id] });
    assert.ok(!D.vowOffers(s, 0, id).includes("s1"));
    assert.equal(god(id === RA ? D.summonRa(s, 0, 0, uids(2)) : D.summonVow(s, 0, 0, uids(2)), id), null);
  });
}

test("Ra: người chơi tính 2 điểm lúc triệu hồi, chỉ số nhận như cũ, chừa 1 máu", () => {
  const s = board({ mine: fed([1, 1]), reserve: [RA] });
  assert.equal(D.offerTotal(s, 0, ["s0", "s1", "face"]), 4);
  const n = D.summonRa(s, 0, 0, ["s0", "s1", "face"]);
  const r = god(n, RA);
  assert.ok(r, n.live);
  // 2 quái 2/1/1/4: +2/+1/+1/+4; 15 máu người chơi: +8 công, +8 máu; gốc 2/0/0/-2.
  assert.deepEqual([r.atk, r.def, r.mdef, r.hp], [12, 1, 1, 10]);
  assert.equal(n.players[0].hp, 1);
});

test("Ra: người chơi + 1 quái 1 sao (3 điểm), hoặc người chơi còn 1 máu thì chưa đủ; có người chơi tổng cũng không quá 4,5", () => {
  assert.equal(god(D.summonRa(board({ mine: fed([1]), reserve: [RA] }), 0, 0, ["s0", "face"]), RA), null);
  for (const stars of [[1, 1, 1], [1, 1, 1, 1], [7]]) assert.equal(god(D.summonRa(board({ mine: fed(stars), reserve: [RA] }), 0, 0, [...uids(stars.length), "face"]), RA), null, String(stars));
  assert.equal(god(D.summonRa(board({ mine: fed([1, 1]), reserve: [RA], hp0: 1 }), 0, 0, ["s0", "s1", "face"]), RA), null);
  for (const stars of [[1, 1], [1, 3], [4], [6]]) assert.ok(god(D.summonRa(board({ mine: fed(stars), reserve: [RA] }), 0, 0, [...uids(stars.length), "face"]), RA), String(stars));
});

test("Osiris: 4 và 4,5 điểm đều nhận thưởng mức 4, dù bao nhiêu con", () => {
  const want = D.vowReward(4, false);
  for (const stars of [[4, 4], [1, 1, 1, 1], [3, 3, 3], [7, 3]]) {
    const o = god(D.summonVow(board({ mine: fed(stars), reserve: [OSI] }), 0, 0, uids(stars.length)), OSI);
    assert.deepEqual([o.skillUp, o.def, o.vowMend], [want.skill, C.monsterCard(OSI).def + want.guard, want.mend], String(stars));
  }
});

test("Quái thường: thưởng theo điểm (làm tròn trên tổng), tối đa mức của lá; tổng không quá mức đó + 0,5", () => {
  const at = (n, stars) => {
    const id = byStars(n);
    const next = D.summonVow(board({ mine: fed(stars), reserve: [id], orb: 7 }), 0, 0, uids(stars.length));
    const unit = next.players[0].field.find((m) => m && !m.uid.startsWith("s"));
    if (!unit) return next.live;
    return [unit.maxHp - C.monsterCard(id).hp, unit.skillUp ?? 0, unit.vowMend ?? 0];
  };
  const gift = (level) => { const g = D.vowReward(level, false); return [g.hp, g.skill, g.mend]; };
  // 3 sao tối đa 1, 4–5 sao tối đa 2, 6–7 sao tối đa 3.
  const good = [[3, [1], 1], [3, [3], 1], [4, [1], 1], [4, [4], 2], [4, [6], 2], [5, [3], 2], [5, [1, 3], 2], [6, [7], 3], [6, [1, 1, 1], 3], [6, [4, 3], 3], [7, [4], 2], [7, [6], 3], [7, [3, 3], 3]];
  for (const [n, stars, level] of good) assert.deepEqual(at(n, stars), gift(level), `${n} sao hiến ${stars}`);
  for (const [n, stars] of [[3, [4]], [3, [1, 1]], [4, [7]], [5, [3, 3]], [6, [4, 4]], [7, [7, 1]]]) assert.match(at(n, stars), /quá số quy định/, `${n} sao hiến ${stars}`);
  assert.match(at(2, [1]), /không triệu hồi hiến tế được/);
  assert.equal(D.vowCap(D.DARK_MAGE), 3, "Phù Thuỷ Áo Đen 6 sao");
});

test("Skill Obelisk: Nguồn năng lượng đếm theo con, đúng 2 quái bất kể sao, không token", () => {
  const wave = (stars, picks) => {
    const mine = [...fed(stars), mon("ob", OB, stars.length)];
    return D.useSkill(board({ mine }), "ob", null, D.GOD_WAVE_SKILL, false, picks.join(","));
  };
  const on = (s) => Boolean(god(s, OB)?.godWave);
  assert.ok(on(wave([1, 1], uids(2))));
  assert.ok(on(wave([4, 1], uids(2))));
  assert.ok(on(wave([7, 7], uids(2))));
  assert.ok(!on(wave([4, 1], ["s0"])));
  assert.ok(!on(wave([1, 1, 1], uids(3))));
  assert.ok(!on(wave([1, 0], uids(2))));
  assert.ok(!D.godSkillReady(board({ mine: [...fed([3, 0]), mon("ob", OB, 2)] }), "ob", D.GOD_WAVE_SKILL));
  assert.ok(!D.godSkillReady(board({ mine: [...fed([4]), mon("ob", OB, 1)] }), "ob", D.GOD_WAVE_SKILL));
});

test("Skill Obelisk: Cú đấm nhận đúng 1 quái, không nhận token", () => {
  const s = board({ mine: [...fed([1, 0]), mon("ob", OB, 2)] });
  assert.deepEqual(D.godOffers(s, 0, "ob"), ["s0"]);
  assert.ok(god(D.useSkill(s, "ob", null, D.GOD_PUNCH_SKILL, false, "s0"), OB).godPunch);
  assert.ok(!D.godSkillReady(board({ mine: [...fed([0]), mon("ob", OB, 1)] }), "ob", D.GOD_PUNCH_SKILL));
});

test("Ma thuật đa chiều Lần 2: quái token không chọn được", () => {
  const s = board({ mine: fed([1, 0, 4]), reserve: [A] });
  assert.deepEqual(D.multiOfferings(s, 0, "s2"), ["s0", "r:0"]);
});

test("Nghi thức: không nhận token, vẫn đúng 2 con", () => {
  const s = board({ mine: [mon("dm", D.DARK_MAGE, 0), ...fed([1, 1, 3, 0]).slice(1)] });
  assert.deepEqual(D.chaosOffers(s, 0, "dm"), ["f:s1", "f:s2"]);
  assert.ok(D.chaosRite(s, "dm", ["f:s1", "f:s2"]).players[0].chaos);
});

test("Hồi sinh Ra: bao nhiêu vật tế cũng được, nhưng không nhận token", () => {
  const s = board({ mine: fed([1, 1, 0]) });
  assert.deepEqual(D.raFeeds(s, 0), ["s0", "s1", "face"]);
  s.players[0].spent = [RA];
  const cast = { ...s, players: s.players.map((p, i) => (i ? p : { ...p, hand: ["hoi-sinh-quai-thu"], tolls: [false] })) };
  let n = D.castSpell(cast, 0, null, false, D.reviveCode({ from: 0, cardId: RA, slot: null, feed: ["s0", "s1"] }));
  for (let i = 0; i < 10 && n.step === "respond"; i += 1) n = D.passResponse(n);
  assert.ok(god(n, RA), n.live);
  const bad = D.castSpell(cast, 0, null, false, D.reviveCode({ from: 0, cardId: RA, slot: null, feed: ["s0", "s1", "s2"] }));
  assert.match(bad.live, /Vật tế không hợp lệ/);
});

test("Mượn xác hoàn hồn với Ra: token bị bỏ khỏi vật tế", () => {
  const s = board({ mine: fed([0, 1]) });
  s.players[0].spent = [RA, A];
  s.players[0].hand = ["muon-xac-hoan-hon"];
  s.players[0].tolls = [false];
  const ask = { ...s, borrowAsk: { side: 0, hp: 4, dead: A, slot: 3, picks: [RA] } };
  const n = D.answerBorrow(ask, RA, ["s0", "s1"]);
  assert.ok(god(n, RA), n.live);
  assert.ok(n.players[0].field.some((m) => m?.uid === "s0"), "token còn trên sân");
  assert.ok(!n.players[0].field.some((m) => m?.uid === "s1"));
});

test("Token cấm ở mọi chỗ hiến tế: Hiến tế tăng cường, hiến tế tuỳ chọn, Giao kèo với ác quỷ", () => {
  const s = board({ mine: [...fed([0, 1]), mon("ra", RA, 2, { hp: 6, maxHp: 6 })], reserve: [byStars(5)] });
  const boost = D.useSkill(s, "ra", "s0", D.RA_FEED_SKILL);
  assert.ok(boost.players[0].field.some((m) => m?.uid === "s0"), boost.live);
  assert.ok(!D.useSkill(s, "ra", "s1", D.RA_FEED_SKILL).players[0].field.some((m) => m?.uid === "s1"));
  const vow = D.summonVow(s, 0, 3, ["s0"]);
  assert.equal(vow.players[0].summons, 0);
  assert.match(vow.live, /Quái token/);
  assert.equal(D.summonVow(s, 0, 3, ["s1"]).players[0].summons, 1);
  assert.deepEqual(D.dealPicks(s, 0), ["s1", "ra"]);
  const soul = { ...s, players: s.players.map((p, i) => (i ? p : { ...p, field: p.field.map((m) => (m?.uid === "s1" ? { ...m, wraith: { of: "x" } } : m)) })) };
  assert.deepEqual([D.raFeeds(soul, 0, "ra", false), D.dealPicks(soul, 0)], [[], ["ra"]], "linh hồn bị đánh cắp cũng là token");
});

test("Hàm cho bảng chọn: offerCanAdd, offerFits, offerSets", () => {
  const s = board({ mine: fed([1, 1, 1, 1, 7, 0]) });
  assert.ok(D.offerCanAdd(s, 0, ["s0"], "s4", 4));
  assert.ok(!D.offerCanAdd(s, 0, ["s0", "s4"], "s1", 4), "quá 4,5");
  assert.ok(!D.offerCanAdd(s, 0, ["s0"], "s0", 4), "đã chọn");
  assert.equal(D.offerLevel(s, 0, ["s4"], 2), 2);
  assert.ok(!D.offerCanAdd(s, 0, ["s0"], "s5", 4), "token");
  assert.ok(D.offerCanAdd(s, 0, ["s0", "s1"], "face", 4));
  assert.ok(!D.offerCanAdd(s, 0, ["s0", "s4"], "face", 4));
  assert.ok(D.offerFits(s, 0, ["s0", "s4"], 4));
  assert.ok(!D.offerFits(s, 0, ["s0", "s1", "s4"], 4));
  assert.ok(D.offerFits(board({ mine: fed([3, 3, 3]) }), 0, uids(3), 4), "4,5");
  assert.equal(D.offerSets(s, 0, ["s0", "s1", "s2", "s3", "s4", "s5"], 4).length, 5, "4 con 1 sao, hoặc 7 sao + 1 con 1 sao");
});

test("Máy triệu hồi được bằng 2 quái 4 sao, và Ra bằng 2 quái 1 sao + người chơi", () => {
  const moves = (stars, id) => B.mainMoves(board({ mine: fed(stars), reserve: [id], turn: 1 })).filter((m) => (m.act[0] === "vow" || m.act[0] === "ra") && god(m.s, id, 1));
  assert.ok(moves([4, 4], OB).length);
  assert.ok(moves([4, 4], OSI).length);
  assert.ok(moves([1, 1], RA).some((m) => m.act[3].includes("face")));
  assert.equal(moves([3, 4], OB).length, 0);
});

console.log(failed ? `hien-te-diem-rules: ${failed} bài hỏng` : "hien-te-diem-rules: đạt hết");
await server.close();
process.exit(failed ? 1 : 0);
