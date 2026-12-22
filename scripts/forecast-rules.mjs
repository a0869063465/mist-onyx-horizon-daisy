// Gc6 (chủ game 19/12): báo trước kết quả hàng chờ (`queueForecast`, src/lib/preview.ts). Đòn đã vào hàng chờ thì giao
// diện hiện sẵn máu sau, chết hay không, công/thủ/thủ phép đổi, khống chế/bất lợi mới; ngẫu nhiên thì không chắc, không
// hiện số; quái ẩn của đối thủ không lộ. Trận thật không đổi.
// Chạy từ thư mục repo: node scripts/forecast-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const P = await server.ssrLoadModule("/src/lib/preview.ts");

const R = await server.ssrLoadModule("/src/lib/dice.ts");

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

/** Đi hết hàng chờ thật (không ai phản ứng), gieo bằng Math.random như trong trận. */
function play(q) {
  let s = D.confirmStage(q);
  for (let i = 0; i < 24 && s.winner === null; i += 1) {
    let next = s;
    if (s.wheel) next = D.settleWheel(D.pullWheel(s));
    else if (s.reel) next = D.settleReel(s.reel.phase === "wait" ? D.pullReel(s) : s);
    else if (s.counterAsk) next = D.pickCounter(s, "phys");
    else if (s.step === "respond" && s.hold) next = D.passResponse(s);
    if (next === s) break;
    s = next;
  }
  return s;
}
const hpOf = (s, id) => s.players.flatMap((p) => p.field).find((mon) => mon?.uid === id)?.hp ?? null;
const answers = (item) => item.variants?.map((row) => (row.gone ? row.gone : row.dies ? "chết" : row.hpAfter));

test("1 đáp số: hiện thẳng, không có variants / span", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 3 }] }, { 0: ["khong-lo-mot-mat", tough()] });
  for (const item of P.queueForecast(D.stageHold(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0))), 0).values()) {
    assert.equal(item.sure, true);
    assert.equal(item.variants, undefined);
    assert.equal(item.span, undefined);
  }
});

test("Chiến binh thỏ đen: luôn đủ 2 đáp số (ở yên / về tay), mầm nào cũng vậy", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 5 }] }, { 0: ["chien-binh-tho-den", { hp: 6, maxHp: 6 }] });
  const staged = D.stageHold(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  for (const q of [staged, ...Array.from({ length: 60 }, (_, i) => D.confirmStage(staged, i * 7919 + 1))]) {
    const item = P.queueForecast(q, 0).get(uid(s, 1, 0));
    assert.equal(item.sure, false);
    assert.equal(item.hpAfter, null);
    assert.deepEqual(answers(item), [6, "hand"]);
    for (const row of item.variants) assert.equal(row.sure, true);
  }
});

test("Thỏ đen tinh nghịch: đủ 2 đáp số (né / trúng)", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 5 }] }, { 0: ["tho-den-tinh-nghich", { def: 0, hp: 9, maxHp: 9 }] });
  const staged = D.stageHold(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  for (let i = 1; i <= 40; i += 1) assert.deepEqual(answers(P.queueForecast(D.confirmStage(staged, i * 104729), 0).get(uid(s, 1, 0))), [9, 4]);
});

test("Thương quản long bắn 5 quái: mỗi quái đủ 4 đáp số, đúng tập kết quả thật", () => {
  const foes = Object.fromEntries([0, 1, 2, 3, 4].map((slot) => [slot, ["khong-lo-mot-mat", tough()]]));
  const s = board({ 0: ["thuong-quan-long"] }, foes);
  const q = D.stageHold(D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0));
  const f = P.queueForecast(q, 0);
  const ends = Array.from({ length: 400 }, () => play(q));
  for (let slot = 0; slot < 5; slot += 1) {
    const id = uid(s, 1, slot);
    const got = answers(f.get(id));
    assert.equal(got.length, 4);
    assert.deepEqual([...new Set(ends.map((end) => hpOf(end, id)))].sort((a, b) => b - a), got);
  }
});

test("Phù thuỷ thời gian (vòng quay): 2 đến 4 đáp số, đúng tập kết quả thật, có đáp số không đổi gì", () => {
  const s = board({ 0: ["phu-thuy-thoi-gian"] }, { 0: ["khong-lo-mot-mat", tough()] });
  const q = D.stageHold(D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 1));
  const item = P.queueForecast(q, 0).get(uid(s, 1, 0));
  assert.ok(item.variants.length >= 2 && item.variants.length <= 4);
  assert.ok(item.variants.some((row) => row.hpAfter === 30 && row.atkDelta === 0 && !row.statuses.length), "có đáp số không đổi gì");
  const real = new Set(Array.from({ length: 200 }, () => hpOf(play(q), uid(s, 1, 0))));
  assert.deepEqual(real, new Set(item.variants.map((row) => (row.dies ? null : row.hpAfter))));
});

test("Máy quay thưởng: hơn 4 đáp số thì không liệt kê, chỉ có phần chắc chắn", () => {
  const s = board({ 0: ["may-quay-thuong", { atk: 2, def: 1, mdef: 1, hp: 5, maxHp: 8 }] }, {});
  const spin = D.startReel(s, uid(s, 0, 0));
  const item = P.queueForecast(spin, 0).get(uid(s, 0, 0));
  assert.equal(item.sure, false);
  assert.equal(item.hpAfter, null);
  assert.equal(item.variants, undefined);
  assert.ok(item.span.count > 4, String(item.span.count));
  assert.equal(item.span.hp[0], 0, "3 số 6 tự hủy");
  const most = Math.max(...Array.from({ length: 1500 }, () => hpOf(D.settleReel(D.pullReel(spin)), uid(s, 0, 0)) ?? 0));
  assert.equal(item.span.hp[1], most, "máu cao nhất đúng như quay thật");
  assert.equal(item.span.dies, null);
  assert.equal(item.span.atk, null, "có kết quả tự hủy nên chỉ số không chắc");
});

test("Máy ném bom vào quái dày máu: span ghi đúng khoảng máu, chắc chắn không chết", () => {
  const s = board({ 0: ["may-nem-bom-hinh-nhen"] }, { 0: ["khong-lo-mot-mat", tough()], 1: ["khong-lo-mot-mat", tough()] });
  const item = P.queueForecast(D.stageHold(D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0)), 0).get(uid(s, 1, 1));
  assert.deepEqual(item.span.hp, [25, 30]);
  assert.equal(item.span.count, 6);
  assert.equal(item.span.dies, false);
});

test("Quá nhiều nhánh: chỉ hiện \"?\", không đoán, không đứng máy", () => {
  const s = board({ 0: ["may-nem-bom-hinh-nhen"], 1: ["hiep-si-cua-vua"] }, Object.fromEntries([0, 1, 2, 3, 4, 5].map((slot) => [slot, ["khong-lo-mot-mat", tough({ hp: 2 })]])));
  const q = D.stageHold(D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0));
  const t0 = Date.now();
  const f = P.queueForecast(q, 0);
  assert.ok(Date.now() - t0 < 1000, `${Date.now() - t0} ms`);
  assert.ok(f.size > 0);
  for (const item of f.values()) {
    assert.equal(item.sure, false);
    assert.equal(item.variants, undefined);
    assert.equal(item.span, undefined);
  }
});

test("Quái úp của đối thủ (thỏ đen): không lộ, đáp số của quái mình cũng không liệt kê", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 5, hp: 20, maxHp: 20 }] }, { 0: ["chien-binh-tho-den", { atk: 3, hp: 6, maxHp: 6, lurk: { left: 3 } }] });
  const f = P.queueForecast(D.stageHold(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0))), 0);
  const foe = f.get(uid(s, 1, 0));
  assert.equal(foe.hidden, true);
  for (const item of f.values()) {
    assert.equal(item.variants, undefined);
    assert.equal(item.span, undefined);
  }
});

test("Nổi gió (Thần gió): đối thủ rút lại trúng lá vừa bị thổi vẫn chỉ báo về bộ bài", () => {
  const s = board({ 0: ["than-gio"] }, { 0: ["khong-lo-mot-mat", tough()] });
  const item = P.queueForecast(D.stageHold(D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0)), 0).get(uid(s, 1, 0));
  assert.equal(item.sure, true);
  assert.equal(item.gone, "deck");
  assert.equal(item.dies, false);
});

test("Báo trước không đụng tới số ngẫu nhiên và sổ tạm của trận thật", () => {
  const s = board({ 0: ["thuong-quan-long"] }, { 0: ["chien-binh-ky-nhong", { hp: 9, maxHp: 9 }], 1: ["chien-binh-tho-den", { hp: 9, maxHp: 9 }] });
  const q = D.confirmStage(D.stageHold(D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0)), 77);
  const real = () => JSON.stringify(D.withSeed(5, () => play(q)).players);
  const before = real();
  const random = Math.random;
  let calls = 0;
  Math.random = () => {
    calls += 1;
    return random();
  };
  try {
    P.queueForecast(q, 0);
  } finally {
    Math.random = random;
  }
  assert.equal(calls, 0);
  assert.equal(real(), before);
});

test("Mọi chỗ gieo trong duel.ts đi qua dice.ts, và ngoài dự báo thì đúng Math.random như cũ", () => {
  const code = readFileSync("src/lib/duel.ts", "utf8").split("\n").filter((line) => /Math\.random\(\)/.test(line));
  assert.ok(code.every((line) => line.includes("mid:")), code.join("\n"));
  const rolls = () => [R.rollInt(7), R.rollUnder(0.65), R.rollSeed(2147483646), R.rollAmong([2, 1, 1]), R.rollInt(3, true)];
  const raw = () => [Math.floor(Math.random() * 7), Math.random() < 0.65, Math.floor(Math.random() * 2147483646) + 1, Math.random() * 4, Math.floor(Math.random() * 3)];
  for (let seed = 1; seed < 50; seed += 1) assert.deepEqual(D.withSeed(seed, rolls), D.withSeed(seed, raw));
});

console.log(failed ? `${failed} FAIL` : "ALL PASS");
await server.close();
process.exit(failed ? 1 : 0);
