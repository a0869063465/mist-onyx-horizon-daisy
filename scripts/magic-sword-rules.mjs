// Siêu ma đạo kiếm sĩ (chủ game 16/12): Kiếm sĩ (hồi 4, +6 công, cướp lượt mọi mục tiêu), Hắc thuật (= Hắc pháp sư),
// đòn đánh phép kích ấn chú, Học trò bắt chước đánh thường. node scripts/magic-sword-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { bamOk } from "./bam-ok.mjs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = bamOk(await server.ssrLoadModule("/src/lib/duel.ts"));
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const K = await server.ssrLoadModule("/src/lib/keywords.ts");
const F = await server.ssrLoadModule("/src/lib/fusion.ts");
const SWORD = "sieu-ma-dao-kiem-si";
const WITCH = "nu-phu-thuy-bong-dem";
const A = "khong-lo-mot-mat";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, dim: false, used: false, level: 1, copy: false, row: slot < 3 ? "front" : "back", ...extra };
};
const tough = (uid, slot, hp, extra = {}) => mon(uid, A, slot, { atk: 1, def: 0, mdef: 0, hp, maxHp: hp, ...extra });
function board(mine, theirs, extra = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => { const f = Array.from({ length: 6 }, () => null); for (const m of list) f[m.slot] = m.mon; return f; };
  const players = s.players.map((p, i) => ({ ...p, field: field(i === 0 ? mine : theirs), orb: 3, flask: 0, stars: 7, draws: 0, hand: i === 0 ? ["mua-ma-thuat"] : [], tolls: i === 0 ? [false] : [] }));
  return { ...s, mode: "test", players, turn: 0, round: 0, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, turns: 3, ...extra };
}
const at = (slot, m) => ({ slot, mon: m });
const settle = (n) => { for (let i = 0; i < 10 && n.step === "respond" && n.hold; i += 1) n = D.passResponse(n); return n; };
const calm = (n) => { for (let i = 0; i < 4 && n.counterAsk; i += 1) n = settle(D.skipCounter(n)); return n; };
const close = (n) => { for (let i = 0; i < 4 && n.mageAsk; i += 1) n = D.answerMage(n, null); return n; };
const find = (n, uid) => n.players.flatMap((p) => p.field).find((m) => m?.uid === uid) ?? null;
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (e) { failed += 1; console.log("FAIL", name, "\n ", e.message); }
}

test("Catalog: 7 sao 1 mana 2/2/2/7, Đâm xuyên + Đòn đánh phép, dung hợp Phù Thuỷ Áo Đen + Kiếm sĩ diệt rồng", () => {
  const c = C.monsterCard(SWORD);
  assert.deepEqual([c.stars, c.gems, c.atk, c.def, c.mdef, c.hp], [7, 1, 2, 2, 2, 7]);
  assert.deepEqual([...(K.CARD_KEYWORDS[SWORD] ?? [])].sort(), ["dam-xuyen", "phep"]);
  const recipe = F.SET_FUSIONS.find((r) => r.result === SWORD);
  assert.deepEqual([...recipe.materials].sort(), ["kiem-si-diet-rong", "nha-ao-thuat-bong-toi"]);
});

test("Kiếm sĩ: đánh quái, hồi 4 máu, +6 công cho đòn đó (sát thương phép 8), công về 2", () => {
  const s = board([at(0, mon("k", SWORD, 0, { hp: 2 }))], [at(0, tough("f", 0, 20, { mdef: 1 }))]);
  const n = close(calm(settle(D.attackMonster(s, "k", "f"))));
  assert.equal(find(n, "f").hp, 20 - 7, "8 phép - 1 thủ phép");
  assert.equal(find(n, "k").atk, 2);
  assert.ok(find(n, "k").hp >= 5, "đã hồi 4: " + find(n, "k").hp);
  assert.match(n.log.join(" "), /Kiếm sĩ: Siêu ma đạo kiếm sĩ hồi 4 máu, \+6 công/);
});

test("Kiếm sĩ: đánh rồng không nhân đôi, rồng vẫn được Trả đòn (không như siêu tốc)", () => {
  const s = board([at(0, mon("k", SWORD, 0, { hp: 1 }))], [at(0, mon("r", "rong-con", 0, { hp: 30, maxHp: 30, mdef: 0 }))]);
  const n = settle(D.attackMonster(s, "k", "r"));
  assert.equal(find(n, "r").hp, 30 - 8);
  assert.equal(n.counterAsk?.uid, "r", "rồng được hỏi Trả đòn");
  assert.ok(!/nhân đôi/.test(n.log.join(" ")));
});

test("Cướp lượt: quái thường (không phải rồng) đánh nó thì được hỏi trước khi đòn nổ", () => {
  const s = board([at(0, tough("f", 0, 30, { atk: 5 }))], [at(0, mon("k", SWORD, 0, { def: 0 }))]);
  const n = settle(D.attackMonster(s, "f", "k"));
  assert.equal(n.counterAsk?.uid, "k");
  assert.equal(n.counterAsk?.rob, true);
  assert.equal(find(n, "k").hp, 7, "đòn chưa nổ");
});

test("Cướp lượt: tốn 1 mana, Trả đòn trước (vật lý 8, hồi 4), kẻ đánh còn sống thì đánh tiếp, không Trả đòn lần hai", () => {
  const s = settle(D.attackMonster(board([at(0, tough("f", 0, 30, { atk: 5 }))], [at(0, mon("k", SWORD, 0, { def: 0, hp: 5 }))]), "f", "k"));
  const orb = s.players[1].orb;
  const n = settle(D.pickCounter(s, "phys"));
  assert.equal(find(n, "f").hp, 30 - 8);
  assert.equal(find(n, "k").hp, 7 - 5, "hồi 4 (kẹp 7) rồi chịu 5");
  assert.equal(n.players[1].orb, orb - 1);
  assert.equal(n.counterAsk ?? null, null);
  assert.equal(n.step, "main");
});

test("Cướp lượt: hạ kẻ đánh thì đòn không nổ", () => {
  const s = settle(D.attackMonster(board([at(0, tough("f", 0, 6, { atk: 5 }))], [at(0, mon("k", SWORD, 0, { def: 0, hp: 3 }))]), "f", "k"));
  const n = settle(D.pickCounter(s, "phys"));
  assert.equal(find(n, "f"), null);
  assert.equal(find(n, "k").hp, 7);
});

test("Không cướp lượt: đòn nổ như thường, không Trả đòn sau, không mất mana", () => {
  const s = settle(D.attackMonster(board([at(0, tough("f", 0, 30, { atk: 5 }))], [at(0, mon("k", SWORD, 0, { def: 0 }))]), "f", "k"));
  const orb = s.players[1].orb;
  const n = settle(D.skipCounter(s));
  assert.equal(find(n, "k").hp, 2);
  assert.equal(find(n, "f").hp, 30);
  assert.equal(n.counterAsk ?? null, null);
  assert.equal(n.players[1].orb, orb);
});

test("Cướp lượt cả với skill gây sát thương của quái thường", () => {
  const s0 = board([at(0, mon("w", "phu-thuy-ti-hon", 0, { hp: 30, maxHp: 30, def: 0 }))], [at(0, mon("k", SWORD, 0))]);
  const n = settle(D.declareSkill(s0, "w", "k", 0));
  assert.equal(n.counterAsk?.uid, "k");
  assert.equal(n.counterAsk?.rob, true);
});

test("Kiếm sĩ diệt rồng giữ nguyên: quái thường đánh nó thì không hỏi cướp lượt", () => {
  const s = board([at(0, tough("f", 0, 30, { atk: 2 }))], [at(0, mon("d", "kiem-si-diet-rong", 0, { def: 0 }))]);
  const n = settle(D.attackMonster(s, "f", "d"));
  assert.equal(n.counterAsk?.rob ?? false, false);
});

test("Bị Giải giới: không Kiếm sĩ, không cướp lượt", () => {
  const s = board([at(0, tough("f", 0, 30, { atk: 5 }))], [at(0, mon("k", SWORD, 0, { def: 0, disarm: 2 }))]);
  const n = settle(D.attackMonster(s, "f", "k"));
  assert.equal(n.counterAsk?.rob ?? false, false);
});

test("Đòn đánh phép kích ấn chú: 8 x 160% = 13 sát thương phép, ấn mất", () => {
  const s = board([at(0, mon("k", SWORD, 0))], [at(0, tough("f", 0, 30, { rune: true }))]);
  const n = close(calm(settle(D.attackMonster(s, "k", "f"))));
  assert.equal(find(n, "f").hp, 30 - 13);
  assert.ok(!find(n, "f").rune);
});

test("Hắc thuật: trên sân thì mở bảng chọn 1 trong 3 lá hắc thuật; dùng phép thì khắc ấn lên kẻ địch mạnh nhất", () => {
  let s = board([at(0, mon("k", SWORD, 0))], [at(0, tough("weak", 0, 3)), at(1, tough("big", 1, 20, { atk: 6 }))]);
  s = settle(D.castSpell(s, 0, null));
  assert.ok(find(s, "big")?.rune, "ấn lên quái mạnh nhất: " + s.live);
  assert.ok(!find(s, "weak")?.rune);
  assert.ok(s.mageAsk && s.mageAsk.side === 0 && s.mageAsk.picks.length === 3, "bảng Hắc thuật: " + JSON.stringify(s.mageAsk));
  // Chủ game 16/12: nó thuộc nhóm phù thuỷ áo đen nên Ngàn lưỡi dao, Hắc thuật công kích vẫn được mời, không bị xé.
  s = close(s);
  assert.equal(s.players[0].mageHand?.ids.length, 2);
});

test("Học trò: kiếm sĩ đánh quái không có ấn thì cô bắn cùng mục tiêu", () => {
  const s = board([at(0, mon("k", SWORD, 0)), at(1, mon("w", WITCH, 1))], [at(0, tough("f0", 0, 30)), at(1, tough("f1", 1, 25))]);
  const n = settle(D.attackMonster(s, "k", "f1"));
  assert.equal(n.nightEcho?.shots?.[0]?.aim, "f1");
  assert.equal(find(n, "f1").hp, 25 - 8 - 3);
});

test("Học trò: kiếm sĩ đánh quái có ấn thì cô bắn quái có ấn còn lại mạnh nhất, không có thì bắn người chơi", () => {
  const s = board([at(0, mon("k", SWORD, 0)), at(1, mon("w", WITCH, 1))], [at(0, tough("f0", 0, 30, { rune: true })), at(1, tough("f1", 1, 25, { rune: true })), at(2, tough("f2", 2, 10))]);
  const n = settle(D.attackMonster(s, "k", "f0"));
  assert.equal(n.nightEcho?.shots?.[0]?.aim, "f1");
  const t = board([at(0, mon("k", SWORD, 0)), at(1, mon("w", WITCH, 1))], [at(0, tough("f0", 0, 30, { rune: true }))]);
  const hp = t.players[1].hp;
  const m = settle(D.attackMonster(t, "k", "f0"));
  assert.equal(m.nightEcho?.shots?.[0]?.aim, null);
  assert.equal(m.players[1].hp, hp - 3);
});

test("Học trò: kiếm sĩ đánh thẳng người chơi thì cô bắn người chơi; kiếm sĩ dùng phép khắc ấn thì cô khắc theo", () => {
  const s = board([at(0, mon("k", SWORD, 0)), at(1, mon("w", WITCH, 1))], []);
  const hp = s.players[1].hp;
  const n = settle(D.attackFace(s, "k"));
  assert.equal(n.nightEcho?.shots?.[0]?.aim, null);
  assert.equal(n.players[1].hp, hp - 2 - 6 - 3);
  let t = board([at(0, mon("k", SWORD, 0)), at(1, mon("w", WITCH, 1))], [at(0, tough("a", 0, 20)), at(1, tough("b", 1, 10))]);
  t = settle(D.castSpell(t, 0, null));
  assert.ok(find(t, "a").rune && find(t, "b").rune, "kiếm sĩ khắc a, Học trò khắc b");
});

test("Trả đòn (cướp lượt) là sát thương phép bóng tối, kích ấn chú: 8 x 160% = 13", () => {
  const s = settle(D.attackMonster(board([at(0, tough("f", 0, 30, { atk: 1, rune: true }))], [at(0, mon("k", SWORD, 0))]), "f", "k"));
  assert.equal(s.counterAsk?.rob, true);
  const n = settle(D.pickCounter(s, "phys"));
  assert.equal(find(n, "f").hp, 30 - 13);
  assert.ok(!find(n, "f").rune);
  assert.match(n.log.join(" "), /trả đòn, gây 13 sát thương phép/);
});

test("Nhóm phù thuỷ áo đen: chỉ có nó trên sân thì Ngàn lưỡi dao trên tay không bị xé", () => {
  let s = board([at(0, mon("k", SWORD, 0))], [at(0, tough("f", 0, 20))]);
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, hand: ["ngan-dao", "mua-ma-thuat"], tolls: [false, false] } : p)) };
  s = close(settle(D.castSpell(s, 1, null)));
  assert.ok(s.players[0].hand.includes("ngan-dao"));
});

test("Sóng ma pháp lan tỏa: nó dùng được, sát thương = 50% công đã buff (2 + 6 = 8 → 4)", () => {
  let s = board([at(0, mon("k", SWORD, 0))], [at(0, tough("a", 0, 40, { atk: 9 })), at(1, tough("b", 1, 30, { atk: 8 })), at(2, tough("c", 2, 20, { atk: 7 })), at(3, tough("d", 3, 10))]);
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, hand: ["song-ma-phap-lan-toa"], tolls: [false], orb: 5 } : p)) };
  assert.ok(D.waveMages(s, 0).includes("k"));
  s = close(settle(D.castSpell(s, 0, null, false, "k")));
  assert.equal(find(s, "d").hp, 10 - 4, "quái không ấn nhận 4: " + s.live);
  assert.equal(find(s, "a").hp, 40 - 6, "quái có ấn: 4 x 160% = 6");
});

test("Hắc thuật công kích: Nữ Phù Thuỷ Bóng Đêm chọn được, bắn Quả cầu bóng đêm", () => {
  let s = board([at(0, mon("w", WITCH, 0))], [at(0, tough("f", 0, 20))]);
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, hand: ["hac-thuat-cong-kich"], tolls: [false], orb: 5 } : p)) };
  assert.deepEqual(D.hexAtkMages(s, 0), ["w"]);
  s = close(settle(D.castSpell(s, 0, "f", false, "w")));
  assert.equal(find(s, "f").hp, 20 - 5, "3 x 160% = 5: " + s.live);
});

const hexHand = (s, orb = 5) => ({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, hand: ["hac-thuat-cong-kich"], tolls: [false], orb } : p)) });

test("Hắc thuật công kích: kiếm sĩ khắc ấn rồi đánh thường (Kiếm sĩ, kích ấn 13), mục tiêu không đánh trả, nó đã hành động", () => {
  let s = hexHand(board([at(0, mon("k", SWORD, 0, { hp: 2 }))], [at(0, tough("f", 0, 30, { atk: 5 }))]));
  assert.deepEqual(D.hexAtkMages(s, 0), ["k"]);
  s = close(settle(D.castSpell(s, 0, "f", false, "k")));
  assert.equal(find(s, "f").hp, 30 - 13, "8 x 160% = 13: " + s.live);
  assert.ok(!find(s, "f").rune, "ấn đã nổ");
  assert.equal(s.counterAsk ?? null, null, "không hỏi Trả đòn");
  const k = find(s, "k");
  assert.equal(k.hp, 6, "hồi 4, không bị đánh trả");
  assert.equal(k.atk, 2, "công về 2");
  assert.ok(k.dim || k.used, "đã hành động");
  assert.match(s.log.join(" "), /Kiếm sĩ: Siêu ma đạo kiếm sĩ hồi 4 máu, \+6 công/);
  assert.equal(s.turn, 1, "nhường lượt");
});

test("Hắc thuật công kích của kiếm sĩ: nội tại Hắc pháp sư khắc lên quái địch khác mục tiêu", () => {
  let s = hexHand(board([at(0, mon("k", SWORD, 0))], [at(0, tough("f", 0, 30, { atk: 9 })), at(1, tough("g", 1, 30))]));
  s = close(settle(D.castSpell(s, 0, "f", false, "k")));
  assert.ok(!find(s, "f").rune, "mục tiêu không bị khắc lại");
  assert.ok(find(s, "g").rune, "nội tại khắc g: " + s.live);
});

test("Hắc thuật công kích: kiếm sĩ đã hành động thì không chọn được", () => {
  const s = hexHand(board([at(0, mon("k", SWORD, 0, { dim: true }))], [at(0, tough("f", 0, 30))]));
  assert.deepEqual(D.hexAtkMages(s, 0), []);
});

test("Hắc thuật công kích: kiếm sĩ nhắm người chơi thì đánh thường vào người (8), không khắc ấn", () => {
  let s = hexHand(board([at(0, mon("k", SWORD, 0))], [at(0, tough("f", 0, 30))]));
  const hp = s.players[1].hp;
  s = close(settle(D.castSpell(s, 0, "face", false, "k")));
  assert.equal(s.players[1].hp, hp - 8, s.live);
  assert.ok(!/khắc ấn chú lên/.test(s.log.join(" ")), "lá không khắc ấn khi nhắm người chơi");
});

test("Hắc thuật công kích: Học trò khắc thêm ấn và bắn theo đòn đánh của kiếm sĩ (mục tiêu có ấn → quái có ấn còn lại)", () => {
  let s = hexHand(board([at(0, mon("k", SWORD, 0)), at(1, mon("w", WITCH, 1))], [at(0, tough("a", 0, 30, { atk: 9 })), at(1, tough("b", 1, 30, { atk: 3 }))]));
  s = close(settle(D.castSpell(s, 0, "a", false, "k")));
  assert.equal(find(s, "a").hp, 30 - 13, s.live);
  assert.equal(s.nightEcho?.shots?.[0]?.aim, "b", "Học trò bắn b: " + JSON.stringify(s.nightEcho));
  assert.equal(find(s, "b").hp, 30 - 5, "Quả cầu bóng đêm 3 x 160% = 5");
});

test("Tấn công thần tốc / Song sát dùng chung đòn: kiếm sĩ ra đòn cũng có Kiếm sĩ (không còn đánh bằng 2 công)", () => {
  let s = hexHand(board([at(0, mon("k", SWORD, 0))], [at(0, tough("f", 0, 30))]));
  s = close(settle(D.castSpell(s, 0, "f", false, "k")));
  assert.ok(30 - find(s, "f").hp >= 8);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "ALL PASS");
process.exit(failed ? 1 : 0);
