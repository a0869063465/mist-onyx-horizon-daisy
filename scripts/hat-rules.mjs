// Luật Mũ ảo thuật (chủ game 05/12): phép phản ứng 0 mana, dùng khi đòn đánh thường hoặc skill gây sát thương ĐƠN mục
// tiêu của đối thủ nhắm quái của bạn. Quái bị nhắm chọn sẵn, chọn thêm tối đa 3 quái, phần còn lại là mũ trống, luôn đủ 4
// mũ. 1 mũ khác (ngẫu nhiên) vào ô cũ, đòn trúng ô cũ. Mũ đảo đầu mỗi lượt chung. Quái trong mũ không hành động.
// Chạy từ thư mục repo: node scripts/hat-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const HAT = "mu-ma-phap";
const DECK = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con"], spells: ["vong-xoay-bao-ho", "soi-xich-dia-nguc"] };
function board(mine, theirs) {
  let s = D.createDuel(DECK, "test");
  for (const [side, spots] of [[0, mine], [1, theirs]]) {
    const field = Array(6).fill(null);
    for (const [slot, [id, stats]] of Object.entries(spots)) {
      s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, field: Array(6).fill(null) } : p)) }, side, id, true);
      field[Number(slot)] = { ...s.players[side].field[0], dim: false, ...(stats ?? {}) };
    }
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field, hand: [], tolls: [], orb: 8, flask: 0, stars: 4 } : p)) };
  }
  return { ...s, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const give = (s, side, ids) => ({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, hand: [...p.hand, ...ids], tolls: [...(p.tolls ?? []), ...ids.map(() => false)] } : p)) });
const at = (s, side, slot) => s.players[side].field[slot];
const find = (s, side, uid) => s.players[side].field.find((m) => m?.uid === uid) ?? null;
const hats = (s, side) => s.players[side].field.filter((m) => m?.cardId === "mu").length;
let failed = 0;
function test(name, fn) {
  const random = Math.random;
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); } finally { Math.random = random; }
}
// Đối thủ (bên 0) đánh thường quái bên 1 ở ô 0; bên 1 cầm Mũ ảo thuật.
function swing(mine = {}) {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 3 }] }, { 0: ["may-chem", { hp: 6, maxHp: 6, def: 0 }], ...mine });
  s = give(s, 1, [HAT]);
  return D.attackMonster(s, at(s, 0, 0).uid, at(s, 1, 0).uid);
}
const cast = (s) => D.castSpell(s, s.players[1].hand.indexOf(HAT), null);
const settle = (s) => {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
};

test("Lượt chính không dùng được (không có đòn nhắm)", () => {
  let s = board({}, { 0: ["may-chem"] });
  s = { ...give(s, 1, [HAT]), turn: 1 };
  assert.equal(D.hatReady(s, 1), false);
});

test("Đánh thường nhắm quái: dùng được, quái bị nhắm chọn sẵn", () => {
  const s = swing();
  assert.equal(s.hold?.priority, 1, s.live);
  assert.equal(D.hatReady(s, 1), true);
  const c = cast(s);
  assert.equal(c.hatAsk?.locked, at(s, 1, 0).uid, c.live);
  assert.ok(!c.players[1].hand.includes(HAT), "lá đã dùng");
});

test("Skill gây sát thương đơn mục tiêu nhắm quái: dùng được (chủ game 11/12)", () => {
  let s = board({ 0: ["rong-con"] }, { 0: ["may-chem", { hp: 6, maxHp: 6 }] });
  s = give(s, 1, [HAT]);
  s = D.declareSkill(s, at(s, 0, 0).uid, at(s, 1, 0).uid, 0);
  assert.equal(s.pending?.kind, "beam", s.live);
  assert.equal(D.hatReady(s, 1), true, "Mũ ảo thuật dùng được với skill đơn mục tiêu");
  assert.equal(cast(s).hatAsk?.locked, at(s, 1, 0).uid);
});

test("Không chọn thêm: 3 mũ trống; mũ trống vào ô cũ chịu đòn thì mũ mất, quái không mất máu", () => {
  const s = swing();
  const target = at(s, 1, 0).uid;
  Math.random = () => 0;
  let c = D.confirmHats(cast(s), []);
  assert.equal(hats(c, 1), 3, c.live);
  assert.equal(find(c, 1, target).capped, true);
  assert.equal(c.players[1].hats, true);
  assert.notEqual(at(c, 1, 0)?.uid, target, "quái bị nhắm đã rời ô cũ");
  assert.equal(at(c, 1, 0)?.cardId, "mu", "mũ trống vào ô cũ");
  c = settle(c);
  assert.equal(find(c, 1, target)?.hp, 6, c.live);
  assert.equal(hats(c, 1), 2, "mũ trúng đòn mất");
});

test("Chọn thêm 1 quái: nó vào ô cũ và chịu đòn", () => {
  const s = swing({ 1: ["rong-con", { hp: 9, maxHp: 9, def: 0 }] });
  const target = at(s, 1, 0).uid;
  const buddy = at(s, 1, 1).uid;
  Math.random = () => 0; // nhóm [buddy, mũ, mũ]: chọn phần tử đầu = buddy
  let c = D.confirmHats(cast(s), [buddy]);
  assert.equal(hats(c, 1), 2);
  assert.equal(at(c, 1, 0)?.uid, buddy, c.live);
  c = settle(c);
  assert.equal(find(c, 1, target)?.hp, 6, "quái bị nhắm không mất máu");
  assert.ok(find(c, 1, buddy).hp < 9, `quái vào thay chịu đòn: ${c.live}`);
});

test("Sân không đủ chỗ cho mũ trống thì không dùng được / phải chọn thêm", () => {
  const full = { 1: ["rong-con"], 2: ["rong-con"], 3: ["rong-con"], 4: ["rong-con"], 5: ["rong-con"] };
  const s = swing(full);
  assert.equal(D.hatNeed(s, 1), 3);
  assert.equal(D.hatReady(s, 1), true);
  const c = cast(s);
  const refused = D.confirmHats(c, []);
  assert.ok(refused.hatAsk, "chưa chốt khi thiếu chỗ");
  const ok = D.confirmHats(c, [at(s, 1, 1).uid, at(s, 1, 2).uid, at(s, 1, 3).uid]);
  assert.equal(ok.hatAsk, null);
  assert.equal(hats(ok, 1), 0);
  assert.equal(ok.players[1].field.filter((m) => m?.capped).length, 4);
});

test("Quái trong mũ không tấn công, không chặn", () => {
  const s = swing();
  Math.random = () => 0;
  let c = settle(D.confirmHats(cast(s), []));
  const capped = c.players[1].field.find((m) => m?.capped);
  c = { ...c, turn: 1, step: "main", pending: null, hold: null, players: c.players.map((p) => ({ ...p, field: p.field.map((m) => (m ? { ...m, dim: false } : m)) })) };
  const tried = D.attackMonster(c, capped.uid, at(c, 0, 0).uid);
  assert.equal(tried.pending, null, "không tấn công được");
  assert.equal(D.cannotAct(capped), true);
});

test("Huỷ mũ: ra hàng sau, không chuyển lượt; hết quái trong mũ thì mũ trống tự huỷ", () => {
  const s = swing();
  const target = at(s, 1, 0).uid;
  Math.random = () => 0;
  let c = settle(D.confirmHats(cast(s), []));
  c = { ...c, turn: 1, step: "main", pending: null, hold: null };
  assert.equal(D.hatFree(c, 1, target), true);
  const out = D.uncapHat(c, 1, target, "back");
  const mon = find(out, 1, target);
  assert.equal(mon.capped, undefined);
  assert.ok(out.players[1].field.indexOf(mon) >= 3, "ra hàng sau");
  assert.equal(hats(out, 1), 0, "mũ trống tự huỷ");
  assert.equal(out.players[1].hats, false);
  assert.equal(out.turn, 1, "không chuyển lượt");
});

test("Quái trong mũ bị đánh chết: mũ bị phá, ô không thành mũ trống (chủ game 10/12)", () => {
  const s = swing({ 1: ["rong-con", { hp: 1, maxHp: 1, def: 0 }] });
  const buddy = at(s, 1, 1).uid;
  Math.random = () => 0;
  let c = settle(D.confirmHats(cast(s), [buddy]));
  assert.equal(find(c, 1, buddy), null, `quái vào thay đã chết: ${c.live}`);
  assert.notEqual(at(c, 1, 0)?.cardId, "mu", "ô đó không thành mũ trống");
  assert.ok(c.hatPop?.uids.includes(buddy), "giao diện biết quái hiện ra");
  assert.equal(c.players[1].hats, true, "còn quái bị nhắm trong mũ");
});

test("Mũ có quái bị đánh trúng mà còn sống: mũ mất, quái hiện ra (chủ game 10/12)", () => {
  const s = swing({ 1: ["rong-con", { hp: 9, maxHp: 9, def: 0 }] });
  const buddy = at(s, 1, 1).uid;
  Math.random = () => 0;
  const c = settle(D.confirmHats(cast(s), [buddy]));
  assert.equal(find(c, 1, buddy)?.capped, undefined, c.live);
  assert.ok(find(c, 1, buddy).hp < 9);
});

test("Mũ có quái bị đánh trúng mà không mất máu vẫn hiện ra (chủ game 10/12)", () => {
  const s = swing({ 1: ["rong-con", { hp: 9, maxHp: 9, def: 20 }] });
  const buddy = at(s, 1, 1).uid;
  Math.random = () => 0;
  const c = settle(D.confirmHats(cast(s), [buddy]));
  assert.equal(find(c, 1, buddy)?.hp, 9, c.live);
  assert.equal(find(c, 1, buddy)?.capped, undefined, "quái hiện ra");
});

test("Mũ trống không làm nguyên liệu hiến tế (Giao kèo, Linh thể) (chủ game 10/12)", () => {
  const s = swing();
  Math.random = () => 0;
  const c = settle(D.confirmHats(cast(s), []));
  const empties = c.players[1].field.filter((m) => m?.cardId === "mu").map((m) => m.uid);
  assert.ok(empties.length > 0);
  for (const uid of empties) {
    assert.ok(!D.dealPicks(c, 1).includes(uid), "Giao kèo");
    assert.ok(!D.spiritAllies(c, 1).includes(uid), "Linh thể");
  }
});

test("Mũ trống: Huỷ mũ bỏ đúng mũ đó (chủ game 10/12)", () => {
  const s = swing();
  Math.random = () => 0;
  let c = settle(D.confirmHats(cast(s), []));
  c = { ...c, turn: 1, step: "main", pending: null, hold: null };
  const empty = c.players[1].field.find((m) => m?.cardId === "mu");
  const n = hats(c, 1);
  assert.equal(D.hatFree(c, 1, empty.uid), true);
  const out = D.uncapHat(c, 1, empty.uid, "front");
  assert.equal(hats(out, 1), n - 1, out.live);
  assert.equal(out.turn, 1, "không chuyển lượt");
});

test("Đầu lượt chung: mũ đảo chỗ trong các ô mũ", () => {
  const s = swing();
  Math.random = () => 0;
  let c = settle(D.confirmHats(cast(s), []));
  const slots = (x) => x.players[1].field.flatMap((m, i) => (m && (m.capped || m.cardId === "mu") ? [i] : [])).join(",");
  const before = slots(c);
  Math.random = () => 0.99;
  for (let i = 0; i < 3 && c.turn !== 0; i += 1) c = settle(D.endTurn({ ...c, gemCap: null, gemWarn: null }));
  for (let i = 0; i < 3 && c.turn !== 1; i += 1) c = settle(D.endTurn({ ...c, gemCap: null, gemWarn: null }));
  assert.equal(slots(c), before, "các ô mũ giữ nguyên");
});

test("Triệu hồi vào mũ: vào 1 mũ trống, nằm trong mũ", () => {
  const s = swing();
  Math.random = () => 0;
  let c = settle(D.confirmHats(cast(s), []));
  c = { ...c, turn: 1, step: "main", pending: null, hold: null, players: c.players.map((p, i) => (i === 1 ? { ...p, reserve: [{ id: "rong-con" }], summons: 0, orb: 8 } : p)) };
  const before = hats(c, 1);
  const done = D.summonIntoHat(c, 0);
  const born = done.players[1].field.find((m) => m?.cardId === "rong-con");
  assert.ok(born, done.live);
  assert.equal(born.capped, true);
  assert.equal(hats(done, 1), before - 1);
});

// Quái ẩn trong mũ (chủ game 10/12): chỉ nhảy ra khi đủ điều kiện lật, nhảy ra thì lật luôn, không tốn hành động; mũ bị
// đánh trúng thì quái ẩn hiện ra, chịu đòn và lật như quái ẩn thường.
function hiddenInHat(ready) {
  const s = swing();
  const target = at(s, 1, 0).uid;
  Math.random = () => 0;
  let c = settle(D.confirmHats(cast(s), []));
  c = { ...c, turn: 1, step: "main", pending: null, hold: null };
  const players = c.players.map((p, i) => (i === 1 ? { ...p, field: p.field.map((m) => (m?.uid === target ? { ...m, lurk: { left: 3, ...(ready ? { ready: true } : { wake: 1 }) } } : m)) } : p));
  return { c: { ...c, players }, target };
}

test("Quái ẩn trong mũ chưa đủ điều kiện lật: không nhảy ra được (chủ game 10/12)", () => {
  const { c, target } = hiddenInHat(false);
  assert.equal(D.hatFree(c, 1, target), false);
  assert.equal(D.uncapHat(c, 1, target, "front"), c, "không đổi gì");
});

test("Quái ẩn trong mũ đủ điều kiện: nhảy ra thì lật luôn, không tốn hành động (chủ game 10/12)", () => {
  const { c, target } = hiddenInHat(true);
  assert.equal(D.hatFree(c, 1, target), true);
  const out = D.uncapHat(c, 1, target, "front");
  const mon = find(out, 1, target);
  assert.equal(mon.capped, undefined, "ra khỏi mũ");
  assert.equal(mon.lurk, undefined, "đã lật");
  assert.ok(!mon.used, "không tốn hành động");
  assert.equal(out.turn, 1, "không chuyển lượt");
  assert.ok(out.hatPop?.uids.includes(target), "giao diện chạy hiệu ứng triệu hồi");
});

test("Mũ có quái ẩn bị đánh trúng: hiện ra, chịu đòn, lật như quái ẩn thường, không lộ tên lúc mũ vỡ (chủ game 10/12)", () => {
  const s = swing({ 1: ["rong-con", { hp: 9, maxHp: 9, def: 0, lurk: { left: 3, wake: 1 } }] });
  const buddy = at(s, 1, 1).uid;
  Math.random = () => 0;
  const c = settle(D.confirmHats(cast(s), [buddy]));
  const mon = find(c, 1, buddy);
  assert.equal(mon?.capped, undefined, c.live);
  assert.ok(mon.hp < 9, "chịu đòn");
  assert.equal(mon.lurk, undefined, "đã lật");
  assert.ok(c.log.some((row) => String(row.text ?? row).includes("Mũ bị phá: quái thú ẩn mình")), "dòng mũ vỡ không lộ tên");
});

await server.close();
console.log(failed ? `${failed} bài lỗi` : "Tất cả bài đạt");
process.exit(failed ? 1 : 0);
