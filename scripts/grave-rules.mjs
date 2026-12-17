// Luật Mộ voi ma mút (chủ game 05/12): Nguyền rủa lên chính nó khi triệu hồi, ám kẻ giao chiến, cộng dồn, chặn hồi máu.
// Chạy từ thư mục repo: node scripts/grave-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D0 = await server.ssrLoadModule("/src/lib/duel.ts");
// Giải phóng ma lực lúc bấm chuyển lượt (chủ game 10/12) không phải đề tài của bài này: tự trả lời Không rồi chuyển lượt.
const D = { ...D0, endTurn: (s) => { let n = D0.endTurn(s); for (let i = 0; i < 4 && n.gemEnd && n.gemCap === n.turn; i += 1) n = D0.endTurn(D0.answerGemCap(n, false)); return n; } };

const DECK = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con", "khong-lo-mot-mat", "may-chem"], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] };
const GRAVE = "mo-voi-ma-mut";
const DUMMY = "khong-lo-mot-mat";

function board(mine, theirs, orb = 3) {
  let s = D.createDuel(DECK, "test");
  for (const [side, spots] of [[0, mine], [1, theirs]]) {
    const field = Array(6).fill(null);
    for (const [slot, [id, stats]] of Object.entries(spots)) {
      s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, field: Array(6).fill(null) } : p)) }, side, id, true);
      const mon = s.players[side].field[0];
      field[Number(slot)] = { ...mon, dim: false, ...(stats ?? {}) };
    }
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field, orb } : p)) };
  }
  return { ...s, turn: 0, round: 0, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null };
}
const find = (s, uid) => s.players.flatMap((p) => p.field).find((m) => m?.uid === uid) ?? null;
const grave = (stats) => [GRAVE, { atk: 3, def: 1, mdef: 1, hp: 4, maxHp: 4, ...stats }];
const foeMon = (stats) => [DUMMY, { atk: 1, def: 0, mdef: 0, hp: 20, maxHp: 20, ...stats }];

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

test("Triệu hồi Mộ voi: tự dính 1 lớp Nguyền rủa 4 lượt", () => {
  let s = board({}, { 0: foeMon() });
  s = D.testGrant(s, 0, GRAVE, false);
  const idx = s.players[0].reserve.findIndex((c) => (c.id ?? c.cardId) === GRAVE);
  assert.ok(idx >= 0, "có Mộ voi trên tay");
  const next = D.summon({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, orb: 5, stars: 5 } : p)) }, idx, 0);
  const mon = next.players[0].field.find((m) => m?.cardId === GRAVE);
  assert.ok(mon, next.live);
  assert.deepEqual(mon.erode?.layers, [4]);
});

test("Đánh tay vào quái địch: kẻ địch dính 1 lớp", () => {
  const s = board({ 0: grave() }, { 0: foeMon() });
  const a = s.players[0].field[0].uid;
  const b = s.players[1].field[0].uid;
  const next = D.passResponse(D.attackMonster(s, a, b));
  assert.deepEqual(find(next, b).erode?.layers, [4], next.live);
});

test("Bị địch đánh tay: kẻ đánh dính, kể cả Mộ voi chết", () => {
  let s = board({ 0: foeMon({ atk: 9 }) }, { 0: grave({ hp: 1, maxHp: 1, def: 0 }) });
  const a = s.players[0].field[0].uid;
  const b = s.players[1].field[0].uid;
  const next = D.passResponse(D.attackMonster(s, a, b));
  assert.equal(find(next, b), null, "Mộ voi chết");
  assert.deepEqual(find(next, a).erode?.layers, [4], next.live);
});

test("Cộng dồn: 2 lớp thì mỗi lượt chung 2 sát thương chuẩn, lớp hết riêng", () => {
  const s = board({ 0: foeMon({ erode: { from: 1, left: 4, layers: [4, 1] } }) }, { 0: grave() });
  const uid = s.players[0].field[0].uid;
  let next = D.endTurn(s);
  next = D.endTurn({ ...next, step: "main", pending: null, hold: null });
  const mon = find(next, uid);
  const lost = 20 - mon.hp;
  assert.ok(lost === 2 || lost === 3, `mất ${lost}`);
  assert.deepEqual(mon.erode.layers, lost === 2 ? [3] : [2]);
});

test("Bị nguyền thì không hồi máu; tăng máu tối đa vẫn tăng máu (Suối nguồn sinh mệnh)", () => {
  const run = (erode) => {
    let s = board({ 0: foeMon({ hp: 10, ...(erode ? { erode: { from: 1, left: 4, layers: [4] } } : {}) }) }, { 0: foeMon() });
    s = D.testGrant(s, 0, "suoi-nguon-sinh-menh", false);
    const uid = s.players[0].field[0].uid;
    const idx = s.players[0].hand.findIndex((c) => (c.id ?? c.cardId ?? c) === "suoi-nguon-sinh-menh");
    let next = D.castSpell(s, idx, uid);
    if (next.step === "respond") next = D.passResponse(next);
    return find(next, uid);
  };
  const free = run(false);
  const cursed = run(true);
  assert.equal(free.hp - 10, 3, `không nguyền: ${free.hp}/${free.maxHp}`);
  assert.equal(cursed.hp, 12, `bị nguyền: ${cursed.hp}/${cursed.maxHp}`);
});

test("Skill địch (Cầu sấm) nhắm vào Mộ voi: kẻ dùng KHÔNG bị nguyền (chỉ giáp lá cà)", () => {
  const s = board({ 0: ["phu-thuy-ti-hon", { hp: 5, maxHp: 5 }] }, { 0: grave({ hp: 20, maxHp: 20 }) });
  const a = s.players[0].field[0].uid;
  const b = s.players[1].field[0].uid;
  let next = D.useSkill(s, a, b, 0);
  for (let i = 0; i < 3 && next.pending; i += 1) next = D.passResponse(next);
  assert.ok(find(next, b).hp < 20, next.live);
  assert.equal(find(next, a).erode ?? null, null, next.live);
});

test("Mộ voi bị Giải giới: lời nguyền trên nó tạm dừng, không mất", () => {
  const s = board({ 0: grave({ disarm: { keep: {}, cut: 0 }, erode: { from: 0, left: 4, layers: [4] } }) }, { 0: foeMon() });
  const uid = s.players[0].field[0].uid;
  let next = D.endTurn(s);
  next = D.endTurn({ ...next, step: "main", pending: null, hold: null });
  const mon = find(next, uid);
  assert.equal(mon.hp, 4, "không mất máu");
  assert.deepEqual(mon.erode?.layers, [4], "không đếm lượt, không mất");
});

console.log(failed ? `${failed} FAIL` : "OK");
await server.close();
process.exit(failed ? 1 : 0);
