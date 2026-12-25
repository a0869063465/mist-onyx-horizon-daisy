// Hoa ác ma + Hoa mãng xà tử thần (chủ game 21/12): công thức dung hợp, Hấp thụ theo số cướp thật / cố định, Lưu ý của mãng xà
// (công và sát thương kỹ năng cộng thêm chuyển vào Hấp thụ, phần đó hồi máu), đứng yên / chặn được, Giải trừ hợp nhất, máy.
// Chạy từ thư mục repo: node scripts/hoa-hop-nhat-rules.mjs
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

const HOA = "hoa-an-thit-nguoi";
const MA = "hoa-ac-ma";
const XA = "hoa-mang-xa-tu-than";
const PLAIN = "may-chem";
const UNFUSE = "giai-tru-hop-nhat";

const card = (id) => C.monsterCard(id);
const pile = (id) => ({ id, hp: card(id).hp, maxHp: card(id).hp });
const mon = (uid, cardId, extra = {}) => {
  const c = card(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, bleed: 0, vulnerable: 0, curse: false, noBlock: Boolean(c.still), charge: 0, held: false, copy: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, dim: false, used: false, ...extra };
};
/** `mine`/`theirs`: [[ô, quái], …]. Lượt và vòng tấn công đều của bên 0. */
function board(mine, theirs = [], { me = {}, them = {}, turn = 0, mode = "test" } = {}) {
  const s = D.createDuel({ monsters: [HOA, HOA, HOA], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const row = (list) => {
    const out = Array(6).fill(null);
    for (const [slot, m] of list) out[slot] = { ...m, ...(slot >= 3 ? { row: "back" } : {}) };
    return out;
  };
  const base = { hand: [], tolls: [], reserve: [], monsterDeck: [HOA, HOA].map(pile), spellDeck: ["phuc-kich", "phuc-kich"], order: undefined, spent: [], orb: 3, flask: 0, stars: 7, draws: 1, mirror: 0, summons: 0, fresh: [], env: undefined, sea: false };
  const players = s.players.map((p, i) => ({ ...p, ...base, field: row(i === 0 ? mine : theirs), ...(i === 0 ? me : them) }));
  return { ...s, mode, players, turn, round: turn, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, gemCap: null, gemWarn: null, turns: 3, clock: 3 };
}
const find = (s, uid) => s.players.flatMap((p) => p.field).find((m) => m?.uid === uid) ?? null;
const of = (s, side, id) => s.players[side].field.filter((m) => m?.cardId === id);
function bite(s, from = "h", to = "x") {
  let n = D.useSkill(s, from, to, 0);
  for (let i = 0; i < 6 && n.step === "respond"; i += 1) n = D.passResponse(n);
  return n;
}
/** Mục tiêu to, không phòng ngự. */
const prey = (hp, maxHp = hp, extra = {}) => [0, mon("x", PLAIN, { hp, maxHp, ...extra })];

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.stack.split("\n").slice(0, 4).join("\n  ")); }
}

test("Chỉ số và số của Hấp thụ đọc đúng từ chữ lá", () => {
  const stats = (id) => [card(id).stars, card(id).atk, card(id).def, card(id).mdef, card(id).hp];
  // Máu 4 và 6: chủ game 25/12.
  assert.deepEqual(stats(MA), [3, 0, 1, 1, 4]);
  assert.deepEqual(stats(XA), [5, 0, 1, 1, 6]);
  assert.ok([MA, XA].every((id) => C.FORMS.some((c) => c.id === id) && !C.MONSTERS.some((c) => c.id === id)), "quái ngoài bộ như mọi quái dung hợp");
  assert.deepEqual(D.flowerBite(MA), { bite: 3, grow: 2, heal: 1, fixed: false });
  assert.deepEqual(D.flowerBite(XA), { bite: 4, grow: 2, heal: 2, fixed: true });
  assert.deepEqual(D.flowerBite(HOA), { bite: 2, grow: 2, heal: 0, fixed: false });
});

test("Dung hợp từ tay: 2 hoa ra Hoa ác ma; 3 hoa ra Hoa mãng xà tử thần; ác ma trên sân + hoa trên tay ra mãng xà", () => {
  const two = board([], [], { me: { reserve: [HOA, HOA].map(pile) } });
  assert.deepEqual(D.setFusionsFor(two, 0, 0).map((w) => w.result), [MA]);
  const ma = D.fuseSet(two, 0, MA, 0);
  assert.equal(ma.players[0].field[0]?.cardId, MA, ma.live);
  assert.equal(ma.players[0].reserve.length, 0);
  assert.equal(ma.players[0].orb, 3, "0 mana");
  const three = board([], [], { me: { reserve: [HOA, HOA, HOA].map(pile) } });
  assert.deepEqual(D.setFusionsFor(three, 0, 0).map((w) => w.result).sort(), [MA, XA].sort());
  const xa = D.fuseSet(three, 0, XA, 0);
  assert.equal(xa.players[0].field[0]?.cardId, XA, xa.live);
  assert.equal(xa.players[0].reserve.length, 0);
  const mix = board([[1, mon("m", MA)]], [], { me: { reserve: [pile(HOA)] } });
  assert.deepEqual(D.setFusionsFor(mix, 0, 0).map((w) => w.result), [XA]);
  const out = D.fuseSet(mix, 0, XA, 1);
  assert.equal(out.players[0].field[1]?.cardId, XA, out.live);
});

test("Dung hợp trên sân: ác ma + hoa, hoặc 3 hoa, ra mãng xà, tốn 1 mana", () => {
  const mix = board([[0, mon("m", MA)], [1, mon("a", HOA)]]);
  assert.deepEqual(D.fieldFusionsFor(mix, 0, "m").map((w) => w.result), [XA]);
  const out = D.fuseField(mix, ["m", "a"], 0);
  assert.equal(out.players[0].field[0]?.cardId, XA, out.live);
  assert.equal(out.players[0].orb, 2);
  const three = D.fuseField(board([[0, mon("a", HOA)], [1, mon("b", HOA)], [2, mon("c", HOA)]]), ["a", "b", "c"], 1);
  assert.equal(three.players[0].field[1]?.cardId, XA, three.live);
});

test("Vừa dung hợp xong đủ hành động: Hấp thụ được ngay ở vòng của mình (kể cả nguyên liệu đã hành động)", () => {
  for (const [mats, id] of [[["a", "b"], MA], [["a", "b", "c"], XA]]) {
    const field = mats.map((uid, i) => [i, mon(uid, HOA, { dim: true, used: true })]);
    let s = D.fuseField(board(field, [prey(10)]), mats, 0);
    const born = s.players[0].field[0];
    assert.equal(born?.cardId, id, s.live);
    assert.ok(!born.dim && !born.used, "đủ hành động");
    s = { ...s, turn: 0, round: 0, step: "main", pending: null, hold: null };
    const n = bite(s, born.uid);
    assert.equal(find(n, "x").maxHp, 10 - D.flowerBite(id).bite, n.live);
  }
});

test("Hoa ác ma đứng yên: không đánh thường, không chặn", () => {
  const s = board([[0, mon("h", MA)]], [prey(10)]);
  assert.equal(D.attackMonster(s, "h", "x").players, s.players);
  assert.equal(D.attackMonster(s, "h", "x").pending, null);
  assert.equal(D.attackFace(s, "h").pending, null);
  assert.ok(C.isStill(MA) && D.stillFlower(MA));
  const born = D.fuseSet(board([], [], { me: { reserve: [HOA, HOA].map(pile) } }), 0, MA, 0).players[0].field[0];
  assert.equal(born.noBlock, true);
  const hit = D.attackFace(board([[0, mon("x", PLAIN, { atk: 3 })]], [[0, mon("h", MA)]]), "x");
  assert.notEqual(D.assignBlock(hit, "h").hold?.blocker, "h", "không chặn được");
});

test("Hoa mãng xà tử thần không đứng yên: chặn được; không đánh tay được dù có công", () => {
  assert.ok(!C.isStill(XA) && !D.stillFlower(XA));
  const born = D.fuseSet(board([], [], { me: { reserve: [HOA, HOA, HOA].map(pile) } }), 0, XA, 0).players[0].field[0];
  assert.equal(born.noBlock, false);
  const hit = D.attackFace(board([[0, mon("x", PLAIN, { atk: 3 })]], [[0, mon("h", XA)]]), "x");
  const block = D.assignBlock(hit, "h");
  assert.equal(block.hold?.blocker, "h", block.live);
  assert.ok(D.noStrike(XA) && D.noStrikeBack(XA) && D.noStrikeBack(MA));
  const s = board([[0, mon("h", XA, { atk: 5 })]], [prey(10)]);
  for (const n of [D.attackMonster(s, "h", "x"), D.attackFace(s, "h")]) {
    assert.equal(n.pending, null, n.live);
    assert.equal(n.players, s.players);
  }
  assert.equal(D.duoCanAttack(mon("h", XA, { atk: 5 })), false, "Song sát, Tấn công thần tốc");
  // Bị Ngăn chặn phòng ngự thì là bất lợi thật (không phải đứng yên).
  assert.equal(D.harmShift(mon("h", XA, { noBlock: true })), true);
  assert.equal(D.harmShift(mon("h", MA)), false);
});

/** Quái địch (công 3, 10 máu) đánh mãng xà công 5; trả trận sau khi chuỗi nổ. */
function struck(extra = {}, opts = {}) {
  const s = board([[0, mon("x", PLAIN, { atk: 3, hp: 10, maxHp: 10, def: 0, mdef: 0 })]], [[opts.slot ?? 0, mon("h", XA, { atk: 5, hp: 20, maxHp: 20, ...extra })]], { mode: opts.mode });
  let n = opts.face ? D.assignBlock(D.attackFace(s, "x"), "h") : D.attackMonster(s, "x", "h");
  for (let i = 0; i < 6 && n.step === "respond"; i += 1) n = D.passResponse(n);
  return n;
}
test("Hoa mãng xà tử thần không đánh trả: chặn đòn hay bị đánh đều không gây sát thương tay", () => {
  for (const face of [false, true]) {
    const n = struck({}, { face });
    assert.ok(find(n, "h").hp < 20, `đã chịu đòn: ${n.live}`);
    assert.equal(find(n, "x").hp, 10, n.live);
  }
});

test("Trả đòn: mãng xà không Trả đòn bằng tay (không mất phí), vẫn Hấp thụ được với công cộng vào, hoặc Bỏ", () => {
  const n = struck();
  assert.equal(n.counterAsk?.uid, "h", n.live);
  const hand = D.pickCounter(n, "phys");
  assert.match(hand.live, /không đánh thường được/);
  assert.equal(hand.players, n.players, "không thu phí");
  assert.equal(hand.counterAsk?.uid, "h", "vẫn còn chọn Hấp thụ hoặc Bỏ");
  const suck = D.useSkill(hand, "h", "x", 0);
  assert.equal(find(suck, "x")?.maxHp, 10 - 9, suck.live);
  assert.equal(D.skipCounter(hand).counterAsk, null);
  // Máy: bỏ, trận không đứng.
  const ai = struck({}, { mode: "ai" });
  assert.equal(ai.counterAsk ?? null, null, ai.live);
  assert.equal(find(ai, "x").hp, 10);
  // Bị giải giới: không còn gì để Trả đòn thì không hỏi, dù có công.
  const cut = struck({ disarm: { keep: {}, cut: {}, left: 3 } });
  assert.equal(cut.counterAsk ?? null, null, cut.live);
});

test("Đòn cuối cùng: máy gượng mãng xà dậy thì đóng lượt, trận không đứng", () => {
  const s = board([[0, mon("x", PLAIN, { hp: 10, maxHp: 10 })]], [[0, mon("h", XA, { atk: 5 })]], { mode: "ai", turn: 1 });
  const n = D.pickCounter({ ...s, counterAsk: { uid: "h", from: "x", free: true }, rites: { side: 1, dead: [], strike: "h" } }, "phys");
  assert.equal(n.counterAsk ?? null, null, n.live);
  assert.equal(n.rites?.strike ?? null, null);
  assert.equal(find(n, "x").hp, 10);
});

test("Phục kích không chọn được mãng xà (đánh tay)", () => {
  const s = board([[0, mon("c", "rong-con", { hp: 9, maxHp: 9 })]], [[0, mon("h", XA, { atk: 5 })], [1, mon("p", PLAIN, { hp: 9, maxHp: 9 })]], { them: { hand: ["phuc-kich"], tolls: [false] } });
  const cast = D.declareSkill(s, "c", "p", 0);
  assert.equal(cast.step, "respond", cast.live);
  const no = D.castSpell(cast, 0, "h");
  assert.match(no.live, /Chọn quái để phục kích/);
  assert.equal(D.castSpell(cast, 0, "p").hold?.ambush?.ally, "p");
});

test("Hoa ác ma cướp đủ 3: tăng 2 máu tối đa, hồi 1; hồi không vượt máu tối đa mới", () => {
  const n = bite(board([[0, mon("h", MA, { hp: 1 })]], [prey(8)]));
  assert.deepEqual([find(n, "x").hp, find(n, "x").maxHp], [5, 5], n.live);
  assert.deepEqual([find(n, "h").hp, find(n, "h").maxHp], [4, 6]);
  assert.equal(find(n, "h").raised.hp, 2);
  assert.ok(find(n, "h").dim, "đã hành động");
  const full = bite(board([[0, mon("h", MA)]], [prey(8)]));
  assert.deepEqual([find(full, "h").hp, find(full, "h").maxHp], [6, 6]);
});

test("Hoa ác ma gặp mục tiêu ít máu: chỉ cướp số máu còn lại, nhận theo số cướp thật", () => {
  const two = bite(board([[0, mon("h", MA, { hp: 1 })]], [prey(2, 8)]));
  assert.equal(find(two, "x"), null, "mục tiêu chết");
  assert.deepEqual([find(two, "h").hp, find(two, "h").maxHp], [3, 6], "tăng 2, hồi 0");
  const one = bite(board([[0, mon("h", MA, { hp: 1 })]], [prey(1, 8)]));
  assert.deepEqual([find(one, "h").hp, find(one, "h").maxHp], [2, 5], "tăng 1, hồi 0");
});

test("Hoa ác ma và Hoa ăn thịt người không nhận Lưu ý của mãng xà: công và sát thương thêm không đổi số cướp", () => {
  for (const id of [MA, HOA]) {
    const n = bite(board([[0, mon("h", id, { atk: 5, skillUp: 4 })]], [prey(20)]));
    assert.equal(find(n, "x").maxHp, 20 - D.flowerBite(id).bite, n.live);
  }
});

test("Hoa mãng xà tử thần: mục tiêu 8 máu còn 4; mình tăng 2 máu tối đa, hồi 2", () => {
  const n = bite(board([[0, mon("h", XA, { hp: 1 })]], [prey(8)]));
  assert.deepEqual([find(n, "x").hp, find(n, "x").maxHp], [4, 4], n.live);
  assert.deepEqual([find(n, "h").hp, find(n, "h").maxHp], [5, 8]);
  assert.equal(find(n, "h").raised.hp, 2);
});

test("Hoa mãng xà tử thần cướp cố định: mục tiêu còn 1 máu vẫn cướp đủ 4 (chết), mình vẫn nhận đủ", () => {
  const n = bite(board([[0, mon("h", XA, { hp: 1 })]], [prey(1, 9)]));
  assert.equal(find(n, "x"), null, n.live);
  assert.match(n.log.join("\n") + n.live, /hấp thụ 4 máu tối đa và hạ/);
  assert.deepEqual([find(n, "h").hp, find(n, "h").maxHp], [5, 8]);
});

test("Lưu ý mãng xà: công (gốc + buff) và sát thương kỹ năng thêm cộng vào số cướp, phần thêm hồi máu trọn, máu tối đa vẫn +2, buff còn nguyên", () => {
  const big = { hp: 1, maxHp: 20, atk: 3, raised: { atk: 3, def: 0, mdef: 0, hp: 0 }, skillUp: 2 };
  const s = board([[0, mon("h", XA, big)]], [prey(20)]);
  assert.equal(D.flowerExtra(find(s, "h")), 5);
  const n = bite(s);
  assert.deepEqual([find(n, "x").hp, find(n, "x").maxHp], [11, 11], "mất 4 + 5");
  const h = find(n, "h");
  assert.equal(h.maxHp, 22, "máu tối đa chỉ +2");
  assert.equal(h.hp, 1 + 2 + 2 + 5, "tăng 2, hồi 2 + 5");
  assert.equal(h.atk, 3);
  assert.equal(h.skillUp, 2);
  assert.equal(h.raised.atk, 3);
  // Dùng lại lượt sau vẫn đủ phần thêm.
  const again = bite({ ...n, turn: 0, round: 0, step: "main", pending: null, hold: null, players: n.players.map((p) => ({ ...p, field: p.field.map((m) => (m ? { ...m, dim: false, used: false } : m)) })) });
  assert.equal(find(again, "x").maxHp, 2, again.live);
});

test("Lưu ý mãng xà: phần thêm hồi máu không vượt máu tối đa mới; Bí kíp ma thuật cộng 1 lần rồi mất theo luật của lá đó", () => {
  const n = bite(board([[0, mon("h", XA, { skillUp: 5, tome: 3 })]], [prey(20)]));
  assert.equal(find(n, "x").maxHp, 11, n.live);
  assert.deepEqual([find(n, "h").hp, find(n, "h").maxHp], [8, 8]);
  assert.equal(find(n, "h").skillUp, 2);
  assert.ok(!find(n, "h").tome);
});

test("Ban phước của Thánh tinh linh (+2 công, +2 sát thương kỹ năng) vào Hấp thụ của mãng xà", () => {
  const n = bite(board([[0, mon("h", XA, { hp: 1, maxHp: 20 })], [1, mon("f", "yeu-tinh-chuc-phuc")]], [prey(20)]));
  assert.equal(find(n, "x").maxHp, 20 - 8, n.live);
  assert.equal(find(n, "h").hp, 1 + 2 + 2 + 4);
  assert.equal(find(n, "h").atk, 0);
});

test("Lời nguyền: số cướp còn một nửa (luật G8) cho cả họ Hoa", () => {
  const ma = bite(board([[0, mon("h", MA, { curse: true, hp: 1 })]], [prey(8)]));
  assert.equal(find(ma, "x").maxHp, 7, ma.live);
  const xa = bite(board([[0, mon("h", XA, { curse: true, hp: 1, maxHp: 20, atk: 6 })]], [prey(20)]));
  assert.equal(find(xa, "x").maxHp, 15, "(4 + 6) / 2 = 5");
  assert.equal(find(xa, "h").hp, 1 + 2 + 2 + 1);
});

test("Hấp thụ chỉ ở vòng tấn công của mình", () => {
  for (const id of [MA, XA]) {
    const s = { ...board([[0, mon("h", id)]], [prey(8)]), round: 1 };
    const n = D.useSkill(s, "h", "x", 0);
    assert.equal(find(n, "x").maxHp, 8, n.live);
    assert.match(n.live, /Chưa đến vòng/);
  }
});

test("Giải trừ hợp nhất: ác ma trả 2 hoa; mãng xà (dựng từ ác ma + hoa, hoặc không ghi chép) trả 3 hoa, không trả ác ma", () => {
  assert.deepEqual(D.unfuseMats({ cardId: MA }), [HOA, HOA]);
  assert.deepEqual(D.unfuseMats({ cardId: XA }), [HOA, HOA, HOA]);
  let s = board([[0, mon("a", HOA)], [1, mon("b", HOA)], [2, mon("c", HOA)]], [], { me: { hand: [UNFUSE], tolls: [false] } });
  const reset = (n) => ({ ...n, turn: 0, round: 0, step: "main", pending: null, hold: null, players: n.players.map((p) => ({ ...p, summons: 0, fresh: [] })) });
  s = reset(D.fuseField(s, ["a", "b"], 0));
  const ma = s.players[0].field[0];
  assert.equal(ma?.cardId, MA, s.live);
  const back = D.castSpell(s, 0, `kill:${ma.uid}`);
  assert.equal(of(back, 0, HOA).length, 3, "2 hoa trả lại + 1 hoa đang đứng");
  s = reset(D.fuseField(s, [ma.uid, "c"], 0));
  const xa = s.players[0].field[0];
  assert.equal(xa?.cardId, XA, s.live);
  assert.deepEqual(xa.fusedFrom, [HOA, HOA, HOA]);
  const n = D.castSpell(s, 0, `kill:${xa.uid}`);
  assert.equal(of(n, 0, HOA).length, 3, n.live);
  assert.equal(of(n, 0, MA).length + of(n, 0, XA).length, 0);
});

test("Máy: có Hấp thụ cho cả họ Hoa trong danh sách nước đi, không có nước đánh thường cho cả họ (kể cả khi có công)", () => {
  for (const id of [HOA, MA, XA]) {
    const s = board([[0, mon("x", PLAIN, { hp: 6, maxHp: 6 })]], [[0, mon("h", id, { atk: 4 })]], { turn: 1, mode: "ai" });
    const acts = B.mainMoves(s).map((m) => m.act);
    assert.ok(acts.some((act) => act.includes("h") && act.includes("x") && act[0] !== "hit"), `${id}: ${JSON.stringify(acts)}`);
    assert.equal(acts.some((act) => (act[0] === "hit" || act[0] === "face") && act[1] === "h"), false, id);
  }
});

await server.close();
console.log(failed ? `${failed} FAIL` : "OK");
process.exit(failed ? 1 : 0);
