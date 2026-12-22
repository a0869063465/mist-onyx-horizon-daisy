// Ô thành dùng chung, phần chủ game chốt 21/12: Từ trường chiếm ô từ đầu trận (kể cả lúc ẩn), Vùng hỗn mang của Gaia chiếm ô;
// hết ô thì Hiến tế của Gaia và Nghi thức của Phù Thuỷ Áo Đen không dùng được; Gương phòng hộ, Giải thoát linh hồn,
// Xiềng xích phá hoại vẫn nổ rồi vào mộ. Môi trường bị tạm dừng vẫn chiếm ô.
// Chủ game chốt 22/12: mỗi bên 1 Vùng hỗn mang của Gaia (Gaia thứ hai không Hiến tế được); lá tường thành hết ô thì không dùng
// được, trừ Gương phòng hộ đang đứng sẵn (làm mới) hoặc đang bị đánh (chặn đòn rồi vào mộ); Gaia bị Tẩy não thì Vùng hỗn mang vẫn
// ở ô thành cũ, vẫn chạy và vẫn buff cho nó.
// Chạy từ thư mục repo: node scripts/o-thanh-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");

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
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field, reserve: [] } : p)) };
  }
  return { ...s, mode: "ai", turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, ...extra };
}
const at = (s, side, slot) => s.players[side].field[slot];
const uid = (s, side, slot) => at(s, side, slot).uid;
const withOrb = (s, orb) => ({ ...s, players: s.players.map((p) => ({ ...p, orb, flask: 0 })) });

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

const GAIA = "ky-si-bong-toi";
const MAGE = "nha-ao-thuat-bong-toi";
const ONE = "khong-lo-mot-mat";
const MIRROR = "guong-phong-ho";
/** Đủ 6 ô thành (12 dấu ấn) / còn đúng 1 ô (10 dấu ấn) cho bên `side`. */
const put = (s, side, extra) => ({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, ...extra } : p)) });
const full = (s, side = 0) => put(s, side, { sigils: 12 });
const one = (s, side = 0) => put(s, side, { sigils: 10 });
const resolve = (s) => {
  let next = s;
  for (let i = 0; i < 8 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
};
/** Đưa 1 lá phép lên tay (`testGrant` chỉ chạy ở mode "test"). */
const give = (s, side, id) => ({ ...D.testGrant({ ...s, mode: "test" }, side, id, false), mode: s.mode });
const free = (s, side) => D.wallSlotsFree(s, side);
const fallen = (s, side, id) => (s.players[side].spent ?? []).filter((x) => x === id).length;

test("Từ trường chiếm sẵn 1 ô ngay từ đầu trận khi còn ẩn, và khi bị tạm dừng", () => {
  const duel = D.createDuel({ monsters: [D.MAG_ALPHA, D.MAG_BETA, D.MAG_GRAMMA, ONE, ONE], spells: [] }, "test");
  const p = duel.players[0];
  assert.ok(p.magnet && !D.magnetShown(p), "đang ẩn");
  assert.equal(free(duel, 0), D.WALL_SLOTS - 1);
  const shown = put(duel, 0, { spent: [D.MAG_BETA] });
  assert.equal(free(shown, 0), D.WALL_SLOTS - 1, "hiện ra không chiếm thêm");
  assert.equal(free(put(shown, 0, { envHold: { magnet: 7 } }), 0), D.WALL_SLOTS - 1);
});

test("Gaia: còn 1 ô thì Hiến tế được, Vùng hỗn mang của Gaia chiếm ô đó, hết lượt băng qua thì trả ô", () => {
  const s = one(board({ 0: [GAIA] }, { 0: [ONE] }));
  assert.equal(D.vowBar(s, 0), null);
  const v = D.offerVow(s, uid(s, 0, 0));
  assert.equal(at(v, 0, 0).path, 5, v.live);
  assert.equal(D.wallSlotsFree(v, 0), 0);
  const field = v.players[0].field.map((mon) => (mon ? { ...mon, path: undefined } : mon));
  assert.equal(free(put(v, 0, { field }), 0), 1);
});

test("Gaia: hết ô thì Hiến tế không dùng được, không đổi gì; máy không có nước này", () => {
  const s = full(board({ 0: [GAIA] }, { 0: [ONE] }));
  assert.equal(D.vowBar(s, 0), "Không còn ô thành trống.");
  const v = D.offerVow(s, uid(s, 0, 0));
  assert.ok(!at(v, 0, 0).path);
  assert.equal(at(v, 0, 0).atk, at(s, 0, 0).atk);
  const ai = { ...board({ 0: [ONE] }, { 0: [GAIA] }), turn: 1, round: 1 };
  const has = (state) => B.mainMoves(state).some((move) => move.act[0] === "gaia");
  assert.equal(has(ai), true, "còn ô thì máy có nước Hiến tế");
  assert.equal(has(full(ai, 1)), false);
});

test("Nghi thức: hết ô thì không sẵn sàng (nút ẩn), gọi thẳng cũng không chạy; còn 1 ô thì được; máy theo luật này", () => {
  const s = board({ 0: [MAGE], 1: [ONE], 2: [ONE] }, { 0: [ONE] });
  const id = uid(s, 0, 0);
  const picks = [`f:${uid(s, 0, 1)}`, `f:${uid(s, 0, 2)}`];
  assert.equal(D.chaosRiteReady(full(s), id), false);
  const no = D.chaosRite(full(s), id, picks);
  assert.equal(no.players[0].chaos, undefined);
  assert.ok(at(no, 0, 0) && at(no, 0, 1) && at(no, 0, 2), "không mất quái");
  assert.equal(D.chaosRiteReady(one(s), id), true);
  const yes = D.chaosRite(one(s), id, picks);
  assert.equal(yes.players[0].chaos?.left, 6, yes.live);
  assert.equal(D.wallSlotsFree(yes, 0), 0);
  const ai = { ...board({ 0: [ONE] }, { 0: [MAGE], 1: [ONE], 2: [ONE] }), turn: 1, round: 1 };
  const has = (state) => B.mainMoves(state).some((move) => move.act[0] === "rite");
  assert.equal(has(ai), true);
  assert.equal(has(full(ai, 1)), false);
});

test("Gương phòng hộ lúc bị đánh, hết ô: vẫn chặn đòn và cướp nửa chỉ số, rồi nằm trong mộ, không đứng ô thành", () => {
  let s = board({ 0: [ONE, { atk: 4, def: 2, mdef: 2, hp: 10, maxHp: 10 }] }, { 0: ["may-chem", { hp: 20, maxHp: 20 }] });
  s = full(withOrb(give(s, 1, MIRROR), 5), 1);
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  const cast = D.castSpell(swung, swung.players[1].hand.indexOf(MIRROR));
  assert.equal(cast.hold?.mirror, "up", cast.live);
  assert.equal(cast.players[1].mirror, 0);
  const done = resolve(cast);
  assert.equal(at(done, 1, 0).hp, 20);
  assert.equal(at(done, 0, 0).atk, 2);
  assert.equal(done.players[1].mirror, 0);
  assert.equal(fallen(done, 1, MIRROR), 1);
});

test("Gương phòng hộ ở lượt chính, hết ô: không dùng được (lá và mana còn nguyên, máy không chọn); gương đang đứng sẵn thì làm mới 3 lượt", () => {
  const s = withOrb(give(board({ 0: [ONE] }, { 0: [ONE] }), 0, MIRROR), 5);
  const cast = (state) => resolve(D.castSpell(state, state.players[0].hand.indexOf(MIRROR)));
  assert.equal(D.mirrorBar(full(s), 0), "Không còn ô thành trống.");
  const no = cast(full(s));
  assert.equal(no.players[0].mirror, 0);
  assert.equal(fallen(no, 0, MIRROR), 0);
  assert.ok(no.players[0].hand.includes(MIRROR));
  assert.equal(no.players[0].orb, s.players[0].orb);
  assert.equal(D.mirrorBar(one(s), 0), null);
  assert.equal(cast(one(s)).players[0].mirror, 3);
  // Đang đứng sẵn, ô đã đầy (10 ấn + Gương): vẫn dùng, làm mới, không tốn ô mới.
  const again = put(one(s), 0, { mirror: 1 });
  assert.equal(free(again, 0), 0);
  assert.equal(D.mirrorBar(again, 0), null);
  assert.equal(cast(again).players[0].mirror, 3);
  const ai = { ...withOrb(give(board({ 0: [ONE] }, { 0: [ONE] }), 1, MIRROR), 5), turn: 1, round: 1 };
  const has = (state) => B.mainMoves(state).some((move) => move.act[0] === "spell" && state.players[1].hand[move.act[1]] === MIRROR);
  assert.equal(has(ai), true, "còn ô thì máy có nước dựng Gương");
  assert.equal(has(full(ai, 1)), false);
});

test("Gương phòng hộ trong chuỗi không phải đòn đánh thường (skill): hết ô thì không dùng được", () => {
  const s = full(withOrb(give(board({ 0: [ONE] }, { 0: [ONE] }), 1, MIRROR), 5), 1);
  const wait = { ...s, step: "respond", pending: { kind: "beam", caster: uid(s, 0, 0), target: uid(s, 1, 0), index: 0 }, hold: { priority: 1, passed: [false, false], blocker: null, blockerSkill: false, armed: null } };
  assert.equal(D.mirrorBar(wait, 1), "Không còn ô thành trống.");
  assert.equal(D.mirrorBar({ ...wait, pending: { kind: "melee", attacker: uid(s, 0, 0), defender: uid(s, 1, 0) } }, 1), null);
});

test("Bào mòn sinh mệnh, Gương của các linh hồn: hết ô thì không dùng được; đã đứng sẵn thì không dùng thêm được (mỗi bên 1 lá)", () => {
  const s = withOrb(board({ 0: [ONE] }, { 0: [ONE] }), 5);
  for (const [id, ready, stand] of [[D.WITHER_CARD, D.witherReady, { wither: 2 }], [D.SOUL_MIRROR_CARD, D.soulMirrorReady, { soulMirror: true }]]) {
    const t = give(give(s, 0, id), 0, "vong-xoay-bao-ho");
    assert.equal(ready(one(t), 0), true, id);
    assert.equal(ready(full(t), 0), false, id);
    assert.equal(ready(put(t, 0, stand), 0), false, id);
    const at = t.players[0].hand.indexOf(id);
    const pick = id === D.WITHER_CARD ? D.witherPicks(t, 0, at)[0] : null;
    const no = resolve(D.castSpell(full(t), at, pick));
    assert.ok(no.players[0].hand.includes(id), id);
    assert.equal(no.players[0].wither, undefined);
    assert.ok(!no.players[0].soulMirror);
  }
});

test("Hai Gaia cùng phe: chỉ 1 Vùng hỗn mang của Gaia (1 ô), Gaia thứ hai không Hiến tế được; xong lượt băng qua thì được; phe kia không bị ảnh hưởng", () => {
  const s = board({ 0: [GAIA], 1: [GAIA] }, { 0: [GAIA] });
  const before = free(s, 0);
  const v = D.offerVow(s, uid(s, 0, 0));
  assert.equal(at(v, 0, 0).path, 5, v.live);
  assert.equal(free(v, 0), before - 1);
  assert.equal(D.vowBar(v, 0), "Vùng hỗn mang của Gaia đã có trên sân.");
  const w = D.offerVow({ ...v, turn: 0, step: "main" }, uid(v, 0, 1));
  assert.ok(!at(w, 0, 1).path);
  assert.equal(at(w, 0, 1).atk, at(s, 0, 1).atk);
  assert.equal(free(w, 0), before - 1);
  assert.equal(D.vowBar(v, 1), null);
  const done = put(v, 0, { field: v.players[0].field.map((mon, slot) => (slot === 0 ? { ...mon, path: undefined } : mon)) });
  assert.equal(D.vowBar(done, 0), null);
});

/** Gaia của bên 1 đang băng qua hỗn mang, bên 0 (đầy ô thành) Tẩy não nó. */
function stolen() {
  const s = { ...board({ 0: [ONE] }, { 0: [GAIA], 1: [GAIA] }), turn: 1, round: 1 };
  const v = D.offerVow(s, uid(s, 1, 0));
  const id = uid(v, 1, 0);
  const t = withOrb(give(full({ ...v, turn: 0, round: 0, step: "main", skipped: [false, false] }), 0, D.MIND_CARD), 9);
  return { id, before: t, after: resolve(D.castSpell(t, t.players[0].hand.indexOf(D.MIND_CARD), id)) };
}

test("Gaia bị Tẩy não sang phe đã đầy ô: không đẩy ô, Vùng hỗn mang vẫn tính cho chủ cũ", () => {
  const { id, before, after } = stolen();
  assert.ok(after.players[0].field.some((mon) => mon?.uid === id && mon.path === 5), after.live);
  assert.equal(after.players[0].sigils, 12);
  assert.equal(free(after, 0), 0);
  assert.equal(free(after, 1), free(before, 1), "ô của chủ cũ vẫn bị chiếm");
  assert.equal(D.vowGaias(after, 1).length, 1);
  assert.equal(D.vowGaias(after, 0).length, 0);
  assert.equal(D.vowBar(after, 1), "Vùng hỗn mang của Gaia đã có trên sân.", "Gaia còn lại của chủ cũ vẫn không Hiến tế được");
  assert.equal(D.vowBar(put(after, 0, { sigils: 0 }), 0), null, "phe đang điều khiển không có Vùng hỗn mang nào");
});

test("Gaia đang bị Tẩy não: chủ cũ vẫn hiến tế qua Vùng hỗn mang, buff vào Gaia ở sân bên kia; phe điều khiển không hiến được; hết lượt nó về, vẫn đếm", () => {
  const { id, after } = stolen();
  const hands = after.players.map((p) => ({ ...p, reserve: [{ id: ONE, hp: 3, maxHp: 3 }], order: undefined }));
  const s = { ...after, players: hands, turn: 0, step: "main" };
  assert.equal(D.vowFeedReady(s, 0), false, "phe điều khiển");
  const own = { ...s, turn: 1 };
  assert.equal(D.vowFeedReady(own, 1), true, "chủ cũ");
  const was = own.players[0].field.find((mon) => mon?.uid === id);
  const fed = D.vowFeed(own, 0);
  const now = fed.players[0].field.find((mon) => mon?.uid === id);
  assert.deepEqual([now.def, now.mdef, now.fed], [was.def + 1, was.mdef + 1, (was.fed ?? 0) + 1], fed.live);
  assert.equal(fallen(fed, 1, ONE), fallen(own, 1, ONE) + 1);
  assert.equal(fed.players[1].field.filter((mon) => mon?.cardId === ONE).length, 0);
  let next = fed;
  for (let i = 0; i < 3 && !next.players[1].field.some((mon) => mon?.uid === id); i += 1) next = D.endTurn(next);
  const home = next.players[1].field.find((mon) => mon?.uid === id);
  assert.ok(home, next.live);
  assert.equal(home.path, 4);
  assert.equal(home.fed, 1);
  assert.equal(D.vowGaias(next, 1).length, 1);
  assert.equal(next.players[0].sigils, 12);
});

test("Gaia đang bị Tẩy não mà phe điều khiển dùng Hiến tế: Vùng hỗn mang tính ô cho phe đã dùng, kể cả sau khi Gaia về chủ", () => {
  const s = board({ 0: [ONE], 1: [GAIA] }, {});
  const lent = put(s, 0, { field: s.players[0].field.map((mon, slot) => (slot === 1 ? { ...mon, mind: { from: 1, slot: 1 } } : mon)) });
  const v = D.offerVow(lent, uid(lent, 0, 1));
  assert.equal(at(v, 0, 1).path, 5, v.live);
  assert.equal(D.vowGaias(v, 0).length, 1);
  assert.equal(D.vowGaias(v, 1).length, 0);
  const id = uid(lent, 0, 1);
  let next = v;
  for (let i = 0; i < 3 && !next.players[1].field.some((mon) => mon?.uid === id); i += 1) next = D.endTurn(next);
  assert.equal(next.players[1].field.find((mon) => mon?.uid === id)?.path, 4, next.live);
  assert.equal(D.vowGaias(next, 0).length, 1);
  assert.equal(D.vowGaias(next, 1).length, 0);
});

for (const id of [D.RELEASE_CARD, D.RELEASE_TWIN])
  test(`${id}: hết ô vẫn nổ rồi vào mộ, còn ô thì án ngữ`, () => {
    let s = withOrb(give(board({ 0: ["may-chem"] }, { 0: ["may-chem"], 1: [ONE] }), 0, id), 5);
    s = put(s, 1, { spent: [ONE] });
    const cast = (state) => resolve(D.castSpell(state, state.players[0].hand.indexOf(id), null));
    const gone = cast(full(s));
    assert.equal(at(gone, 1, 1), null, "lá cùng tên bị huỷ: " + gone.live);
    assert.ok(!gone.players[1].spent.includes(ONE));
    assert.equal(gone.players[0].soulWall, undefined);
    assert.equal(fallen(gone, 0, id), 1);
    const stands = cast(one(s));
    assert.equal(stands.players[0].soulWall, true);
    assert.equal(fallen(stands, 0, id), 0);
  });

await server.close();
console.log(failed ? `${failed} FAIL` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
