// Long thần hoàn đổi 18/12 (chủ game): mốc sao theo sao người chơi.
// 3 sao: Biến hoá mời 3 dạng. 4 sao: thêm 3 dạng, chỉ số từ Robot mini gấp đôi, bỏ nâng cấp +1 công 2 máu cũ.
// 5 sao: thêm 1 lần hành động trong lượt, Linh hoạt gấp ba (cả hồi máu lẫn công).
// 6 sao: giữ hiệu ứng dạng (tối đa 1 + số Robot mini, bỏ dạng cũ nhất), chỉ số vẫn về gốc; tấn công hỏi hiến tế 1 quái
// 1 sao để +4 công và xuyên chặn cho đòn đó.
// Chạy từ thư mục repo: node scripts/dragon-tier-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const DRAGON = D.DRAGON;
const TIGER = D.DRAGON_CARDS.tiger;
const LION = D.DRAGON_CARDS.lion;
const BLADE = D.DRAGON_HIGH_CARDS.blade;
const ONE = "khong-lo-mot-mat";
const ROBOT = "robot-mini";
const SMALL = C.MONSTERS.find((m) => m.stars === 1 && !["mu", ROBOT].includes(m.id)).id;

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, ...(slot >= 3 ? { row: "back" } : {}), dim: false, used: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, copy: false, ...extra };
};
const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
const dragon = (tier, extra = {}) => mon("d1", DRAGON, 0, { atk: 6, def: 1, mdef: 1, hp: 5, maxHp: 9, dragon: { last: 1, tier }, ...extra });
const foe = (uid, extra = {}) => mon(uid, ONE, 0, { atk: 1, def: 2, mdef: 2, hp: 3, maxHp: 3, ...extra });

function board({ myField = [], foeField = [], stars = 3, hand = [] } = {}) {
  const s = D.createDuel({ monsters: [ONE, ONE, ONE], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const clock = s.clock ?? 1;
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand, tolls: hand.map(() => false), reserve: [], order: undefined, spent: [], field: field(myField), orb: 5, flask: 0, stars, summons: 0 }
      : { ...p, hand: [], tolls: [], reserve: [], order: undefined, spent: [], field: field(foeField), orb: 3, flask: 0, stars: 3 },
  );
  return { ...s, clock, players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, dragonAsk: null };
}
function resolve(s) {
  let next = s;
  for (let i = 0; i < 8 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
}
// Tung lá biến hình xong thì lượt sang đối thủ: bài thử trả lượt về cho bên 0 để tung tiếp.
const cast = (s, uid) => ({ ...resolve(D.castSpell(s, 0, uid)), turn: 0, step: "main" });
const find = (s, uid) => s.players.flatMap((p) => p.field).find((x) => x?.uid === uid) ?? null;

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

test("Catalog: Long thần hoàn còn 2 máu", () => {
  assert.equal(C.monsterCard(DRAGON).hp, 2);
});

test("2 sao: ra sân không Biến hoá; 3 sao thì có (chủ game 28/12)", () => {
  const enter = (stars) => {
    const s = board({ stars });
    const me = { ...s.players[0], reserve: [{ id: DRAGON, hp: 2, maxHp: 2 }], orb: 9 };
    return D.summon({ ...s, players: [me, s.players[1]] }, 0, 0);
  };
  const low = enter(2);
  assert.ok(low.players[0].field.some((m) => m?.cardId === DRAGON), "phải triệu hồi được");
  assert.equal(low.dragonAsk?.length ?? 0, 0);
  assert.equal(enter(3).dragonAsk?.length, 1);
});

test("3 sao: Biến hoá mời đủ 3 dạng", () => {
  const picks = D.dragonOffer(board({ stars: 3 }), 0);
  assert.equal(picks.length, 3);
});

test("4 sao: không còn +1 công 2 máu; Robot mini cho gấp đôi", () => {
  const robot = mon("r1", ROBOT, 1);
  let s = board({ stars: 4, myField: [dragon(4, { atk: 2, hp: 2, maxHp: 2 }), robot] });
  s = D.dockRobot(s, "r1", "d1");
  const d = find(s, "d1");
  assert.equal(d.atk, 2 + 2, "công +2");
  assert.equal(d.maxHp, 2 + 2, "máu tối đa +2");
});

test("3 sao: Robot mini vẫn +1 công +1 máu", () => {
  const robot = mon("r1", ROBOT, 1);
  let s = board({ stars: 3, myField: [dragon(3, { atk: 2, hp: 2, maxHp: 2 }), robot] });
  s = D.dockRobot(s, "r1", "d1");
  const d = find(s, "d1");
  assert.equal(d.atk, 3);
  assert.equal(d.maxHp, 3);
});

test("5 sao: Linh hoạt gấp ba khi biến hình (hồi 3 máu, +3 công)", () => {
  const s = board({ stars: 5, myField: [dragon(5)], hand: [TIGER] });
  const r = resolve(D.castSpell(s, 0, "d1"));
  const d = find(r, "d1");
  assert.equal(d.hp, 5 + 3, r.live);
  assert.equal(d.atk, 6 + 3);
});

test("4 sao: Linh hoạt vẫn +1", () => {
  const s = board({ stars: 4, myField: [dragon(4)], hand: [TIGER] });
  const d = find(resolve(D.castSpell(s, 0, "d1")), "d1");
  assert.equal(d.atk, 7);
});

test("5 sao: đánh xong vẫn còn 1 lần hành động", () => {
  const s = board({ stars: 5, myField: [dragon(5, { hp: 9 })], foeField: [foe("f1", { hp: 30, maxHp: 30 })] });
  const r = resolve(D.attackMonster(s, "d1", "f1"));
  assert.ok(D.knackOpen(find(r, "d1")), "còn lần thứ hai");
});

test("4 sao: đánh xong hết hành động", () => {
  const s = board({ stars: 4, myField: [dragon(4, { hp: 9 })], foeField: [foe("f1", { hp: 30, maxHp: 30 })] });
  const r = resolve(D.attackMonster(s, "d1", "f1"));
  assert.ok(!D.knackOpen(find(r, "d1")));
});

test("6 sao, không Robot: mang 1 dạng, dạng mới thay dạng cũ", () => {
  let s = board({ stars: 6, myField: [dragon(6)], hand: [TIGER, BLADE] });
  s = cast(s, "d1");
  s = cast(s, "d1");
  assert.deepEqual(find(s, "d1").forms, [BLADE]);
});

test("6 sao, 1 Robot: mang 2 dạng, thêm dạng thứ ba thì bỏ dạng cũ nhất", () => {
  let s = board({ stars: 6, myField: [dragon(6), mon("r1", ROBOT, 1, { dock: "d1" })], hand: [TIGER, LION, BLADE] });
  s = cast(s, "d1");
  s = cast(s, "d1");
  assert.deepEqual(find(s, "d1").forms, [TIGER, LION]);
  s = cast(s, "d1");
  assert.deepEqual(find(s, "d1").forms, [LION, BLADE]);
});

test("6 sao: đánh xong giữ hiệu ứng dạng (Bạch hổ vẫn đóng băng đòn sau), chỉ số về gốc", () => {
  let s = board({ stars: 6, myField: [dragon(6, { hp: 9 })], foeField: [foe("f1", { hp: 30, maxHp: 30 }), foe("f2", { hp: 30, maxHp: 30 })], hand: [TIGER] });
  s = cast(s, "d1");
  const boosted = find(s, "d1").atk;
  s = resolve(D.attackMonster(s, "d1", "f1"));
  const d = find(s, "d1");
  assert.equal(d.guise?.id, TIGER, "vẫn mang dạng");
  assert.equal(d.atk, 6, `chỉ số về gốc (đã có ${boosted})`);
  assert.equal(find(s, "f1").stunBy, "frost");
});

test("5 sao: đánh xong thì về dạng gốc như cũ", () => {
  let s = board({ stars: 5, myField: [dragon(5, { hp: 9 })], foeField: [foe("f1", { hp: 30, maxHp: 30 })], hand: [TIGER] });
  s = cast(s, "d1");
  s = resolve(D.attackMonster(s, "d1", "f1"));
  assert.equal(find(s, "d1").guise, undefined);
});

test("6 sao: tấn công có quái 1 sao thì hỏi hiến tế; đồng ý thì +4 công, xuyên chặn, quái 1 sao bị hiến", () => {
  const small = mon("s1", SMALL, 1);
  const s = board({ stars: 6, myField: [dragon(6, { hp: 9 }), small], foeField: [foe("f1")] });
  const asked = D.attackMonster(s, "d1", "f1");
  assert.ok(asked.swordAsk?.dragon, "có bảng hỏi");
  const hp = s.players[1].hp;
  const r = resolve(D.answerSword(asked, true));
  assert.equal(find(r, "s1"), null, "quái 1 sao bị hiến tế");
  assert.equal(find(r, "f1"), null, "quái địch bị hạ");
  // Công 6 + 4 = 10, thủ 2, quái 3 máu: dư 5 vào người chơi.
  assert.equal(r.players[1].hp, hp - 5, r.live);
  assert.ok(!find(r, "d1").dragonPierce, "xuyên chặn chỉ cho đòn đó");
});

test("6 sao: từ chối hiến tế thì đánh thường, không xuyên", () => {
  const s = board({ stars: 6, myField: [dragon(6, { hp: 9 }), mon("s1", SMALL, 1)], foeField: [foe("f1")] });
  const hp = s.players[1].hp;
  const r = resolve(D.answerSword(D.attackMonster(s, "d1", "f1"), false));
  assert.ok(find(r, "s1"), "quái 1 sao còn");
  assert.equal(r.players[1].hp, hp);
});

test("5 sao: không hỏi hiến tế", () => {
  const s = board({ stars: 5, myField: [dragon(5, { hp: 9 }), mon("s1", SMALL, 1)], foeField: [foe("f1")] });
  assert.ok(!D.attackMonster(s, "d1", "f1").swordAsk);
});

await server.close();
console.log(failed ? `${failed} bài lỗi` : "dragon-tier-rules đạt");
process.exit(failed ? 1 : 0);
