// Cấm dung hợp quái ĐÃ hành động (chủ game 27/12): quái trên sân đã đánh, đã dùng skill hoặc đã chặn trong lượt chung này thì không làm
// nguyên liệu dung hợp được, ở mọi đường (kéo từ tay, lá giống nhau, trên sân, ba hiệp sĩ). Sang lượt chung sau thì được lại. Chỉ bị
// khống chế, bị đánh, vừa triệu hồi, chỉ Trả đòn (đánh tay hoặc skill), chỉ Điều động hay ra đòn vì Song sát, Tấn công thần tốc thì không tính là đã hành động;
// bị Mê hoặc, Dụ dỗ ép đánh thì có tính (chủ game 28/12).
// Chạy từ thư mục repo: node scripts/cam-dung-hop-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { bamOk } from "./bam-ok.mjs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = bamOk(await server.ssrLoadModule("/src/lib/duel.ts"));
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");
const G = await server.ssrLoadModule("/src/lib/glow.ts");

const GAZ = "vua-huyen-thu-gazelle";
const BER = "berfomet";
const CHIM = "chimera";
const EYE = "khong-lo-mot-mat";
const ARMOR = "khong-lo-mac-giap";
const [KING, GUARD, QUEEN] = ["hiep-si-cua-vua", "hiep-si-ho-ve", "hiep-si-cua-hau"];
const ACE = "hiep-si-huyen-bi";
const HEX = "phu-thuy-ti-hon";
const NOVICE = "phu-thuy-tap-su";
const HARPY = "my-dieu-nhan";
const FLOWER = "hoa-an-thit-nguoi";

const mon = (uid, cardId, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, dim: false, used: false, ...extra };
};
const wall = (uid, extra = {}) => mon(uid, EYE, { atk: 1, def: 0, mdef: 0, hp: 40, maxHp: 40, ...extra });
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
function board(mine, foes = [], { reserve = [], hand = [], turn = 0, foeHand = [], mode = "test" } = {}) {
  const s = D.createDuel({ monsters: ["soi-con", "soi-con", "soi-con"], spells: ["hap-thu-ma-phap"] }, "test");
  const field = (rows) => {
    const f = Array.from({ length: 6 }, () => null);
    for (const [slot, m] of rows) f[slot] = { ...m, ...(slot >= 3 ? { row: "back" } : {}) };
    return f;
  };
  const players = s.players.map((p, i) => ({
    ...p,
    field: field(i === 0 ? mine : foes),
    hp: 40,
    orb: 3,
    flask: 1,
    stars: 7,
    starGems: 0,
    draws: 1,
    hand: i === 0 ? hand : foeHand,
    tolls: [],
    reserve: i === 0 ? reserve : [],
    summons: 0,
    fresh: [],
    fuseGate: undefined,
  }));
  return { ...s, mode, players, turn, round: turn, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3, clock: 3 };
}
/** Bỏ qua mọi đáp tới khi chuỗi xong (không Trả đòn). */
function settle(s, counter = false) {
  for (let n = 0; n < 20; n += 1) {
    if (s.counterAsk) s = counter ? D.pickCounter(s, "phys") : D.skipCounter(s);
    else if (s.step === "respond") s = D.passResponse(s);
    else break;
  }
  assert.equal(s.step, "main", s.live);
  return s;
}
/** Tới quyền bên 0 ở bước chính (bên kia bỏ lượt), giữ nguyên mọi thứ khác. */
const mine = (s) => ({ ...s, turn: 0 });
const done = (before, after) => after.players !== before.players;
const has = (s, id) => s.players[0].field.some((m) => m?.cardId === id);
const mover = (s, act) => B.mainMoves({ ...s, turn: 1, players: [s.players[1], s.players[0]] }).some((move) => (move.act ?? move)[0] === act);
/** Mọi đường dung hợp trên sân của `uids` đều bị cấm. */
function fieldShut(s, uids) {
  const n = D.fuseField(s, uids, 0);
  assert.ok(!done(s, n), "luật từ chối");
  assert.match(n.live, /đã hành động/);
  for (const uid of uids) {
    assert.deepEqual(D.fieldFusionsFor(s, 0, uid), [], `${uid}: danh sách trống`);
    assert.deepEqual(G.fieldFuseWays(s, 0, uid), [], `${uid}: nút trên sân ẩn`);
  }
  assert.ok(!mover(s, "fuseField"), "máy không chọn dung hợp trên sân");
}

let failed = 0;
let count = 0;
function test(name, fn) {
  count += 1;
  try { fn(); console.log("PASS", name); } catch (e) { failed += 1; console.log("FAIL", name, "\n ", e.message); }
}

test("Đối chứng: chưa hành động thì dung hợp được ở cả ba đường, nút và máy đều thấy", () => {
  const s = board([[0, mon("g", GAZ)], [1, mon("b", BER)]]);
  assert.ok(has(D.fuseField(s, ["g", "b"], 0), CHIM));
  assert.equal(G.fieldFuseWays(s, 0, "g").length, 1);
  assert.ok(mover(s, "fuseField"), "máy thấy nước dung hợp trên sân");
  const h = board([[1, mon("b", BER)]], [], { reserve: [pile(GAZ)] });
  assert.ok(has(D.fuseSet(h, 0, CHIM, 1), CHIM));
  assert.equal(D.handFusionsFor(h, 0, 0).length, 1);
  assert.ok(G.fuseGlow(h, 0).uids.has("b") && G.fuseGlow(h, 0).hands.has(0));
  assert.ok(mover(h, "fuseSet"));
});

test("Đã đánh quái: dung hợp trên sân và từ tay đều bị cấm, nút và glow tắt, máy không chọn", () => {
  const s = board([[0, mon("g", GAZ)], [1, mon("b", BER)]], [[0, wall("w")]], { reserve: [pile(GAZ)] });
  const n = mine(settle(D.attackMonster(s, "b", "w")));
  assert.ok(D.actedThisRound(n, "b") && !D.actedThisRound(n, "g"));
  fieldShut(n, ["g", "b"]);
  const f = D.fuseSet(n, 0, CHIM, 1);
  assert.ok(!done(n, f));
  assert.match(f.live, /đã hành động/);
  assert.deepEqual(D.setFusionsFor(n, 0, 0), []);
  assert.deepEqual(D.handFusionsFor(n, 0, 0), []);
  assert.equal(G.fuseGlow(n, 0).uids.size, 0);
  assert.equal(G.fuseGlow(n, 0).hands.size, 0);
  assert.ok(!mover(n, "fuseSet"));
});

test("Đã đánh người chơi thì cũng bị cấm", () => {
  const s = board([[0, mon("g", GAZ)], [1, mon("b", BER)]]);
  fieldShut(mine(settle(D.attackFace(s, "b"))), ["g", "b"]);
});

test("Đã dùng skill (Cầu sấm) thì bị cấm", () => {
  const s = board([[0, mon("h1", HEX)], [1, mon("h2", HEX)]], [[0, wall("w")]]);
  const n = mine(settle(D.declareSkill(s, "h1", "w", 0)));
  assert.ok(D.actedThisRound(n, "h1"), n.live);
  fieldShut(n, ["h1", "h2"]);
});

test("Đã dùng skill của lá đứng yên (Hấp thụ của Hoa ăn thịt người) thì bị cấm", () => {
  const s = board([[0, mon("f1", FLOWER, { dim: false })], [1, mon("f2", FLOWER)]], [[0, wall("w")]]);
  assert.ok(D.fieldFusionsFor(s, 0, "f1").length > 0);
  const n = mine(settle(D.useSkill(s, "f1", "w", 0)));
  assert.ok(D.actedThisRound(n, "f1"), n.live);
  fieldShut(n, ["f1", "f2"]);
});

test("Đã chặn trong lượt của đối thủ rồi tới quyền mình trong cùng lượt chung: bị cấm", () => {
  const s = board([[0, mon("e1", EYE, { hp: 20, maxHp: 20 })], [1, mon("e2", EYE)]], [[0, wall("w")]], { turn: 1 });
  const atk = D.attackFace(s, "w");
  assert.equal(atk.step, "respond", atk.live);
  const cov = D.assignBlock(atk, "e1");
  assert.equal(cov.hold?.blocker, "e1", cov.live);
  const n = mine(settle(cov));
  assert.ok(D.actedThisRound(n, "e1"));
  fieldShut(n, ["e1", "e2"]);
});

test("Chặn bị từ chối thì không tính là đã hành động", () => {
  const s = board([[0, mon("e1", EYE, { noBlock: true })], [1, mon("e2", EYE)]], [[0, wall("w")]], { turn: 1 });
  const bad = D.assignBlock(D.attackFace(s, "w"), "e1");
  assert.equal(bad.hold?.blocker ?? null, null);
  assert.ok(!D.actedThisRound(bad, "e1"));
});

/** Bên 1 đánh `uid` bằng `w`, đáp cho tới lúc `uid` được hỏi Trả đòn. */
function asked(s, uid) {
  let ask = D.attackMonster({ ...s, turn: 1 }, "w", uid);
  for (let i = 0; i < 6 && !ask.counterAsk && ask.step === "respond"; i += 1) ask = D.passResponse(ask);
  assert.equal(ask.counterAsk?.uid, uid, ask.live);
  return ask;
}
const wHp = (s) => s.players[1].field.find((m) => m?.uid === "w").hp;

test("Trả đòn bằng tay không tốn hành động: vẫn dung hợp được trên sân, từ tay, nút, glow và máy đều thấy; bỏ Trả đòn cũng vậy", () => {
  const s = board([[0, mon("e1", EYE, { hp: 20, maxHp: 20 })], [1, mon("e2", EYE)]], [[0, wall("w")]], { turn: 1 });
  const ask = asked(s, "e1");
  const hit = mine(settle(ask, true));
  assert.ok(wHp(hit) < 40, "đã Trả đòn thật");
  for (const n of [hit, mine(settle(ask))]) {
    assert.ok(!D.actedThisRound(n, "e1"));
    assert.equal(G.fieldFuseWays(n, 0, "e1").length, 1);
    assert.ok(mover(n, "fuseField"));
    assert.ok(has(D.fuseField(n, ["e1", "e2"], 0), ARMOR));
  }
  const h = board([[0, mon("e1", EYE, { hp: 20, maxHp: 20 })]], [[0, wall("w")]], { turn: 1, reserve: [pile(EYE)] });
  const n = mine(settle(asked(h, "e1"), true));
  assert.ok(wHp(n) < 40);
  assert.ok(G.fuseGlow(n, 0).uids.has("e1"));
  assert.ok(has(D.fuseSet(n, 0, ARMOR, 1), ARMOR));
});

test("Trả đòn bằng skill (Cầu sấm) không tốn hành động: vẫn dung hợp được", () => {
  const s = board([[0, mon("h1", HEX, { hp: 20, maxHp: 20 })], [1, mon("h2", HEX)]], [[0, wall("w")]], { turn: 1 });
  for (const play of [(ask) => D.useSkill(ask, "h1", "w", 0), (ask) => D.declareSkill(ask, "h1", "w", 0)]) {
    const n = mine(settle(play(asked(s, "h1"))));
    assert.ok(wHp(n) < 40, n.live);
    assert.equal(n.counterAsk ?? null, null);
    assert.ok(!D.actedThisRound(n, "h1"));
    assert.ok(has(D.fuseField(n, ["h1", "h2"], 0), NOVICE));
  }
});

test("Đã tự hành động rồi mới Trả đòn, hoặc Trả đòn rồi mới tự hành động: vẫn bị cấm", () => {
  const foe = [[0, wall("w")], [1, wall("w2")]];
  const s = board([[0, mon("e1", EYE, { hp: 20, maxHp: 20 })], [1, mon("e2", EYE)]], foe);
  const first = settle(D.attackMonster(s, "e1", "w2"));
  const n = mine(settle(asked({ ...first, round: 1 }, "e1"), true));
  assert.ok(wHp(n) < 40, "đã Trả đòn thật");
  fieldShut(n, ["e1", "e2"]);
  const h = board([[0, mon("h1", HEX, { hp: 20, maxHp: 20 })], [1, mon("h2", HEX)]], foe);
  const cast = settle(D.declareSkill(h, "h1", "w2", 0));
  const m = mine(settle(D.useSkill(asked({ ...cast, round: 1 }, "h1"), "h1", "w", 0)));
  assert.ok(wHp(m) < 40, m.live);
  fieldShut(m, ["h1", "h2"]);
  const t = board([[0, mon("e1", EYE, { hp: 20, maxHp: 20 })], [1, mon("e2", EYE)]], foe, { turn: 1 });
  const late = { ...mine(settle(asked(t, "e1"), true)), round: 0 };
  assert.ok(!D.actedThisRound(late, "e1"));
  const fresh = { ...late, players: late.players.map((p, i) => (i ? p : { ...p, field: p.field.map((x) => (x?.uid === "e1" ? { ...x, dim: false, used: false } : x)) })) };
  fieldShut(mine(settle(D.attackMonster(fresh, "e1", "w2"))), ["e1", "e2"]);
});

test("Đã chặn rồi Trả đòn: vẫn bị cấm", () => {
  const s = board([[0, mon("e1", EYE, { hp: 20, maxHp: 20 })], [1, mon("e2", EYE)]], [[0, wall("w")]], { turn: 1 });
  const cov = D.assignBlock(D.attackFace(s, "w"), "e1");
  assert.equal(cov.hold?.blocker, "e1", cov.live);
  const n = mine(settle(cov, true));
  assert.ok(wHp(n) < 40, "đã đánh trả");
  fieldShut(n, ["e1", "e2"]);
});

test("Băng rừng của Vua huyễn thú Gazelle tính như 1 hành động: né xong thì bị cấm", () => {
  const s = board([[0, mon("g", GAZ)], [1, mon("b", BER)]], [[0, wall("w", { atk: 6 })]], { turn: 1 });
  const n = mine(settle(D.attackMonster(s, "w", "g")));
  assert.ok(n.log.some((line) => line.includes("Băng rừng")), n.live);
  assert.ok(D.actedThisRound(n, "g"));
  fieldShut(n, ["g", "b"]);
});

test("Điều động của Hiệp sĩ hộ vệ không tính là đã hành động: dùng xong vẫn dung hợp được", () => {
  const s = board([[0, mon("k", KING, { hp: 20, maxHp: 20 })], [1, mon("v", GUARD)], [2, mon("q", QUEEN)]], [[0, wall("w")]], { turn: 1 });
  const atk = D.attackMonster(s, "w", "k");
  assert.ok(D.canDispatch(atk, "v"), atk.live);
  const ask = D.dispatchKnight(atk, "v");
  assert.ok(ask.swap, ask.live);
  const n = mine(settle(D.confirmSwap(ask, ask.swap.locked, "f:q")));
  assert.ok(n.players[0].field[2]?.uid !== "q", "đã đổi chỗ thật");
  assert.ok(!D.actedThisRound(n, "v") && !D.actedThisRound(n, "k"));
  assert.ok(has(D.fuseField(n, ["k", "v", "q"], 0), ACE));
});

test("Ba hiệp sĩ từ tay: con thứ ba đã đánh thì bị cấm; có con cùng loại chưa đánh thì được, con đã đánh ở lại sân", () => {
  const s = board([[0, mon("k", KING)], [1, mon("v", GUARD)]], [[0, wall("w")]], { reserve: [pile(QUEEN)] });
  assert.ok(has(D.fuse(s, 0, "k", 0), ACE), "đối chứng");
  const n = mine(settle(D.attackMonster(s, "v", "w")));
  const bad = D.fuse(n, n.players[0].reserve.findIndex((held) => held.id === QUEEN), "k", 0);
  assert.ok(!has(bad, ACE));
  assert.match(bad.live, /đã hành động/);
  const two = { ...n, players: n.players.map((p, i) => (i ? p : { ...p, field: p.field.map((m, at) => (at === 2 ? mon("v2", GUARD) : m)) })) };
  const ok = D.fuse(two, two.players[0].reserve.findIndex((held) => held.id === QUEEN), "k", 0);
  assert.ok(has(ok, ACE), ok.live);
  assert.ok(ok.players[0].field.some((m) => m?.uid === "v"), "con đã đánh không bị lấy làm nguyên liệu");
});

test("Dung hợp lá giống nhau tự lấy con chưa hành động; hết thì lấy lá trên tay", () => {
  const s = board([[0, mon("h1", HEX)], [1, mon("h2", HEX)]], [[0, wall("w")]], { reserve: [pile(HEX)] });
  const n = mine(settle(D.declareSkill(s, "h1", "w", 0)));
  const way = D.setFusionsFor(n, 0, 0).find((row) => row.result === NOVICE);
  assert.deepEqual(way?.mats, [{ from: "hand", index: 0 }, { from: "field", uid: "h2" }]);
  const f = D.fuseSet(n, 0, NOVICE, 1);
  assert.ok(has(f, NOVICE), f.live);
  assert.ok(f.players[0].field.some((m) => m?.uid === "h1"));
  const lone = board([[0, mon("h1", HEX)]], [[0, wall("w")]], { reserve: [pile(HEX), pile(HEX)] });
  const m = mine(settle(D.declareSkill(lone, "h1", "w", 0)));
  assert.deepEqual(D.setFusionsFor(m, 0, 0).find((row) => row.result === NOVICE)?.mats, [{ from: "hand", index: 0 }, { from: "hand", index: 1 }]);
});

test("Chị em Harpie: 1 Harpie Lady đã đánh thì cả hai đường bị cấm", () => {
  const s = board([[0, mon("a", HARPY)], [3, mon("b", HARPY)]], [[0, wall("w")]], { reserve: [pile(HARPY)] });
  const n = mine(settle(D.attackMonster(s, "a", "w")));
  fieldShut(n, ["a", "b"]);
  const way = D.setFusionsFor(n, 0, 0)[0];
  assert.deepEqual(way?.mats, [{ from: "hand", index: 0 }, { from: "field", uid: "b" }], "chỉ còn con chưa đánh");
});

test("Chỉ bị khống chế (choáng, xám) mà chưa hành động thì vẫn dung hợp được", () => {
  const s = board([[0, mon("g", GAZ, { stun: 2, dim: true })], [1, mon("b", BER)]]);
  assert.ok(has(D.fuseField(s, ["g", "b"], 0), CHIM));
});

test("Vừa triệu hồi trong lượt thì chưa hành động, dung hợp được", () => {
  const s = board([[1, mon("b", BER)]], [], { reserve: [pile(GAZ)] });
  const n = mine(D.summon(s, 0, 0));
  const g = n.players[0].field[0];
  assert.equal(g?.cardId, GAZ, n.live);
  assert.ok(!D.actedThisRound(n, g.uid));
  assert.ok(has(D.fuseField(n, [g.uid, "b"], 0), CHIM));
});

test("Sang lượt chung sau thì dung hợp được lại", () => {
  const s = board([[0, mon("g", GAZ)], [1, mon("b", BER)]], [[0, wall("w")]]);
  let n = mine(settle(D.attackMonster(s, "b", "w")));
  const clock = n.clock;
  for (let i = 0; i < 6 && n.clock === clock; i += 1) n = n.gemCap != null ? D.answerGemCap(n, false) : D.endTurn(n);
  assert.equal(n.clock, clock + 1, n.live);
  assert.ok(!D.actedThisRound(n, "b"));
  const f = D.fuseField(mine(n), ["g", "b"], 0);
  assert.ok(has(f, CHIM), f.live);
});

test("Quái dung hợp bậc 1 đã đánh thì không lên bậc 2 được", () => {
  const s = board([[0, mon("c", ARMOR)], [1, mon("e", EYE)]], [[0, wall("w")]]);
  assert.ok(D.fieldFusionsFor(s, 0, "c").length > 0, "đối chứng");
  fieldShut(mine(settle(D.attackMonster(s, "c", "w"))), ["c", "e"]);
});

test("Mở cổng không phải dung hợp: quái đã đánh vẫn chọn được để chỉ nhóm", () => {
  const s0 = board([[0, mon("g", GAZ)], [1, mon("b", BER)]], [[0, wall("w")]]);
  const s = { ...s0, players: s0.players.map((p, i) => (i ? p : { ...p, fuseGate: {}, monsterDeck: [pile(GAZ)] })) };
  const n = mine(settle(D.attackMonster(s, "b", "w")));
  assert.ok(D.fuseGatePicks(n, 0).some((row) => row.pick === "f:b"));
});

const pass = (s, side) => ({ ...s, turn: side });
/** Bên 1 vừa ép đánh xong: quái của bên 0 bị ép có tính là đã hành động không. */
const goaded = (s, uid) => {
  let n = s;
  for (let i = 0; i < 20 && (n.counterAsk || n.step === "respond"); i += 1) n = n.counterAsk ? D.skipCounter(n) : D.passResponse(n);
  return mine({ ...n, step: "main" });
};

test("Bị Mê hoặc ép đánh thì tính là đã hành động (lá phép, chủ game 28/12)", () => {
  const s = pass(board([[0, mon("g", GAZ, { hp: 20, maxHp: 20 })], [1, mon("b", BER)]], [[0, wall("w")], [1, wall("w2")]], { foeHand: ["me-hoac"] }), 1);
  const n = goaded(D.castSpell(s, 0, "g", false, D.charmCode("w", "w2")), "g");
  assert.ok(n.players[1].field[1].hp < 40, n.live);
  assert.ok(D.actedThisRound(n, "g") && !D.actedThisRound(n, "b"));
  fieldShut(n, ["g", "b"]);
});

test("Bị Dụ dỗ ép đánh thì tính là đã hành động (chủ game 28/12)", () => {
  const s = pass(board([[0, mon("g", GAZ, { hp: 20, maxHp: 20 })], [1, mon("b", BER)]], [[0, mon("q", "nu-chua-dieu-nhan-hoan-my", { hp: 20, maxHp: 20 })], [1, wall("w")]]), 1);
  const n = goaded(D.useSkill(s, "q", "w", 3, false, "g"), "g");
  assert.ok(n.players[1].field[1].hp < 40, n.live);
  assert.ok(D.actedThisRound(n, "g"));
  fieldShut(n, ["g", "b"]);
});

test("Ra đòn vì Song sát (đánh thường hay skill) thì không tính là đã hành động (chủ game 28/12)", () => {
  const s = board([[0, mon("h1", HEX, { hp: 20, maxHp: 20 })], [1, mon("h2", HEX, { hp: 20, maxHp: 20 })]], [[0, wall("w")]], { hand: ["song-sat"] });
  for (const act of ["atk", "0"]) {
    const cast = D.castSpell(s, 0, "w", false, D.duoCode([{ uid: "h1", act }, { uid: "h2", act: "atk" }]));
    const n = mine(settle(cast));
    assert.ok(wHp(n) < 40, `${act}: ${n.live}`);
    assert.ok(!D.actedThisRound(n, "h1") && !D.actedThisRound(n, "h2"), act);
    assert.ok(has(D.fuseField(n, ["h1", "h2"], 0), NOVICE), act);
  }
});

test("Ra đòn vì Tấn công thần tốc thì không tính là đã hành động (chủ game 28/12)", () => {
  const s = board([[0, mon("g", GAZ, { hp: 20, maxHp: 20 })], [1, mon("b", BER)]], [[0, wall("w")]], { hand: ["tan-cong-than-toc"] });
  const n = mine(settle(D.castSpell(s, 0, "w", false, D.duoCode([{ uid: "g", act: "atk" }]))));
  assert.ok(wHp(n) < 40, n.live);
  assert.ok(!D.actedThisRound(n, "g"));
  assert.ok(has(D.fuseField(n, ["g", "b"], 0), CHIM));
});

await server.close();
console.log(failed ? `${failed}/${count} bài hỏng` : `${count}/${count} đạt`);
process.exit(failed ? 1 : 0);
