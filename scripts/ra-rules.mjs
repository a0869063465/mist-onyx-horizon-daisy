// Dực Thần Long Ra (chủ game 15/12): hiến đúng 4 quái để triệu hồi (nhận 50% chỉ số hiện tại, máu phải > 0, hiến thêm
// được người chơi), Ảo thần (phép sát thương / đòn tiêu diệt vô hiệu, đối thủ không đưa rời sân được, bất lợi hết cuối
// lượt, hồi sinh chỉ 1 lượt), Hiến tế tăng cường, Hợp nhất sinh mệnh, Phượng hoàng bất tử, rời sân còn sống thì công + máu
// thành máu người chơi, quái 7–8 sao không lên sân bằng Hoán đổi.
// Chạy từ thư mục repo: node scripts/ra-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const RA = "duc-than-long-ra";
const A = "khong-lo-mot-mat";
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, blocksLeft: 1, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, stance: "attack", stanceUsed: false, ...extra };
};
// Vật tế chuẩn: 2/1/1/4 mỗi con.
const feeder = (uid, slot, extra) => mon(uid, A, slot, { atk: 2, def: 1, mdef: 1, hp: 4, maxHp: 4, ...extra });
const pileOf = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);

/** Phe 0 ở lượt chính, có 4 vật tế; phe 1 có 2 quái. */
function board({ mine, theirs, reserve = [pileOf(RA)], hand0 = [], hand1 = [], orb0 = 5, orb1 = 5, hp0 = 20 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho", "suoi-nguon-sinh-menh"] }, "test");
  const own = mine ?? [feeder("f0", 0), feeder("f1", 1), feeder("f2", 2), feeder("f3", 3)];
  const foe = theirs ?? [mon("e0", A, 0, { atk: 3, def: 0, mdef: 0, hp: 5, maxHp: 5 }), mon("e1", A, 1, { atk: 3, def: 0, mdef: 0, hp: 5, maxHp: 5 })];
  const players = s.players.map((p, i) => ({
    ...p,
    hand: i === 0 ? hand0 : hand1,
    tolls: [],
    reserve: i === 0 ? reserve : [],
    field: field(i === 0 ? own : foe),
    orb: i === 0 ? orb0 : orb1,
    flask: 0,
    stars: 7,
    hp: i === 0 ? hp0 : 20,
    summons: 0,
    env: undefined,
    sea: false,
    spent: [],
  }));
  return { ...s, players, turn: 0, round: 0, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
const ra = (s, side = 0) => s.players[side].field.find((m) => m?.cardId === RA) ?? null;
const settle = (s) => { for (let i = 0; i < 10 && s.step === "respond"; i += 1) s = D.passResponse(s); return s; };
const feed4 = ["f0", "f1", "f2", "f3"];
/** Ra đứng sẵn trên sân phe `side` với chỉ số cho trước. */
const onField = (uid, slot, stats) => mon(uid, RA, slot, stats);

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Triệu hồi thường bị chặn: cần đúng 4 quái hiến tế", () => {
  const s = board({ mine: [feeder("f0", 0)] });
  const next = D.summon(s, 0, 4);
  assert.equal(ra(next), null);
  assert.match(next.live ?? "", /4 quái thú hiến tế/);
});

test("Hiến 3 quái thì không triệu hồi được", () => {
  const next = D.summonRa(board(), 0, 4, ["f0", "f1", "f2"]);
  assert.equal(ra(next), null, next.live);
});

test("Hiến đúng 4 quái: Ra nhận 50% chỉ số hiện tại, vật tế vào mộ, tính lượt triệu hồi", () => {
  const next = D.summonRa(board(), 0, 0, feed4);
  const r = ra(next);
  assert.ok(r, next.live);
  // Tổng 8/4/4/16 → +4/+2/+2/+8; gốc 2/0/0/-2.
  assert.deepEqual([r.atk, r.def, r.mdef, r.hp, r.maxHp], [6, 2, 2, 6, 6]);
  for (const uid of feed4) assert.equal(find(next, uid), null, uid);
  assert.equal(next.players[0].spent.filter((id) => id === A).length, 4, "4 vật tế vào mộ");
  assert.equal(next.players[0].summons, 1);
  assert.equal(next.players[0].orb, 5, "0 mana");
});

test("Máu Ra phải > 0; hiến người chơi (tính 2) thì đủ (nửa thành công, nửa thành máu)", () => {
  const weak = [0, 1, 2, 3].map((i) => feeder(`f${i}`, i, { hp: 1, maxHp: 1 }));
  const fail = D.summonRa(board({ mine: weak }), 0, 0, feed4);
  assert.equal(ra(fail), null, "4 máu → +2 → máu 0");
  const ok = D.summonRa(board({ mine: weak }), 0, 0, ["f0", "f1", "face"]);
  const r = ra(ok);
  assert.ok(r, ok.live);
  assert.equal(ok.players[0].hp, 1, "người chơi chừa 1 máu");
  // 2 quái 2 công 1 máu: +2 công, +1 máu; 19 máu hiến → +10 công, +10 máu.
  assert.equal(r.atk, 2 + 2 + 10);
  assert.equal(r.hp, -2 + 1 + 10);
});

test("Hiến tế tăng cường: dùng nhiều lần, không tính hành động", () => {
  const s = board({ mine: [onField("ra", 0, { atk: 6, hp: 6, maxHp: 6 }), feeder("f1", 1), feeder("f2", 2)] });
  let next = D.useSkill(s, "ra", "f1", 0);
  next = D.useSkill(next, "ra", "f2", 0);
  const r = find(next, "ra");
  // Mỗi lần: 50% của 2/1/1/4, làm tròn → +1/+1/+1/+2.
  assert.deepEqual([r.atk, r.def, r.mdef, r.hp], [8, 2, 2, 10], next.live);
  assert.equal(find(next, "f1"), null);
  assert.ok(!r.used, "không tính hành động");
  assert.equal(next.turn, 0, "không nhường lượt");
});

test("Hợp nhất sinh mệnh: 20 máu → còn 1, +10 công +10 máu", () => {
  const s = board({ mine: [onField("ra", 0, { atk: 6, hp: 6, maxHp: 6 })] });
  const next = D.useSkill(s, "ra", null, 1);
  assert.equal(next.players[0].hp, 1, next.live);
  const r = find(next, "ra");
  assert.deepEqual([r.atk, r.hp], [16, 16]);
});

test("Phượng hoàng bất tử: 4 mana, tiêu diệt sạch quái địch, không đánh người chơi", () => {
  const s = board({ mine: [onField("ra", 0, { atk: 6, hp: 6, maxHp: 6 })] });
  const next = settle(D.useSkill(s, "ra", null, 2));
  assert.equal(next.players[0].orb, 1, next.live);
  assert.equal(next.players[1].field.filter(Boolean).length, 0, next.live);
  assert.equal(next.players[1].hp, 20);
});

test("Ảo thần: Huỷ diệt không tiêu diệt được Ra", () => {
  const s = { ...board({ theirs: [onField("ra", 0, { atk: 6, hp: 6, maxHp: 6 })], hand1: ["huy-diet"], orb1: 9 }), turn: 1, round: 1 };
  const next = settle(D.castSpell(s, 0, "ra"));
  assert.ok(find(next, "ra"), next.live);
  assert.equal(find(next, "ra").hp, 6);
});

test("Ảo thần: phép sát thương (Sấm sét tận thế) không gây sát thương lên Ra", () => {
  const s = { ...board({ theirs: [onField("ra", 0, { atk: 6, hp: 6, maxHp: 6 })], hand1: ["sam-set-tan-the"], orb1: 9 }), turn: 1, round: 1 };
  const next = settle(D.castSpell(s, 0, null));
  assert.equal(find(next, "ra")?.hp, 6, next.live);
});

test("Ảo thần: Nổi gió và Tẩy não không chọn được Ra", () => {
  const s = board({ theirs: [onField("ra", 0, { atk: 6, hp: 6, maxHp: 6 }), mon("x", A, 1)] });
  assert.ok(!D.windTargets(s, 0).includes("ra"));
  assert.ok(!D.mindPicks(s, 0).includes("ra"));
});

test("Ảo thần: bất lợi trên Ra hết vào cuối lượt", () => {
  let s = board({ mine: [onField("ra", 0, { atk: 6, hp: 6, maxHp: 6, curse: true, vulnerable: 2 })], orb0: 1, orb1: 1 });
  for (let i = 0; i < 6 && (find(s, "ra")?.curse || find(s, "ra")?.vulnerable); i += 1) s = settle(D.endTurn(s));
  assert.ok(!find(s, "ra").curse && !find(s, "ra").vulnerable, s.live);
});

test("Ra rời sân bằng hiệu ứng phe mình (Hoán đổi về tay): công + máu thành máu người chơi", () => {
  const s = { ...board({ mine: [onField("ra", 0, { atk: 6, hp: 7, maxHp: 7 })], reserve: [pileOf(A)] }), swap: { side: 0 } };
  let next = D.pickSwap(s, "f:ra");
  next = D.pickSwap(next, "r:0");
  assert.equal(find(next, "ra"), null, next.live);
  assert.equal(next.players[0].hp, 13, next.live);
});

test("Quái 7–8 sao không lên sân bằng Hoán đổi", () => {
  const s = { ...board({ mine: [feeder("f0", 0)], reserve: [pileOf(RA)] }), swap: { side: 0 } };
  let next = D.pickSwap(s, "f:f0");
  next = D.pickSwap(next, "r:0");
  assert.equal(ra(next), null, next.live);
});

test("Hồi sinh Ra: phải chọn vật tế để máu > 0, chỉ sống 1 lượt", () => {
  const base = board({ mine: [feeder("f0", 0), feeder("f1", 1)], hand0: ["hoi-sinh-quai-thu"] });
  const s = { ...base, players: [{ ...base.players[0], spent: [RA] }, base.players[1]] };
  const bare = D.castSpell(s, 0, null, false, D.reviveCode({ from: 0, cardId: RA, slot: 2 }));
  assert.match(bare.live ?? "", /lớn hơn 0/);
  const next = settle(D.castSpell(s, 0, null, false, D.reviveCode({ from: 0, cardId: RA, slot: 2, feed: ["f0", "f1"] })));
  const r = ra(next);
  assert.ok(r, next.live);
  assert.equal(r.revive, 1);
  assert.equal(r.hp, -2 + 4);
  assert.equal(find(next, "f0"), null);
});

// Ảo thần dùng chung (chủ game 16/12): Obelisk, Osiris cùng luật với Ra.
const OBE = "cu-than-binh-obelisk";
const OSI = "than-rong-bau-troi-osiris";
test("Ảo thần không bị Giải giới (cả 3 vị thần)", () => {
  for (const id of [RA, OBE, OSI]) {
    const s = board({ theirs: [mon("g", id, 0, { atk: 4, def: 1, mdef: 1, hp: 6, maxHp: 6 })] });
    const next = D.disarmMon(s, 1, "g", "Giải giới");
    assert.equal(find(next, "g").disarm, undefined, id);
    assert.match(next.live ?? "", /miễn nhiễm/);
  }
});
test("Hồi sinh Obelisk và Osiris cũng chỉ sống 1 lượt", () => {
  for (const id of [OBE, OSI]) {
    const base = board({ hand0: ["hoi-sinh-quai-thu"] });
    const s = { ...base, players: [{ ...base.players[0], field: field([feeder("f0", 0)]), spent: [id] }, base.players[1]] };
    const next = settle(D.castSpell(s, 0, null, false, D.reviveCode({ from: 0, cardId: id, slot: 2 })));
    const g = next.players[0].field.find((m) => m?.cardId === id);
    assert.ok(g, `${id}: ${next.live}`);
    assert.equal(g.revive, 1, id);
  }
});

test("Máy hiến 4 quái để triệu hồi Ra và Obelisk (sân đối thủ trống)", () => {
  for (const id of [RA, OBE]) {
    const base = board({ reserve: [], mine: [] });
    const players = base.players.map((p, i) => ({ ...p, reserve: i === 1 ? [pileOf(id)] : [], field: i === 1 ? field([feeder("m0", 0), feeder("m1", 1), feeder("m2", 2), feeder("m3", 3)].map((m) => ({ ...m, dim: true, used: true }))) : p.field, draws: 1 }));
    let s = { ...base, mode: "ai", players, turn: 1, round: 1 };
    const act = B.brainChoose(s, 800);
    assert.ok(act && (act[0] === "ra" || act[0] === "vow"), `${id}: ${JSON.stringify(act)}`);
    s = settle(B.runAct(s, act));
    assert.ok(s.players[1].field.some((m) => m?.cardId === id), `${id}: ${s.live}`);
  }
});

await server.close();
if (failed) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("ra-rules: đạt hết");
