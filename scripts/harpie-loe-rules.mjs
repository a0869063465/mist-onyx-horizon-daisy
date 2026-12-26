// Càng xinh đẹp loé đúng một lần, ngay lúc chọn Harpie (chủ game báo 26/12: Giáp và Vuốt của Harpie loé thừa lúc chuỗi nổ, đòn trễ
// 1,8 giây vì trang trận chờ hết loé). Chạy từ thư mục repo: node scripts/harpie-loe-rules.mjs
import assert from "node:assert/strict";
import { board, loadRules } from "./ui-san.mjs";

const { duel: D } = await loadRules("duel");
const T = { hp: 20, maxHp: 20, def: 0, mdef: 0 };
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}
/** Bàn với 1 quái mỗi bên; `cards` = lá trên tay từng bên; `night` = bên có thêm Nữ Phù Thuỷ Bóng Đêm. */
function stand(mine, theirs, cards, night = null) {
  const witch = { 1: [D.NIGHT_WITCH, T] };
  const s = board(D, { 0: [mine, T], ...(night === 0 ? witch : {}) }, { 0: [theirs, { ...T, atk: 3 }], ...(night === 1 ? witch : {}) });
  return { ...s, players: s.players.map((p, i) => ({ ...p, hand: cards[i], tolls: cards[i].map(() => false) })) };
}
const unit = (s, side) => s.players[side].field[0];
const flashes = (s) => s.dodge?.id ?? 0;
/** Bấm OK tới khi chuỗi nổ xong. */
function land(s) {
  for (let n = 0; n < 6 && s.step === "respond"; n += 1) s = D.passResponse(s);
  return s;
}

for (const [name, card, foe] of [["Giáp và Vuốt của Harpie", D.WILE_CARDS.armor, "may-chem"], ["Roi điện của Harpie", D.WILE_CARDS.lash, "rong-con"]])
  for (const girl of ["my-dieu-nhan", "harpie-chi-thu"])
    test(`${name} (${girl}): loé lúc chọn, chuỗi nổ không loé lại`, () => {
      const s = stand(foe, girl, [[], [card]]);
      const hit = card === D.WILE_CARDS.armor ? D.attackMonster(s, unit(s, 0).uid, unit(s, 1).uid) : D.declareSkill(s, unit(s, 0).uid, unit(s, 1).uid, 0);
      const cast = D.castSpell(hit, 0, null);
      assert.ok(cast.hold?.wile, cast.live);
      assert.equal(flashes(cast), flashes(hit) + 1, "Càng xinh đẹp loé lúc chọn");
      assert.deepEqual(cast.dodge.uids, [unit(cast, 1).uid]);
      const done = land(cast);
      assert.equal(done.step, "main", done.live);
      assert.ok(unit(done, 0).hp < 20, "đòn trả trúng: " + done.live);
      assert.equal(flashes(done), flashes(cast), "chuỗi nổ mà không nội tại nào kích hoạt thì không loé");
    });

test("Phép khác chọn Harpie Lady: loé ngay lúc dùng, việc kế tiếp không loé lại", () => {
  const s = stand("my-dieu-nhan", "may-chem", [["suoi-nguon-sinh-menh"], []]);
  const cast = D.castSpell(s, 0, unit(s, 0).uid);
  assert.equal(unit(cast, 0).atk, unit(s, 0).atk + 1, "Càng xinh đẹp +1 công: " + cast.live);
  assert.deepEqual(cast.dodge?.uids, [unit(cast, 0).uid], "loé trong chính việc đó");
  const next = D.endTurn({ ...cast, turn: 0 });
  assert.notEqual(next, cast);
  assert.equal(flashes(next), flashes(cast), "việc kế tiếp không loé");
});

test("Ấn chú hắc thuật (Nữ Phù Thuỷ Bóng Đêm) đếm mỗi lần Càng xinh đẹp loé đúng 1 lần", () => {
  const tally = (s, side) => s.players[side].field.find((mon) => mon?.cardId === D.NIGHT_WITCH)?.tally ?? 0;
  const foe = stand("may-chem", "my-dieu-nhan", [[], [D.WILE_CARDS.armor]], 1);
  const cast = D.castSpell(D.attackMonster(foe, unit(foe, 0).uid, unit(foe, 1).uid), 0, null);
  assert.equal(tally(cast, 1), 1, cast.live);
  assert.equal(tally(land(cast), 1), 1, "chuỗi nổ không đếm thêm");
  const own = stand("my-dieu-nhan", "may-chem", [["suoi-nguon-sinh-menh"], []], 0);
  const spring = D.castSpell(own, 0, unit(own, 0).uid);
  assert.equal(tally(spring, 0), 1, spring.live);
  assert.equal(tally(D.endTurn(spring), 0), 1, "việc kế tiếp không đếm thêm");
});

process.exit(failed ? 1 : 0);
