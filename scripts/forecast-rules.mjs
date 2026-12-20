// Gc6 (chủ game 19/12): báo trước kết quả hàng chờ (`queueForecast`, src/lib/preview.ts). Đòn đã vào hàng chờ thì giao
// diện hiện sẵn máu sau, chết hay không, công/thủ/thủ phép đổi, khống chế/bất lợi mới; ngẫu nhiên thì không chắc, không
// hiện số; quái ẩn của đối thủ không lộ. Trận thật không đổi.
// Chạy từ thư mục repo: node scripts/forecast-rules.mjs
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
  return { ...s, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, players: s.players.map((p) => ({ ...p, hp: 20, orb: 5, stars: 7 })), ...extra };
}
const uid = (s, side, slot) => s.players[side].field[slot].uid;
const tough = (more = {}) => ({ atk: 1, def: 0, mdef: 0, hp: 30, maxHp: 30, ...more });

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

test("Không có hàng chờ: rỗng", () => {
  const s = board({ 0: ["khong-lo-mot-mat"] }, { 0: ["khong-lo-mot-mat"] });
  assert.equal(P.queueForecast(s, 0).size, 0);
});

test("Đánh người 20 -> 17 (chờ xác nhận và đã xác nhận đều thấy), trận thật không đổi", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 3 }] }, {});
  const staged = D.stageHold(D.attackFace(s, uid(s, 0, 0)));
  assert.equal(staged.step, "respond");
  const before = JSON.stringify(staged);
  for (const q of [staged, D.confirmStage(staged, 5)]) {
    const face = P.queueForecast(q, 0).get("face:1");
    assert.ok(face, "có người chơi 1");
    assert.equal(face.sure, true);
    assert.equal(face.hpBefore, 20);
    assert.equal(face.hpAfter, 17);
    assert.equal(face.dies, false);
  }
  assert.equal(JSON.stringify(staged), before);
  // Đối thủ thấy được sau khi xác nhận; lúc còn chờ xác nhận thì chưa thấy.
  assert.equal(P.queueForecast(staged, 1).size, 0);
  assert.equal(P.queueForecast(D.confirmStage(staged, 5), 1).get("face:1").hpAfter, 17);
});

test("Quái bị đánh về 0: chết, máu sau 0", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 10, def: 0, hp: 30, maxHp: 30 }] }, { 0: ["khong-lo-mot-mat", { atk: 1, def: 0, hp: 5, maxHp: 5 }] });
  const q = D.stageHold(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  const f = P.queueForecast(q, 0);
  const foe = f.get(uid(s, 1, 0));
  assert.equal(foe.dies, true);
  assert.equal(foe.hpBefore, 5);
  assert.equal(foe.hpAfter, 0);
  assert.equal(foe.sure, true);
});

test("Rút kiếm (Kiếm sĩ diệt rồng): công trong đòn +4, hồi 3 máu, công sau đòn như cũ", () => {
  const s = board({ 0: ["kiem-si-diet-rong", { atk: 2, def: 0, mdef: 0, hp: 5, maxHp: 20 }] }, { 0: ["khong-lo-mot-mat", tough({ atk: 0 })] });
  const q = D.stageHold(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  const f = P.queueForecast(q, 0);
  const me = f.get(uid(s, 0, 0));
  assert.ok(me, [...f.keys()].join());
  assert.equal(me.atkBlowDelta, 4);
  assert.equal(me.atkBlow, 6);
  // 5 + 3 hồi - 1 (Khổng lồ 1 mắt Đập phá +1 công rồi trả đòn).
  assert.equal(me.hpAfter, 7);
  assert.equal(me.atkAfter, 2);
  const foe = f.get(uid(s, 1, 0));
  assert.equal(foe.hpAfter, 24, "đòn 6 công");
  assert.equal(foe.atkDelta, 1, "Đập phá +1 công vĩnh viễn");
  assert.equal(foe.atkBlow, null);
});

test("Hiến tế qua Rùa máy bắn đá: đạn hạ sẵn (vật hiến tế), mục tiêu mất máu theo Pháo kích", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { hp: 10, maxHp: 10 }], 3: ["rua-may-ban-da"] }, { 0: ["khong-lo-mot-mat", tough()] });
  const ammo = uid(s, 0, 0);
  const q = D.stageHold(D.declareSkill(s, uid(s, 0, 3), uid(s, 1, 0), 0, ammo));
  assert.equal(q.step, "respond", q.log.at(-1));
  const f = P.queueForecast(q, 0);
  const shell = f.get(ammo);
  assert.ok(shell, [...f.keys()].join());
  assert.equal(shell.sacrifice, true);
  assert.equal(shell.dies, true);
  const hit = f.get(uid(s, 1, 0));
  const dmg = D.catapultDamage(q.players[0].field[0]);
  assert.equal(hit.hpAfter, 30 - dmg);
});

test("Phép Sợi xích địa ngục: khống chế (chain) và phòng ngự về 0", () => {
  let s = board({ 0: ["khong-lo-mot-mat"] }, { 0: ["khong-lo-mot-mat", tough({ def: 3, mdef: 2 })] });
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, hand: ["soi-xich-dia-nguc"] } : p)) };
  const q = D.stageHold(D.castSpell(s, 0, uid(s, 1, 0)));
  assert.equal(q.step, "respond", q.log.at(-1));
  const foe = P.queueForecast(q, 0).get(uid(s, 1, 0));
  assert.ok(foe);
  assert.ok(foe.statuses.includes("chain"), foe.statuses.join());
  assert.equal(foe.defAfter, 0);
  assert.equal(foe.defDelta, -3);
  assert.equal(foe.mdefAfter, 0);
  assert.equal(foe.mdefDelta, -2);
  assert.equal(foe.dies, false);
});

test("Ngẫu nhiên (Máy ném bom hình nhện, Lão hoá): không chắc, không hiện số", () => {
  const bombS = board({ 0: ["may-nem-bom-hinh-nhen"] }, { 0: ["khong-lo-mot-mat", tough()], 1: ["khong-lo-mot-mat", tough()] });
  const bomb = P.queueForecast(D.stageHold(D.declareSkill(bombS, uid(bombS, 0, 0), uid(bombS, 1, 0), 0)), 0);
  assert.ok([...bomb.values()].some((item) => !item.sure), "có mục tiêu không chắc");
  for (const item of bomb.values()) if (!item.sure) assert.equal(item.hpAfter, null);
  const witchS = board({ 0: ["phu-thuy-thoi-gian"] }, { 0: ["khong-lo-mot-mat", tough()] });
  const witch = P.queueForecast(D.stageHold(D.declareSkill(witchS, uid(witchS, 0, 0), uid(witchS, 1, 0), 1)), 0);
  const aged = witch.get(uid(witchS, 1, 0));
  assert.ok(aged, "Lão hoá có lúc trúng");
  assert.equal(aged.sure, false);
  assert.equal(aged.atkAfter, null);
});

test("Quái úp của đối thủ: không lộ số", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 10 }] }, { 0: ["khong-lo-mot-mat", { atk: 2, def: 0, hp: 9, lurk: { left: 3 } }] });
  const q = D.stageHold(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  const foe = P.queueForecast(q, 0).get(uid(s, 1, 0));
  assert.ok(foe);
  assert.equal(foe.hidden, true);
  assert.equal(foe.hpBefore, null);
  assert.equal(foe.hpAfter, null);
  assert.equal(foe.dies, null);
});

test("Đánh chớp nhoáng (hàng sau) vào quái: số đỏ có ngay lúc đòn vừa khai (giao diện dựng từ dòng chảy đang ngắm)", () => {
  const s = board({ 3: ["khong-lo-mot-mat", { atk: 4 }] }, { 0: ["khong-lo-mot-mat", tough()] });
  const declared = D.attackMonster(s, uid(s, 0, 3), uid(s, 1, 0));
  assert.equal(declared.step, "respond");
  const foe = P.queueForecast(D.stageHold(declared), 0).get(uid(s, 1, 0));
  assert.ok(foe && foe.sure);
  assert.ok(foe.hpAfter < 30);
});

test("Nhanh: một lần báo trước dưới 1 giây", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 3 }] }, { 0: ["khong-lo-mot-mat", tough()] });
  const q = D.stageHold(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  const t0 = Date.now();
  P.queueForecast(q, 0);
  assert.ok(Date.now() - t0 < 1000, `${Date.now() - t0} ms`);
});

console.log(failed ? `${failed} FAIL` : "ALL PASS");
await server.close();
process.exit(failed ? 1 : 0);
