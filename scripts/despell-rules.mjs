// Phá giải phép thuật (C1e, tên tạm, chủ game 19/12): phép ngoài giao tranh 0 mana, mỗi lần chọn 1 trong 3: giải trừ mọi khống
// chế và bất lợi trên 1 đồng minh (lá đứng yên vẫn đứng yên), phá 1 tường thành của ĐỊCH (lá vào mộ chủ nó), hoặc tạm dừng
// ĐÚNG 1 môi trường của ĐỊCH 7 lượt chung (chủ game 19/12: mỗi lần chọn 1, Vùng hỗn mang không ngoại lệ; dùng lại thì
// tính lại 7). Lá này vào mộ. Không có lựa chọn nào thì không dùng được.
// Chạy từ thư mục repo: node scripts/despell-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D0 = await server.ssrLoadModule("/src/lib/duel.ts");
// Giải phóng ma lực lúc bấm chuyển lượt không phải đề tài của bài này: tự trả lời Không rồi chuyển lượt.
const D = { ...D0, endTurn: (s) => { let n = D0.endTurn(s); for (let i = 0; i < 4 && n.gemEnd && n.gemCap === n.turn; i += 1) n = D0.endTurn(D0.answerGemCap(n, false)); return n; } };
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");

const CARD = D.DESPELL_CARD;
const A = "khong-lo-mot-mat";
const STILL = "hoa-an-thit-nguoi";
const GATE = C.GATE_CARD;

const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, bleed: 0, vulnerable: 0, curse: false, row: slot < 3 ? "front" : "back", dim: false, used: false, ...extra };
};
function board({ hand = [CARD], field = [], foeField = [mon("f1", A, 0)], me = {}, them = {}, turn = 0 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const row = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand, tolls: hand.map(() => false), reserve: [pile(A)], monsterDeck: [A, A, A].map(pile), spellDeck: ["phuc-kich", "phuc-kich"], order: undefined, field: row(field), spent: [], orb: 3, flask: 0, stars: 5, draws: 1, mirror: 0, env: undefined, sea: false, ...me }
      : { ...p, hand: [...hand], tolls: hand.map(() => false), reserve: [pile(A)], monsterDeck: [A, A, A].map(pile), spellDeck: ["phuc-kich", "phuc-kich"], order: undefined, field: row(foeField), spent: [], orb: 3, flask: 0, stars: 5, mirror: 0, env: undefined, sea: false, ...them },
  );
  return { ...s, players, turn, round: turn, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, gemCap: null, gemWarn: null };
}
const find = (s, uid) => s.players[0].field.find((m) => m?.uid === uid) ?? s.players[1].field.find((m) => m?.uid === uid) ?? null;
const used = (s, n) => !n.players[0].hand.includes(CARD) && (n.players[0].spent ?? []).includes(CARD);
function settle(s) {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
}
function endRound(s) {
  const clock = s.clock ?? 1;
  for (let i = 0; i < 4 && (s.clock ?? 1) === clock; i += 1) s = settle(D.endTurn({ ...s, gemCap: null, gemWarn: null }));
  assert.notEqual(s.clock ?? 1, clock, "hết lượt chung");
  return s;
}

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Lá có trong catalog, 0 mana", () => {
  assert.equal(C.spellCard(CARD)?.gems, 0);
});

test("Giải trừ: gỡ choáng, xích, độc, nguyền trên 1 đồng minh; lá vào mộ; nhường lượt như phép ngoài giao tranh", () => {
  const s = board({ field: [mon("a", A, 0, { stun: 3, chain: 2, curse: true, bleed: 2, gag: 4, poison: { kind: "giant", left: 3 } })] });
  assert.deepEqual(D.despellPicks(s, 0), ["a"]);
  const n = D.castSpell(s, 0, "a");
  assert.ok(used(s, n), n.live);
  const a = find(n, "a");
  assert.equal(a.stun, 0); assert.equal(a.chain, 0); assert.equal(a.curse, false); assert.equal(a.bleed, 0); assert.equal(a.gag, 0); assert.equal(a.poison, undefined);
  assert.ok(!n.players[0].spellDeck.includes(CARD), "không về bộ bài");
  assert.equal(n.turn, D.OUT_COMBAT_YIELDS ? 1 : 0);
});

test("Giải trừ: đồng minh không có bất lợi không chọn được; quái địch không chọn được", () => {
  const s = board({ field: [mon("a", A, 0)], foeField: [mon("f1", A, 0, { stun: 2 })] });
  assert.deepEqual(D.despellPicks(s, 0), []);
  assert.equal(D.despellReady(s, 0), false);
  const n = D.castSpell(s, 0, "f1");
  assert.ok(n.players[0].hand.includes(CARD), "lá còn trên tay");
});

test("Giải trừ: lá đứng yên vẫn đứng yên (không giải trừ được), bất lợi khác vẫn gỡ", () => {
  const plain = board({ field: [mon("h", STILL, 0, { noBlock: true })] });
  assert.deepEqual(D.despellPicks(plain, 0), [], "chỉ đứng yên thì không phải mục tiêu");
  const s = board({ field: [mon("h", STILL, 0, { noBlock: true, curse: true })] });
  const n = D.castSpell(s, 0, "h");
  assert.ok(used(s, n), n.live);
  assert.equal(find(n, "h").curse, false);
  assert.equal(find(n, "h").noBlock, true);
});

test("Phá tường: Gương phòng hộ của địch hạ xuống", () => {
  const s = board({ them: { mirror: 2 } });
  assert.ok(D.despellPicks(s, 0).includes("wall:mirror"));
  const n = D.castSpell(s, 0, "wall:mirror");
  assert.ok(used(s, n), n.live);
  assert.equal(n.players[1].mirror, 0);
});

test("Phá tường: Giải thoát linh hồn của địch vào mộ chủ nó", () => {
  const s = board({ them: { soulWall: true } });
  const n = D.castSpell(s, 0, "wall:soul");
  assert.ok(used(s, n), n.live);
  assert.equal(n.players[1].soulWall, undefined);
  assert.ok(n.players[1].spent.includes("giai-thoat-linh-hon"));
});

test("Phá tường: Bào mòn sinh mệnh của địch vào mộ chủ nó", () => {
  const s = board({ them: { wither: 2 } });
  const n = D.castSpell(s, 0, "wall:wither");
  assert.ok(used(s, n), n.live);
  assert.equal(n.players[1].wither, undefined);
  assert.ok(n.players[1].spent.includes(D.WITHER_CARD));
});

test("Phá tường: Mượn xác hoàn hồn của địch bị phá thì quái mượn xác chết theo", () => {
  const s = board({ foeField: [mon("z", A, 0)], them: { borrowWall: "z" } });
  const n = D.castSpell(s, 0, "wall:borrow");
  assert.ok(used(s, n), n.live);
  assert.equal(n.players[1].borrowWall, undefined);
  assert.ok(n.players[1].spent.includes(D.BORROW_CARD));
  assert.ok(!find(n, "z") || find(n, "z").hp <= 0, "quái mượn xác chết theo");
});

// Luật chung (chủ game 20/12, ĐỪNG HỎI LẠI): MỌI tường thành của địch (danh sách chung D.WALLS) đều phá được. Lá tường thêm
// sau phải có cách dựng ở đây, nếu không bài này báo lỗi.
const WALL_SETUP = {
  mirror: { them: { mirror: 2 } },
  soul: { them: { soulWall: true } },
  borrow: { foeField: [mon("z", A, 0)], them: { borrowWall: "z" } },
  wither: { them: { wither: 2 } },
  souls: { them: { soulMirror: true } },
};

test("Phá tường: MỌI tường trong danh sách chung đều phá được (chọn được, vỡ, cờ wallBreaks, lá vào mộ chủ nó)", () => {
  assert.ok(D.WALLS.length >= 5);
  for (const def of D.WALLS) {
    const setup = WALL_SETUP[def.key];
    assert.ok(setup, `bài thử chưa có cách dựng tường "${def.key}"`);
    const s = board(setup);
    assert.ok(def.standing(s.players[1]), `${def.key}: dựng được`);
    assert.ok(D.despellPicks(s, 0).includes(`wall:${def.key}`), `${def.key}: chọn được`);
    assert.ok(D.despellReady(s, 0), `${def.key}: lá sáng`);
    const n = D.castSpell(s, 0, `wall:${def.key}`);
    assert.ok(used(s, n), `${def.key}: ${n.live}`);
    assert.equal(def.standing(n.players[1]), false, `${def.key}: đã vỡ`);
    const card = def.card(s.players[1]);
    const breaks = D.freshWallBreaks(s, n);
    assert.equal(breaks.length, 1, `${def.key}: ${JSON.stringify(breaks)}`);
    assert.equal(breaks[0].side, 1); assert.equal(breaks[0].wall, def.key); assert.equal(breaks[0].card, card);
    if (!def.graved) assert.ok(n.players[1].spent.includes(card), `${def.key}: lá vào mộ chủ nó`);
    assert.ok(!n.players[1].spellDeck.includes(card), `${def.key}: không về bộ`);
    // Tường của mình không phải lựa chọn.
    const mine = board({ field: setup.foeField ?? [], me: setup.them, foeField: [mon("f1", A, 0)] });
    assert.ok(!D.despellPicks(mine, 0).includes(`wall:${def.key}`), `${def.key}: tường của mình không chọn được`);
  }
});

test("Phá tường: Gương của các linh hồn của địch vào mộ chủ nó, quái đã vào mộ trước lúc phá vẫn tính với gương", () => {
  // Quái của bên 0 đã vào mộ nhưng gương chưa tính (mirrorSeen cũ): phá gương thì vẫn tính trước, bên 1 mất 1 máu.
  const s = board({ me: { spent: [A] }, them: { soulMirror: true }, });
  const stale = { ...s, mirrorSeen: [[], []] };
  const hp = stale.players[1].hp;
  const n = D.castSpell(stale, 0, "wall:souls");
  assert.ok(used(stale, n), n.live);
  assert.equal(n.players[1].soulMirror, undefined);
  assert.ok(n.players[1].spent.includes(D.SOUL_MIRROR_CARD));
  assert.equal(n.players[1].hp, hp - 1, "quái vào mộ trước lúc phá vẫn tính");
  assert.equal(n.mirrorSeen, undefined, "hết gương thì thôi theo dõi mộ");
});

test("Phá tường: chỉ tường của địch; tường của mình không phải lựa chọn", () => {
  const s = board({ me: { mirror: 3, soulWall: true, wither: 1, soulMirror: true } });
  assert.deepEqual(D.despellPicks(s, 0), []);
  const n = D.castSpell(s, 0, "wall:mirror");
  assert.ok(n.players[0].hand.includes(CARD));
  assert.equal(n.players[0].mirror, 3);
});

test("Môi trường: tạm dừng lá môi trường của địch 7 lượt chung, hết hạn thì có lại", () => {
  let s = board({ them: { env: GATE } });
  assert.deepEqual(D.despellPicks(s, 0), ["env:card"]);
  s = D.castSpell(s, 0, "env:card");
  assert.ok(!s.players[0].hand.includes(CARD), s.live);
  assert.equal(s.players[1].envHold?.card, 7);
  assert.equal(s.players[1].envMute, undefined, "không dùng cờ chung của Địa ngục lửa");
  assert.equal(D.envLive(s.players[1]), undefined);
  for (let i = 0; i < 6; i += 1) s = endRound(s);
  assert.ok(D.envPause(s.players[1], "card") > 0, "chưa hết hạn sau 6 lượt");
  s = endRound(s);
  assert.equal(s.players[1].envHold, undefined, "hết 7 lượt");
  assert.equal(D.envLive(s.players[1]), GATE);
});

test("Môi trường: Biển sâu bị tạm dừng thì thôi ẩn chỉ số, hết 7 lượt thì ẩn lại", () => {
  let s = board({ them: { env: "bien-sau", sea: true } });
  s = D.castSpell(s, 0, "env:card");
  assert.equal(s.players[1].sea, false);
  for (let i = 0; i < 6; i += 1) s = endRound(s);
  assert.equal(s.players[1].sea, false);
  s = endRound(s);
  assert.equal(s.players[1].sea, true);
});

test("Môi trường: dùng lại lên môi trường đang bị tạm dừng thì tính lại 7 lượt", () => {
  const s = board({ them: { env: GATE, envHold: { card: 2 } } });
  assert.ok(D.despellPicks(s, 0).includes("env:card"));
  const n = D.castSpell(s, 0, "env:card");
  assert.equal(n.players[1].envHold.card, 7);
});

test("Môi trường: địch có 2 môi trường, chỉ cái được chọn bị tạm dừng, cái kia vẫn chạy", () => {
  const magnet = { magnet: {}, spent: [D.MAG_ALPHA] };
  let s = board({ them: { env: GATE, ...magnet } });
  assert.deepEqual(D.despellPicks(s, 0), ["env:card", "env:magnet"]);
  const a = D.castSpell(s, 0, "env:magnet");
  assert.equal(a.players[1].envHold.magnet, 7);
  assert.equal(D.envPause(a.players[1], "magnet"), 7);
  assert.equal(D.envPause(a.players[1], "card"), 0);
  assert.equal(D.envLive(a.players[1]), GATE, "lá môi trường vẫn chạy");
  const b = D.castSpell(s, 0, "env:card");
  assert.equal(D.envLive(b.players[1]), undefined);
  assert.equal(D.envPause(b.players[1], "magnet"), 0, "Từ trường vẫn chạy");
});

test("Môi trường: Từ trường bị tạm dừng thì không dùng được Hút", () => {
  const s = board({ turn: 1, them: { magnet: {}, spent: [D.MAG_ALPHA] } });
  assert.equal(D.magnetFieldReady(s, 1), true, "chưa tạm dừng thì dùng được");
  const held = { ...s, players: [s.players[0], { ...s.players[1], envHold: { magnet: 3 } }] };
  assert.equal(D.magnetFieldReady(held, 1), false);
});

test("Môi trường: Vùng hỗn mang bị tạm dừng 7 lượt chung, bộ đếm đứng yên rồi chạy tiếp", () => {
  let s = board({ them: { chaos: { left: 4 } } });
  assert.deepEqual(D.despellPicks(s, 0), ["env:chaos"]);
  s = D.castSpell(s, 0, "env:chaos");
  assert.ok(!s.players[0].hand.includes(CARD), s.live);
  assert.equal(s.players[1].envHold.chaos, 7);
  for (let i = 0; i < 7; i += 1) {
    s = endRound(s);
    assert.equal(s.players[1].chaos?.left, 4, `đứng yên sau ${i + 1} lượt`);
  }
  assert.equal(D.envPause(s.players[1], "chaos"), 0, "hết 7 lượt");
  s = endRound(s);
  assert.equal(s.players[1].chaos?.left, 3, "đếm tiếp");
});

test("Môi trường: Vùng hỗn mang về 0 mà bị tạm dừng thì chưa gọi Nhà ảo thuật hỗn mang; số 1 không hiến tế thêm", () => {
  const zero = board({ turn: 1, foeField: [], them: { chaos: { left: 0 }, envHold: { chaos: 2 } } });
  const n = D.chaosSummon(zero, 1, 0);
  assert.equal(n.players[1].field[0], null);
  assert.ok(n.players[1].chaos, "Vùng hỗn mang còn");
  const one = board({ turn: 1, them: { chaos: { left: 1, cue: true }, envHold: { chaos: 2 }, reserve: [pile(A)] } });
  assert.equal(D.chaosEarlyReady(one, 1), false);
});

test("Môi trường: Địa ngục lửa vẫn vô hiệu cả lá môi trường lẫn Từ trường (cờ chung), không đụng Vùng hỗn mang", () => {
  const s = board({ them: { env: GATE, magnet: {}, spent: [D.MAG_ALPHA], chaos: { left: 3 }, envMute: 4 } });
  assert.equal(D.envPause(s.players[1], "card"), 4);
  assert.equal(D.envPause(s.players[1], "magnet"), 4);
  assert.equal(D.envPause(s.players[1], "chaos"), 0);
});

test("Môi trường: chỉ môi trường của địch; môi trường của mình không phải lựa chọn", () => {
  const s = board({ me: { env: GATE, chaos: { left: 3 } } });
  assert.deepEqual(D.despellPicks(s, 0), []);
  const n = D.castSpell(s, 0, "env:card");
  assert.ok(n.players[0].hand.includes(CARD));
  assert.equal(n.players[0].envHold, undefined);
});

test("Ngoài giao tranh: không dùng trong chuỗi phản ứng, không dùng ở lượt đối thủ", () => {
  const s = board({ field: [mon("a", A, 0, { stun: 2 })] });
  assert.equal(D.despellReady({ ...s, turn: 1 }, 0), false);
  const respond = { ...s, step: "respond", pending: { kind: "melee", attacker: "f1", defender: "a" }, hold: { priority: 0, passed: [false, false], blocker: null, blockerSkill: false, armed: null, seed: 1 } };
  assert.equal(D.despellReady(respond, 0), false);
  const n = D.castSpell(respond, 0, "a");
  assert.ok(n.players[0].hand.includes(CARD), "lá còn trên tay");
  assert.equal(find(n, "a").stun, 2);
});

test("Máy: thấy nước dùng lá lên đồng minh dính bất lợi, tường và môi trường của người chơi", () => {
  const s = board({ turn: 1, field: [mon("p1", A, 0)], foeField: [mon("m1", A, 0, { stun: 3, gag: 4 })], me: { mirror: 2, env: GATE } });
  const acts = B.mainMoves(s).map((move) => move.act).filter((act) => act[0] === "spell" && s.players[1].hand[act[1]] === CARD).map((act) => act[2]);
  assert.ok(acts.includes("m1"), JSON.stringify(acts));
  assert.ok(acts.includes("wall:mirror"), JSON.stringify(acts));
  assert.ok(acts.includes("env:card"), JSON.stringify(acts));
});

test("Máy: thấy nước phá Gương của các linh hồn của người chơi", () => {
  const s = board({ turn: 1, field: [mon("p1", A, 0), mon("p2", A, 1)], foeField: [mon("m1", A, 0)], me: { soulMirror: true } });
  const acts = B.mainMoves(s).map((move) => move.act).filter((act) => act[0] === "spell" && s.players[1].hand[act[1]] === CARD).map((act) => act[2]);
  assert.ok(acts.includes("wall:souls"), JSON.stringify(acts));
});

await server.close();
if (failed) { console.log(`${failed} bài lỗi`); process.exit(1); }
console.log("OK");
