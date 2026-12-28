// Bộ Chiến binh nam châm Alpha / Beta / Gramma + Từ trường (chủ game 14/12, docs/nam-cham-combo.md).
// Chạy từ thư mục repo: node scripts/magnet-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const await_brain = await server.ssrLoadModule("/src/lib/brain.ts");

const A = "chien-binh-nam-cham-alpha";
const B = "chien-binh-nam-cham-beta";
const G = "chien-binh-nam-cham-gramma";
const X = "khong-lo-mot-mat";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, row: slot < 3 ? undefined : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });

function board({ mine = [], foe = [], hand = [], deck = [], spent = [], orb = 5 } = {}) {
  const s = D.createDuel({ monsters: [A, B, G, X], spells: ["hap-thu-ma-phap"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list.find((m) => m.slot === i)?.mon ?? null);
  const players = s.players.map((p, i) => ({
    ...p, field: field(i === 0 ? mine : foe), orb, flask: 0, stars: 3, draws: 0, summons: 0, hand: [], tolls: [], hp: 20,
    reserve: i === 0 ? hand.map(pile) : [], monsterDeck: i === 0 ? deck.map(pile) : [], spellDeck: [], order: undefined, spent: i === 0 ? spent : [], env: undefined, sea: false,
  }));
  return { ...s, mode: "test", players, turn: 0, round: 0, clock: 3, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3 };
}
const at = (s, side, uid) => s.players[side].field.find((m) => m?.uid === uid) ?? null;
const onField = (s, side, id) => s.players[side].field.filter((m) => m?.cardId === id);
const handIds = (s) => s.players[0].reserve.map((p) => p.id);
const choice = (s, verb, zone, id) => {
  const row = D.magnetChoices(s).find((c) => c.verb === verb && c.zone === zone && c.id === id);
  assert.ok(row, `không có lựa chọn ${verb}|${zone}|${id}: ${JSON.stringify(D.magnetChoices(s))}`);
  return row.code;
};
const fresh = (s) => ({ ...s, players: s.players.map((p) => ({ ...p, summons: 0, field: p.field.map((m) => (m ? { ...m, used: false, dim: false } : m)) })), turn: 0, step: "main" });
function settle(s) {
  let n = s;
  for (let i = 0; i < 12 && n.step === "respond" && n.hold; i += 1) n = D.passResponse(n);
  return n;
}

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.stack?.split("\n").slice(0, 3).join("\n  ")); }
}

test("Catalog: Alpha/Gramma 2 sao 1 mana, Beta 3 sao 1 mana 4/1/0/2 (chủ game 18/12), Gramma đòn đánh phép", () => {
  assert.deepEqual([A, B, G].map((id) => { const c = C.monsterCard(id); return [c.stars, c.gems, c.atk, c.def, c.mdef, c.hp]; }), [[2, 1, 1, 2, 2, 4], [3, 1, 4, 1, 0, 2], [2, 1, 3, 0, 1, 3]]);
});

test("Từ trường: bộ đủ Alpha, Beta, Gramma thì tự trang bị; thiếu 1 loại thì không; chỉ hiện khi mộ có nam châm", () => {
  const s = D.createDuel({ monsters: [A, B, G, X], spells: [] }, "test");
  assert.ok(s.players[0].magnet);
  assert.equal(D.magnetShown(s.players[0]), false);
  assert.equal(D.magnetShown({ ...s.players[0], spent: [B] }), true);
  const t = D.createDuel({ monsters: [A, B, X], spells: [] }, "test");
  assert.equal(t.players[0].magnet, undefined);
});

test("Alpha Khi triệu hồi Hút; Gramma Khi triệu hồi Đẩy: sân xuống mộ hồi 2 mana + triệu hồi thêm 1 nam châm; không có quái địch thì Hoán vị từ trường bỏ qua (chủ game 17/12)", () => {
  let s = board({ hand: [A, G, X], deck: [B], orb: 3 });
  s = D.summon(s, 0, 0);
  assert.equal(D.magnetPicking(s)?.kind, "pull");
  assert.ok(!D.magnetChoices(s).some((c) => c.id === A), "không Hút bản Alpha khác");
  s = D.answerMagnet(s, choice(s, "pull", "d", B));
  assert.ok(handIds(s).includes(B));
  assert.equal(s.players[0].reserve.find((p) => p.id === B).jolt, s.clock, "lá vừa bị Hút lên tay mang dấu từ lực");
  s = D.summon(fresh(s), s.players[0].reserve.findIndex((p) => p.id === G), 3);
  assert.equal(D.magnetPicking(s)?.kind, "push", "Gramma Khi triệu hồi Đẩy");
  assert.ok(!D.magnetChoices(s).some((c) => c.id === G), "không Đẩy bản Gramma khác");
  const pool = s.players[0].orb + s.players[0].flask;
  s = D.answerMagnet(s, choice(s, "push", "f", A));
  assert.equal(onField(s, 0, A).length, 0);
  assert.ok(s.players[0].spent.includes(A), "Đẩy từ sân: xuống mộ (không về tay)");
  assert.ok(!handIds(s).includes(A));
  assert.equal(s.players[0].orb + s.players[0].flask, pool + 2, "hồi 2 mana");
  assert.deepEqual(s.players[0].magnetCall, [G], "được triệu hồi thêm 1 nam châm khác loại Gramma");
  assert.equal(D.magnetPicking(s), null, "Alpha rời sân: Hoán vị từ trường, đối thủ không có quái nên bỏ qua (không Tích trữ điện)");
  assert.equal(s.players[0].monsterDeck.length, 0, "không tạo lá nào");
  s = { ...s, turn: 0, step: "main", magnetAsk: null };
  assert.equal(s.players[0].summons, 1, "đã dùng lượt triệu hồi thường");
  const noX = D.summon(s, s.players[0].reserve.findIndex((p) => p.id === X), 1);
  assert.equal(onField(noX, 0, X).length, 0, "lần thêm chỉ cho chiến binh nam châm");
  s = D.summon(s, s.players[0].reserve.findIndex((p) => p.id === B), 1);
  assert.equal(onField(s, 0, B).length, 1, `triệu hồi thêm Beta: ${s.log.slice(-2).join(" | ")}`);
  assert.equal(s.players[0].summons, 1, "lần thêm không tính vào lượt triệu hồi");
  assert.equal(s.players[0].magnetCall ?? null, null, "đã dùng");
  assert.equal(D.magnetPicking(s), null, "Beta Khi triệu hồi Hoán vị từ trường: không có quái địch thì không hỏi, không kẹt");
  assert.equal(s.turn, 1, "không có gì để hỏi thì nhường lượt như triệu hồi thường");
});

test("Tích trữ điện (tạm ẩn khỏi 3 lá 17/12): cơ chế còn chạy khi có câu hỏi store (dành cho nhóm khác sau)", () => {
  let s = board({ hand: [X] });
  s = { ...s, magnetAsk: [{ side: 0, from: A, kind: "store" }] };
  assert.equal(D.magnetPicking(s)?.kind, "store");
  assert.deepEqual(D.magnetChoices(s).map((c) => c.id).sort(), [B, G].sort(), "khác loại lá gây ra");
  const deck = s.players[0].monsterDeck.length;
  s = D.answerMagnet(s, choice(s, "store", "n", G));
  assert.equal(s.players[0].monsterDeck.length, deck + 1);
  const made = s.players[0].monsterDeck.filter((p) => p.id === G);
  assert.equal(made.length, 1);
  assert.deepEqual(Object.keys(made[0]).sort(), ["hp", "id", "maxHp"], "lá tạo ra là lá thường");
  assert.equal(s.magnetAsk ?? null, null);
});

const foeMon = (uid, cardId, slot, extra = {}) => ({ slot, mon: mon(uid, cardId, slot, extra) });
const swapCode = (s, verb, uid) => {
  const row = D.magnetChoices(s).find((c) => c.verb === verb && c.uid === uid);
  assert.ok(row, `không có lựa chọn ${verb} ${uid}: ${JSON.stringify(D.magnetChoices(s))}`);
  return row.code;
};

test("Hoán vị từ trường: Beta được triệu hồi, chọn quái địch Đẩy về tay (giữ máu + trạng thái, không vào mộ), 0 mana, không tính hành động", () => {
  let s = board({ hand: [B], foe: [foeMon("f", X, 0, { hp: 2, stun: 1 })], orb: 3 });
  s = D.summon(s, 0, 1);
  const ask = D.magnetPicking(s);
  assert.equal(ask?.kind, "swap");
  assert.equal(ask?.side, 0);
  assert.deepEqual(D.magnetChoices(s).map((c) => c.verb).sort(), ["hand", "row"]);
  assert.deepEqual(D.magnetChoices(s).find((c) => c.verb === "row").slots, [3, 4, 5]);
  const orb = s.players[0].orb;
  s = D.answerMagnet(s, swapCode(s, "hand", "f"));
  assert.equal(at(s, 1, "f"), null);
  const held = s.players[1].reserve.at(-1);
  assert.equal(held.id, X);
  assert.equal(held.hp, 2, "giữ máu");
  assert.equal(held.saved?.stun, 1, "giữ trạng thái");
  assert.ok(!(s.players[1].spent ?? []).includes(X), "không vào mộ");
  assert.equal(s.players[0].orb, orb, "0 mana");
  assert.equal(s.turn, 1, "trả lời xong thì nhường lượt (triệu hồi)");
  assert.ok(s.log.at(-1).includes("Hoán vị từ trường"), s.log.at(-1));
});

test("Hoán vị từ trường: đổi hàng vĩnh viễn (ô trống đầu tiên hoặc ô chọn); hàng kia đầy thì chỉ còn Đẩy về tay", () => {
  let s = board({ hand: [B], foe: [foeMon("f", X, 0)], orb: 3 });
  s = D.summon(s, 0, 1);
  const first = D.answerMagnet(s, swapCode(s, "row", "f"));
  assert.equal(first.players[1].field.findIndex((m) => m?.uid === "f"), 3, "ô trống đầu tiên hàng sau");
  const pick = D.answerMagnet(s, `${swapCode(s, "row", "f")}|5`);
  assert.equal(pick.players[1].field.findIndex((m) => m?.uid === "f"), 5, "ô chọn");
  const later = D.endTurn(D.endTurn({ ...pick, players: pick.players.map((p) => ({ ...p, orb: 0, flask: 0 })) }));
  assert.equal(later.players[1].field.findIndex((m) => m?.uid === "f"), 5, "đổi hàng vĩnh viễn");
  const full = [3, 4, 5].map((slot) => foeMon(`b${slot}`, X, slot));
  let t = board({ hand: [B], foe: [foeMon("f", X, 0), ...full], orb: 3 });
  t = D.summon(t, 0, 1);
  const verbs = D.magnetChoices(t).filter((c) => c.uid === "f").map((c) => c.verb);
  assert.deepEqual(verbs, ["hand"], "hàng sau đầy: quái hàng trước không đổi hàng được");
  assert.ok(D.magnetChoices(t).some((c) => c.uid === "b3" && c.verb === "row"), "quái hàng sau đổi lên hàng trước còn ô");
});

test("Hoán vị từ trường: Ảo thần không bị đẩy về tay (chỉ đổi hàng); quái ẩn mình không lộ tên", () => {
  const RA = "duc-than-long-ra";
  let s = board({ hand: [B], foe: [foeMon("ra", RA, 0, { hp: 6, maxHp: 6 }), foeMon("h", X, 1, { lurk: { left: 2 } })], orb: 3 });
  s = D.summon(s, 0, 2);
  const ra = D.magnetChoices(s).filter((c) => c.uid === "ra").map((c) => c.verb);
  assert.deepEqual(ra, ["row"], "Ảo thần: không có Đẩy về tay");
  const hid = D.magnetChoices(s).find((c) => c.uid === "h");
  assert.equal(hid.lurk, true, "giao diện biết quái úp");
  const n = D.answerMagnet(s, swapCode(s, "hand", "h"));
  assert.ok(n.log.at(-1).includes("quái thú ẩn mình"), n.log.at(-1));
  const bad = D.answerMagnet(s, "hand|f|ra");
  assert.ok(bad.players[1].field.some((m) => m?.uid === "ra") || bad.players[1].field.some((m) => m?.uid === "h"), "mã sai thì chọn ngẫu nhiên hợp lệ, Ra không về tay");
  assert.ok(!bad.players[1].reserve.some((p) => p.id === RA), "Ra không về tay");
});

test("Lá về tay ngửa (chủ game 19/12): quái ngửa bị Đẩy về tay nằm ngửa trên tay tới khi rời tay; quái úp về tay vẫn úp", () => {
  let s = board({ hand: [B], foe: [foeMon("f", X, 0), foeMon("h", X, 1, { lurk: { left: 2 } })], orb: 3 });
  s = D.summon(s, 0, 2);
  const up = D.answerMagnet(s, swapCode(s, "hand", "f"));
  assert.equal(D.shownCounts(up.players[1]).get(X), 1, "quái ngửa về tay: đối thủ thấy mặt");
  const down = D.answerMagnet(s, swapCode(s, "hand", "h"));
  assert.ok(down.players[1].reserve.some((p) => p.id === X), "quái úp về tay");
  assert.equal(D.shownCounts(down.players[1]).get(X) ?? 0, 0, "quái úp về tay: vẫn úp");
  // Rời tay (bỏ khỏi tay) thì thôi ngửa.
  const gone = { ...up, players: up.players.map((p, i) => (i === 1 ? { ...p, reserve: p.reserve.filter((c) => c.id !== X) } : p)) };
  assert.equal(D.shownCounts(gone.players[1]).get(X) ?? 0, 0, "lá rời tay thì không còn ngửa");
});

test("Hoán vị từ trường: Alpha / Gramma rời sân thì hỏi (mỗi lần, bên chủ lá), máy tự chọn hợp lệ", () => {
  // Alpha bị Gramma Đẩy từ sân xuống mộ: Alpha rời sân, đối thủ có quái.
  let s = board({ hand: [G], mine: [{ slot: 0, mon: mon("a", A, 0) }], foe: [foeMon("f", X, 0), foeMon("e", X, 1)], orb: 3 });
  s = D.summon(s, 0, 3);
  assert.equal(D.magnetPicking(s)?.kind, "push");
  s = D.answerMagnet(s, choice(s, "push", "f", A));
  assert.equal(D.magnetPicking(s)?.kind, "swap", "Alpha rời sân: Hoán vị từ trường");
  s = D.answerMagnet(s, swapCode(s, "hand", "f"));
  assert.equal(at(s, 1, "f"), null);
  // Gramma bị đánh chết ở sân đối thủ (bên 1): bên 1 được hỏi, máy trả lời ngẫu nhiên hợp lệ.
  let t = board({ mine: [{ slot: 0, mon: mon("x", X, 0, { atk: 9 }) }, { slot: 1, mon: mon("y", X, 1) }], foe: [{ slot: 0, mon: mon("g", G, 0, { hp: 1 }) }] });
  t = { ...t, mode: "ai" };
  t = settle(D.attackMonster(t, "x", "g"));
  if (t.counterAsk) t = settle(D.skipCounter(t));
  assert.equal(at(t, 1, "g"), null, "Gramma chết");
  assert.equal(D.magnetPicking(t)?.kind, "swap");
  assert.equal(D.magnetPicking(t)?.side, 1);
  assert.ok(D.aiAnswerAsk(t), "máy trả lời được");
  const u = D.aiAnswerAsk(t);
  assert.equal(D.magnetPicking(u), null, "đã trả lời");
  const moved = !u.players[0].field.some((m) => m?.uid === "y") || u.players[0].field.findIndex((m) => m?.uid === "y") !== 1 || !u.players[0].field.some((m) => m?.uid === "x") || u.players[0].field.findIndex((m) => m?.uid === "x") !== 0;
  assert.ok(moved, `một quái của người chơi bị đổi: ${u.log.slice(-2).join(" | ")}`);
});

test("Thưởng Đẩy: không triệu hồi thêm cùng loại lá gây Đẩy; hết vòng thì mất", () => {
  let s = board({ hand: [G], mine: [{ slot: 0, mon: mon("a", A, 0) }, { slot: 1, mon: mon("b", B, 1) }], orb: 3 });
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, summons: 1, magnetCall: [G] } : p)) };
  const same = D.summon(s, 0, 3);
  assert.equal(onField(same, 0, G).length, 0, "Gramma gây Đẩy thì lần thêm không cho Gramma");
  const t = D.endTurn(D.endTurn({ ...s, players: s.players.map((p) => ({ ...p, orb: 0, flask: 0 })) }));
  assert.equal(t.players[0].magnetCall ?? null, null, "hết vòng thì mất");
});

test("Đẩy từ tay xuống mộ: hồi 1 mana, không thưởng triệu hồi; Alpha skill Đẩy là 1 hành động, 0 mana", () => {
  let s = board({ mine: [{ slot: 0, mon: mon("a", A, 0) }], hand: [G], deck: [B], orb: 1 });
  assert.equal(D.magnetPushReady(s, 0, "a"), true);
  s = D.useSkill(s, "a", null, D.MAG_PUSH_SKILL);
  assert.equal(D.magnetPicking(s)?.kind, "push", s.live);
  assert.ok(at(s, 0, "a").used, "1 hành động");
  assert.equal(s.players[0].orb, 1, "0 mana");
  s = D.answerMagnet(s, choice(s, "push", "r", G));
  assert.ok(s.players[0].spent.includes(G));
  assert.equal(s.players[0].orb + s.players[0].flask, 2, "hồi 1 mana");
  assert.equal(s.players[0].magnetCall ?? null, null);
  assert.equal(D.magnetPicking(s), null, "Gramma từ tay xuống mộ không phải rời sân");
});

test("Đẩy từ bộ bài xuống mộ: không hồi mana, không thưởng triệu hồi (chủ game 17/12, chữ lá chỉ ghi tay và sân)", () => {
  let s = board({ mine: [{ slot: 0, mon: mon("a", A, 0) }], hand: [G], deck: [B], orb: 1 });
  s = D.useSkill(s, "a", null, D.MAG_PUSH_SKILL);
  assert.equal(D.magnetPicking(s)?.kind, "push", s.live);
  s = D.answerMagnet(s, choice(s, "push", "d", B));
  assert.ok(s.players[0].spent.includes(B));
  assert.ok(!s.players[0].monsterDeck.some((p) => p.id === B), "lá rời bộ bài");
  assert.equal(s.players[0].orb + s.players[0].flask, 1, "không hồi mana");
  assert.equal(s.players[0].magnetCall ?? null, null);
});

test("Gramma skill Hút (1 hành động, 0 mana): nam châm khác loại từ mộ/bộ lên tay, từ tay xuống sân", () => {
  let s = board({ mine: [{ slot: 3, mon: mon("g", G, 3) }], deck: [A, G], spent: [B], orb: 2 });
  assert.equal(D.magnetPullReady(s, 0, "g"), true);
  assert.equal(D.magnetPullReady(s, 0, "zz"), false);
  s = D.useSkill(s, "g", null, D.MAG_PULL_SKILL);
  assert.equal(D.magnetPicking(s)?.kind, "pull", s.live);
  assert.ok(at(s, 0, "g").used, "1 hành động");
  assert.equal(s.players[0].orb, 2, "0 mana");
  assert.ok(!D.magnetChoices(s).some((c) => c.id === G), "không Hút bản Gramma khác");
  assert.ok(!D.magnetChoices(s).some((c) => c.verb === "push"), "Gramma không còn Đảo cực");
  s = D.answerMagnet(s, choice(s, "pull", "g", B));
  assert.ok(handIds(s).includes(B));
  assert.ok(!s.players[0].spent.includes(B));
});

test("Beta Kích điện: kích Hút của Alpha / Đẩy của Gramma, 'khác loại' tính theo Beta (không bao giờ chọn Beta)", () => {
  let s = board({ mine: [{ slot: 0, mon: mon("a", A, 0) }, { slot: 1, mon: mon("b", B, 1) }, { slot: 3, mon: mon("g", G, 3) }], deck: [A, B, G], orb: 0 });
  assert.deepEqual(D.magnetKickTargets(s, 0, "b").sort(), ["a", "g"]);
  assert.deepEqual(D.magnetKickTargets(s, 0, "a"), [], "Alpha không có Kích điện");
  assert.deepEqual(D.magnetKickTargets(s, 0, "g"), [], "Gramma không còn Kích điện");
  let k = D.useSkill(s, "b", "a", D.MAG_KICK_SKILL);
  assert.equal(D.magnetPicking(k)?.kind, "pull", k.live);
  assert.ok(at(k, 0, "b").used, "Kích điện là 1 hành động");
  assert.deepEqual([...new Set(D.magnetChoices(k).map((c) => c.id))].sort(), [A, G].sort(), "Hút chọn trong 2 loại khác Beta, kể cả bản Alpha");
  k = D.answerMagnet(k, choice(k, "pull", "d", A));
  assert.ok(handIds(k).includes(A));
  let p = D.useSkill(s, "b", "g", D.MAG_KICK_SKILL);
  assert.equal(D.magnetPicking(p)?.kind, "push", p.live);
  const ids = D.magnetChoices(p);
  assert.ok(!ids.some((c) => c.id === B), "Đẩy không chọn Beta");
  assert.ok(!ids.some((c) => c.zone === "f" && c.code.endsWith("|g")), "Gramma được kích không tự Đẩy chính nó");
  p = D.answerMagnet(p, choice(p, "push", "f", A));
  assert.ok(p.players[0].spent.includes(A));
  assert.equal(p.players[0].orb + p.players[0].flask, 2, "hồi 2 mana");
  assert.deepEqual(p.players[0].magnetCall, [B], "thưởng thuộc người đẩy, khác loại tính theo Beta");
});

test("Beta rời sân: Hút (chủ game 17/12) đưa 1 nam châm khác loại từ BỘ BÀI thẳng xuống sân, chạy Khi triệu hồi; không lên tay", () => {
  let s = board({ hand: [A], deck: [G] });
  s = D.summon(s, 0, 0);
  assert.equal(s.turn, 0);
  s = D.answerMagnet(s, null);
  assert.equal(s.magnetAsk ?? null, null);
  assert.equal(s.turn, 1, "trả lời xong thì nhường lượt");
  let t = board({ mine: [{ slot: 0, mon: mon("x", X, 0, { atk: 9 }) }], foe: [{ slot: 0, mon: mon("b", B, 0, { hp: 1 }) }, { slot: 1, mon: mon("g0", G, 1) }] });
  t = { ...t, players: t.players.map((p, i) => (i === 1 ? { ...p, monsterDeck: [pile(B), pile(A), pile(A)], reserve: [pile(G)], spent: [G], orb: 1, flask: 0, stars: 3 } : p)) };
  t = settle(D.attackMonster(t, "x", "b"));
  if (t.counterAsk) t = settle(D.skipCounter(t));
  assert.equal(at(t, 1, "b"), null, "Beta chết");
  assert.equal(D.magnetPicking(t)?.kind, "call");
  assert.equal(D.magnetPicking(t)?.side, 1);
  const picks = D.magnetChoices(t);
  assert.deepEqual(picks.map((c) => [c.verb, c.zone, c.id]), [["call", "d", A]], "chỉ bộ bài, loại khác Beta, mỗi loại 1 lựa chọn (không mộ, không tay)");
  const orb = t.players[1].orb + t.players[1].flask;
  const deck = t.players[1].monsterDeck.length;
  const grave = t.players[1].starGems + t.players[1].stars * 100;
  const summons = t.players[1].summons;
  t = D.answerMagnet(t, picks[0].code, "back");
  const alpha = onField(t, 1, A);
  assert.equal(alpha.length, 1, `Alpha xuống sân: ${t.log.slice(-2).join(" | ")}`);
  assert.ok(t.players[1].field.findIndex((m) => m?.cardId === A) >= 3, "đặt theo hàng chọn (hàng sau)");
  assert.ok(!t.players[1].reserve.some((p) => p.id === A), "không lên tay");
  assert.equal(t.players[1].monsterDeck.length, deck - 1, "lá rời bộ bài");
  assert.equal(t.players[1].orb + t.players[1].flask, orb, "làm được thì không hoàn mana");
  assert.equal(t.players[1].summons, summons, "không tính lượt triệu hồi");
  assert.ok(t.players[1].starGems + t.players[1].stars * 100 > grave, "cộng mana mộ (mana lá Alpha) như Hút từ tay");
  assert.ok(alpha[0].flux?.includes("a"), "nhận Điện lưu như vừa triệu hồi");
  assert.ok(at(t, 1, "g0").flux?.includes("a"), "đồng minh nam châm nhận stack");
  assert.equal(D.magnetPicking(t)?.kind, "pull", "Alpha chạy Khi triệu hồi (Hút)");
  assert.equal(D.magnetPicking(t)?.side, 1);
  assert.ok(t.log.some((line) => line.includes("từ bộ bài xuống sân")), t.log.slice(-3).join(" | "));
});

test("Beta rời sân: bộ bài không có nam châm khác loại (hoặc sân hết ô) thì không hỏi, hoàn 1 mana", () => {
  const kill = (deck, extraFoe = []) => {
    let t = board({ mine: [{ slot: 0, mon: mon("x", X, 0, { atk: 9 }) }], foe: [{ slot: 0, mon: mon("b", B, 0, { hp: 1 }) }, ...extraFoe] });
    t = { ...t, players: t.players.map((p, i) => (i === 1 ? { ...p, monsterDeck: deck.map(pile), reserve: [pile(A)], spent: [G], orb: 1, flask: 0 } : p)) };
    const pool = t.players[1].orb + t.players[1].flask;
    t = settle(D.attackMonster(t, "x", "b"));
    if (t.counterAsk) t = settle(D.skipCounter(t));
    return { t, pool };
  };
  const { t, pool } = kill([B, X]);
  assert.equal(at(t, 1, "b"), null, "Beta chết");
  assert.equal(D.magnetPicking(t), null, "không có gì để chọn: không hiện bảng");
  assert.equal(t.players[1].orb + t.players[1].flask, pool + 1, "hoàn 1 mana");
  assert.ok(t.players[1].reserve.some((p) => p.id === A) && !onField(t, 1, A).length, "Alpha trên tay không bị kéo xuống (chỉ bộ bài)");
  assert.ok(t.log.some((line) => line.includes("hoàn 1 mana")), t.log.slice(-3).join(" | "));
  // Sân hết ô: 5 ô còn lại đầy, ô của Beta bị khoá.
  const full = [1, 2, 3, 4, 5].map((slot) => ({ slot, mon: mon(`y${slot}`, X, slot) }));
  let u = board({ mine: [{ slot: 0, mon: mon("x", X, 0, { atk: 9 }) }], foe: [{ slot: 0, mon: mon("b", B, 0, { hp: 1 }) }, ...full] });
  u = { ...u, players: u.players.map((p, i) => (i === 1 ? { ...p, monsterDeck: [pile(A)], orb: 1, flask: 0, locked: [9, 0, 0, 0, 0, 0] } : p)) };
  const before = u.players[1].orb + u.players[1].flask;
  u = settle(D.attackMonster(u, "x", "b"));
  if (u.counterAsk) u = settle(D.skipCounter(u));
  assert.equal(at(u, 1, "b"), null, "Beta chết");
  assert.equal(D.magnetPicking(u), null, "hết ô: không hiện bảng");
  assert.equal(u.players[1].orb + u.players[1].flask, before + 1, "hết ô: hoàn 1 mana");
  assert.equal(u.players[1].monsterDeck.length, 1, "Alpha vẫn trong bộ bài");
});

test("Beta rời sân: máy (bên 1) trả lời được bảng Hút, không kẹt", () => {
  let t = board({ mine: [{ slot: 0, mon: mon("x", X, 0, { atk: 9 }) }], foe: [{ slot: 0, mon: mon("b", B, 0, { hp: 1 }) }] });
  t = { ...t, mode: "ai", players: t.players.map((p, i) => (i === 1 ? { ...p, monsterDeck: [pile(A), pile(G)] } : p)) };
  t = settle(D.attackMonster(t, "x", "b"));
  if (t.counterAsk) t = settle(D.skipCounter(t));
  assert.equal(D.magnetPicking(t)?.kind, "call");
  const act = await_brain.brainChoose(t, 100);
  assert.ok(act && act[0] === "magnet", `máy có nước trả lời: ${JSON.stringify(act)}`);
  const u = await_brain.runAct(t, act);
  assert.equal(onField(u, 1, A).length + onField(u, 1, G).length, 1, "1 nam châm xuống sân");
  let v = t;
  for (let i = 0; i < 6 && D.magnetPicking(v)?.side === 1; i += 1) v = D.aiAnswerAsk(v) ?? v;
  assert.equal(D.magnetPicking(v)?.side === 1, false, "aiAnswerAsk trả lời hết");
});

test("Hút từ tay: sân đầy thì lá trên tay không chọn được", () => {
  const filler = [1, 2, 3, 4, 5].map((slot) => ({ slot, mon: mon(`x${slot}`, X, slot) }));
  let s = board({ hand: [A, G], deck: [B], mine: filler });
  s = D.summon(s, 0, 0);
  const zones = D.magnetChoices(s).map((c) => c.zone);
  assert.ok(!zones.includes("r"));
  assert.ok(zones.includes("d"));
});

test("Điện lưu: Beta lao lên tấn công (chủ game 15/12 đổi với Alpha) +1 công mỗi stack cho đòn đó, rồi mất hết stack", () => {
  let s = board({ mine: [{ slot: 0, mon: mon("a", B, 0, { flux: ["a", "b"] }) }] });
  s = D.attackFace(s, "a");
  assert.equal(at(s, 0, "a").surge, 2);
  assert.equal(at(s, 0, "a").flux, undefined);
  assert.equal(D.liveAtk(at(s, 0, "a")), 6);
  const hp = s.players[1].hp;
  s = settle(s);
  assert.equal(s.players[1].hp, hp - 6);
  assert.equal(at(s, 0, "a").surge, undefined, "hết đòn thì mất");
});

test("Alpha lao ra chặn (chủ game 15/12 đổi với Beta): Điện lưu +thủ +thủ phép, phần phòng ngự dư x2 lên kẻ tấn công; không còn stack thì không phản", () => {
  const foeTeam = [{ slot: 0, mon: mon("b", A, 0, { flux: ["b", "a"] }) }];
  let s = board({ mine: [{ slot: 0, mon: mon("x", X, 0, { atk: 2, def: 0, hp: 20, maxHp: 20 }) }], foe: foeTeam });
  s = D.attackFace(s, "x");
  assert.equal(s.step, "respond");
  s = D.assignBlock(s, "b");
  assert.equal(at(s, 1, "b").surge, 2);
  assert.equal(at(s, 1, "b").brace, "x");
  s = settle(s);
  assert.equal(at(s, 0, "x").hp, 20 - 4, `(4 - 2) x 2 = 4: ${s.log.slice(-4).join(" | ")}`);
  assert.equal(at(s, 1, "b").surge, undefined);
  assert.equal(at(s, 1, "b").brace, undefined);
  let t = { ...fresh(s), counterAsk: null };
  t = { ...t, players: t.players.map((p) => ({ ...p, field: p.field.map((m) => (m ? { ...m, used: false, dim: false, blocksLeft: 1 } : m)) })) };
  t = D.attackFace(t, "x");
  assert.equal(t.step, "respond", t.log.slice(-2).join(" | "));
  t = D.assignBlock(t, "b");
  assert.equal(at(t, 1, "b").brace, undefined, "0 stack: không ghi phản đòn");
  t = settle(t);
  assert.equal(at(t, 0, "x").hp, 16, "0 stack: không phản");
  // Có stack lại thì phản lại được (không giới hạn 1 lần mỗi lần lên sân).
  let w = { ...fresh(s), counterAsk: null };
  w = { ...w, players: w.players.map((p, i) => ({ ...p, field: p.field.map((m) => (m ? { ...m, used: false, dim: false, blocksLeft: 1, ...(i === 1 ? { flux: ["b", "a"] } : {}) } : m)) })) };
  w = D.attackFace(w, "x");
  w = D.assignBlock(w, "b");
  assert.equal(at(w, 1, "b").surge, 2, `chặn lần 3: ${w.log.slice(-3).join(" | ")} step=${w.step}`);
  w = settle(w);
  assert.equal(at(w, 0, "x").hp, 16 - 2, `Khổng lồ đã +1 công: (4 - 3) x 2 = 2: ${w.log.slice(-5).join(" | ")} b=${JSON.stringify(at(w, 1, "b"))}`);
});

test("Địa ngục lửa / vô hiệu: Từ trường không dùng được khi envMute", () => {
  let s = board({ spent: [A] });
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, magnet: {}, envMute: 2 } : p)) };
  assert.equal(D.magnetFieldReady(s, 0), false);
});

test("Từ trường dùng được ở lượt đối thủ (trong chuỗi, tới lượt mình đáp)", () => {
  let s = board({ spent: [A] });
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, magnet: {} } : p)) };
  const r = { ...s, turn: 1, step: "respond", pending: { kind: "face", attacker: "zz" }, hold: { priority: 0 } };
  assert.equal(D.magnetFieldReady(r, 0), true);
  assert.equal(D.magnetFieldReady({ ...r, hold: { priority: 1 } }, 0), false);
  assert.equal(D.magnetFieldReady({ ...s, turn: 1 }, 0), false, "lượt chính của đối thủ (không có chuỗi) thì không");
});

test("Quái úp: không có stack, không cho stack, không Khi triệu hồi; lật lên thì tính như vừa triệu hồi", () => {
  let s = board({ hand: [A], deck: [B], mine: [{ slot: 3, mon: mon("g", G, 3, { lurk: { left: 2 } }) }] });
  s = D.summon(s, 0, 0);
  assert.equal(at(s, 0, "g").flux, undefined, "Gramma úp không nhận stack");
  assert.equal(D.fluxStacks({ ...at(s, 0, "g"), flux: ["a"] }), 0, "ô cam của quái úp luôn 0");
  s = { ...s, magnetAsk: null };
  let t = board({ mine: [{ slot: 0, mon: mon("a", A, 0, { flux: ["a"] }) }, { slot: 3, mon: mon("g", G, 3, { lurk: { left: 2, ready: true } }) }], deck: [B] });
  t = D.wakeLurk(t, "g");
  const g = at(t, 0, "g");
  assert.equal(Boolean(g.lurk), false, "đã lật");
  assert.deepEqual(g.flux, ["g"], "lật lên: có stack của chính nó");
  assert.deepEqual(at(t, 0, "a").flux, ["a", "g"], "đồng minh nhận stack khi lật");
  assert.equal(D.magnetPicking(t)?.kind, "push", "lật lên chạy Khi triệu hồi (Gramma Đẩy)");
});

test("L5 (16/12): không còn nam châm khác thì Đẩy/Hút/Kích điện không có mục tiêu hợp lệ (giao diện ẩn nút)", () => {
  const alone = fresh(board({ mine: [{ slot: 0, mon: mon("a", A, 0) }] }));
  assert.equal(D.magnetPushReady(alone, 0, "a"), false);
  const gAlone = fresh(board({ mine: [{ slot: 0, mon: mon("g", G, 0) }] }));
  assert.equal(D.magnetPullReady(gAlone, 0, "g"), false);
  const bAlone = fresh(board({ mine: [{ slot: 0, mon: mon("b", B, 0) }, { slot: 1, mon: mon("b2", B, 1) }] }));
  assert.deepEqual(D.magnetKickTargets(bAlone, 0, "b"), []);
  const withBeta = fresh(board({ mine: [{ slot: 0, mon: mon("a", A, 0) }, { slot: 1, mon: mon("b", B, 1) }] }));
  assert.equal(D.magnetPushReady(withBeta, 0, "a"), true);
  // Alpha không có gì để Hút thì Kích điện không nhắm được Alpha.
  assert.deepEqual(D.magnetKickTargets(withBeta, 0, "b"), []);
  const withDeck = fresh(board({ mine: [{ slot: 0, mon: mon("a", A, 0) }, { slot: 1, mon: mon("b", B, 1) }], deck: [G] }));
  assert.deepEqual(D.magnetKickTargets(withDeck, 0, "b"), ["a"]);
});

test("Từ lực (chủ game 16/12): nam châm vừa bị Hút lên tay trong lượt chung thì Mở cổng GX-01 không làm mới nó; lượt sau thì có", () => {
  const GATE = "cong-khong-gian-gx-01";
  const R = "rong-con";
  const make = (joltAt) => {
    let s = board({ hand: [A, B, X], deck: [R, R, R, R, R], orb: 0 });
    const reserve = s.players[0].reserve.map((p) => (p.id === A ? { ...p, jolt: joltAt } : p));
    s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, reserve, env: GATE, gate: { left: 3, held: [] }, orb: 0, flask: 0 } : { ...p, orb: 0, flask: 0 })) };
    return D.endTurn(D.endTurn(s));
  };
  const kept = make(3);
  assert.deepEqual(kept.gateOpen?.sides.map((row) => row.n), [2], kept.log.slice(-2).join(" | "));
  assert.equal(kept.players[0].reserve[0].id, A, "Alpha ở lại trên tay");
  assert.equal(D.magnetJolted(kept.players[0].reserve[0], kept.clock), false, "sang lượt chung mới thì hết dấu");
  const old = make(2);
  assert.deepEqual(old.gateOpen?.sides.map((row) => row.n), [3], "dấu từ lượt trước không tính");
  // Hút qua Từ trường cũng đánh dấu.
  let t = board({ spent: [A] });
  t = { ...t, players: t.players.map((p, i) => (i === 0 ? { ...p, magnet: {} } : p)) };
  t = D.useMagnetField(t, 0);
  assert.equal(t.players[0].reserve.find((p) => p.id === A)?.jolt, t.clock);
});

test("L3 (16/12): Giao kèo hy sinh nam châm lúc đối thủ đang đánh nó: câu hỏi rời sân chỉ hiện khi chuỗi xong, máy không đứng chờ", () => {
  const DEAL = "giao-keo-voi-ac-quy";
  const B2 = await_brain;
  let s = board({ mine: [{ slot: 0, mon: mon("b", B, 0) }, { slot: 1, mon: mon("x0", X, 1) }], foe: [{ slot: 0, mon: mon("f", X, 0) }], deck: [A, A, A, G, G, G, X], orb: 2 });
  // Giao kèo rút 2 lá: bộ còn nam châm khác loại để Hút của Beta (chủ game 17/12: chỉ từ bộ bài) có lựa chọn.
  s = { ...s, mode: "ai", turn: 1, round: 1, players: s.players.map((p, i) => (i === 0 ? { ...p, hand: [DEAL], tolls: [false] } : p)) };
  s = D.attackMonster(s, "f", "b");
  assert.equal(s.step, "respond", s.live);
  s = D.castSpell(s, 0, "b");
  assert.equal(at(s, 0, "b"), null, "Beta bị hy sinh");
  assert.equal(s.magnetAsk?.[0]?.side, 0, "câu Hút của Beta xếp hàng");
  assert.equal(D.magnetPicking(s), null, "trong chuỗi chưa hiện");
  assert.equal(s.hold?.priority, 1, "tới lượt máy đáp");
  const act = B2.brainChoose(s, 100);
  assert.ok(act, "máy có nước (bỏ qua phản ứng), không đứng chờ");
  s = B2.runAct(s, act);
  for (let i = 0; i < 6 && s.step === "respond"; i += 1) s = s.hold?.priority === 1 ? B2.runAct(s, B2.brainChoose(s, 100) ?? ["pass"]) : D.passResponse(s);
  assert.equal(s.step, "main");
  assert.equal(s.pending, null);
  assert.ok(at(s, 1, "f").used, "quái tấn công vẫn tính đã hành động");
  assert.equal(D.magnetPicking(s)?.side, 0, "chuỗi xong: bảng Hút hiện cho người chơi");
  assert.equal(B2.brainChoose(s, 100), null, "máy chờ người chơi trả lời");
  for (let i = 0; i < 6 && D.magnetPicking(s)?.side === 0; i += 1) s = D.answerMagnet(s, null);
  assert.equal(s.turn, 0, `trả lời xong: lượt về người chơi: turn=${s.turn} owed=${s.owedYield} ask=${JSON.stringify(s.magnetAsk)} ${s.log.slice(-4).join(" | ")}`);
});

// L2 (chủ game 16/12, "lá nam châm bay lên tay / rút lặp"): trang trận đếm cảnh rút theo số lá rời bộ bài; Hút của Beta
// (bộ → sân) và Đẩy từ bộ bài (bộ → mộ) không đưa lá nào lên tay nên không được có cảnh rút (trước đây lá cuối trên tay bị chiếu lại).
const HG = await server.ssrLoadModule("/src/lib/hand-gain.ts");
test("L2: cảnh rút chỉ tính lá thật sự tới tay (Hút của Beta, Đẩy từ bộ bài: 0; Hút từ bộ bài lên tay: 1)", () => {
  const ids = (s) => s.players[0].reserve.map((p) => p.id);
  const cases = [
    [{ side: 0, from: B, kind: "call", uid: "b" }, [A, X], "call|d|0", 0],
    [{ side: 0, from: G, kind: "push", uid: "g" }, [A, X], "push|d|0", 0],
    [{ side: 0, from: A, kind: "pull", uid: "a" }, [B, X], "pull|d|0", 1],
  ];
  for (const [ask, deck, code, want] of cases) {
    const s = { ...board({ hand: [X, "may-chem"], deck }), magnetAsk: [ask] };
    const n = D.answerMagnet(s, code, "front");
    assert.equal(n.players[0].monsterDeck.length, s.players[0].monsterDeck.length - 1, `${code}: lá rời bộ bài`);
    assert.equal(HG.handArrivals(ids(s), ids(n)), want, `${code}: số lá tới tay`);
  }
  // Sangan: lá triệu hồi rời tay cùng lúc 2 lá tới tay; Hắc thuật ma trận: lá phép rời tay, 1 lá tới.
  assert.equal(HG.handArrivals([X, "may-chem"], ["may-chem", A, B]), 2);
  assert.equal(HG.handArrivals(["hac-thuat-ma-tran", "hap-thu-ma-phap"], ["hap-thu-ma-phap", "con-mat"]), 1);
});

test("Nam châm đẩy Long thần hoàn về tay thì Robot mini đang lắp ghép cũng về tay ngay (lỗi chủ game 28/12)", () => {
  const R = "robot-mini";
  const dock = (uid, slot) => ({ slot, mon: mon(uid, R, slot, { dock: "d" }) });
  const s = { ...board({ mine: [{ slot: 0, mon: mon("d", "long-than-hoan", 0) }, dock("r1", 3), dock("r2", 4), dock("r3", 5)], foe: [{ slot: 0, mon: mon("b", B, 0) }] }), turn: 1, magnetAsk: [{ side: 1, from: B, uid: "b", kind: "swap" }] };
  const n = D.answerMagnet(s, "hand|f|d");
  assert.equal(n.players[0].field.filter(Boolean).length, 0);
  assert.deepEqual(handIds(n).sort(), ["long-than-hoan", R, R, R]);
});

await server.close();
if (failed) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("Tất cả đạt");
