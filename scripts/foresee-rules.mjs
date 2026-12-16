// Con mắt tương lai làm lại (chủ game 16/12): xem trước hàng chờ trên BẢN SAO (`foreRun`, src/lib/preview.ts).
// Trận thật không đổi; ít biến (≤5 kết quả) cứ chạy và bốc mới mỗi lần; quá nhiều biến (≥6) hoặc sắp lộ thông tin ẩn
// (quái úp, lá rời bộ bài, lá trên tay đối thủ) thì dừng ngay trước bước đó.
// Chạy từ thư mục repo: node scripts/foresee-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const P = await server.ssrLoadModule("/src/lib/preview.ts");

const DECK = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con", "khong-lo-mot-mat", "may-chem"], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] };

/** Trận thử: mine/theirs = { ô: [id, chỉ số] }. */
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
  return { ...s, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, players: s.players.map((p) => ({ ...p, orb: 5, stars: 7 })), ...extra };
}
const uid = (s, side, slot) => s.players[side].field[slot].uid;

const meleeQueue = () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 10, maxHp: 10 }] }, { 0: ["khong-lo-mot-mat", { atk: 2, def: 0, hp: 9, maxHp: 9 }] });
  return D.stageHold(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
};
const witchQueue = () => {
  const s = board({ 0: ["phu-thuy-thoi-gian"] }, { 0: ["khong-lo-mot-mat", { def: 0, hp: 20, maxHp: 20 }] });
  return D.stageHold(D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 1));
};
const bombQueue = () => {
  const tough = { hp: 30, maxHp: 30, def: 0, mdef: 0 };
  const s = board({ 0: ["may-nem-bom-hinh-nhen"] }, { 0: ["khong-lo-mot-mat", tough], 1: ["khong-lo-mot-mat", tough] });
  return D.stageHold(D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0));
};
const lurkQueue = () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 10 }] }, { 0: ["khong-lo-mot-mat", { atk: 2, def: 0, hp: 9, lurk: { left: 3 } }] });
  return D.stageHold(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
};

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

test("Trận thật không đổi sau khi xem trước (đòn thường, vòng quay, quái úp, nhiều biến)", () => {
  for (const make of [meleeQueue, witchQueue, lurkQueue, bombQueue]) {
    const real = make();
    const before = JSON.stringify(real);
    for (let i = 0; i < 5; i += 1) P.foreRun(real, "act", 0);
    assert.equal(JSON.stringify(real), before);
    assert.equal(real.hold?.stage, true, "hành động thật vẫn chờ xác nhận");
  }
});

test("Đòn thường không ngẫu nhiên: chạy hết hàng chờ, không có biến, thông báo y như chạy thật", () => {
  const real = meleeQueue();
  const run = P.foreRun(real, "act", 0);
  assert.equal(run.stop, null);
  assert.deepEqual(run.rolls, []);
  assert.ok(run.steps.length >= 1);
  const truth = P.settle(D.confirmStage(real, 7));
  assert.deepEqual(run.lines, truth.log.slice(real.log.length));
  assert.equal(run.final.players[1].field[0]?.hp ?? 0, truth.players[1].field[0]?.hp ?? 0);
  assert.ok(run.lines.some((line) => /giáp lá cà/.test(line)), "có dòng thông báo");
});

test("Ít biến (Phù thuỷ thời gian, 2 kết quả): cứ chạy, ghi tên chỗ ngẫu nhiên, mỗi lần xem bốc mới", () => {
  const real = witchQueue();
  const seen = new Set();
  for (let i = 0; i < 40; i += 1) {
    const run = P.foreRun(real, "act", 0);
    assert.equal(run.stop, null, run.lines.join(" / "));
    assert.equal(run.rolls.length, 1);
    assert.equal(run.rolls[0].name, "Lão hoá");
    assert.equal(run.rolls[0].outcomes, 2);
    assert.equal(run.rolls[0].at, uid(real, 0, 0));
    seen.add(run.lines.at(-1));
  }
  assert.equal(seen.size, 2, "có lúc trượt, có lúc trúng");
});

test("Quá nhiều biến (Máy ném bom hình nhện): dừng ngay trước bước đó, không bước nào chạy", () => {
  const real = bombQueue();
  const run = P.foreRun(real, "act", 0);
  assert.equal(run.stop, "many");
  assert.equal(run.steps.length, 0);
  assert.deepEqual(run.lines, []);
});

test("Đánh quái úp: dừng trước khi lật, quái vẫn úp, không có thông báo lộ tên", () => {
  const real = lurkQueue();
  const run = P.foreRun(real, "act", 0);
  assert.equal(run.stop, "hidden");
  assert.equal(run.steps.length, 0);
  assert.ok(D.lurking(run.final.players[1].field[0]), "vẫn úp");
  assert.deepEqual(run.lines, []);
});

test("Lộ thông tin: lá rời bộ bài hoặc lá trên tay đối thủ bị lấy đi là lộ; quái thường mất máu thì không", () => {
  const s = meleeQueue();
  const drawn = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, spellDeck: p.spellDeck.slice(1) } : p)) };
  assert.equal(P.revealsHidden(s, drawn, 0), true, "rút bài");
  const foeLost = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, hand: ["hap-thu-ma-phap"] } : p)) };
  const foeLess = { ...foeLost, players: foeLost.players.map((p, i) => (i === 1 ? { ...p, hand: [] } : p)) };
  assert.equal(P.revealsHidden(foeLost, foeLess, 0), true, "lá trên tay đối thủ bị lấy");
  const hurt = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, field: p.field.map((m) => (m ? { ...m, hp: m.hp - 1 } : m)) } : p)) };
  assert.equal(P.revealsHidden(s, hurt, 0), false, "quái ngửa mất máu");
});

test("Bỏ qua đòn đối thủ (không xếp gì): xem trước đòn đó đi qua", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 2, def: 0, hp: 9, maxHp: 9 }] }, { 0: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 10, maxHp: 10 }] }, { turn: 1, round: 1 });
  s = D.attackMonster(s, uid(s, 1, 0), uid(s, 0, 0));
  s = D.confirmStage(D.stageHold(s), 3);
  assert.equal(s.step, "respond");
  const before = JSON.stringify(s);
  const run = P.foreRun(s, "pass", 0);
  assert.equal(run.stop, null);
  assert.ok(run.steps.length >= 1);
  assert.ok((run.final.players[0].field[0]?.hp ?? 0) < 9, "quái mình mất máu trong bản xem trước");
  assert.equal(JSON.stringify(s), before);
});

test("Nhanh: một lần xem trước dưới 1 giây", () => {
  const real = meleeQueue();
  const t0 = Date.now();
  P.foreRun(real, "act", 0);
  P.foreRun(witchQueue(), "act", 0);
  assert.ok(Date.now() - t0 < 1000, `${Date.now() - t0} ms`);
});

console.log(failed ? `${failed} FAIL` : "ALL PASS");
await server.close();
process.exit(failed ? 1 : 0);
