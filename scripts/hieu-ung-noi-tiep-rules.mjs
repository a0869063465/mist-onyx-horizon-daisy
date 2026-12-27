// Hàng nhịp hiệu ứng (chủ game 27/12, `src/lib/fx-queue.ts`): chuỗi phản ứng nổ một lần thì màn hình chiếu từng nhịp, việc trước
// xong mới tới việc sau; trận thật không đổi.
// Chạy từ thư mục repo: node scripts/hieu-ung-noi-tiep-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const Q = await server.ssrLoadModule("/src/lib/fx-queue.ts");
const S = await server.ssrLoadModule("/src/lib/spectacle.ts");

const DECK = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con", "khong-lo-mot-mat", "may-chem"], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] };

/** Trận thử: mine/theirs = { ô: [id, chỉ số] }. */
function board(mine, theirs, extra = {}) {
  let s = D.createDuel(DECK, "test");
  for (const [side, spots] of [[0, mine], [1, theirs]]) {
    const field = Array(6).fill(null);
    for (const [slot, [id, stats]] of Object.entries(spots)) {
      s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, field: Array(6).fill(null) } : p)) }, side, id, true);
      field[Number(slot)] = { ...s.players[side].field[0], dim: false, ...(stats ?? {}) };
    }
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field } : p)) };
  }
  return { ...s, turn: 1, round: 1, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, players: s.players.map((p) => ({ ...p, hp: 20, orb: 5, flask: 0, stars: 7 })), ...extra };
}
const uid = (s, side, slot) => s.players[side].field[slot].uid;
const tough = { atk: 2, def: 0, mdef: 0, hp: 30, maxHp: 30 };

/** Địch đánh, mình đáp Tấn công thần tốc (đánh thường): trận còn chờ, phản ứng nổ trước đòn. */
function rushed(foe = tough) {
  let s = board({ 0: ["may-chem", tough], 1: ["may-chem", tough] }, { 0: ["khong-lo-mot-mat", foe] });
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, hand: [D.RUSH_CARD], tolls: [] } : p)) };
  s = D.attackMonster(s, uid(s, 1, 0), uid(s, 0, 0));
  assert.equal(s.step, "respond", s.live);
  s = D.castSpell(s, 0, uid(s, 1, 0), false, D.duoCode([{ uid: uid(s, 0, 1), act: "atk" }]));
  assert.ok(s.hold?.rush && s.pending, "phản ứng chờ trên đòn đang chờ: " + s.live);
  return s;
}

let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log("ok  ", name);
  } catch (error) {
    failed += 1;
    console.log("HỎNG", name, "\n     ", error.message);
  }
}

test("Phản ứng nổ trước, đòn đang chờ nổ sau: hai nhịp riêng, đúng thứ tự", () => {
  const prev = rushed();
  const next = D.passResponse(prev);
  const lane = Q.laneSet({ real: prev, frames: [] }, next);
  assert.equal(lane.real, next, "trận thật là kết quả của luật");
  assert.equal(lane.frames.length, 1, "một nhịp giữa chừng");
  const beat = lane.frames[0];
  assert.ok(beat.players[1].field[0].hp < 30, "nhịp 1: Tấn công thần tốc đã trúng");
  assert.equal(beat.players[0].field[0].hp, 30, "nhịp 1: đòn đang chờ chưa trúng ai");
  assert.ok(beat.pending, "nhịp 1: đòn vẫn đang chờ");
  assert.ok(next.players[0].field[0].hp < 30, "nhịp 2: đòn trúng");
  assert.equal(Q.laneShown(lane), beat);
  assert.equal(Q.laneShown(Q.laneNext(lane)), next, "hết nhịp thì tới trận thật");
});

test("Phản ứng hạ kẻ ra đòn: nhịp 1 kẻ đó đã mất, đòn không trúng ai", () => {
  const prev = rushed({ ...tough, hp: 1, maxHp: 1 });
  const next = D.passResponse(prev);
  assert.equal(next.players[0].field[0].hp, 30);
  assert.equal(next.players[1].field[0], null);
  for (const beat of Q.laneSet({ real: prev, frames: [] }, next).frames) assert.equal(beat.players[1].field[0], null);
});

test("Trận bên kia gửi về (qua JSON) cũng tách nhịp; đang bận thì trận cũ đứng thêm một nhịp", () => {
  const prev = rushed();
  const wire = JSON.parse(JSON.stringify(D.passResponse(prev)));
  assert.equal(Q.laneSet({ real: prev, frames: [] }, wire).frames.length, 1);
  const wait = Q.laneSet({ real: prev, frames: [] }, wire, true);
  assert.equal(wait.frames.length, 2);
  assert.equal(wait.frames[0], prev);
  const echo = JSON.parse(JSON.stringify(prev));
  assert.deepEqual(Q.laneSet({ real: prev, frames: [] }, echo, true), { real: echo, frames: [] }, "máy chủ gửi lại chính trận đó thì không thêm nhịp");
});

test("Không có phản ứng thì không thêm nhịp; trận khác hay lùi lại thì bỏ hết nhịp", () => {
  let s = board({ 0: ["may-chem", tough] }, { 0: ["khong-lo-mot-mat", tough] });
  s = D.attackMonster(s, uid(s, 1, 0), uid(s, 0, 0));
  assert.equal(Q.laneSet({ real: s, frames: [] }, D.passResponse(s)).frames.length, 0);
  const prev = rushed();
  const lane = Q.laneSet({ real: prev, frames: [] }, D.passResponse(prev));
  assert.deepEqual(Q.laneSet(lane, { ...s, mid: "khac" }).frames, []);
  assert.deepEqual(Q.laneSet(lane, null), { real: null, frames: [] });
});

test("Tách nhịp không đụng trận thật", () => {
  const prev = rushed();
  const next = D.passResponse(prev);
  const before = JSON.stringify([prev, next]);
  Q.laneSet({ real: prev, frames: [] }, next);
  assert.equal(JSON.stringify([prev, next]), before);
  assert.equal(JSON.stringify(D.passResponse(prev).players), JSON.stringify(next.players), "chạy lại vẫn ra kết quả cũ");
});

test("Hiệu ứng khai độ dài: hàng nhịp biết khi nào hết", () => {
  const t0 = Date.now();
  S.emitFx({ t: "buff", act: "buff", x: 50, y: 50 });
  assert.ok(S.fxUntil() - t0 >= 2200, "video buff 2,25 s");
  S.emitFx({ t: "ailments", act: "ailment", marks: [] });
  assert.ok(S.fxUntil() - t0 < 2400, "dấu trạng thái không giữ nhịp");
});

await server.close();
console.log(failed ? `${failed} bài hỏng` : "đạt hết");
process.exit(failed ? 1 : 0);
