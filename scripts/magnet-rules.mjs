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

test("Catalog: 3 lá 2 sao 1 mana, chỉ số đúng (chủ game 15/12: Alpha thủ, Beta công), Gramma đòn đánh phép", () => {
  assert.deepEqual([A, B, G].map((id) => { const c = C.monsterCard(id); return [c.stars, c.gems, c.atk, c.def, c.mdef, c.hp]; }), [[2, 1, 1, 2, 2, 4], [2, 1, 3, 1, 0, 3], [2, 1, 3, 0, 1, 3]]);
});

test("Từ trường: bộ đủ Alpha, Beta, Gramma thì tự trang bị; thiếu 1 loại thì không; chỉ hiện khi mộ có nam châm", () => {
  const s = D.createDuel({ monsters: [A, B, G, X], spells: [] }, "test");
  assert.ok(s.players[0].magnet);
  assert.equal(D.magnetShown(s.players[0]), false);
  assert.equal(D.magnetShown({ ...s.players[0], spent: [B] }), true);
  const t = D.createDuel({ monsters: [A, B, X], spells: [] }, "test");
  assert.equal(t.players[0].magnet, undefined);
});

test("Combo 1 (tay chỉ Alpha): Alpha Hút Gramma, Gramma Đảo cực Hút Beta, Kích điện Alpha Hút Beta xuống, Beta Đẩy bản Alpha trong bộ xuống mộ", () => {
  let s = board({ hand: [A], deck: [G, B, A, B] });
  s = D.summon(s, 0, 0);
  assert.equal(onField(s, 0, A).length, 1);
  assert.equal(D.magnetPicking(s)?.kind, "pull");
  assert.ok(!D.magnetChoices(s).some((c) => c.id === A), "không Hút bản Alpha khác");
  s = D.answerMagnet(s, choice(s, "pull", "d", G));
  assert.ok(handIds(s).includes(G));
  assert.deepEqual(onField(s, 0, A)[0].flux, ["a"]);
  s = D.summon(fresh(s), s.players[0].reserve.findIndex((p) => p.id === G), 3);
  assert.equal(D.magnetPicking(s)?.kind, "flip");
  s = D.answerMagnet(s, choice(s, "pull", "d", B));
  assert.ok(handIds(s).includes(B));
  const alpha = onField(s, 0, A)[0];
  const gramma = onField(s, 0, G)[0];
  assert.deepEqual(alpha.flux, ["a", "g"]);
  assert.deepEqual(gramma.flux, ["g"]);
  s = fresh(s);
  assert.deepEqual(D.magnetKickTargets(s, 0, gramma.uid), [alpha.uid]);
  s = D.useSkill(s, gramma.uid, alpha.uid, D.MAG_KICK_SKILL);
  assert.equal(D.magnetPicking(s)?.kind, "pull", s.live);
  assert.ok(at(s, 0, gramma.uid).used, "Kích điện là 1 hành động");
  const gems = s.players[0].starGems;
  s = D.answerMagnet(s, choice(s, "pull", "r", B), "front");
  assert.equal(onField(s, 0, B).length, 1, "Beta xuống sân");
  assert.equal(s.players[0].summons, 0, "không tính lượt triệu hồi");
  assert.equal(s.players[0].starGems, gems + 1, "Hút xuống sân cộng 1 mana mộ như Sangan");
  assert.equal(D.magnetPicking(s)?.kind, "push", "Beta chạy Đẩy");
  assert.ok(!D.magnetChoices(s).some((c) => c.id === B), "Beta không Đẩy bản Beta khác");
  s = D.answerMagnet(s, choice(s, "push", "d", A));
  assert.ok(s.players[0].spent.includes(A));
  assert.equal(D.magnetShown(s.players[0]), true, "Từ trường hiện");
  assert.equal(D.fluxStacks(onField(s, 0, A)[0]), 3);
  assert.deepEqual(onField(s, 0, G)[0].flux, ["g", "b"]);
  assert.deepEqual(onField(s, 0, B)[0].flux, ["b"]);
  assert.equal(s.magnetAsk ?? null, null);
});

test("Combo 2 (tay chỉ Beta): Beta Đẩy Alpha xuống mộ, Từ trường Hút Alpha lên tay (1 mana, 1 lần/lượt), Alpha Đẩy Beta về tay, Tích trữ điện tạo Gramma vào bộ bài", () => {
  let s = board({ hand: [B], deck: [A, G] });
  s = D.summon(s, 0, 0);
  assert.equal(D.magnetPicking(s)?.kind, "push");
  s = D.answerMagnet(s, choice(s, "push", "d", A));
  assert.deepEqual(s.players[0].spent, [A]);
  s = fresh(s);
  assert.equal(D.magnetFieldReady(s, 0), true);
  const orb = s.players[0].orb;
  s = D.useMagnetField(s, 0);
  assert.ok(handIds(s).includes(A));
  assert.equal(s.players[0].orb, orb - 1);
  assert.equal(D.magnetShown(s.players[0]), false, "mộ hết nam châm thì ẩn");
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, spent: [G] } : p)) };
  assert.equal(D.magnetFieldReady(s, 0), false, "mỗi lượt chung 1 lần");
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, spent: [] } : p)) };
  s = D.summon(s, s.players[0].reserve.findIndex((p) => p.id === A), 1);
  assert.equal(D.magnetPicking(s)?.kind, "pull");
  s = D.answerMagnet(s, choice(s, "pull", "d", G));
  s = fresh(s);
  const alpha = onField(s, 0, A)[0];
  s = D.useSkill(s, alpha.uid, null, D.MAG_PUSH_SKILL);
  assert.equal(D.magnetPicking(s)?.kind, "push", s.live);
  s = D.answerMagnet(s, choice(s, "push", "f", B));
  assert.equal(onField(s, 0, B).length, 0);
  assert.ok(handIds(s).includes(B));
  assert.ok(!s.players[0].spent.includes(B), "về tay không vào mộ");
  assert.equal(D.magnetPicking(s)?.kind, "store", "Tích trữ điện");
  assert.deepEqual(D.magnetChoices(s).map((c) => c.id).sort(), [A, G].sort(), "chọn Alpha hoặc Gramma");
  const deck = s.players[0].monsterDeck.length;
  s = D.answerMagnet(s, choice(s, "store", "n", G));
  assert.equal(s.players[0].monsterDeck.length, deck + 1);
  const made = s.players[0].monsterDeck.filter((p) => p.id === G && p.hoard);
  assert.equal(made.length, 1, "lá tạo ra có Tích trữ điện");
  // Lá tạo ra lên sân rồi rời sân cũng tạo tiếp (khác loại chính nó).
  let t = board({ hand: [], deck: [] });
  t = { ...t, players: t.players.map((p, i) => (i === 0 ? { ...p, reserve: [made[0]] } : p)) };
  t = D.summon(t, 0, 3);
  const g = onField(t, 0, G)[0];
  assert.equal(g.hoard, true);
  assert.ok(D.hoards(g));
  t = { ...t, magnetAsk: null };
  t = fresh(t);
  let u = board({ mine: [{ slot: 3, mon: { ...g } }, { slot: 0, mon: mon("a", A, 0) }] });
  u = D.useSkill(u, "a", null, D.MAG_PUSH_SKILL);
  u = D.answerMagnet(u, choice(u, "push", "f", G));
  assert.equal(D.magnetPicking(u)?.kind, "store", "Gramma có Tích trữ điện rời sân cũng tạo lá");
  assert.deepEqual(D.magnetChoices(u).map((c) => c.id).sort(), [A, B].sort());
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
  assert.equal(D.liveAtk(at(s, 0, "a")), 5);
  const hp = s.players[1].hp;
  s = settle(s);
  assert.equal(s.players[1].hp, hp - 5);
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

test("Combo 3 (tay chỉ Gramma): Đảo cực Đẩy Alpha xuống mộ, Từ trường Hút Alpha lên tay, Alpha Hút Beta, Kích điện Alpha Hút Beta xuống sân", () => {
  let s = board({ hand: [G], deck: [A, B, A] });
  s = D.summon(s, 0, 3);
  assert.equal(D.magnetPicking(s)?.kind, "flip");
  s = D.answerMagnet(s, choice(s, "push", "d", A));
  s = D.useMagnetField(fresh(s), 0);
  assert.ok(handIds(s).includes(A));
  s = D.summon(s, s.players[0].reserve.findIndex((p) => p.id === A), 0);
  s = D.answerMagnet(s, choice(s, "pull", "d", B));
  s = fresh(s);
  const gramma = onField(s, 0, G)[0];
  const alpha = onField(s, 0, A)[0];
  s = D.useSkill(s, gramma.uid, alpha.uid, D.MAG_KICK_SKILL);
  s = D.answerMagnet(s, choice(s, "pull", "r", B), "front");
  assert.equal(onField(s, 0, B).length, 1);
  assert.equal(D.magnetPicking(s)?.kind, "push");
});

test("Tay 2 lá: Alpha+Beta (Hút Beta xuống ngay), Alpha+Gramma (Đảo cực Hút Alpha xuống), Beta+Gramma (Đẩy Gramma xuống mộ hoặc Gramma Đẩy Beta về tay)", () => {
  let s = board({ hand: [A, B], deck: [G] });
  s = D.summon(s, 0, 0);
  s = D.answerMagnet(s, choice(s, "pull", "r", B), "front");
  assert.equal(onField(s, 0, B).length, 1);
  assert.equal(D.magnetPicking(s)?.kind, "push");
  s = board({ hand: [A, G], deck: [B] });
  s = D.summon(s, 1, 3);
  s = D.answerMagnet(s, choice(s, "pull", "r", A), "front");
  assert.equal(onField(s, 0, A).length, 1);
  assert.equal(D.magnetPicking(s)?.kind, "pull", "Alpha xuống chạy Hút");
  s = board({ hand: [B, G], deck: [A] });
  s = D.summon(s, 0, 0);
  assert.ok(D.magnetChoices(s).some((c) => c.verb === "push" && c.zone === "r" && c.id === G));
  s = D.answerMagnet(s, choice(s, "push", "d", A));
  s = D.summon(fresh(s), 0, 3);
  s = D.answerMagnet(s, choice(s, "push", "f", B));
  assert.ok(handIds(s).includes(B));
  assert.equal(D.magnetPicking(s)?.kind, "store", "Beta rời sân: Tích trữ điện");
});

test("Nhường lượt: bảng nam châm còn chờ thì giữ lượt, trả lời xong mới nhường; Beta chết cũng Tích trữ điện", () => {
  let s = board({ hand: [A], deck: [G] });
  s = D.summon(s, 0, 0);
  assert.equal(s.turn, 0);
  s = D.answerMagnet(s, null);
  assert.equal(s.magnetAsk ?? null, null);
  assert.equal(s.turn, 1, "trả lời xong thì nhường lượt");
  let t = board({ mine: [{ slot: 0, mon: mon("x", X, 0, { atk: 9 }) }], foe: [{ slot: 0, mon: mon("b", B, 0, { hp: 1 }) }] });
  t = { ...t, players: t.players.map((p, i) => (i === 1 ? { ...p, reserve: [pile(A)] } : p)) };
  t = settle(D.attackMonster(t, "x", "b"));
  assert.equal(at(t, 1, "b"), null, "Beta chết");
  assert.equal(D.magnetPicking(t)?.kind, "store");
  assert.equal(D.magnetPicking(t)?.side, 1);
  t = D.answerMagnet(t, null);
  assert.equal(t.players[1].monsterDeck.filter((p) => p.hoard).length, 1, "tạo 1 lá vào bộ bài bên Beta");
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
  assert.equal(D.magnetPicking(t)?.kind, "flip", "lật lên chạy Khi triệu hồi");
});

test("L5 (16/12): không còn nam châm khác thì Đẩy/Kích điện không có mục tiêu hợp lệ (giao diện ẩn nút)", () => {
  const alone = fresh(board({ mine: [{ slot: 0, mon: mon("a", A, 0) }] }));
  assert.equal(D.magnetPushReady(alone, 0, "a"), false);
  const gAlone = fresh(board({ mine: [{ slot: 0, mon: mon("g", G, 0) }, { slot: 1, mon: mon("g2", G, 1) }] }));
  assert.deepEqual(D.magnetKickTargets(gAlone, 0, "g"), []);
  const withBeta = fresh(board({ mine: [{ slot: 0, mon: mon("a", A, 0) }, { slot: 1, mon: mon("b", B, 1) }] }));
  assert.equal(D.magnetPushReady(withBeta, 0, "a"), true);
});

await server.close();
if (failed) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("Tất cả đạt");
