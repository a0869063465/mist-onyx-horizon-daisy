// Giải trừ hợp nhất (chủ game 21/12, ĐÃ CHỐT): phép siêu tốc 0 mana, nổ ngay, dùng ở lượt chính hoặc khi giữ quyền đáp trong
// chuỗi; chọn 1 trong 2: tiêu diệt 1 quái dung hợp (bên nào cũng được) và trả các quái nguyên liệu GỐC về sân chủ nó với 1 máu
// (hàng đề xuất, hết ô thì lên tay; của mình hồi đủ hành động, của địch coi như đã hành động), hoặc gỡ mọi buff có lợi từ
// bên ngoài trên 1 quái rồi rút 1 lá. Không có lựa chọn nào thì lá không sáng.
// Chạy từ thư mục repo: node scripts/giai-tru-hop-nhat-rules.mjs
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
const K = await server.ssrLoadModule("/src/lib/spell-kinds.ts");

const CARD = D.UNFUSE_CARD;
const ONE = "khong-lo-mot-mat";
const ARMOR = "khong-lo-mac-giap";
const LEADER = "khong-lo-thu-linh";
const GIRL = "my-dieu-nhan";
const PLAIN = "may-chem";

const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, bleed: 0, vulnerable: 0, curse: false, noBlock: false, charge: 0, held: false, copy: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, ...(slot >= 3 ? { row: "back" } : {}), dim: false, used: false, ...extra };
};
function board({ hand = [CARD], field = [], foeField = [], me = {}, them = {}, turn = 0 } = {}) {
  const s = D.createDuel({ monsters: [ONE, ONE, ONE], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const row = (list) => {
    const out = Array(6).fill(null);
    for (const unit of list) out[unit.at] = unit.m;
    return out;
  };
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand, tolls: hand.map(() => false), reserve: [], monsterDeck: [ONE, ONE].map(pile), spellDeck: ["phuc-kich", "phuc-kich"], order: undefined, field: row(field), spent: [], orb: 3, flask: 0, stars: 7, draws: 1, mirror: 0, summons: 0, env: undefined, sea: false, ...me }
      : { ...p, hand: [...hand], tolls: hand.map(() => false), reserve: [], monsterDeck: [ONE, ONE].map(pile), spellDeck: ["phuc-kich", "phuc-kich"], order: undefined, field: row(foeField), spent: [], orb: 3, flask: 0, stars: 7, summons: 0, mirror: 0, env: undefined, sea: false, ...them },
  );
  return { ...s, players, turn, round: turn, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, gemCap: null, gemWarn: null, clock: 3 };
}
const put = (at, m) => ({ at, m });
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
const used = (s, n, side = 0) => n.players[side].hand.filter((id) => id === CARD).length < s.players[side].hand.filter((id) => id === CARD).length && (n.players[side].spent ?? []).includes(CARD);
const ids = (s, side) => s.players[side].field.map((m) => m?.cardId ?? null);
function settle(s) {
  for (let i = 0; i < 10 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
}

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.stack.split("\n").slice(0, 3).join("\n  ")); }
}

test("Lá có trong catalog, 0 mana, tốc độ siêu tốc", () => {
  assert.equal(C.spellCard(CARD)?.gems, 0);
  assert.equal(K.spellSpeed(CARD), "super");
});

test("Quái dung hợp: kết quả mọi công thức (2 lá, lá giống nhau, ba hiệp sĩ, Chị em Harpie, Valkyrion, Siêu ma đạo kiếm sĩ)", () => {
  for (const id of ["ky-si-cuoi-rong", "rong-ac-ma", ARMOR, LEADER, "chien-binh-cuoi-rong", "phu-thuy-bac-thay", "chimera", "sieu-ma-dao-kiem-si", "chien-binh-nam-cham-valkyrion", "hiep-si-huyen-bi", "harpie-chi-thu", "harpie-chi-ca", "harpie-em-ut"]) {
    assert.ok(D.isFusionCard(id), id);
  }
  assert.ok(!D.isFusionCard(ONE));
  assert.ok(!D.isFusionCard(PLAIN));
  assert.deepEqual(D.unfuseMats({ cardId: "sieu-ma-dao-kiem-si" }).sort(), ["kiem-si-diet-rong", "nha-ao-thuat-bong-toi"]);
  // Nhiều tầng không ghi chép: trải tới nguyên liệu gốc (Thủ lĩnh = Mặc giáp + 1 mắt = 3 Khổng lồ 1 mắt).
  assert.deepEqual(D.unfuseMats({ cardId: LEADER }), [ONE, ONE, ONE]);
  assert.deepEqual(D.unfuseMats({ cardId: "phu-thuy-bac-thay" }), ["phu-thuy-ti-hon", "phu-thuy-ti-hon", "phu-thuy-ti-hon"]);
});

test("Tiêu diệt quái dung hợp của mình (dung hợp trên sân): vào mộ, 2 nguyên liệu về sân 1 máu, hồi đủ hành động; nhường lượt theo công tắc chung", () => {
  let s = board({ field: [put(0, mon("a", ONE, 0)), put(1, mon("b", ONE, 1))], foeField: [put(0, mon("f", PLAIN, 0))] });
  s = D.fuseField(s, ["a", "b"], 0);
  const fused = s.players[0].field[0];
  assert.equal(fused?.cardId, ARMOR, s.live);
  assert.deepEqual(fused.fusedFrom, [ONE, ONE]);
  s = { ...s, turn: 0, step: "main", hold: null, pending: null };
  const picks = D.unfusePicks(s, 0);
  assert.ok(picks.includes(`kill:${fused.uid}`), JSON.stringify(picks));
  const n = D.castSpell(s, s.players[0].hand.indexOf(CARD), `kill:${fused.uid}`);
  assert.ok(used(s, n), n.live);
  assert.equal(find(n, fused.uid), null, "quái dung hợp mất");
  assert.ok((n.players[0].spent ?? []).includes(ARMOR), "quái dung hợp vào mộ");
  const back = n.players[0].field.filter((m) => m?.cardId === ONE);
  assert.equal(back.length, 2, JSON.stringify(ids(n, 0)));
  for (const m of back) {
    assert.equal(m.hp, 1);
    assert.equal(m.maxHp, C.monsterCard(ONE).hp);
    assert.equal(m.atk, C.monsterCard(ONE).atk);
    assert.ok(!m.dim && !m.used, "hồi đủ hành động");
    assert.equal(m.raised, undefined);
  }
  assert.equal(n.turn, D.OUT_COMBAT_YIELDS ? 1 : 0, "siêu tốc ở lượt chính: theo công tắc OUT_COMBAT_YIELDS");
  assert.equal(n.step, "main");
});

test("Tiêu diệt quái dung hợp của địch: nguyên liệu về sân địch (hàng đề xuất), coi như đã hành động; quái sạch buff", () => {
  const s = board({ field: [put(0, mon("p", PLAIN, 0))], foeField: [put(0, mon("x", ARMOR, 0, { atk: 9, raised: { atk: 5, def: 0, mdef: 0, hp: 0 }, gear: [], spring: 2 }))] });
  const n = D.castSpell(s, 0, "kill:x");
  assert.ok(used(s, n), n.live);
  assert.equal(find(n, "x"), null);
  assert.ok((n.players[1].spent ?? []).includes(ARMOR), "vào mộ chủ nó");
  const back = n.players[1].field.filter((m) => m?.cardId === ONE);
  assert.equal(back.length, 2, JSON.stringify(ids(n, 1)));
  for (const m of back) {
    assert.equal(m.hp, 1);
    assert.ok(m.dim && m.used, "đã hành động");
    assert.equal(m.spring, undefined);
    assert.equal(m.atk, C.monsterCard(ONE).atk);
  }
  // Khổng lồ 1 mắt khuyên hàng trước: đủ ô hàng trước thì vào hàng trước.
  assert.ok(n.players[1].field.slice(0, 3).filter((m) => m?.cardId === ONE).length === 2, JSON.stringify(ids(n, 1)));
});

test("Nhiều tầng: Thủ lĩnh dung hợp từ Mặc giáp (từ 2 lá 1 mắt) + 1 mắt, bị tiêu diệt trả 3 lá 1 mắt, không trả Mặc giáp", () => {
  let s = board({ field: [put(0, mon("a", ONE, 0)), put(1, mon("b", ONE, 1)), put(3, mon("c", ONE, 3))], me: { orb: 5 } });
  s = D.fuseField(s, ["a", "b"], 0);
  const armor = s.players[0].field[0];
  assert.equal(armor?.cardId, ARMOR, s.live);
  s = { ...s, turn: 0, step: "main", hold: null, pending: null, players: s.players.map((p, i) => (i === 0 ? { ...p, summons: 0, fresh: [] } : p)) };
  s = D.fuseField(s, [armor.uid, "c"], 0);
  const leader = s.players[0].field[0];
  assert.equal(leader?.cardId, LEADER, s.live);
  assert.deepEqual(leader.fusedFrom, [ONE, ONE, ONE]);
  s = { ...s, turn: 0, step: "main", hold: null, pending: null };
  const n = D.castSpell(s, s.players[0].hand.indexOf(CARD), `kill:${leader.uid}`);
  assert.ok(used(s, n), n.live);
  assert.equal(n.players[0].field.filter((m) => m?.cardId === ONE).length, 3, JSON.stringify(ids(n, 0)));
  assert.ok(!n.players[0].field.some((m) => m?.cardId === ARMOR || m?.cardId === LEADER));
});

const graveOf = (s, side, id) => (s.players[side].spent ?? []).filter((row) => row === id).length;

test("Nguyên liệu đang nằm trong mộ (không có Cổng): chính lá đó trở về, không nhân đôi; mộ hết mới tạo bản mới", () => {
  let s = board({ field: [put(0, mon("a", ONE, 0)), put(1, mon("b", ONE, 1))], foeField: [put(0, mon("f", PLAIN, 0))] });
  s = D.fuseField(s, ["a", "b"], 0);
  assert.equal(graveOf(s, 0, ONE), 2, "dung hợp xong 2 nguyên liệu nằm trong mộ");
  const uid = s.players[0].field[0].uid;
  s = { ...s, turn: 0, step: "main", hold: null, pending: null };
  // Số lá Khổng lồ 1 mắt còn trong mộ lúc giải trừ: [có sẵn, còn lại sau đó].
  for (const [had, left] of [[2, 0], [1, 0], [0, 0], [3, 1]]) {
    const at = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, spent: [PLAIN, ...Array(had).fill(ONE)] } : p)) };
    const n = D.castSpell(at, at.players[0].hand.indexOf(CARD), `kill:${uid}`);
    assert.ok(used(at, n), n.live);
    assert.equal(n.players[0].field.filter((m) => m?.cardId === ONE).length, 2, `mộ có ${had}: ${n.live}`);
    assert.equal(graveOf(n, 0, ONE), left, `mộ có ${had}`);
    assert.ok(graveOf(n, 0, PLAIN) === 1 && graveOf(n, 0, ARMOR) === 1, "lá khác trong mộ giữ nguyên");
  }
});

test("Nguyên liệu trong mộ đã được Hồi sinh quái thú gọi lên sân (không có Cổng): con đó để yên, không tạo thêm", () => {
  let s = board({ field: [put(0, mon("a", ONE, 0)), put(1, mon("b", ONE, 1))], foeField: [put(0, mon("f", PLAIN, 0))] });
  s = D.fuseField(s, ["a", "b"], 0);
  const uid = s.players[0].field[0].uid;
  const back = (t) => ({ ...t, turn: 0, step: "main", hold: null, pending: null, players: t.players.map((p, i) => (i === 0 ? { ...p, hand: [D.REVIVE_CARD, CARD], tolls: [false, false], orb: 3 } : p)) });
  s = settle(D.castSpell(back(s), 0, D.reviveCode({ from: 0, cardId: ONE, slot: 2 })));
  const risen = s.players[0].field[2];
  assert.equal(risen?.cardId, ONE, s.live);
  s = back(s);
  const n = D.castSpell(s, 1, `kill:${uid}`);
  const ones = n.players[0].field.filter((m) => m?.cardId === ONE);
  assert.equal(ones.length, 2, n.live);
  assert.equal(ones.filter((m) => m.uid === risen.uid && m.hp === risen.hp).length, 1);
  assert.equal(graveOf(n, 0, ONE), 0);
});

test("Quái dung hợp của địch: lấy nguyên liệu từ mộ địch, không đụng mộ mình; hết ô lên tay cũng lấy từ mộ", () => {
  const foe = [put(0, mon("x", ARMOR, 0)), ...[1, 2, 3, 4, 5].map((i) => put(i, mon(`y${i}`, PLAIN, i)))];
  const s = board({ field: [put(0, mon("p", PLAIN, 0))], foeField: foe, me: { spent: [ONE] }, them: { spent: [ONE, ONE] } });
  const n = D.castSpell(s, 0, "kill:x");
  assert.equal(n.players[1].reserve.filter((p) => p.id === ONE).length, 1, n.live);
  assert.equal(n.players[1].field.filter((u) => u?.cardId === ONE).length, 1, n.live);
  assert.equal(graveOf(n, 1, ONE), 0);
  assert.equal(graveOf(n, 0, ONE), 1);
});

test("Nhiều tầng: Thủ lĩnh từ Mặc giáp + 1 mắt, giải trừ thì cả 3 lá 1 mắt rời mộ về sân", () => {
  let s = board({ field: [put(0, mon("a", ONE, 0)), put(1, mon("b", ONE, 1)), put(3, mon("c", ONE, 3))], me: { orb: 5 } });
  s = D.fuseField(s, ["a", "b"], 0);
  s = { ...s, turn: 0, step: "main", hold: null, pending: null, players: s.players.map((p, i) => (i === 0 ? { ...p, summons: 0, fresh: [] } : p)) };
  s = D.fuseField(s, [s.players[0].field[0].uid, "c"], 0);
  assert.equal(graveOf(s, 0, ONE), 3, s.live);
  s = { ...s, turn: 0, step: "main", hold: null, pending: null };
  const n = D.castSpell(s, s.players[0].hand.indexOf(CARD), `kill:${s.players[0].field[0].uid}`);
  assert.equal(n.players[0].field.filter((m) => m?.cardId === ONE).length, 3, n.live);
  assert.equal(graveOf(n, 0, ONE), 0);
});

test("Gương của các linh hồn: lá rời mộ không làm mất lượt đếm, chỉ quái dung hợp vào mộ gây 1", () => {
  let s = board({ field: [put(0, mon("a", ONE, 0)), put(1, mon("b", ONE, 1))], them: { soulMirror: true } });
  s = D.fuseField(s, ["a", "b"], 0);
  s = { ...s, turn: 0, step: "main", hold: null, pending: null };
  const n = D.castSpell(s, s.players[0].hand.indexOf(CARD), `kill:${s.players[0].field[0].uid}`);
  assert.equal(s.players[1].hp - n.players[1].hp, 1, n.log.slice(-4).join(" | "));
});

test("Hết ô: hàng đề xuất đầy thì sang hàng kia, sân hết ô thì nguyên liệu lên tay (ngửa như quái dung hợp đang ngửa)", () => {
  const foe = [put(0, mon("x", ARMOR, 0)), put(1, mon("y1", PLAIN, 1)), put(2, mon("y2", PLAIN, 2)), put(3, mon("y3", PLAIN, 3)), put(4, mon("y4", PLAIN, 4))];
  const s = board({ field: [put(0, mon("p", PLAIN, 0))], foeField: foe });
  const n = D.castSpell(s, 0, "kill:x");
  assert.ok(used(s, n), n.live);
  const onField = n.players[1].field.filter((m) => m?.cardId === ONE).length;
  const inHand = n.players[1].reserve.filter((p) => p.id === ONE).length;
  assert.equal(onField + inHand, 2, n.live);
  assert.equal(onField, 2, "ô 0 (hàng trước) và ô 5 (hàng sau)");
  const full = board({ field: [put(0, mon("p", PLAIN, 0))], foeField: [...foe, put(5, mon("y5", PLAIN, 5))] });
  const m = D.castSpell(full, 0, "kill:x");
  assert.equal(m.players[1].field.filter((u) => u?.cardId === ONE).length, 1, m.live);
  assert.equal(m.players[1].reserve.filter((p) => p.id === ONE).length, 1, "1 lá lên tay");
  assert.ok((m.players[1].shown ?? []).includes(ONE), "lá lên tay ngửa");
});

test("Chị em Harpie: tiêu diệt cả 3 lá, trả 2 Harpie Lady", () => {
  let s = board({ field: [put(0, mon("g1", GIRL, 0)), put(3, mon("g2", GIRL, 3))], foeField: [put(0, mon("f", PLAIN, 0))] });
  s = D.fuseField(s, ["g1", "g2"], 0);
  const sisters = s.players[0].field.filter((m) => m && D.isSister(m.cardId));
  assert.equal(sisters.length, 3, s.live);
  s = { ...s, turn: 0, step: "main", hold: null, pending: null };
  assert.deepEqual(D.unfuseMats(sisters[0]), [GIRL, GIRL]);
  const n = D.castSpell(s, s.players[0].hand.indexOf(CARD), `kill:${sisters[1].uid}`);
  assert.ok(used(s, n), n.live);
  assert.equal(n.players[0].field.filter((m) => m && D.isSister(m.cardId)).length, 0, JSON.stringify(ids(n, 0)));
  assert.equal(n.players[0].field.filter((m) => m?.cardId === GIRL).length, 2, JSON.stringify(ids(n, 0)));
});

test("Đang khoá vì thiếu sao vẫn chọn được; quái ẩn mình / quái thường / token không chọn được", () => {
  const s = board({ foeField: [put(0, mon("x", ARMOR, 0, { fuseRest: 2, dim: true })), put(1, mon("h", ARMOR, 1, { lurk: { left: 3 } })), put(2, mon("p", PLAIN, 2)), put(3, mon("t", ARMOR, 3, { wraith: { of: "x" } }))] });
  const kills = D.unfuseKills(s, 0);
  assert.deepEqual(kills, ["x"]);
});

test("Lá không sáng khi không có lựa chọn: không đổi gì", () => {
  const s = board({ field: [put(0, mon("p", PLAIN, 0))], foeField: [put(0, mon("f", PLAIN, 0))] });
  assert.deepEqual(D.unfusePicks(s, 0), []);
  assert.equal(D.unfuseReady(s, 0), false);
  const n = D.castSpell(s, 0, "kill:f");
  assert.ok(n.players[0].hand.includes(CARD), "lá còn trên tay");
});

test("Trong chuỗi: quái dung hợp địch đang tấn công bị tiêu diệt thì đòn mất, nguyên liệu về sân địch", () => {
  let s = board({ turn: 1, field: [put(0, mon("p", PLAIN, 0, { hp: 3, maxHp: 6 }))], foeField: [put(0, mon("x", ARMOR, 0, { atk: 30 }))] });
  s = D.attackMonster(s, "x", "p");
  assert.equal(s.step, "respond", s.live);
  assert.equal(s.hold?.priority, 0, s.live);
  assert.equal(D.unfuseReady(s, 0), true);
  const n = D.castSpell(s, s.players[0].hand.indexOf(CARD), "kill:x");
  assert.ok(used(s, n), n.live);
  const done = settle(n);
  const p = find(done, "p");
  assert.ok(p, `quái mình còn sống: ${done.live}`);
  assert.equal(p.hp, 3, done.log.slice(-6).join(" | "));
  assert.equal(done.players[1].field.filter((m) => m?.cardId === ONE).length, 2, JSON.stringify(ids(done, 1)));
});

test("Gương của các linh hồn: quái dung hợp địch vào mộ thì bên kia mất 1 máu", () => {
  const s = board({ field: [put(0, mon("p", PLAIN, 0))], foeField: [put(0, mon("x", ARMOR, 0))], them: { soulMirror: true } });
  const hp = s.players[0].hp;
  const n = D.castSpell(s, 0, "kill:x");
  assert.ok(used(s, n), n.live);
  assert.equal(n.players[0].hp, hp - 1, n.log.slice(-4).join(" | "));
});

test("Khiên phép của quái địch đỡ trọn lá: không chết, khiên vỡ", () => {
  const s = board({ foeField: [put(0, mon("x", ARMOR, 0, { spellWard: 2 }))] });
  const n = D.castSpell(s, 0, "kill:x");
  assert.ok(used(s, n), n.live);
  const x = find(n, "x");
  assert.ok(x, "còn sống");
  assert.ok(!x.spellWard);
  assert.equal(n.players[1].field.filter((m) => m?.cardId === ONE).length, 0);
});

test("Gỡ buff ngoài: thưởng hiến tế (sổ outer), Trang bị, Suối nguồn, Dấu ấn phượng hoàng, phù hộ; giữ nội tại; rút 1 lá", () => {
  const base = C.monsterCard(PLAIN);
  const buffed = mon("p", PLAIN, 0, {
    atk: base.atk + 2 + 1, def: base.def + 1, mdef: base.mdef, maxHp: base.hp + 1 + 2 + 4 + 2, hp: base.hp + 1 + 2 + 4 + 2,
    raised: { atk: 3, def: 1, mdef: 0, hp: 1 + 2 + 4 },
    outer: { atk: 2, def: 0, mdef: 0, hp: 2 },
    gear: [{ id: "giap-va-vuot", atk: 1, def: 1, mdef: 0, hp: 1 }],
    spring: 2, phoenix: 2, blessAtk: 3, blessDmg: 3, nextDef: 1, vowMend: 1,
    kGuard: { def: 1, mdef: 1 }, blessDef: 0,
  });
  const s = board({ field: [put(0, buffed)], foeField: [put(0, mon("f", PLAIN, 0))] });
  assert.ok(D.unfusePicks(s, 0).includes("strip:p"));
  const drawsBefore = s.players[0].reserve.length + s.players[0].hand.length;
  const n = D.castSpell(s, 0, "strip:p");
  assert.ok(used(s, n), n.live);
  const p = find(n, "p");
  assert.equal(p.atk, base.atk);
  assert.equal(p.def, base.def);
  assert.equal(p.maxHp, base.hp);
  assert.equal(p.hp, base.hp, "máu hiện tại không vượt máu tối đa mới");
  assert.equal(p.gear, undefined);
  assert.equal(p.spring, undefined);
  assert.equal(p.phoenix, undefined);
  assert.equal(p.blessAtk, 0);
  assert.equal(p.vowMend, undefined);
  assert.deepEqual(p.kGuard, { def: 1, mdef: 1 }, "khiên hiệp sĩ là nội tại, giữ");
  assert.ok((n.players[0].spent ?? []).includes("giap-va-vuot"), "lá Trang bị vào mộ");
  assert.equal(n.players[0].reserve.length + n.players[0].hand.length, drawsBefore - 1 + 1, "dùng 1 lá, rút 1 lá");
  assert.equal(n.turn, D.OUT_COMBAT_YIELDS ? 1 : 0);
  assert.ok(!D.unfusePicks(n, 0).includes("strip:p"), "hết buff ngoài thì không chọn được nữa");
});

test("Gỡ buff ngoài: máu tối đa mất phần cộng thêm, máu hiện tại thấp hơn thì giữ", () => {
  const base = C.monsterCard(PLAIN);
  const s = board({ field: [put(0, mon("p", PLAIN, 0, { maxHp: base.hp + 3, hp: 2, raised: { atk: 0, def: 0, mdef: 0, hp: 3 }, outer: { hp: 3 } }))] });
  const n = D.castSpell(s, 0, "strip:p");
  assert.equal(find(n, "p").maxHp, base.hp);
  assert.equal(find(n, "p").hp, 2);
});

test("Gỡ buff ngoài: quái không có buff ngoài (chỉ nội tại, môi trường, dạng biến hình) không chọn được", () => {
  const s = board({ field: [put(0, mon("p", PLAIN, 0, { kGuard: { def: 1, mdef: 1 }, armor: 1, envArmor: PLAIN, dragonBoost: { atk: 2, def: 0, mdef: 0 }, raised: { atk: 2, def: 1, mdef: 0, hp: 0 }, aegis: 2, blessDef: 1 }))] });
  assert.deepEqual(D.unfuseStrips(s, 0), []);
});

test("Gỡ buff ngoài: Bảo hộ ban khiên phép là buff ngoài; lá chắn tự có (Con thịnh nộ) thì không", () => {
  let s = board({ hand: ["bao-ho", CARD], field: [put(0, mon("p", PLAIN, 0)), put(1, mon("q", PLAIN, 1, { aegis: 2 }))] });
  s = D.castSpell(s, 0, "p");
  assert.ok(find(s, "p").spellWard, s.live);
  s = { ...s, turn: 0, step: "main", hold: null, pending: null };
  assert.deepEqual(D.unfuseStrips(s, 0), ["p"]);
  const n = D.castSpell(s, s.players[0].hand.indexOf(CARD), "strip:p");
  assert.ok(!find(n, "p").spellWard, n.live);
});

test("Gỡ buff ngoài lên quái địch (có thưởng hiến tế), người dùng lá rút", () => {
  const base = C.monsterCard(PLAIN);
  const s = board({ foeField: [put(0, mon("f", PLAIN, 0, { atk: base.atk + 2, raised: { atk: 2, def: 0, mdef: 0, hp: 0 }, outer: { atk: 2 }, vowPierce: true }))] });
  const n = D.castSpell(s, 0, "strip:f");
  assert.ok(used(s, n), n.live);
  assert.equal(find(n, "f").atk, base.atk);
  assert.equal(find(n, "f").vowPierce, undefined);
  assert.equal(n.players[1].reserve.length + n.players[1].hand.length, s.players[1].reserve.length + s.players[1].hand.length, "địch không rút");
});

test("Thưởng hiến tế ghi vào sổ buff ngoài khi triệu hồi hiến tế", () => {
  // Thử vài quái 3-4 sao: hiến 1 quái lấy thưởng (chỉ số cộng thêm), sổ `outer` phải ghi đúng phần đó.
  const pool = C.MONSTERS.filter((c) => (c.stars === 3 || c.stars === 4) && c.gems <= 3).map((c) => c.id);
  let seen = 0;
  for (const id of pool) {
    const s = board({ field: [put(0, mon("v", PLAIN, 0))], me: { reserve: [pile(id)], stars: 7, orb: 9 } });
    const n = D.summonVow(s, 0, 0, ["v"]);
    const born = n.players[0].field.find((m) => m && m.cardId === id);
    if (!born?.raised) continue;
    const r = born.raised;
    if (!(r.atk || r.def || r.hp)) continue;
    assert.deepEqual({ atk: born.outer?.atk ?? 0, def: born.outer?.def ?? 0, hp: born.outer?.hp ?? 0 }, { atk: r.atk, def: r.def, hp: r.hp }, id);
    seen += 1;
    if (seen >= 2) break;
  }
  assert.ok(seen > 0, "không tìm được quái để thử");
});

test("Máy: thấy nước tiêu diệt quái dung hợp của người chơi và gỡ buff ngoài", () => {
  const s = board({ turn: 1, field: [put(0, mon("x", ARMOR, 0)), put(1, mon("p", PLAIN, 1, { spring: 2, maxHp: 8, hp: 8 }))], foeField: [put(0, mon("m", PLAIN, 0))] });
  const acts = B.mainMoves(s).map((move) => move.act).filter((act) => act[0] === "spell" && s.players[1].hand[act[1]] === CARD).map((act) => act[2]);
  assert.ok(acts.includes("kill:x"), JSON.stringify(acts));
  assert.ok(acts.includes("strip:p"), JSON.stringify(acts));
});

await server.close();
if (failed) { console.log(`${failed} bài lỗi`); process.exit(1); }
console.log("OK");
