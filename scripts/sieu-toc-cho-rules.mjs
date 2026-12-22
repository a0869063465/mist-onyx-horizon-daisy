// Siêu tốc hiện ở hàng chờ (chủ game 22/12): Trả đòn, Đòn cuối cùng, Vó ngựa huỷ diệt bản siêu tốc và Rình rập nằm chờ người
// đang đến lượt bấm OK (`Duel.fast` -> `releaseFast`) rồi mới chạy; không ai phản ứng thêm; kết quả y hệt như nổ ngay.
// Chạy từ thư mục repo: node scripts/sieu-toc-cho-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");
const T = await server.ssrLoadModule("/src/lib/trial.ts");

const ONE = "khong-lo-mot-mat";
const IMP = "tieu-quy-tinh-nghich";
const GAIA = "ky-si-bong-toi";
const SLAYER = "kiem-si-diet-rong";
const HOOF = C.HOOF_CARD;

const mon = (uid, cardId, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: 0, mdef: 0, hp: 20, maxHp: 20, stun: 0, row: "front", dim: false, used: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, copy: false, ...extra };
};
function board(mine, theirs, extra = {}, each = [{}, {}]) {
  const s = D.createDuel({ monsters: [ONE, ONE, ONE], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => (list[i] ? { ...list[i], row: i < 3 ? "front" : "back" } : null));
  const players = s.players.map((p, i) => ({ ...p, field: field(i ? theirs : mine), orb: 3, flask: 0, stars: 6, draws: 0, summons: 0, hand: [], tolls: [], hoofClock: s.clock ?? 1, ...each[i] }));
  return { ...s, players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null };
}
const at = (s, uid) => s.players.flatMap((p) => p.field).find((m) => m?.uid === uid) ?? null;
const settle = (s) => {
  let n = s;
  for (let i = 0; i < 10 && n.step === "respond" && n.hold; i += 1) n = D.passResponse(n);
  return n;
};
/** Ảnh chụp trận bỏ dấu thời gian, để so hai đường chạy. */
const shot = (s) => JSON.stringify(s, (key, value) => (["at", "ms", "fast", "mid", "started"].includes(key) ? undefined : value));
/** Chỗ khác nhau giữa hai ảnh chụp. */
function gaps(a, b, path = "") {
  if (a === b) return [];
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return [`${path}: ${JSON.stringify(a)} | ${JSON.stringify(b)}`.slice(0, 200)];
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((key) => gaps(a[key], b[key], `${path}.${key}`));
}
const alike = (a, b, why) => assert.deepEqual(gaps(JSON.parse(a), JSON.parse(b)), [], why);
/** Cùng một mầm may rủi cho cả hai đường. */
const seeded = (seed, fn) => {
  const real = Math.random;
  let x = seed;
  Math.random = () => {
    x = (x * 16807) % 2147483647;
    return x / 2147483647;
  };
  try {
    return D.withSeed(seed, fn);
  } finally {
    Math.random = real;
  }
};
const instant = (fn) => {
  const was = D.setFastOff(true);
  try {
    return fn();
  } finally {
    D.setFastOff(was);
  }
};
/** Bỏ phần lời báo (thông báo từ chối vẫn được đổi). */
const still = (s) => shot({ ...s, live: "", log: [], events: null, stepNo: 0, fx: 0, tone: "", skill: null, mends: null });
/** Không hành động nào của ai chen vào được lúc chờ OK. */
function locked(wait) {
  const uids = wait.players.flatMap((p) => p.field).filter(Boolean).map((m) => m.uid);
  const was = still(wait);
  const tries = {
    pass: () => D.passResponse(wait), end: () => D.endTurn(wait), skip: () => D.skipCounter(wait), pick: () => D.pickCounter(wait, "phys"), draw: () => D.draw(wait), summon: () => D.summon(wait, 0, 5), ai: () => D.aiStep(wait),
    ...Object.fromEntries(uids.flatMap((a) => [["face " + a, () => D.attackFace(wait, a)], ["use " + a, () => D.useSkill(wait, a, null, 0)], ...uids.flatMap((b) => [["hit " + a + b, () => D.attackMonster(wait, a, b)], ["skill " + a + b, () => D.declareSkill(wait, a, b, 0)], ["cast " + a + b, () => D.castSpell(wait, 0, b, false, a)]])])),
  };
  for (const [name, go] of Object.entries(tries)) {
    const next = go();
    assert.equal(next.fast?.id, wait.fast.id, `${name}: vẫn đang chờ`);
    alike(still(next), was, `${name}: không đổi trận`);
  }
  assert.equal(B.brainChoose(wait), null, "máy đợi");
}
/** Chạy `go` theo đường chờ OK rồi bấm hết, so với đường nổ ngay cùng mầm; trả về nhịp chờ đầu tiên và kết quả. */
function same(go, seeds = 12) {
  let first = null;
  for (let seed = 1; seed <= seeds; seed += 1) {
    const before = seeded(seed, () => instant(go));
    const wait = seeded(seed, go);
    // Chép JSON như lúc đồng bộ mạng rồi mới bấm.
    const sent = JSON.parse(JSON.stringify(wait));
    let after = sent;
    after = seeded(seed, () => D.releaseFast(after));
    for (let n = 0; n < 9 && after.fast; n += 1) after = D.releaseFast(after);
    assert.equal(after.fast ?? null, null);
    if (seed === 1) first = { wait, before, after };
    alike(shot(after), shot(before), `mầm ${seed}: khác nổ ngay`);
  }
  return first;
}

let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log("PASS", name);
  } catch (error) {
    failed += 1;
    console.log("FAIL", name, "\n ", String(error.message).slice(0, 600), error.actual?.slice?.(0, 6) ?? "");
  }
}

/** Bên `by` đánh, bên kia được hỏi Trả đòn. */
const asked = (by = 0, stats = {}, extra = {}, foeId = ONE) => {
  const mine = [mon("a", ONE, { atk: 3 })];
  const theirs = [mon("b", foeId, { atk: 4, ...stats })];
  const s = board(by ? theirs : mine, by ? mine : theirs, { turn: by, round: by, ...extra });
  return settle(D.attackMonster({ ...s, turn: by, round: by, ...extra }, "a", "b"));
};

test("Trả đòn: chọn xong mới vào hàng chờ, người đang đến lượt bấm OK, chưa trừ mana, chưa trúng", () => {
  for (const by of [0, 1]) {
    const open = asked(by);
    const foe = 1 - by;
    assert.equal(open.counterAsk?.uid, "b", open.live);
    assert.equal(open.fast ?? null, null, "chưa chọn thì chưa vào hàng chờ");
    assert.equal(open.turn, foe);
    const wait = D.pickCounter(open, "phys");
    assert.deepEqual([wait.fast.kind, wait.fast.by, wait.fast.side, wait.fast.uid, wait.fast.target, wait.fast.skill], ["counter", by, foe, "b", "a", null]);
    assert.equal(D.fastOwner(wait), by, "bên giữ lượt, không phải quyền tạm của bên trả đòn");
    assert.equal(at(wait, "a").hp, 20);
    assert.equal(wait.players[foe].orb, 3);
    locked(wait);
    const done = D.releaseFast(wait);
    assert.equal(at(done, "a").hp, 20 - D.liveAtk(at(open, "b")));
    assert.equal(done.players[foe].orb, 2, "1 mana Trả đòn");
    assert.equal(done.turn, foe, "Trả đòn xong quyền ở bên vừa trả");
    assert.equal(D.releaseFast(done), done, "không còn gì chờ");
    same(() => D.pickCounter(open, "phys"));
  }
});

test("Bỏ Trả đòn: không có nhịp chờ", () => {
  const next = D.skipCounter(asked());
  assert.equal(next.fast ?? null, null);
  assert.equal(next.counterAsk ?? null, null);
});

test("Trả đòn thiếu mana: từ chối ngay, không vào hàng chờ", () => {
  const open = asked();
  const poor = { ...open, players: open.players.map((p) => ({ ...p, orb: 0, flask: 0 })) };
  const next = D.pickCounter(poor, "phys");
  assert.equal(next.fast ?? null, null);
  assert.equal(next.counterAsk?.uid, "b");
});

test("Trả đòn bằng skill (cả hai đường gọi): vào hàng chờ, mana chỉ trừ khi OK, kết quả như nổ ngay", () => {
  const open = asked(0, {}, {}, "rong-con");
  for (const go of [() => D.declareSkill(open, "b", "a", 0), () => D.useSkill(open, "b", "a", 0)]) {
    const { wait, after } = same(go);
    assert.deepEqual([wait.fast?.kind, wait.fast?.skill, wait.fast?.target], ["counter", 0, "a"], wait.live);
    assert.equal(wait.players[1].orb, 3);
    assert.equal(after.players[1].orb, 1, "1 Trả đòn + 1 skill");
    assert.ok(at(after, "a").hp < 20);
    locked(wait);
  }
});

test("Trả đòn bằng skill bị từ chối (thiếu mana, skill chậm): báo ngay, vẫn đang hỏi Trả đòn", () => {
  const open = asked(0, {}, {}, "rong-con");
  const poor = { ...open, players: open.players.map((p) => ({ ...p, orb: 1 })) };
  const no = D.declareSkill(poor, "b", "a", 0);
  assert.equal(no.fast ?? null, null);
  assert.equal(no.counterAsk?.uid, "b");
  assert.equal(shot(no), shot(instant(() => D.declareSkill(poor, "b", "a", 0))));
  const slow = D.declareSkill(asked(0, {}, {}, "trai-tim-hai-long"), "b", "a", 1);
  assert.equal(slow.fast ?? null, null);
  assert.match(slow.live, /Kỹ năng chậm/);
});

test("Trả đòn bị né: đúng xác suất và cùng mầm thì cùng kết quả với nổ ngay", () => {
  const s = board([mon("a", "tho-den-tinh-nghich", { atk: 1 })], [mon("b", ONE, { atk: 4 })]);
  const open = { ...s, turn: 1, counterAsk: { uid: "b", from: "a" } };
  same(() => D.pickCounter(open, "phys"), 40);
  const wait = D.pickCounter(open, "phys");
  let dodged = 0;
  for (let i = 1; i <= 200; i += 1) if (at(D.withSeed(i, () => D.releaseFast(wait)), "a").hp === 20) dodged += 1;
  assert.ok(dodged > 40 && dodged < 180, `${dodged}/200`);
});

test("Nhiều quái Trả đòn nối đuôi: mỗi con một nhịp, con sau hỏi sau khi OK con trước; kẻ đánh chết thì hết", () => {
  const make = (hp) => {
    const s = board([mon("a", ONE, { atk: 1, hp })], [mon("b", ONE, { atk: 4 }), mon("c", "may-chem", { atk: 5 })]);
    return { ...s, turn: 1, counterAsk: { uid: "b", from: "a" }, counterQueue: { from: "a", uids: ["c"] } };
  };
  const one = D.pickCounter(make(20), "phys");
  assert.equal(one.fast.uid, "b");
  const mid = D.releaseFast(one);
  assert.equal(mid.fast ?? null, null, "con sau phải chọn đã");
  assert.equal(mid.counterAsk?.uid, "c");
  const two = D.pickCounter(mid, "phys");
  assert.equal(two.fast.uid, "c");
  assert.notEqual(two.fast.id, one.fast.id);
  assert.equal(at(D.releaseFast(two), "a").hp, 11);
  const dead = D.releaseFast(D.pickCounter(make(4), "phys"));
  assert.equal(at(dead, "a"), null);
  assert.equal(dead.counterAsk ?? null, null);
  same(() => D.pickCounter(make(4), "phys"));
});

test("Trả đòn miễn phí (Quả trứng thiên sứ, Mê hoặc): 0 mana vẫn vào hàng chờ, không trừ gì", () => {
  const open = asked();
  const free = { ...open, counterAsk: { ...open.counterAsk, free: true }, players: open.players.map((p) => ({ ...p, orb: 0, flask: 0 })) };
  const { wait, after } = same(() => D.pickCounter(free, "phys"));
  assert.equal(wait.fast?.kind, "counter");
  assert.equal(after.players[1].orb, 0);
  assert.equal(at(after, "a").hp, 20 - D.liveAtk(at(free, "b")));
});

test("Kiếm sĩ diệt rồng cướp lượt: vào hàng chờ, chủ rồng (đang đến lượt) bấm OK, rồng còn sống thì đánh tiếp", () => {
  const make = (hp) => settle(D.attackMonster(board([mon("r", "rong-con", { atk: 4, hp, maxHp: 30 })], [mon("k", SLAYER, { hp: 7, maxHp: 7 })]), "r", "k"));
  for (const hp of [5, 30]) {
    const open = make(hp);
    assert.equal(open.counterAsk?.rob, true, open.live);
    const { wait, after } = same(() => D.pickCounter(open, "phys"));
    assert.deepEqual([wait.fast.kind, wait.fast.by, wait.fast.side], ["counter", 0, 1]);
    assert.equal(at(wait, "r").hp, hp);
    locked(wait);
    if (hp === 5) assert.equal(at(after, "r"), null);
    else {
      assert.equal(at(after, "r").hp, 19);
      assert.equal(at(after, "k").hp, 3, "rồng đánh tiếp");
    }
    assert.equal(after.step, "main");
  }
});

test("Đòn cuối cùng: hồn đứng dậy và lá đi ngay, đòn cuối nằm chờ OK, sát thương chuẩn không phí Trả đòn", () => {
  const s = board([mon("a", ONE, { atk: 9, def: 4 })], [mon("b", "may-chem", { atk: 3, hp: 2 })], {}, [{}, { hand: [D.RITE_CARD], tolls: [false] }]);
  const dead = settle(D.attackMonster(s, "a", "b"));
  assert.equal(D.riteDeadFor(dead, 1).length, 1, dead.live);
  const cast = D.castSpell(dead, 0, null);
  assert.equal(cast.fast ?? null, null, "còn chọn đánh thường hay skill");
  assert.ok(cast.counterAsk);
  const { wait, after } = same(() => D.pickCounter(cast, "phys"));
  assert.deepEqual([wait.fast.kind, wait.fast.by, wait.fast.side, wait.fast.cardId, wait.fast.target], ["rite", 0, 1, D.RITE_CARD, "a"]);
  assert.equal(at(wait, "a").hp, 20);
  locked(wait);
  assert.equal(at(after, "a").hp, 17, "3 sát thương chuẩn");
  assert.equal(after.players[1].orb, 2, "chỉ 1 mana của lá");
  assert.equal(after.players[1].field[0], null, "đòn xong hồn biến mất");
});

const gaia = (extra = {}) => mon("g", GAIA, { atk: 3, hp: 4, maxHp: 7, ...extra });
const rider = (foes, mine = {}, extra = {}) => ({ ...board([gaia(mine)], foes, {}, [{ hand: [HOOF], tolls: [false] }, {}]), ...extra });

test("Vó ngựa huỷ diệt ở lượt chính: vào hàng chờ, chưa mất lá/mana, OK mới lao lên; hạ địch hay không đều như nổ ngay", () => {
  for (const hp of [20, 2]) {
    const s = rider([mon("f", ONE, { hp, def: 1 }), mon("f2", ONE)]);
    const { wait, after } = same(() => D.castSpell(s, 0, "f"));
    assert.deepEqual([wait.fast?.kind, wait.fast?.by, wait.fast?.uid, wait.fast?.target, wait.fast?.cardId], ["hoof", 0, "g", "f", HOOF], wait.live);
    assert.deepEqual(wait.players[0].hand, [HOOF]);
    assert.equal(wait.players[0].orb, 3);
    assert.equal(at(wait, "f").hp, hp);
    locked(wait);
    if (hp === 20) assert.equal(after.turn, 1, "nhường lượt sau OK");
    else assert.equal(after.turn, 0, "hạ địch giữ lượt");
  }
});

test("Vó ngựa huỷ diệt: không đủ điều kiện thì từ chối ngay; vào người chơi khi địch hết quái", () => {
  const no = D.castSpell(rider([mon("f", ONE)], { dim: true }), 0, "f");
  assert.equal(no.fast ?? null, null);
  assert.equal(no.players[0].hand.length, 1);
  const bare = rider([]);
  const { wait, after } = same(() => D.castSpell(bare, 0, "face"));
  assert.equal(wait.fast?.target, "face", wait.live);
  assert.equal(after.players[1].hp, wait.players[1].hp - 3);
});

test("Vó ngựa huỷ diệt trong chuỗi (đòn địch đang chờ): chủ lượt là đối thủ bấm OK, đòn địch vẫn chờ sau đó", () => {
  const s = rider([mon("f", ONE, { atk: 2 })], {}, { turn: 1, round: 1 });
  const swung = D.attackMonster(s, "f", "g");
  assert.equal(swung.step, "respond", swung.live);
  assert.equal(swung.hold.priority, 0);
  const { wait, after } = same(() => D.castSpell(swung, 0, "f"));
  assert.deepEqual([wait.fast?.kind, wait.fast?.by, wait.fast?.side], ["hoof", 1, 0], wait.live);
  locked(wait);
  assert.equal(after.step, "respond");
  assert.equal(after.pending?.kind, "melee");
  assert.ok(at(after, "f").hp < 20);
});

/** Bên 0 có `n` Tiểu quỷ, bên 1 đang đến lượt; Rình rập chắc chắn trúng. */
const lurk = (n, go, seed = 0) => {
  const s = board(Array.from({ length: n }, (_, i) => mon(`i${i}`, IMP)), [mon("f", ONE, { hp: 9, maxHp: 9 })], {});
  const real = Math.random;
  Math.random = () => seed;
  try {
    return go({ ...s, turn: 1, round: 1 });
  } finally {
    Math.random = real;
  }
};

test("Rình rập: hành động của đối thủ xong mới vào hàng chờ, chính đối thủ (đang đến lượt) bấm OK", () => {
  const drew = lurk(1, (s) => D.draw(s));
  assert.deepEqual([drew.fast?.kind, drew.fast?.by, drew.fast?.side, drew.fast?.uid, drew.fast?.target], ["imp", 1, 0, "i0", "f"], drew.live);
  assert.equal(at(drew, "f").hp, 9);
  assert.equal(drew.impHit ?? null, null, "hiệu ứng chưa phát");
  assert.equal(drew.players[1].draws, 1, "đã rút bài");
  locked(drew);
  const done = D.releaseFast(drew);
  assert.equal(at(done, "f").hp, 5);
  assert.equal(done.impHit?.target, "f");
  assert.equal(done.turn, 1, "rút bài không mất quyền");
  assert.equal(lurk(1, (s) => D.draw(s), 0.99).fast ?? null, null, "không dính bẫy thì không chờ");
});

test("Rình rập: kết quả và nhường lượt như nổ ngay (rút bài, bỏ lượt, đánh người)", () => {
  for (const go of [(s) => D.draw(s), (s) => settle(D.attackFace(s, "f"))]) {
    const wait = lurk(1, go);
    assert.equal(wait.fast?.kind, "imp", wait.live);
    const done = D.releaseFast(wait);
    const now = instant(() => lurk(1, go));
    for (const read of [(x) => x.turn, (x) => x.round, (x) => x.step, (x) => x.skipped.join(), (x) => x.players.map((p) => [p.hp, p.orb, p.draws, p.acted].join()).join("|"), (x) => at(x, "f")?.hp, (x) => at(x, "f")?.dim, (x) => at(x, "i0")?.hp]) assert.deepEqual(read(done), read(now));
  }
});

test("2 Tiểu quỷ: mỗi con một nhịp OK; con đầu hạ quái thì con sau tự chọn lại mục tiêu", () => {
  const one = lurk(2, (s) => D.draw({ ...s, players: s.players.map((p, i) => (i ? { ...p, field: p.field.map((m) => (m ? { ...m, hp: 3 } : m)) } : p)) }));
  assert.equal(one.fast?.uid, "i0");
  const two = D.releaseFast(one);
  assert.deepEqual([two.fast?.uid, two.fast?.target], ["i1", "face"], two.live);
  assert.equal(at(two, "f"), null);
  const face = two.players[1].hp;
  const done = D.releaseFast(two);
  assert.equal(done.fast ?? null, null);
  assert.equal(done.players[1].hp, face - 4);
});

test("Trả đòn làm đổi lượt chơi vẫn khớp: hết vòng, bỏ lượt sau Trả đòn chạy bình thường", () => {
  const done = D.releaseFast(D.pickCounter(asked(), "phys"));
  const next = D.endTurn(done);
  assert.equal(next.turn, 0);
  assert.equal(next.round, 0);
});

test("Vs Máy: lượt người thì Trả đòn của máy chờ người bấm OK; lượt máy thì máy tự bấm, nổ ngay", () => {
  const s = board([mon("a", ONE, { atk: 3 })], [mon("b", ONE, { atk: 6 })]);
  const mine = settle(D.attackMonster({ ...s, mode: "ai" }, "a", "b"));
  assert.deepEqual([mine.fast?.kind, mine.fast?.by, mine.fast?.side], ["counter", 0, 1], mine.live);
  locked(mine);
  assert.equal(at(D.releaseFast(mine), "a").hp, 20 - D.liveAtk(at(mine, "b")));
  // Lượt máy: người chơi Trả đòn thì chạy luôn.
  const theirs = { ...s, mode: "ai", turn: 0, round: 1, counterAsk: { uid: "a", from: "b" } };
  const back = D.pickCounter(theirs, "phys");
  assert.equal(back.fast ?? null, null);
  assert.equal(at(back, "b").hp, 17);
});

test("Kẻ ra đòn chết vì Điện lưu của Alpha lúc Trả đòn đang chờ: nhịp chờ tự đóng, không mất mana (luật G7)", () => {
  for (const mode of ["ai", "test"]) {
    const s = { ...board([mon("a", ONE, { atk: 2, hp: 2 })], [mon("b", ONE), mon("m", "chien-binh-nam-cham-alpha", { atk: 1, def: 2, mdef: 2, flux: ["a", "b", "g"] })]), mode };
    const done = settle(D.assignBlock(D.attackFace(s, "a"), "m"));
    assert.equal(at(done, "a"), null, done.live);
    assert.match(done.log.join(" "), /Điện lưu/);
    assert.equal(done.fast ?? null, null);
    assert.equal(done.counterAsk ?? null, null);
    assert.equal(done.players[1].orb, 3);
  }
});

test("Thực chiến: đối thủ kịch bản đang đến lượt thì tự bấm OK, lượt người chơi thì đợi", () => {
  const his = D.pickCounter(asked(1), "phys");
  assert.equal(his.fast.by, 1);
  assert.equal(T.trialFoe(his, 0)?.fast ?? null, null);
  assert.equal(T.trialFoe(D.pickCounter(asked(0), "phys"), 0), null);
});

test("Siêu tốc khác vẫn nổ ngay (Tấn công thần tốc không có nhịp chờ riêng)", () => {
  const s = board([mon("a", "tho-den-tinh-nghich")], [mon("f", ONE)], {}, [{ hand: ["tan-cong-than-toc"], tolls: [false] }, {}]);
  const next = D.castSpell(s, 0, "a");
  assert.equal(next.fast ?? null, null);
});

console.log(failed ? `${failed} FAIL` : "ALL PASS");
await server.close();
process.exit(failed ? 1 : 0);
