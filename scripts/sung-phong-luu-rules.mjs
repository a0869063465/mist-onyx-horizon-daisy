// Súng phóng lựu bắn vào người chơi thì chặn được (chủ game báo 26/12): quái hàng trước dính đạn lạc vẫn đỡ được nhánh vào người
// chơi, vì nó không phải mục tiêu. Chạy từ thư mục repo: node scripts/sung-phong-luu-rules.mjs
import assert from "node:assert/strict";
import { board, loadRules } from "./ui-san.mjs";

const { duel: D, glow: G, brain: B } = await loadRules("duel", "glow", "brain");
const tough = { hp: 40, maxHp: 40, def: 0, mdef: 0 };
const FRONT = { 0: ["khong-lo-mot-mat", tough], 1: ["may-chem", tough], 2: ["kazura", tough] };
const BACK = { 3: ["kazura", tough] };
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}
const unit = (s, side, slot) => s.players[side].field[slot];
/** Mọi kết quả rải đạn của 60 mầm, quyền đang ở bên bị bắn; `target` = ô quái bị nhắm, null là nhắm người chơi. */
function rolls(theirs, target = null, extra = {}) {
  const s = board(D, { 0: ["may-nem-bom-hinh-nhen"] }, theirs, extra);
  const staged = D.stageHold(D.declareSkill(s, unit(s, 0, 0).uid, target === null ? null : unit(s, 1, target).uid, 0));
  return Array.from({ length: 60 }, (_, i) => D.confirmStage(staged, i + 1)).map((sure) => ({ sure, hits: D.spreadHits(sure) ?? [] }));
}
const covers = (s) => s.players[1].field.filter((mon) => mon && G.blockWays(s, 1, mon.uid).some((way) => way === null || way === "face:1")).map((mon) => mon.uid);

for (const n of [1, 2, 3])
  test(`${n} quái hàng trước: đạn trúng người chơi thì con nào cũng đỡ được, trong mọi cách rải đạn`, () => {
    const shots = rolls(Object.fromEntries(Object.entries(FRONT).slice(0, n))).filter(({ hits }) => hits.includes("face:1"));
    assert.ok(shots.length > 40);
    const stuck = shots.filter(({ sure }) => covers(sure).length !== n);
    assert.equal(stuck.length, 0, `${stuck.length}/${shots.length} lần có quái không đỡ được, vd: ${stuck[0] && D.assignCover(stuck[0].sure, unit(stuck[0].sure, 1, 0).uid, "face:1").live}`);
  });

test("quái đỡ nhận phần đạn của người chơi cộng đạn lạc của nó, người chơi không mất máu", () => {
  const { sure } = rolls({ 0: FRONT[0] }).find(({ hits }) => hits.length === 2);
  const covered = D.assignCover(sure, unit(sure, 1, 0).uid, "face:1");
  assert.equal(covered.hold?.covers?.length, 1, covered.live);
  let done = covered;
  for (let i = 0; i < 6 && done.step === "respond"; i += 1) done = D.passResponse(done);
  assert.equal(done.players[1].hp, sure.players[1].hp, done.live);
  assert.equal(unit(done, 1, 0).hp, 35, "nhận đủ 5 quả: " + done.live);
});

test("luật cũ giữ nguyên: nhắm vào quái thì quái dính đạn không đỡ hộ người chơi; hàng sau không đỡ cho người chơi", () => {
  for (const { sure, hits } of rolls({ 0: FRONT[0], 1: FRONT[1] }, 0).filter((row) => row.hits.includes("face:1")))
    for (const slot of [0, 1]) if (hits.includes(unit(sure, 1, slot).uid)) assert.match(D.assignCover(sure, unit(sure, 1, slot).uid, "face:1").live, /đang bị nhắm/);
  for (const { sure } of rolls(BACK).filter((row) => row.hits.length > 1)) assert.deepEqual(covers(sure), []);
});

test("máy cũng biết đỡ bằng quái dính đạn lạc khi sắp thua", () => {
  const { sure } = rolls({ 0: FRONT[0] }, null, { mode: "ai" }).find(({ hits }) => hits.length === 2);
  const low = { ...sure, players: sure.players.map((p, i) => ({ ...p, hand: [], tolls: [], hp: i === 1 ? 1 : p.hp })) };
  assert.deepEqual(B.brainChoose(low), ["cover", unit(low, 1, 0).uid, "face:1"]);
});

process.exit(failed ? 1 : 0);
