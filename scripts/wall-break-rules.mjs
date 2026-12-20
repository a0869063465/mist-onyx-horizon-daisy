// Cờ tường bị PHÁ (chủ game 20/12): tường thành bị phá vỡ như quái bị hạ. Luật ghi `wallBreaks` đúng chỗ phá, giao diện đọc
// qua `freshWallBreaks(prev, next)` (thay cho việc dò chữ "phá huỷ" trong nhật ký). CÓ cờ: Phá giải phép thuật, Pháo kích.
// KHÔNG cờ: hết hạn, gió thổi về bộ, Bào mòn sinh mệnh tự nổ, Hấp thụ ma pháp nuốt Gương phòng hộ (chủ game 20/12 đính chính:
// không tính là phá), tạm dừng môi trường (Vùng hỗn mang là môi trường, không phải tường).
// Chạy từ thư mục repo: node scripts/wall-break-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D0 = await server.ssrLoadModule("/src/lib/duel.ts");
const D = { ...D0, endTurn: (s) => { let n = D0.endTurn(s); for (let i = 0; i < 4 && n.gemEnd && n.gemCap === n.turn; i += 1) n = D0.endTurn(D0.answerGemCap(n, false)); return n; } };

const DECK = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con", "khong-lo-mot-mat", "may-chem"], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] };
function board(mine, theirs, extra = {}) {
  let s = D.createDuel(DECK, "test");
  for (const [side, spots] of [[0, mine], [1, theirs]]) {
    const field = Array(6).fill(null);
    for (const [slot, [id, stats]] of Object.entries(spots)) {
      s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, field: Array(6).fill(null) } : p)) }, side, id, true);
      const mon = s.players[side].field[0];
      field[Number(slot)] = { ...mon, dim: false, ...(Number(slot) >= 3 ? { row: "back" } : {}), ...(stats ?? {}) };
    }
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field } : p)) };
  }
  return { ...s, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, ...extra };
}
const at = (s, side, slot) => s.players[side].field[slot];
const uid = (s, side, slot) => at(s, side, slot).uid;
const set = (s, side, extra) => ({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, ...extra } : p)) });
const withHand = (s, side, hand) => set(s, side, { hand, tolls: hand.map(() => false) });
const settle = (s) => {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  return s;
};

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

const despellBoard = (them) => set(withHand(board({ 0: ["khong-lo-mot-mat"] }, { 0: ["may-chem"] }), 0, [D.DESPELL_CARD]), 1, them);

test("Phá giải phép thuật phá Gương phòng hộ: có cờ, đếm = lượt còn lại; xem lại cùng trạng thái thì không vỡ lần nữa", () => {
  const s = despellBoard({ mirror: 2 });
  const n = D.castSpell(s, 0, "wall:mirror");
  assert.equal(n.players[1].mirror, 0, n.live);
  assert.deepEqual(D.freshWallBreaks(s, n), [{ side: 1, wall: "mirror", card: "guong-phong-ho", count: 2 }]);
  assert.deepEqual(D.freshWallBreaks(n, n), [], "không vỡ hai lần");
});

test("Phá giải phép thuật phá Giải thoát linh hồn / Xiềng xích phá hoại: đúng lá đang án ngữ, lá đó vào mộ", () => {
  const a = despellBoard({ soulWall: true });
  const na = D.castSpell(a, 0, "wall:soul");
  assert.deepEqual(D.freshWallBreaks(a, na), [{ side: 1, wall: "soul", card: "giai-thoat-linh-hon", count: null }]);
  const b = despellBoard({ soulWall: true, soulCard: "xieng-xich-pha-hoai" });
  const nb = D.castSpell(b, 0, "wall:soul");
  assert.deepEqual(D.freshWallBreaks(b, nb), [{ side: 1, wall: "soul", card: "xieng-xich-pha-hoai", count: null }]);
  assert.ok(nb.players[1].spent.includes("xieng-xich-pha-hoai"), "Xiềng xích vào mộ");
  assert.ok(!nb.players[1].spent.includes("giai-thoat-linh-hon"));
  assert.equal(nb.players[1].soulCard, undefined);
});

test("Phá giải phép thuật phá Mượn xác hoàn hồn và Bào mòn sinh mệnh: có cờ", () => {
  const a = set(despellBoard({}), 1, { borrowWall: uid(despellBoard({}), 1, 0) });
  const na = D.castSpell(a, 0, "wall:borrow");
  assert.deepEqual(D.freshWallBreaks(a, na), [{ side: 1, wall: "borrow", card: D.BORROW_CARD, count: null }]);
  const b = despellBoard({ wither: 3 });
  const nb = D.castSpell(b, 0, "wall:wither");
  assert.deepEqual(D.freshWallBreaks(b, nb), [{ side: 1, wall: "wither", card: D.WITHER_CARD, count: 3 }]);
});

test("Phá giải phép thuật tạm dừng Vùng hỗn mang / môi trường, giải trừ đồng minh: không có cờ", () => {
  const s = despellBoard({ chaos: { left: 4 } });
  assert.ok(D.despellPicks(s, 0).includes("env:chaos"));
  const n = D.castSpell(s, 0, "env:chaos");
  assert.equal(n.players[1].envHold?.chaos, 7, n.live);
  assert.deepEqual(D.freshWallBreaks(s, n), []);
  const t = set(despellBoard({}), 0, { field: despellBoard({}).players[0].field.map((m, i) => (i === 0 ? { ...m, stun: 2 } : m)) });
  const n2 = D.castSpell(t, 0, uid(t, 0, 0));
  assert.equal(at(n2, 0, 0).stun, 0, n2.live);
  assert.deepEqual(D.freshWallBreaks(t, n2), []);
});

const catapultBoard = () => {
  const s = board({ 0: ["rua-may-ban-da", { hp: 3, maxHp: 3 }], 1: ["rong-con", { hp: 5, maxHp: 5 }], 3: ["may-chem", { hp: 2, maxHp: 2 }] }, { 0: ["khong-lo-mot-mat", { hp: 10, maxHp: 10 }] });
  return { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0 })) };
};

test("Pháo kích phá Gương phòng hộ: cờ có ở lúc nổ, không có lúc lên hàng chờ", () => {
  const s = set(catapultBoard(), 1, { mirror: 3 });
  const queued = D.useSkill(s, uid(s, 0, 0), null, 0, true, `${uid(s, 0, 3)}|wall`);
  assert.deepEqual(D.freshWallBreaks(s, queued), [], "chưa nổ");
  const done = D.passResponse(queued);
  assert.equal(done.players[1].mirror, 0, done.live);
  assert.deepEqual(D.freshWallBreaks(queued, done), [{ side: 1, wall: "mirror", card: "guong-phong-ho", count: 3 }]);
});

test("Pháo kích phá Giải thoát linh hồn, Mượn xác hoàn hồn, Bào mòn sinh mệnh, Gương của các linh hồn: có cờ đúng lá", () => {
  const cases = [
    ["soul", { soulWall: true, soulCard: "xieng-xich-pha-hoai" }, "xieng-xich-pha-hoai", null],
    ["borrow", null, D.BORROW_CARD, null],
    ["wither", { wither: 2 }, D.WITHER_CARD, 2],
    ["souls", { soulMirror: true }, D.SOUL_MIRROR_CARD, null],
  ];
  for (const [kind, extra, card, count] of cases) {
    let s = catapultBoard();
    s = set(s, 1, extra ?? { borrowWall: uid(s, 1, 0) });
    const queued = D.useSkill(s, uid(s, 0, 0), null, 0, true, `${uid(s, 0, 3)}|${kind}`);
    assert.equal(queued.step, "respond", `${kind}: ${queued.live}`);
    const done = D.passResponse(queued);
    assert.deepEqual(D.freshWallBreaks(queued, done), [{ side: 1, wall: kind, card, count }], `${kind}: ${done.live}`);
  }
});

test("Pháo kích bắn quái / người chơi: không có cờ", () => {
  const s = catapultBoard();
  const queued = D.useSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0, true, uid(s, 0, 1));
  assert.deepEqual(D.freshWallBreaks(queued, D.passResponse(queued)), []);
});

test("Hấp thụ ma pháp nuốt Gương phòng hộ dựng sẵn: KHÔNG tính là phá (chủ game 20/12 đính chính), không có cờ", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 4, def: 2, mdef: 2, hp: 10, maxHp: 10 }] }, { 0: ["may-chem", { hp: 20, maxHp: 20, def: 0 }] });
  s = set(withHand(s, 0, ["hap-thu-ma-phap"]), 1, { mirror: 2 });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 1 })) };
  const up = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(up.hold?.mirror, "up", up.live);
  const gone = D.castSpell(up, up.players[0].hand.indexOf("hap-thu-ma-phap"));
  assert.equal(gone.players[1].mirror, 0, gone.live);
  assert.deepEqual(D.freshWallBreaks(up, gone), []);
});

test("Gương phòng hộ hết hạn: không có cờ", () => {
  let s = set(board({ 0: ["khong-lo-mot-mat"] }, { 0: ["may-chem"] }), 1, { mirror: 1 });
  let prev = s;
  for (let i = 0; i < 6 && s.players[1].mirror > 0; i += 1) {
    prev = s;
    s = settle(D.endTurn({ ...s, players: s.players.map((p) => ({ ...p, orb: 1, flask: 0 })) }));
    assert.deepEqual(D.freshWallBreaks(prev, s), [], s.live);
  }
  assert.equal(s.players[1].mirror, 0, "đã hết hạn");
});

test("Bào mòn sinh mệnh tự nổ: không có cờ", () => {
  let s = set(board({ 0: ["khong-lo-mot-mat"] }, { 0: ["may-chem"] }), 0, { wither: 5 });
  s = set(s, 1, { hand: ["phuc-kich"], tolls: [false], reserve: [] });
  for (let i = 0; i < 8 && s.players[0].wither != null; i += 1) {
    const prev = s;
    s = settle(D.endTurn({ ...s, players: s.players.map((p) => ({ ...p, orb: 0, flask: 0 })), gemCap: null, gemWarn: null }));
    assert.deepEqual(D.freshWallBreaks(prev, s), [], s.live);
  }
  assert.equal(s.players[0].wither, undefined, "đã nổ");
  assert.ok(s.players[0].spent.includes(D.WITHER_CARD));
});

test("Gió thổi tường về bộ (Nổi gió): không có cờ", () => {
  let s = board({ 0: [D.WIND, { hp: 10, maxHp: 10 }] }, { 0: ["may-chem"] });
  s = set({ ...s, players: s.players.map((p) => ({ ...p, orb: 5, flask: 2 })) }, 1, { mirror: 2 });
  const blown = settle(D.useSkill(s, uid(s, 0, 0), null, 0, true, "wall"));
  assert.equal(blown.players[1].mirror, 0, blown.live);
  assert.deepEqual(D.freshWallBreaks(s, blown), []);
});

test("Mục phá của việc trước không lọt sang việc sau (lần phá sau xoá mục cũ)", () => {
  const s = despellBoard({ mirror: 2, wither: 1 });
  const first = D.castSpell(s, 0, "wall:mirror");
  const again = withHand({ ...first, turn: 0, step: "main", pending: null, hold: null }, 0, [D.DESPELL_CARD]);
  const second = D.castSpell(again, 0, "wall:wither");
  assert.deepEqual(D.freshWallBreaks(again, second).map((row) => row.wall), ["wither"]);
  assert.equal(second.wallBreaks.length, 1, "chỉ còn mục của lần phá mới");
});

await server.close();
if (failed) { console.log(`${failed} FAIL`); process.exit(1); }
console.log("wall-break-rules: tất cả đạt");
