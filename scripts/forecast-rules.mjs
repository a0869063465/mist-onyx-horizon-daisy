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
  // 5 + 3 hồi; lúc đòn đang chờ thì không tính đánh trả (chủ game 21/12), Trả đòn báo trước ở nhịp chờ riêng của nó.
  assert.equal(me.hpAfter, 8);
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

// May rủi (chủ game 22/12): tính hết chuỗi một lần OK chạy; chỉ tách theo lần may rủi đầu, lần thứ hai thì dừng, để "?".
// Đáp số thứ n của mọi mục tiêu thuộc cùng một kết cục.
const answers = (item) => item.variants?.map((row) => (!row.sure ? "?" : row.gone ? row.gone : row.dies ? "chết" : row.hpAfter));
const RABBIT = "tho-den-tinh-nghich";
const LIZARD = "chien-binh-ky-nhong";
const hit = (s, a, d) => D.stageHold(D.attackMonster(s, uid(s, 0, a), uid(s, 1, d)));

test("Thỏ đen tinh nghịch bị đánh: 2 đáp số (né / chết), hai bên xem như nhau", () => {
  const s = board({ 0: ["khong-lo-mot-mat", tough({ atk: 5 })] }, { 0: [RABBIT, { hp: 2, maxHp: 2 }] });
  const q = hit(s, 0, 0);
  const text = JSON.stringify(q);
  for (const viewer of [0, 1]) {
    const item = P.queueFates(D.confirmStage(q, 5), viewer).now.get(uid(s, 1, 0));
    assert.equal(item.sure, false);
    assert.equal(item.hpAfter, null);
    assert.deepEqual(answers(item), [2, "chết"]);
  }
  assert.equal(JSON.stringify(q), text);
});

test("Thỏ đen tinh nghịch đánh Giáp thú địa lôi: Giật điện là sát thương phép nên không né được (chủ game 22/12), báo chắc chắn", () => {
  const s = board({ 0: [RABBIT, { hp: 2, maxHp: 2 }] }, { 0: ["giap-thu-dia-loi", tough({ atk: 5 })] });
  const rab = uid(s, 0, 0);
  assert.equal(P.queueForecast(hit(s, 0, 0), 0).get(rab)?.dies, true);
});

test("Chiến binh kỳ nhông: đòn 5 công có 2 đáp số, đòn 4 công chắc chắn", () => {
  const make = (atk) => board({ 0: ["may-chem", tough({ atk })] }, { 0: [LIZARD, { atk: 0, def: 0, mdef: 0, hp: 9, maxHp: 9 }] });
  const s = make(5);
  const got = answers(P.queueForecast(hit(s, 0, 0), 0).get(uid(s, 1, 0)));
  assert.equal(got.length, 2);
  assert.equal(got[0], 9);
  assert.ok(got[1] < 9);
  const low = make(4);
  assert.equal(P.queueForecast(hit(low, 0, 0), 0).get(uid(low, 1, 0)).sure, true);
});

test("Chiến binh cưỡi rồng né skill từ 5 sát thương (Cầu sấm)", () => {
  const s = board({ 0: ["phu-thuy-ti-hon"] }, { 0: ["chien-binh-cuoi-rong", { def: 0, mdef: 0, hp: 20, maxHp: 20 }] });
  const rider = uid(s, 1, 0);
  assert.deepEqual(answers(P.queueForecast(D.stageHold(D.declareSkill(s, uid(s, 0, 0), rider, 0)), 0).get(rider)), [20, 12]);
});

test("Cường hoá Lão hoá: vòng quay là một phần của skill, cả kẻ địch lẫn Phù thuỷ thời gian đều có 2 đáp số", () => {
  const s = board({ 0: ["phu-thuy-thoi-gian"] }, { 0: ["khong-lo-mot-mat", tough()] });
  const f = P.queueForecast(D.stageHold(D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 1)), 0);
  const witch = answers(f.get(uid(s, 0, 0)));
  assert.equal(witch.length, 2);
  assert.equal(witch[1], "chết");
  assert.deepEqual(answers(f.get(uid(s, 1, 0))), ["chết", 30], "cùng kết cục: Phù thuỷ sống thì địch chết");
});

test("Dòng chảy thời gian: cả sân địch chết, hoặc Phù thuỷ tự huỷ và chủ nó mất 12 máu", () => {
  const s = board({ 0: ["phu-thuy-thoi-gian"], 1: ["may-chem", { atk: 10, hp: 10, maxHp: 10 }] }, { 0: ["may-chem", tough()], 1: ["may-chem", tough()] });
  const f = P.queueForecast(D.stageHold(D.declareSkill(s, uid(s, 0, 0), null, 2)), 0);
  for (const slot of [0, 1]) assert.deepEqual(answers(f.get(uid(s, 1, slot))), ["chết", 30]);
  assert.equal(answers(f.get(uid(s, 0, 0))).at(-1), "chết");
  assert.deepEqual(answers(f.get("face:0")), [20, 8]);
  assert.ok(!f.has("face:1"));
});

test("Dòng chảy thời gian trượt: Phù thuỷ tự huỷ, chủ nó mất 12 máu; máu từ 12 trở xuống thì thua", () => {
  const spin = (hp, index, sector, side = 0) => {
    let s = board({ [side === 0 ? 0 : 5]: ["phu-thuy-thoi-gian"] }, { 0: ["khong-lo-mot-mat", tough()] });
    if (side === 1) s = board({}, { 0: ["phu-thuy-thoi-gian"] }, { turn: 1, round: 1 });
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, hp } : p)) };
    const target = index === 1 ? uid(s, 1, 0) : null;
    return { s, next: D.settleWheel({ ...s, wheel: { id: 9, uid: uid(s, side, 0), target, index, sector } }) };
  };
  const a = spin(20, 2, 1).next;
  assert.equal(a.players[0].hp, 8, a.live);
  assert.equal(a.players[1].hp, 20);
  assert.equal(a.winner, null);
  assert.ok(!a.players[0].field[0]);
  assert.ok(a.log.some((line) => /mất 12 máu/.test(line)));
  assert.equal(spin(13, 2, 1).next.winner, null);
  for (const hp of [12, 5]) {
    const lost = spin(hp, 2, 1).next;
    assert.equal(lost.winner, 1, `${hp} máu`);
    assert.equal(lost.step, "over");
  }
  assert.equal(spin(5, 2, 0).next.players[0].hp, 5, "trúng thì không mất máu");
  const aged = spin(5, 1, 1).next;
  assert.equal(aged.players[0].hp, 5, "Cường hoá Lão hoá trượt chỉ tự huỷ");
  assert.ok(!aged.players[0].field[0]);
  const foe = spin(20, 2, 1, 1).next;
  assert.equal(foe.players[1].hp, 8, foe.live);
  assert.equal(foe.players[0].hp, 20);
  const low = spin(12, 2, 0).s;
  const f = P.queueForecast(D.stageHold(D.declareSkill(low, uid(low, 0, 0), null, 2)), 0);
  assert.deepEqual(answers(f.get("face:0")), [12, "chết"], "báo trước: trượt là thua");
});

/** Kẻ đánh `id` (bên 0) vừa đánh Khổng lồ (bên 1): bên 1 được hỏi Trả đòn. */
const riposte = (id, atk, stats = {}, back = "khong-lo-mot-mat") => {
  const s = board({ 0: [id, { atk: 1, def: 0, mdef: 0, hp: 20, maxHp: 20, ...stats }] }, { 0: [back, tough({ atk })] });
  return { ...s, turn: 1, counterAsk: { uid: uid(s, 1, 0), from: uid(s, 0, 0) } };
};

/** Siêu tốc hiện ở hàng chờ (chủ game 22/12): Trả đòn chờ OK rồi mới chạy. */
const ok = (s) => (s.fast ? D.releaseFast(s) : s);

test("Trả đòn vẫn né được: Thỏ đen tinh nghịch, Chiến binh kỳ nhông, Chiến binh cưỡi rồng (đòn từ 5)", () => {
  for (const [id, atk, low, high] of [[RABBIT, 2, 0.28, 0.85], [LIZARD, 5, 0.5, 0.8], ["chien-binh-cuoi-rong", 5, 0.5, 0.8]]) {
    const s = riposte(id, atk);
    let dodged = 0;
    for (let i = 1; i <= 300; i += 1) {
      const next = D.withSeed(i, () => ok(D.pickCounter(s, "phys")));
      const mon = next.players[0].field[0];
      if (mon.hp === 20) {
        dodged += 1;
        assert.ok(next.dodge?.uids.includes(mon.uid), "lóe sáng né");
        assert.match(next.log.join(" "), /né đòn/);
      } else assert.equal(mon.hp, 20 - atk);
      assert.equal(next.players[1].orb, 4, "vẫn trả 1 mana");
      assert.equal(next.counterAsk, null);
    }
    assert.ok(dodged > 300 * low && dodged < 300 * high, `${id} né ${dodged}/300`);
  }
  // Đòn dưới 5 thì hai con Linh hoạt không né; bị Giải giới thì không né.
  for (const s of [riposte(LIZARD, 4), riposte("chien-binh-cuoi-rong", 4), riposte(LIZARD, 6, { disarm: 2 }), riposte(RABBIT, 6, { disarm: 2 })]) {
    for (let i = 1; i <= 60; i += 1) assert.ok(D.withSeed(i, () => ok(D.pickCounter(s, "phys"))).players[0].field[0].hp < 20);
  }
});

test("Trả đòn bằng skill: Chiến binh kỳ nhông né skill từ 5 sát thương", () => {
  const s = riposte(LIZARD, 1, {}, "phu-thuy-ti-hon");
  let dodged = 0;
  for (let i = 1; i <= 100; i += 1) if (D.withSeed(i, () => ok(D.useSkill(s, uid(s, 1, 0), uid(s, 0, 0), 0))).players[0].field[0].hp === 20) dodged += 1;
  assert.ok(dodged > 45 && dodged < 85, `${dodged}/100`);
});

test("Trả đòn chờ OK: kẻ đánh né được thì có 2 đáp số, đòn 4 công chắc chắn", () => {
  const s = D.pickCounter(riposte(LIZARD, 6), "phys");
  assert.equal(s.fast?.kind, "counter");
  assert.deepEqual(answers(P.queueForecast(s, 1).get(uid(s, 0, 0))), [20, 14]);
  const low = D.pickCounter(riposte(LIZARD, 4), "phys");
  assert.equal(P.queueForecast(low, 1).get(uid(low, 0, 0)).hpAfter, 16);
});

test("Trả đòn bằng skill chờ OK: báo trước đúng skill đã chọn", () => {
  const s = riposte("khong-lo-mot-mat", 1, {}, "phu-thuy-ti-hon");
  for (const wait of [D.useSkill(s, uid(s, 1, 0), uid(s, 0, 0), 0), D.declareSkill(s, uid(s, 1, 0), uid(s, 0, 0), 0)]) {
    assert.equal(wait.fast?.kind, "counter", wait.live);
    assert.equal(P.queueForecast(wait, 1).get(uid(s, 0, 0)).hpAfter, 12);
  }
});

test("Máy chọn Trả đòn không biết trước kết quả né: vẫn có lúc bị né và vẫn mất 1 mana; lượt người chơi thì người bấm OK", () => {
  const base = board({ 0: [RABBIT, { atk: 1, def: 0, mdef: 0, hp: 20, maxHp: 20 }] }, { 0: ["khong-lo-mot-mat", tough({ atk: 6 })] }, { mode: "ai" });
  let dodged = 0;
  let hurt = 0;
  for (let i = 1; i <= 80; i += 1) {
    const wait = D.withSeed(i, () => D.passResponse(D.confirmStage(hit(base, 0, 0), i)));
    if (wait.fast) assert.equal(wait.fast.by, 0);
    const next = D.withSeed(i, () => ok(wait));
    if (next.step === "respond" || next.players[1].orb === 5) continue;
    if (next.players[0].field[0].hp === 20) dodged += 1;
    else hurt += 1;
  }
  assert.ok(dodged > 0 && hurt > 0, `né ${dodged}, trúng ${hurt}`);
});

test("Vòng quay đã dừng: kết quả đã biết, không ép ngược", () => {
  const s = board({ 0: ["phu-thuy-thoi-gian"] }, { 0: ["khong-lo-mot-mat", tough()] });
  const witch = uid(s, 0, 0);
  for (const sector of [0, 1]) {
    const f = P.queueForecast({ ...s, wheel: { id: 9, uid: witch, target: uid(s, 1, 0), index: 1, sector } }, 0);
    for (const item of f.values()) assert.equal(item.sure, true);
    assert.equal(Boolean(f.get(witch)?.dies), sector === 1);
  }
});

test("Đánh + Trả đòn: hàng chờ đòn chỉ hiện đòn đầu; được hỏi Trả đòn và Trả đòn chờ OK mới hiện đòn trả", () => {
  const s = board({ 0: [RABBIT, { atk: 6, hp: 2, maxHp: 2 }] }, { 0: [LIZARD, { atk: 5, def: 0, mdef: 0, hp: 20, maxHp: 20 }] });
  const rab = uid(s, 0, 0);
  const liz = uid(s, 1, 0);
  const q = hit(s, 0, 0);
  const f = P.queueForecast(q, 0);
  assert.deepEqual(answers(f.get(liz)), [20, 14]);
  assert.ok(!f.has(rab), "chưa hiện kết quả Trả đòn");
  const asked = D.passResponse(D.confirmStage(q, 3));
  assert.equal(asked.counterAsk?.uid, liz, asked.live);
  const wait = D.pickCounter(asked, "phys");
  assert.equal(wait.fast?.kind, "counter");
  for (const at of [asked, wait]) {
    for (const viewer of [0, 1]) {
      const g = P.queueForecast(at, viewer);
      assert.deepEqual(answers(g.get(rab)), [2, "chết"]);
      assert.ok(!g.get(liz)?.dies && !g.get(liz)?.variants);
    }
  }
});

test("Vs Máy: đánh quái của máy cũng dừng trước Trả đòn của máy", () => {
  const s = board({ 0: ["may-chem", tough({ atk: 4 })] }, { 0: ["khong-lo-mot-mat", tough({ atk: 6 })] }, { mode: "ai" });
  const f = P.queueForecast(hit(s, 0, 0), 0);
  assert.equal(f.get(uid(s, 1, 0)).hpAfter, 26);
  assert.equal(f.get(uid(s, 0, 0))?.hpAfter ?? 30, 30);
  // Lượt của máy: đòn của máy cũng chỉ hiện đòn đó.
  const m = { ...s, turn: 1, round: 1 };
  const g = P.queueForecast(D.attackMonster(m, uid(m, 1, 0), uid(m, 0, 0)), 0);
  assert.equal(g.get(uid(m, 0, 0)).hpAfter, 24);
  assert.equal(g.get(uid(m, 1, 0))?.hpAfter ?? 30, 30);
});

test("Được hỏi Trả đòn từ nhiều quái: chỉ báo trước con đang được hỏi", () => {
  let s = board({ 0: ["khong-lo-mot-mat", tough({ atk: 0 })] }, { 0: ["khong-lo-mot-mat", tough({ atk: 4 })], 1: ["khong-lo-mot-mat", tough({ atk: 7 })] });
  const me = uid(s, 0, 0);
  s = { ...s, turn: 1, counterAsk: { uid: uid(s, 1, 0), from: me }, counterQueue: { from: me, uids: [uid(s, 1, 1)] } };
  assert.equal(P.queueForecast(s, 1).get(me).hpAfter, 26);
});

/** Bên 1 đánh ô 0 bên 0, bên 0 đáp bằng Song sát (2 quái cùng đánh kẻ tấn công). */
function duo(foe, stats, ally = "may-chem", mine = {}) {
  let s = board({ 0: [ally, tough({ atk: 4, ...mine })], 1: ["may-chem", tough({ atk: 4 })] }, { 0: [foe, tough({ atk: 3, ...stats })] }, { turn: 1, round: 1 });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 4, flask: 0, hand: i === 0 ? ["song-sat"] : [], tolls: [] })) };
  const cast = D.castSpell(D.attackMonster(s, uid(s, 1, 0), uid(s, 0, 0)), 0, uid(s, 1, 0), false, D.duoCode([{ uid: uid(s, 0, 0), act: "atk" }, { uid: uid(s, 0, 1), act: "atk" }]));
  assert.ok(cast.hold?.duo, cast.live);
  return { cast, mine: uid(s, 0, 0), foe: uid(s, 1, 0) };
}

test("Chuỗi Song sát chồng lên đòn: tính hết chuỗi, đúng như trận thật; kẻ đánh chết thì đòn của nó mất", () => {
  for (const [hp, foeAfter, mineAfter] of [[20, 12, 27], [8, 0, 30]]) {
    const { cast, mine, foe } = duo("khong-lo-mot-mat", { hp, maxHp: hp });
    const f = P.queueForecast(cast, 0);
    assert.equal(f.get(foe).hpAfter, foeAfter);
    assert.equal(f.get(foe).dies, foeAfter === 0);
    assert.equal(f.get(mine)?.hpAfter ?? 30, mineAfter);
    const done = D.passResponse(cast);
    assert.equal(done.players[1].field[0]?.hp ?? 0, foeAfter);
    assert.equal(done.players[0].field[0].hp, mineAfter);
  }
});

/** Chiến binh thỏ đen (bên 1) đánh `ally` (bên 0), bên 0 đáp bằng Tấn công thần tốc: đòn do phép phát động nên thỏ không né được (chủ game 22/12). */
function rush(ally) {
  let s = board({ 0: [ally, { atk: 4, def: 0, mdef: 0, hp: 20, maxHp: 20 }], 1: ["may-chem", tough({ atk: 4 })] }, { 0: ["chien-binh-tho-den", { atk: 6, def: 0, mdef: 0, hp: 9, maxHp: 9 }] }, { turn: 1, round: 1 });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 4, flask: 0, hand: i === 0 ? ["tan-cong-than-toc"] : [], tolls: [] })) };
  const cast = D.castSpell(D.attackMonster(s, uid(s, 1, 0), uid(s, 0, 0)), 0, uid(s, 1, 0), false, D.duoCode([{ uid: uid(s, 0, 1), act: "atk" }]));
  assert.ok(cast.hold?.rush, cast.live);
  return { cast, mine: uid(s, 0, 0), foe: uid(s, 1, 0) };
}

test("Đòn do phép phát động lên Chiến binh thỏ đen: không có may rủi, đáp số chắc, đòn của nó vẫn trúng", () => {
  const { cast, mine, foe } = rush("may-chem");
  const f = P.queueForecast(cast, 0);
  for (const [key, hp] of [[mine, 14], [foe, 5]]) {
    assert.equal(f.get(key).sure, true, JSON.stringify(f.get(key)));
    assert.equal(f.get(key).hpAfter, hp);
    assert.equal(f.get(key).variants, undefined);
  }
  const ends = new Set(Array.from({ length: 60 }, (_, i) => D.passResponse({ ...cast, hold: { ...cast.hold, seed: i * 991 + 1 } })).map((d) => `${d.players[0].field[0].hp}/${d.players[1].field[0]?.hp ?? "hand"}`));
  assert.deepEqual(ends, new Set(["14/5"]));
});

test("Sau đòn do phép không né được, B né là lần may rủi đầu tiên: đủ 2 đáp số", () => {
  const { cast, mine, foe } = rush(LIZARD);
  const f = P.queueForecast(cast, 0);
  assert.deepEqual(answers(f.get(mine)), [20, 14]);
  assert.equal(f.get(foe).sure, true);
  assert.equal(f.get(foe).hpAfter, 5);
});

test("Kiếm sĩ diệt rồng cướp lượt: một lần OK chạy Trả đòn trước rồi tới đòn của rồng, báo trước cả hai", () => {
  const s = board({ 0: ["rong-con", tough({ atk: 5 })] }, { 0: ["kiem-si-diet-rong", tough({ atk: 2 })] });
  const asked = D.passResponse(D.confirmStage(hit(s, 0, 0), 3));
  assert.equal(asked.counterAsk?.rob, true, asked.live);
  for (const at of [asked, D.pickCounter(asked, "phys")]) {
    const f = P.queueForecast(at, 1);
    const done = ok(at === asked ? D.pickCounter(asked, "phys") : at);
    assert.ok(f.get(uid(s, 0, 0)).hpAfter < 30);
    assert.equal(f.get(uid(s, 0, 0)).hpAfter, done.players[0].field[0].hp);
    assert.equal(f.get(uid(s, 1, 0))?.hpAfter ?? 30, done.players[1].field[0].hp);
  }
});

test("Trả đòn chờ OK: báo trước đúng kết quả sau khi bấm OK, chỉ của Trả đòn đó", () => {
  let s = board({ 0: ["khong-lo-mot-mat", tough({ atk: 0 })] }, { 0: ["khong-lo-mot-mat", tough({ atk: 4 })], 1: ["khong-lo-mot-mat", tough({ atk: 7 })] });
  const [me, one, two] = [uid(s, 0, 0), uid(s, 1, 0), uid(s, 1, 1)];
  s = { ...s, turn: 1, counterAsk: { uid: one, from: me }, counterQueue: { from: me, uids: [two] } };
  const wait = D.pickCounter(s, "phys");
  const f = P.queueForecast(wait, 0);
  assert.equal(f.get(me).hpAfter, 26, "chưa cộng con thứ hai");
  assert.equal(D.releaseFast(wait).players[0].field[0].hp, 26);
  const foe = P.queueForecast(wait, 1);
  assert.equal(foe.get(me).hpAfter, 26);
});

test("Rình rập, Vó ngựa siêu tốc, Đòn cuối cùng chờ OK: báo trước kết quả của chính nó", () => {
  // Rình rập: 4 sát thương vào quái ít máu nhất.
  const imp = board({ 0: ["tieu-quy-tinh-nghich"] }, { 0: ["khong-lo-mot-mat", tough({ hp: 9, maxHp: 9 })] }, { turn: 1, round: 1 });
  const real = Math.random;
  Math.random = () => 0;
  let lurk;
  try {
    lurk = D.draw({ ...imp, players: imp.players.map((p) => ({ ...p, draws: 0 })) });
  } finally {
    Math.random = real;
  }
  assert.equal(lurk.fast?.kind, "imp", lurk.live);
  assert.equal(P.queueForecast(lurk, 1).get(uid(imp, 1, 0)).hpAfter, 5);
  assert.equal(D.releaseFast(lurk).players[1].field[0].hp, 5);
  // Vó ngựa huỷ diệt bản siêu tốc.
  let hoof = board({ 0: ["ky-si-bong-toi", { atk: 3, hp: 7, maxHp: 7 }] }, { 0: ["khong-lo-mot-mat", tough({ hp: 9, maxHp: 9 })] });
  hoof = { ...hoof, players: hoof.players.map((p, i) => ({ ...p, hoofClock: hoof.clock ?? 1, ...(i === 0 ? { hand: ["vo-ngua-huy-diet"], tolls: [false] } : {}) })) };
  const ride = D.castSpell(hoof, 0, uid(hoof, 1, 0));
  assert.equal(ride.fast?.kind, "hoof", ride.live);
  const f = P.queueForecast(ride, 0);
  const after = D.releaseFast(ride);
  assert.equal(f.get(uid(hoof, 1, 0)).hpAfter, after.players[1].field[0].hp);
  assert.ok(after.players[1].field[0].hp < 9);
  // Đòn cuối cùng: 3 sát thương chuẩn.
  let rite = board({ 0: ["khong-lo-mot-mat", { atk: 5, def: 4, mdef: 4, hp: 10, maxHp: 10 }] }, { 0: ["may-chem", { atk: 3, def: 0, hp: 2, maxHp: 2 }] });
  rite = { ...rite, players: rite.players.map((p, i) => (i === 1 ? { ...p, hand: [D.RITE_CARD], tolls: [] } : p)) };
  const cast = D.castSpell(D.passResponse(D.attackMonster(rite, uid(rite, 0, 0), uid(rite, 1, 0))), 0, null);
  const last = D.pickCounter(cast, "phys");
  assert.equal(last.fast?.kind, "rite", last.live);
  assert.equal(P.queueForecast(last, 0).get(uid(rite, 0, 0)).hpAfter, 7);
});

test("Phép trúng nhiều quái né được: con đầu 2 đáp số, con thứ hai chưa rõ, quái thường vẫn có số chắc", () => {
  let s = board({}, { 0: [LIZARD, { hp: 30, maxHp: 30 }], 1: ["chien-binh-cuoi-rong", { hp: 30, maxHp: 30 }], 2: ["may-chem", tough()] });
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, hand: ["sam-set-tan-the"] } : p)) };
  const q = D.stageHold(D.castSpell(s, 0, null));
  assert.equal(q.step, "respond", q.log.at(-1));
  const f = P.queueForecast(q, 0);
  const got = answers(f.get(uid(s, 1, 0)));
  assert.equal(got.length, 2);
  assert.equal(got[0], 30);
  const second = f.get(uid(s, 1, 1));
  assert.equal(second.sure, false);
  assert.equal(second.variants, undefined);
  assert.equal(f.get(uid(s, 1, 2)).sure, true);
});

test("Thỏ của đối thủ đang ẩn: không lộ là quái né được", () => {
  const s = board({ 0: ["khong-lo-mot-mat", tough({ atk: 5 })] }, { 0: [RABBIT, { hp: 2, maxHp: 2, lurk: { left: 3 } }] });
  const item = P.queueForecast(hit(s, 0, 0), 0).get(uid(s, 1, 0));
  assert.equal(item.hidden, true);
  assert.equal(item.variants, undefined);
});

test("Trận thật không đổi: cùng mầm thì ra y hệt dù có báo trước ở giữa, và vẫn có lúc né lúc trúng", () => {
  const s = board({ 0: ["khong-lo-mot-mat", tough({ atk: 5 })] }, { 0: [RABBIT, { hp: 2, maxHp: 2 }] });
  const rab = uid(s, 1, 0);
  const q = hit(s, 0, 0);
  const play = (seed) => D.withSeed(seed, () => D.passResponse(D.confirmStage(q, seed)));
  const strip = (state) => JSON.stringify(state, (key, value) => (key === "at" || key === "ms" ? undefined : value));
  const before = Array.from({ length: 40 }, (_, i) => strip(play(i + 1)));
  let lived = 0;
  before.forEach((was, i) => {
    P.queueFates(q, i % 2);
    const now = play(i + 1);
    assert.equal(strip(now), was);
    if (now.players[1].field.some((mon) => mon?.uid === rab)) lived += 1;
  });
  assert.ok(lived > 0 && lived < 40, `sống ${lived}/40`);
  // Vòng quay thật vẫn trúng 1/2 (4 trên 8 phần).
  const w = board({ 0: ["phu-thuy-thoi-gian"] }, {});
  let won = 0;
  for (let i = 1; i <= 400; i += 1) if (D.withSeed(i, () => D.pullWheel({ ...w, wheel: { id: 1, uid: uid(w, 0, 0), target: null, index: 2, sector: null } })).wheel.sector % 3 === 0) won += 1;
  assert.ok(won > 150 && won < 250, `${won}/400`);
});

test("Nhanh: một lần báo trước dưới 1 giây", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 3 }] }, { 0: ["khong-lo-mot-mat", tough()] });
  const q = D.stageHold(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  const t0 = Date.now();
  P.queueForecast(q, 0);
  assert.ok(Date.now() - t0 < 1000, `${Date.now() - t0} ms`);
  const r = board({ 0: [RABBIT, { atk: 6 }] }, { 0: [LIZARD, { atk: 5 }], 1: [LIZARD], 2: [RABBIT] });
  const t1 = Date.now();
  P.queueFates(hit(r, 0, 0), 0);
  console.log(`  hàng chờ có may rủi: ${Date.now() - t1} ms`);
  assert.ok(Date.now() - t1 < 1000);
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

test("Thương quản long: kéo cần là lần may rủi đầu, bắn trúng con nào là lần hai", () => {
  const five = board({ 0: ["thuong-quan-long"] }, Object.fromEntries([0, 1, 2, 3, 4].map((slot) => [slot, ["khong-lo-mot-mat", tough()]])));
  const f = P.queueForecast(D.stageHold(D.declareSkill(five, uid(five, 0, 0), uid(five, 1, 0), 0)), 0);
  for (let slot = 0; slot < 5; slot += 1) assert.deepEqual(answers(f.get(uid(five, 1, slot))), [30, "?"]);
  // Chỉ có 1 quái: không còn lần may rủi thứ hai, đủ mọi kết quả thật.
  const one = board({ 0: ["thuong-quan-long"] }, { 0: ["khong-lo-mot-mat", tough()] });
  const q = D.stageHold(D.declareSkill(one, uid(one, 0, 0), uid(one, 1, 0), 0));
  const item = P.queueForecast(q, 0).get(uid(one, 1, 0));
  const real = [...new Set(Array.from({ length: 400 }, () => hpOf(play(q), uid(one, 1, 0))))].sort((a, b) => b - a);
  if (item.variants) assert.deepEqual([...new Set(answers(item))].sort((a, b) => b - a), real);
  else assert.deepEqual(item.span.hp, [real.at(-1), real[0]]);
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

test("Máy ném bom: quả thứ hai đã là lần may rủi thứ hai nên mọi mục tiêu đều \"?\", kẻ ném vẫn chắc", () => {
  const s = board({ 0: ["may-nem-bom-hinh-nhen"] }, { 0: ["khong-lo-mot-mat", tough()], 1: ["khong-lo-mot-mat", tough()] });
  const f = P.queueForecast(D.stageHold(D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0)), 0);
  for (const key of [uid(s, 1, 0), uid(s, 1, 1), "face:1"]) {
    assert.equal(f.get(key).sure, false);
    assert.equal(f.get(key).variants, undefined);
    assert.equal(f.get(key).span, undefined);
  }
  assert.notEqual(f.get(uid(s, 0, 0))?.sure, false);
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
