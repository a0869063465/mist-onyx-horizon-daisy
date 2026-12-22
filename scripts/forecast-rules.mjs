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

// Xoay kết cục may rủi (chủ game 22/12): mặc định "?", thuận lợi cho bên ra đòn, bất lợi.
const RABBIT = "tho-den-tinh-nghich";
const LIZARD = "chien-binh-ky-nhong";
const hit = (s, a, d) => D.stageHold(D.attackMonster(s, uid(s, 0, a), uid(s, 1, d)));

test("Thỏ đen tinh nghịch bị đánh: thuận lợi = trúng và chết, bất lợi = né, không mất máu", () => {
  const s = board({ 0: ["khong-lo-mot-mat", tough({ atk: 5 })] }, { 0: [RABBIT, { hp: 2, maxHp: 2 }] });
  const q = hit(s, 0, 0);
  const rab = uid(s, 1, 0);
  const text = JSON.stringify(q);
  for (const viewer of [0, 1]) {
    const f = P.queueFates(D.confirmStage(q, 5), viewer);
    assert.equal(f.now.get(rab).sure, false);
    assert.equal(f.now.get(rab).hpAfter, null);
    assert.equal(f.luck.side, 0);
    assert.deepEqual(f.luck.sources, [{ kind: "dodge", uid: rab, side: 1, goodHit: false }]);
    assert.equal(f.luck.good.map.get(rab).dies, true);
    assert.deepEqual(f.luck.good.dodged, []);
    const safe = f.luck.bad.map.get(rab);
    assert.ok(!safe || (safe.hpAfter === 2 && !safe.dies), JSON.stringify(safe));
    assert.deepEqual(f.luck.bad.dodged, [rab]);
    assert.equal(f.luck.bad.wheel, null);
  }
  assert.equal(JSON.stringify(q), text);
});

test("Thỏ đen tinh nghịch đánh Giáp thú địa lôi: Giật điện là sát thương phép nên không né được (chủ game 22/12), báo chắc chắn", () => {
  const s = board({ 0: [RABBIT, { hp: 2, maxHp: 2 }] }, { 0: ["giap-thu-dia-loi", tough({ atk: 5 })] });
  const rab = uid(s, 0, 0);
  const f = P.queueFates(hit(s, 0, 0), 0);
  assert.equal(f.luck, null);
  assert.equal(f.now.get(rab)?.dies, true);
});

test("Chiến binh kỳ nhông: đòn 5 công xoay được, đòn 4 công chắc chắn nên không xoay", () => {
  const make = (atk) => board({ 0: ["may-chem", tough({ atk })] }, { 0: [LIZARD, { atk: 0, def: 0, mdef: 0, hp: 9, maxHp: 9 }] });
  const s = make(5);
  const liz = uid(s, 1, 0);
  const f = P.queueFates(hit(s, 0, 0), 0);
  assert.ok(f.luck, "xoay được");
  assert.equal(f.now.get(liz).sure, false);
  assert.ok(f.luck.good.map.get(liz).hpAfter < 9);
  assert.deepEqual(f.luck.bad.dodged, [liz]);
  assert.ok((f.luck.bad.map.get(liz)?.hpAfter ?? 9) === 9);
  const low = make(4);
  const g = P.queueFates(hit(low, 0, 0), 0);
  assert.equal(g.luck, null);
  assert.equal(g.now.get(uid(low, 1, 0)).sure, true);
});

test("Chiến binh cưỡi rồng né skill từ 5 sát thương (Cầu sấm)", () => {
  const s = board({ 0: ["phu-thuy-ti-hon"] }, { 0: ["chien-binh-cuoi-rong", { def: 0, mdef: 0, hp: 20, maxHp: 20 }] });
  const rider = uid(s, 1, 0);
  const f = P.queueFates(D.stageHold(D.declareSkill(s, uid(s, 0, 0), rider, 0)), 0);
  assert.ok(f.luck, "xoay được");
  assert.equal(f.luck.good.map.get(rider).hpAfter, 12);
  assert.deepEqual(f.luck.bad.dodged, [rider]);
  assert.ok(!f.luck.bad.map.has(rider));
});

test("Cường hoá Lão hoá: trúng = kẻ địch chết, trượt = Phù thuỷ thời gian tự huỷ", () => {
  const s = board({ 0: ["phu-thuy-thoi-gian"] }, { 0: ["khong-lo-mot-mat", tough()] });
  const witch = uid(s, 0, 0);
  const foe = uid(s, 1, 0);
  const f = P.queueFates(D.stageHold(D.declareSkill(s, witch, foe, 1)), 0);
  assert.equal(f.now.get(foe).sure, false);
  assert.equal(f.now.get(witch).sure, false);
  assert.deepEqual(f.luck.good.wheel, { uid: witch, hit: true });
  assert.equal(f.luck.good.map.get(foe).dies, true);
  assert.ok(!f.luck.good.map.get(witch)?.dies);
  assert.deepEqual(f.luck.bad.wheel, { uid: witch, hit: false });
  assert.equal(f.luck.bad.map.get(witch).dies, true);
  assert.ok(!f.luck.bad.map.has(foe));
});

test("Dòng chảy thời gian: một lần xoay cho cả sân", () => {
  const s = board({ 0: ["phu-thuy-thoi-gian"], 1: ["may-chem", { atk: 10, hp: 10, maxHp: 10 }] }, { 0: ["may-chem", tough()], 1: ["may-chem", tough()] });
  const witch = uid(s, 0, 0);
  const f = P.queueFates(D.stageHold(D.declareSkill(s, witch, null, 2)), 0);
  assert.ok(f.luck, "xoay được");
  for (const slot of [0, 1]) assert.equal(f.luck.good.map.get(uid(s, 1, slot)).dies, true);
  assert.equal(f.luck.bad.map.get(witch).dies, true);
  for (const slot of [0, 1]) assert.ok(!f.luck.bad.map.has(uid(s, 1, slot)));
  // Trượt thì người chơi mất 12 máu (chủ game 22/12): có trong kết cục bất lợi, mặc định "?".
  const face = f.luck.bad.map.get("face:0");
  assert.equal(face.hpBefore, 20);
  assert.equal(face.hpAfter, 8);
  assert.equal(face.dies, false);
  assert.ok(!f.luck.good.map.has("face:0"));
  assert.equal(f.now.get("face:0").sure, false);
  assert.ok(!f.luck.bad.map.has("face:1"));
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
  const f = P.queueFates(D.stageHold(D.declareSkill(low, uid(low, 0, 0), null, 2)), 0);
  assert.equal(f.luck.bad.map.get("face:0").dies, true, "báo trước: trượt là thua");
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

test("Trả đòn xoay được kết cục: bên trả đòn là bên ra đòn", () => {
  const s = D.pickCounter(riposte(LIZARD, 6), "phys");
  assert.equal(s.fast?.kind, "counter");
  const liz = uid(s, 0, 0);
  const f = P.queueFates(s, 1);
  assert.ok(f.luck, "xoay được");
  assert.equal(f.luck.side, 1);
  assert.equal(f.now.get(liz).sure, false);
  assert.equal(f.luck.good.map.get(liz).hpAfter, 14);
  assert.deepEqual(f.luck.bad.dodged, [liz]);
  assert.ok(!f.luck.bad.map.has(liz));
  assert.equal(P.queueFates(D.pickCounter(riposte(LIZARD, 4), "phys"), 1).luck, null);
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
    const f = P.queueFates({ ...s, wheel: { id: 9, uid: witch, target: uid(s, 1, 0), index: 1, sector } }, 0);
    assert.equal(f.luck, null);
    assert.equal(Boolean(f.now.get(witch)?.dies), sector === 1);
  }
});

test("Thỏ đánh Kỳ nhông rồi bị Trả đòn: hàng chờ đòn chỉ kể Kỳ nhông né; Trả đòn vào hàng chờ mới kể Thỏ né", () => {
  const s = board({ 0: [RABBIT, { atk: 6, hp: 2, maxHp: 2 }] }, { 0: [LIZARD, { atk: 5, def: 0, mdef: 0, hp: 20, maxHp: 20 }] });
  const rab = uid(s, 0, 0);
  const liz = uid(s, 1, 0);
  const q = hit(s, 0, 0);
  const f = P.queueFates(q, 0);
  assert.deepEqual(f.luck.sources.map((item) => item.uid), [liz]);
  assert.equal(f.luck.good.map.get(liz).hpAfter, 14);
  assert.deepEqual(f.luck.bad.dodged, [liz]);
  for (const map of [f.now, f.luck.good.map, f.luck.bad.map]) assert.ok(!map.get(rab)?.dies && (map.get(rab)?.hpAfter ?? 2) === 2, "chưa hiện kết quả Trả đòn");
  const asked = D.passResponse(D.confirmStage(q, 3));
  assert.equal(asked.counterAsk?.uid, liz, asked.live);
  const wait = D.pickCounter(asked, "phys");
  // Xem từ phía nào cũng thấy; "thuận lợi" là của bên trả đòn.
  for (const viewer of [0, 1]) {
    const g = P.queueFates(wait, viewer);
    assert.equal(g.luck.side, 1);
    assert.deepEqual(g.luck.sources.map((item) => item.uid), [rab]);
    assert.equal(g.luck.good.map.get(rab).dies, true);
    assert.deepEqual(g.luck.bad.dodged, [rab]);
    assert.ok(!g.luck.bad.map.has(rab));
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

test("Nhiều nguồn (Thỏ đánh Kỳ nhông 0 công): Thỏ cũng gieo né nhưng không có gì để né, chỉ kể Kỳ nhông", () => {
  const s = board({ 0: [RABBIT, { atk: 6, hp: 2, maxHp: 2 }] }, { 0: [LIZARD, { atk: 0, def: 0, mdef: 0, hp: 20, maxHp: 20 }] });
  const liz = uid(s, 1, 0);
  const f = P.queueFates(hit(s, 0, 0), 0);
  assert.deepEqual(f.luck.sources.map((item) => item.uid), [liz]);
  assert.equal(f.luck.good.map.get(liz).hpAfter, 14);
  assert.deepEqual(f.luck.bad.dodged, [liz]);
});

test("Nhiều nguồn (phép trúng nhiều Kỳ nhông): một lần xoay, cùng trúng rồi cùng né", () => {
  let s = board({}, { 0: [LIZARD, { hp: 30, maxHp: 30 }], 1: ["chien-binh-cuoi-rong", { hp: 30, maxHp: 30 }], 2: ["may-chem", tough()] });
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, hand: ["sam-set-tan-the"] } : p)) };
  const q = D.stageHold(D.castSpell(s, 0, null));
  assert.equal(q.step, "respond", q.log.at(-1));
  const f = P.queueFates(q, 0);
  const two = [uid(s, 1, 0), uid(s, 1, 1)];
  assert.ok(f.luck, "xoay được");
  assert.deepEqual(f.luck.sources.map((item) => item.uid).sort(), [...two].sort());
  for (const id of two) {
    assert.equal(f.now.get(id).sure, false);
    assert.ok(f.luck.good.map.get(id).hpAfter < 30);
    assert.ok(!f.luck.bad.map.has(id));
  }
  assert.deepEqual([...f.luck.bad.dodged].sort(), [...two].sort());
  // Quái không may rủi: giống nhau ở cả ba trạng thái, vẫn có số.
  const plain = uid(s, 1, 2);
  assert.equal(f.now.get(plain).sure, true);
  assert.deepEqual(f.luck.good.map.get(plain), f.now.get(plain));
  assert.deepEqual(f.luck.bad.map.get(plain), f.now.get(plain));
});

test("Không xoay: đòn chắc, may rủi ngoài phạm vi (Máy ném bom), Thỏ đánh quái không đánh trả", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 3 }] }, { 0: ["khong-lo-mot-mat", tough()] });
  assert.equal(P.queueFates(hit(s, 0, 0), 0).luck, null);
  const b = board({ 0: ["may-nem-bom-hinh-nhen"] }, { 0: ["khong-lo-mot-mat", tough()], 1: ["khong-lo-mot-mat", tough()] });
  assert.equal(P.queueFates(D.stageHold(D.declareSkill(b, uid(b, 0, 0), uid(b, 1, 0), 0)), 0).luck, null);
  const r = board({ 0: [RABBIT] }, { 0: ["ky-si-bong-toi", tough()] });
  assert.equal(P.queueFates(hit(r, 0, 0), 0).luck, null);
});

test("Thỏ của đối thủ đang ẩn: không lộ là quái né được", () => {
  const s = board({ 0: ["khong-lo-mot-mat", tough({ atk: 5 })] }, { 0: [RABBIT, { hp: 2, maxHp: 2, lurk: { left: 3 } }] });
  const f = P.queueFates(hit(s, 0, 0), 0);
  assert.equal(f.luck, null);
  assert.equal(f.now.get(uid(s, 1, 0)).hidden, true);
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
