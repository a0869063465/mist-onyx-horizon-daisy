// Ô thành dùng chung, phần chủ game chốt 21/12: Từ trường chiếm ô từ đầu trận (kể cả lúc ẩn), Vùng hỗn mang của Gaia chiếm ô;
// hết ô thì Hiến tế của Gaia và Nghi thức của Phù Thuỷ Áo Đen không dùng được; Gương phòng hộ, Giải thoát linh hồn,
// Xiềng xích phá hoại vẫn nổ rồi vào mộ. Môi trường bị tạm dừng vẫn chiếm ô.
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
const fallen = (s, side, id) => (s.players[side].spent ?? []).filter((x) => x === id).length;

test("Từ trường chiếm sẵn 1 ô ngay từ đầu trận khi còn ẩn, và khi bị tạm dừng", () => {
  const p = D.createDuel({ monsters: [D.MAG_ALPHA, D.MAG_BETA, D.MAG_GRAMMA, ONE, ONE], spells: [] }, "test").players[0];
  assert.ok(p.magnet && !D.magnetShown(p), "đang ẩn");
  assert.equal(D.wallSlotsFree(p), D.WALL_SLOTS - 1);
  const shown = { ...p, spent: [D.MAG_BETA] };
  assert.equal(D.wallSlotsFree(shown), D.WALL_SLOTS - 1, "hiện ra không chiếm thêm");
  assert.equal(D.wallSlotsFree({ ...shown, envHold: { magnet: 7 } }), D.WALL_SLOTS - 1);
});

test("Gaia: còn 1 ô thì Hiến tế được, Vùng hỗn mang của Gaia chiếm ô đó, hết lượt băng qua thì trả ô", () => {
  const s = one(board({ 0: [GAIA] }, { 0: [ONE] }));
  assert.equal(D.vowBar(s, 0), null);
  const v = D.offerVow(s, uid(s, 0, 0));
  assert.equal(at(v, 0, 0).path, 5, v.live);
  assert.equal(D.wallSlotsFree(v.players[0]), 0);
  const field = v.players[0].field.map((mon) => (mon ? { ...mon, path: undefined } : mon));
  assert.equal(D.wallSlotsFree({ ...v.players[0], field }), 1);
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
  assert.equal(D.wallSlotsFree(yes.players[0]), 0);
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

test("Gương phòng hộ ở lượt chính, hết ô: nổ rồi vào mộ; gương đang đứng sẵn thì vẫn làm mới 3 lượt dù ô đã đầy", () => {
  const s = withOrb(give(board({ 0: [ONE] }, { 0: [ONE] }), 0, MIRROR), 5);
  const cast = (state) => resolve(D.castSpell(state, state.players[0].hand.indexOf(MIRROR)));
  const gone = cast(full(s));
  assert.equal(gone.players[0].mirror, 0, gone.live);
  assert.equal(fallen(gone, 0, MIRROR), 1);
  assert.ok(!gone.players[0].hand.includes(MIRROR));
  assert.equal(cast(one(s)).players[0].mirror, 3);
  assert.equal(cast(put(one(s), 0, { mirror: 1 })).players[0].mirror, 3);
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
