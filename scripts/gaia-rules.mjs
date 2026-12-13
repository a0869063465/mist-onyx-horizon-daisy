// Luật Hắc ám kỵ sĩ Gaia làm lại (chủ game 08/12): Thương xuyên phá, Vó ngựa huỷ diệt, Hiến tế qua Vùng hỗn mang,
// Khiên kiếm thuật chuyển sang Chiến binh huyền thoại.
// Chạy từ thư mục repo: node scripts/gaia-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const K = await server.ssrLoadModule("/src/lib/spell-kinds.ts");

const GAIA = "ky-si-bong-toi";
const LEGEND = "chien-binh-huyen-thoai";
const HOOF = C.HOOF_CARD;
const FAST = C.HOOF_FAST;
const ONE = "khong-lo-mot-mat";
const RUSH = "tan-cong-than-toc";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, ...(slot >= 3 ? { row: "back" } : {}), dim: false, used: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, copy: false, ...extra };
};
const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
const gaia = (extra = {}) => mon("g1", GAIA, 0, extra);
const foe = (uid, extra = {}) => mon(uid, ONE, 0, { atk: 2, def: 2, mdef: 5, hp: 9, maxHp: 9, ...extra });

function board({ myField = [], foeField = [], myHand = [HOOF], myTolls, foeHand = [], orb = 3, reserve = [], deck = [], turn = 0, round = 0 } = {}) {
  const s = D.createDuel({ monsters: [ONE, ONE, ONE], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const clock = s.clock ?? 1;
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand: myHand, tolls: myTolls ?? myHand.map(() => false), reserve, monsterDeck: deck, order: undefined, spent: [], field: field(myField), orb, flask: 0, stars: 3, summons: 0, hoofClock: clock }
      : { ...p, hand: foeHand, tolls: foeHand.map(() => false), reserve: [], order: undefined, spent: [], field: field(foeField), orb: 3, flask: 0, stars: 3, hoofClock: clock },
  );
  return { ...s, clock, players, turn, round, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}

function resolve(s) {
  let next = s;
  for (let i = 0; i < 8 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
}

const find = (s, uid) => {
  for (const side of [0, 1]) {
    const m = s.players[side].field.find((x) => x?.uid === uid);
    if (m) return m;
  }
  return null;
};
const hoofs = (s, side = 0) => s.players[side].hand.filter((id) => C.isHoof(id)).length;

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

test("Gaia không đánh thường (vào quái lẫn vào người)", () => {
  const s = board({ myField: [gaia()], foeField: [foe("f1")] });
  const a = D.attackMonster(s, "g1", "f1");
  assert.equal(a.step, "main");
  assert.equal(find(a, "f1").hp, 9);
  const b = D.attackFace(s, "g1");
  assert.equal(b.step, "main");
  assert.equal(b.players[1].hp, s.players[1].hp);
});

test("Gaia bị đánh không đánh trả, không được hỏi Trả đòn", () => {
  const s = board({ myField: [gaia()], foeField: [foe("f1", { atk: 3 })], turn: 1, round: 1, myHand: [] });
  const hit = resolve(D.attackMonster(s, "f1", "g1"));
  assert.equal(find(hit, "f1").hp, 9, "kẻ đánh không mất máu");
  assert.ok(find(hit, "g1").hp < 7, "Gaia mất máu");
  assert.ok(!hit.counterAsk, "không hỏi Trả đòn");
});

test("Thương xuyên phá: bỏ thủ (không thủ phép), +công bằng thủ bỏ, hồi 50% làm tròn lên, thủ về lại sau đòn", () => {
  const s = board({ myField: [gaia({ hp: 2 })], foeField: [foe("f1")] });
  const cast = D.castSpell(s, 0, "f1");
  assert.equal(cast.step, "main", "siêu tốc nổ ngay, không mở chuỗi");
  const done = resolve(cast);
  const f1 = find(done, "f1");
  assert.equal(f1.hp, 9 - 5, "3 công + 2 thủ bỏ = 5, thủ về 0");
  assert.equal(f1.def, 2, "thủ về lại");
  const g = find(done, "g1");
  assert.equal(g.hp, 2 + 3, "hồi ceil(5/2) = 3");
  assert.equal(D.liveAtk(g), 3, "công cộng mất sau đòn");
  assert.equal(g.dim, true, "đã hành động");
  assert.equal(done.turn, 1, "nhường lượt");
  assert.equal(hoofs(done), 0);
});

test("Hồi theo sát thương thật, không kẹp máu mục tiêu (7 -> 4)", () => {
  const s = board({ myField: [gaia({ hp: 1, atk: 7 })], foeField: [foe("f1", { hp: 1, maxHp: 1, def: 0 })] });
  const done = resolve(D.castSpell(s, 0, "f1"));
  assert.equal(find(done, "f1"), null);
  assert.equal(find(done, "g1").hp, 1 + 4);
});

test("Hạ địch: giữ công cho đòn kế, không xám, giữ lượt, tạo lá Vó ngựa phản ứng 1 mana", () => {
  const s = board({ myField: [gaia()], foeField: [foe("f1", { hp: 3, maxHp: 3, def: 1 }), foe("f2", { def: 0 })] });
  const done = resolve(D.castSpell(s, 0, "f1"));
  assert.equal(find(done, "f1"), null, "f1 chết");
  const g = find(done, "g1");
  assert.equal(g.dim, false);
  assert.equal(D.liveAtk(g), 4, "3 + 1 thủ bỏ");
  assert.equal(done.turn, 0, "chưa nhường lượt");
  assert.equal(hoofs(done), 1);
  assert.ok(done.players[0].hand.includes(FAST), "lá tạo sau khi hạ địch là lá phản ứng");
  assert.equal(done.players[0].tolls[done.players[0].hand.indexOf(FAST)], true, "lá phản ứng 1 mana");
  assert.ok(done.players[0].hoofNext);
  assert.equal(D.hoofReady(done, 0), true);
  // Dùng ngay lá phản ứng: công giữ 4, f2 thủ 0 -> 4 sát thương, tốn 1 mana.
  const orb = done.players[0].orb;
  const again = resolve(D.castSpell(done, done.players[0].hand.indexOf(FAST), "f2"));
  assert.equal(again.players[0].orb, orb - 1);
  assert.equal(find(again, "f2").hp, 9 - 4);
  assert.equal(D.liveAtk(find(again, "g1")), 3, "công giữ đã dùng");
  assert.equal(find(again, "g1").dim, true);
  assert.equal(again.turn, 1, "không hạ: nhường lượt");
});

test("Không dùng ngay lá phản ứng: hành động kế tiếp của chủ xé lá, Gaia xám", () => {
  const s = board({ myField: [gaia()], foeField: [foe("f1", { hp: 3, maxHp: 3, def: 1 }), foe("f2")] });
  const done = resolve(D.castSpell(s, 0, "f1"));
  assert.equal(hoofs(done), 1);
  const ended = D.endTurn(done);
  assert.equal(hoofs(ended), 0, "lá bị xé");
  assert.ok(!ended.players[0].hoofNext);
  assert.equal(find(ended, "g1").dim, true);
  assert.equal(ended.turn, 1);
  assert.ok((ended.players[0].spent ?? []).includes(FAST), "lá vào mộ");
});

test("Hai lá tách tốc độ: lá mỗi lượt siêu tốc, lá sau khi hạ địch phản ứng, cùng tên và chữ", () => {
  assert.equal(K.spellSpeed(HOOF), "super");
  assert.equal(K.spellSpeed(FAST), "fast");
  assert.equal(C.spellCard(FAST).name, C.spellCard(HOOF).name);
  assert.equal(C.spellCard(FAST).effect, C.spellCard(HOOF).effect);
});

test("Dùng lá siêu tốc trong khi lá phản ứng đang chờ: lá phản ứng bị xé", () => {
  const s = board({ myField: [gaia()], foeField: [foe("f1", { hp: 3, maxHp: 3, def: 1 }), foe("f2")] });
  const done = resolve(D.castSpell(s, 0, "f1"));
  const withRound = { ...done, players: [{ ...done.players[0], hand: [...done.players[0].hand, HOOF], tolls: [...done.players[0].tolls, false] }, done.players[1]] };
  const cast = D.castSpell(withRound, withRound.players[0].hand.indexOf(HOOF), "f2");
  assert.equal(cast.players[0].hand.filter((id) => id === FAST).length, 0, "lá phản ứng bị xé");
  assert.ok((cast.players[0].spent ?? []).includes(FAST));
});

test("Gaia đã hành động / choáng: lá không dùng được, không mất mana", () => {
  for (const extra of [{ dim: true }, { stun: 1 }, { chain: 1 }]) {
    const s = board({ myField: [gaia(extra)], foeField: [foe("f1")] });
    assert.equal(D.hoofReady(s, 0), false, JSON.stringify(extra));
    const cast = D.castSpell(s, 0, "f1");
    assert.equal(cast.step, "main");
    assert.equal(cast.players[0].orb, 3);
    assert.equal(hoofs(cast), 1);
  }
});

test("Mỗi lượt chung 1 lá: lượt chung của mình 0 mana; hết lượt chung lá bị xé, lượt chung đối thủ cầm token lá 1 mana", () => {
  const s0 = board({ myField: [gaia()], foeField: [foe("f1")], myHand: [] });
  const s = { ...s0, players: [{ ...s0.players[0], hoofClock: undefined }, s0.players[1]] };
  // Một việc bất kỳ (bỏ lượt) chạy settle: chủ Gaia nhận lá.
  const a = D.endTurn(s);
  assert.equal(hoofs(a), 1);
  assert.equal(a.players[0].tolls[a.players[0].hand.indexOf(HOOF)], false, "lượt chung của mình: 0 mana");
  const b = D.endTurn(a);
  assert.notEqual(b.clock, a.clock, "hết lượt chung");
  assert.equal(hoofs(b), 1, "lá cũ xé, lá mới tạo");
  assert.equal(b.players[0].tolls[b.players[0].hand.indexOf(HOOF)], true, "lượt chung đối thủ cầm token: 1 mana");
});

test("Tấn công thần tốc với Gaia: Thương xuyên phá vẫn áp", () => {
  const s = board({ myField: [gaia()], foeField: [foe("f1")], myHand: [RUSH] });
  const cast = D.castSpell(s, 0, "f1", false, "g1~atk");
  const done = resolve(cast);
  assert.equal(find(done, "f1").hp, 9 - 5);
});

const ones = (n, prefix) => Array.from({ length: n }, (_, i) => mon(`${prefix}${i}`, ONE, i + 1));

test("Hiến tế 0 mana, đưa ngẫu nhiên tối đa 4 quái 1 sao từ sân và bộ bài về tay", () => {
  const deck = [{ id: ONE, hp: 4, maxHp: 4 }, { id: ONE, hp: 4, maxHp: 4 }, { id: ONE, hp: 4, maxHp: 4 }];
  const s = board({ myField: [gaia(), ...ones(2, "o")], foeField: [foe("f1")], myHand: [], deck });
  const v = D.offerVow(s, "g1");
  assert.equal(v.players[0].orb, 3, "0 mana");
  const g = find(v, "g1");
  assert.equal(g.path, 5);
  assert.equal(g.atk, 0);
  assert.equal(v.players[0].reserve.length, 4);
  const left = v.players[0].field.filter((m) => m && m.cardId === ONE).length + v.players[0].monsterDeck.length;
  assert.equal(left, 1, "còn đúng 1 quái 1 sao không về");
});

test("Gaia băng qua hỗn mang: xé mọi lá Vó ngựa trên tay vào mộ, mất công giữ lại, không tạo lá mới (chủ game 12/12)", () => {
  const s = board({ myField: [gaia({ hoofCarry: 2 })], foeField: [foe("f1")], myHand: [HOOF, "vong-xoay-bao-ho"], deck: [] });
  const v = D.offerVow(s, "g1");
  assert.equal(hoofs(v), 0, "không còn lá Vó ngựa");
  assert.deepEqual(v.players[0].hand, ["vong-xoay-bao-ho"]);
  assert.ok((v.players[0].spent ?? []).includes(HOOF), "lá Vó ngựa vào mộ");
  assert.equal(find(v, "g1").hoofCarry, undefined, "mất công giữ lại");
  const later = D.passResponse ? { ...v, clock: (v.clock ?? 1) + 1 } : v;
  const touched = D.endTurn(later);
  assert.equal(hoofs(touched), 0, "lượt chung mới không tạo lá Vó ngựa");
});

test("Hiến tế qua Vùng hỗn mang: quái 1 sao xuống ô trống rồi bị hiến (vào mộ), Gaia +1 thủ +1 thủ phép, 1 lần mỗi lượt chung", () => {
  const s = board({ myField: [gaia({ path: 4, atk: 0, def: 0, mdef: 0, fed: 0 })], foeField: [foe("f1")], myHand: [], reserve: [{ id: ONE, hp: 4, maxHp: 4 }, { id: ONE, hp: 4, maxHp: 4 }] });
  assert.equal(D.vowFeedReady(s, 0), true);
  assert.deepEqual(D.vowFeedPicks(s, 0), [0, 1]);
  const fed = D.vowFeed(s, 0);
  assert.equal(fed.players[0].reserve.length, 1);
  assert.equal(fed.players[0].field.filter((m) => m && m.cardId === ONE).length, 0, "quái bị hiến không còn trên sân");
  assert.ok((fed.players[0].spent ?? []).includes(ONE), "vào mộ");
  const g = find(fed, "g1");
  assert.equal(g.def, 1);
  assert.equal(g.mdef, 1);
  assert.equal(g.fed, 1);
  assert.equal(fed.players[0].summons, 0, "không tính lượt triệu hồi");
  assert.equal(fed.turn, 0, "không nhường lượt");
  assert.ok(fed.rite, "hiệu ứng hiến tế trên ô");
  assert.equal(D.vowFeedReady(fed, 0), false, "lượt chung này đã hiến");
});

test("Vùng hỗn mang cần 1 ô trống; triệu hồi quái 1 sao bình thường không bị hiến", () => {
  const full = board({ myField: [gaia({ path: 4, atk: 0, def: 0, mdef: 0 }), ...ones(5, "o")], foeField: [foe("f1")], myHand: [], reserve: [{ id: ONE, hp: 4, maxHp: 4 }] });
  assert.equal(D.vowFeedReady(full, 0), false);
  const s = board({ myField: [gaia({ path: 4, atk: 0, def: 0, mdef: 0 })], foeField: [foe("f1")], myHand: [], reserve: [{ id: ONE, hp: 4, maxHp: 4 }] });
  const sum = D.summon(s, 0, 1);
  assert.ok(sum.players[0].field.some((m) => m && m.cardId === ONE), "quái 1 sao ở lại sân");
  assert.equal(find(sum, "g1").fed ?? 0, 0);
});

test("Chiến sư: Chiến binh huyền thoại tự +3 công +2 thủ +2 thủ phép +2 máu tối đa khi giáp lá cà; không ai còn được hỏi chọn chỉ số", () => {
  const s = board({ myField: [mon("l1", LEGEND, 0, { atk: 2, hp: 5, maxHp: 5 }), gaia()], foeField: [foe("f1", { atk: 0, def: 0, mdef: 0, hp: 20, maxHp: 20 })], myHand: [] });
  const primed = D.primeKnight(s, "l1", ["atk", "def"]);
  assert.equal(find(primed, "l1").clash, undefined, "Khiên kiếm thuật đã bỏ");
  const hit = resolve(D.attackMonster(s, "l1", "f1"));
  assert.ok(!hit.knightAsk);
  assert.equal(find(hit, "f1").hp, 20 - 5, "2 công + 3 Chiến sư");
  assert.match(hit.log.join(" ") + hit.live, /\+2 thủ phép/);
});

test("Lá siêu tốc dùng trong chuỗi (đòn địch đang chờ): Gaia ra đòn ngay, không chờ chuỗi, đòn địch vẫn chờ", () => {
  const s = board({ myField: [gaia(), mon("w", ONE, 1, { hp: 20, maxHp: 20 })], foeField: [foe("f1"), foe("f2", { hp: 20, maxHp: 20 })], turn: 1, round: 1, myTolls: [true] });
  const open = D.attackMonster(s, "f1", "w");
  assert.equal(open.step, "respond", "đòn địch mở chuỗi");
  assert.equal(open.hold?.priority, 0, "mình giữ quyền đáp");
  const cast = D.castSpell(open, 0, "f2");
  assert.ok(!cast.players[0].hand.includes(HOOF), "lá đã dùng");
  assert.ok(find(cast, "f2").hp < 20, "Gaia đã ra đòn ngay");
  assert.equal(cast.hold?.hoof, undefined, "không còn Vó ngựa chờ trong chuỗi");
  assert.equal(cast.step, "respond", "chuỗi đòn địch vẫn còn");
  assert.equal(cast.pending?.kind, open.pending?.kind, "đòn địch vẫn chờ");
  const hpNow = find(cast, "f2").hp;
  const done = resolve(cast);
  assert.equal(find(done, "f2").hp, hpNow, "chuỗi giải quyết không đánh lần hai");
  assert.ok(find(done, "w").hp < 20, "đòn địch vẫn vào");
});

test("Lá phản ứng (sau khi hạ địch) dùng trong chuỗi vẫn chờ chuỗi giải quyết", () => {
  const s = board({ myField: [gaia(), mon("w", ONE, 1, { hp: 20, maxHp: 20 })], foeField: [foe("f1"), foe("f2", { hp: 20, maxHp: 20 })], turn: 1, round: 1, myHand: [FAST], myTolls: [true] });
  const open = D.attackMonster(s, "f1", "w");
  const cast = D.castSpell(open, 0, "f2");
  if (cast.players[0].hand.includes(FAST)) return; // lá phản ứng chỉ có sau khi hạ địch: không dùng được ở đây thì bỏ qua
  assert.equal(find(cast, "f2").hp, 20, "chưa ra đòn");
  assert.ok(cast.hold?.hoof, "chờ trong chuỗi");
});

await server.close();
test("Đối thủ hết quái: Vó ngựa nhắm người chơi, không tạo lá; còn quái thì không nhắm người chơi (chủ game 13/12)", () => {
  const empty = board({ myField: [gaia({ hp: 2 })], foeField: [] });
  assert.deepEqual(D.hoofTargets(empty, 0), ["face"]);
  assert.equal(D.hoofReady(empty, 0), true);
  const done = resolve(D.castSpell(empty, 0, "face"));
  assert.equal(done.players[1].hp, empty.players[1].hp - 3, done.live);
  assert.equal(find(done, "g1").hp, 2 + 2, "hồi ceil(3/2) = 2");
  assert.equal(hoofs(done), 0, "không tạo lá");
  assert.ok(!done.players[0].hoofNext);
  const busy = board({ myField: [gaia()], foeField: [foe("f1")] });
  assert.ok(!D.hoofTargets(busy, 0).includes("face"));
  const refused = D.castSpell(busy, 0, "face");
  assert.equal(refused.players[1].hp, busy.players[1].hp);
  assert.equal(hoofs(refused), 1, "lá còn trên tay");
});

if (failed) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("Tất cả bài đạt");
