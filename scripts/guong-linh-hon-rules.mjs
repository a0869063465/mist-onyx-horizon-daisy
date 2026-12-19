// Luật Gương của các linh hồn (chủ game 19/12, C1b): phép chậm 1 mana, nổ xong án ngữ ô thành như tường thành vĩnh viễn
// (mỗi bên tối đa 1, Nổi gió thổi về bộ). Mỗi quái thú vào mộ thật thì người chơi phía đối diện chủ quái mất 1 máu cho mỗi
// lá đang án ngữ; quái token thuần tuý (không có sao) không tính, quái thật do skill tạo ra (Hộ vệ đá) vẫn tính; về tay/về bộ không tính; nhiều quái cùng lúc cộng dồn.
// Chạy từ thư mục repo: node scripts/guong-linh-hon-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const G = "guong-cua-cac-linh-hon";
const A = "khong-lo-mot-mat";
const B = "phu-thuy-ti-hon";
const TURTLE = "rua-may-ban-da";
const ROCK = "ho-ve-da";
const CHRYSALIS = "chan-ken";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, row: slot < 3 ? undefined : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });

function board({ me = {}, foe = {}, hand = [], foeHand = [] } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list = []) => Array.from({ length: 6 }, (_, i) => list.find((m) => m.slot === i)?.mon ?? null);
  const shape = (p, o, h) => ({
    ...p,
    hand: h,
    tolls: h.map(() => false),
    reserve: (o.hand ?? []).map(pile),
    monsterDeck: (o.deck ?? []).map(pile),
    order: undefined,
    spent: o.spent ?? [],
    field: field(o.field),
    soulMirror: o.mirror || undefined,
    soulWall: o.soul || undefined,
    sigils: o.sigils ?? 0,
    hp: o.hp ?? 16,
    orb: 5,
    flask: 0,
    stars: 5,
    draws: 0,
  });
  const players = s.players.map((p, i) => (i === 0 ? shape(p, me, hand) : shape(p, foe, foeHand)));
  return { ...s, mode: "test", players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3 };
}
const flush = (s) => {
  let next = s;
  for (let i = 0; i < 8 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
};
const count = (list, id) => (list ?? []).filter((x) => x === id).length;

/** Bên `by` dùng Huỷ diệt lên quái `uid` (bên nào cũng được). */
function doom(s, by, uid) {
  const set = { ...s, turn: by, round: by, step: "main", players: s.players.map((p, i) => (i === by ? { ...p, hand: ["huy-diet"], tolls: [false], orb: 5 } : p)) };
  return flush(D.castSpell(set, 0, uid));
}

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

test("Lá có trong catalog: phép chậm 1 mana", () => {
  assert.equal(C.spellCard(G)?.gems, 1);
  assert.equal(D.SOUL_MIRROR_CARD, G);
});

test("Dùng ở lượt chính: vào hàng chờ như phép chậm, nổ xong án ngữ ô thành (không vào mộ), tốn 1 mana", () => {
  const s = board({ hand: [G] });
  const cast = D.castSpell(s, 0, null);
  assert.equal(cast.step, "respond", cast.live);
  const next = flush(cast);
  assert.equal(next.players[0].soulMirror, true, next.live);
  assert.equal(count(next.players[0].spent, G), 0, "lá không vào mộ");
  assert.equal(next.players[0].orb, 4, "tốn 1 mana");
  assert.equal(D.soulMirrorCount(next), 1);
});

test("Đã có lá trên sân: không dùng thêm được (mỗi bên tối đa 1)", () => {
  const s = board({ hand: [G], me: { mirror: true } });
  assert.equal(D.soulMirrorReady(s, 0), false);
  const next = D.castSpell(s, 0, null);
  assert.deepEqual(next.players[0].hand, [G], next.live);
  assert.notEqual(next.step, "respond");
});

test("Hết ô thành: không dùng được", () => {
  const s = board({ hand: [G], me: { sigils: 12 } });
  assert.equal(D.soulMirrorReady(s, 0), false);
  assert.deepEqual(D.castSpell(s, 0, null).players[0].hand, [G]);
});

test("Lá án ngữ chiếm 1 ô thành", () => {
  const s = board({ me: { mirror: true } });
  assert.equal(D.sigilRoom(s.players[0]), 10);
});

test("Quái mình vào mộ: người chơi đối thủ mất 1 máu, mình không mất", () => {
  const s = board({ me: { mirror: true, field: [{ slot: 0, mon: mon("m1", B, 0) }] } });
  const next = doom(s, 1, "m1");
  assert.equal(count(next.players[0].spent, B), 1, next.live);
  assert.equal(next.players[1].hp, 15, next.live);
  assert.equal(next.players[0].hp, 16);
});

test("Quái đối thủ vào mộ: người chơi phía bên kia (chủ lá gương) mất 1 máu", () => {
  const s = board({ me: { mirror: true }, foe: { field: [{ slot: 0, mon: mon("f1", B, 0) }] } });
  const next = doom(s, 0, "f1");
  assert.equal(count(next.players[1].spent, B), 1, next.live);
  assert.equal(next.players[0].hp, 15, next.live);
  assert.equal(next.players[1].hp, 16);
});

test("Gương của đối thủ cũng tính như nhau", () => {
  const s = board({ foe: { mirror: true }, me: { field: [{ slot: 0, mon: mon("m1", B, 0) }] } });
  const next = doom(s, 1, "m1");
  assert.equal(next.players[1].hp, 15, next.live);
});

test("Hai bên cùng có lá: mỗi lá tính riêng (2 sát thương mỗi quái)", () => {
  const s = board({ me: { mirror: true, field: [{ slot: 0, mon: mon("m1", B, 0) }] }, foe: { mirror: true } });
  const next = doom(s, 1, "m1");
  assert.equal(next.players[1].hp, 14, next.live);
  assert.equal(next.players[0].hp, 16);
});

test("Nhiều quái vào mộ cùng lúc: cộng dồn (Sấm sét tận thế hạ 2 quái đối thủ)", () => {
  const s = board({
    hand: ["sam-set-tan-the"],
    me: { mirror: true },
    foe: { field: [{ slot: 0, mon: mon("f1", B, 0, { hp: 1, maxHp: 1 }) }, { slot: 1, mon: mon("f2", A, 1, { hp: 1, maxHp: 1 }) }] },
  });
  const next = flush(D.castSpell(s, 0, null));
  assert.equal(next.players[1].field.filter(Boolean).length, 0, next.live);
  assert.equal(next.players[0].hp, 14, next.live);
});

test("Quái thật do skill tạo ra (Hộ vệ đá, 1 sao) bị hạ: vẫn tính (chủ game 19/12)", () => {
  const s = board({ me: { mirror: true, field: [{ slot: 0, mon: mon("r1", ROCK, 0) }] } });
  const next = doom(s, 1, "r1");
  assert.ok(!next.players[0].field.some((m) => m?.uid === "r1"), next.live);
  assert.equal(next.players[1].hp, 15, next.live);
});

test("Quái token thuần tuý KHÔNG có sao (chủ game 19/12): Mũ, Tế lễ, Chân kén, linh hồn; quái thật do skill tạo + bản sao có sao", () => {
  for (const id of ["mu", "te-le-cua-ac-quy", CHRYSALIS]) {
    assert.ok(C.isToken(id), id);
    assert.equal(C.monsterCard(id)?.stars, undefined, id);
  }
  assert.ok(C.isToken({ cardId: A, wraith: { of: "x" } }), "linh hồn bị đánh cắp là token");
  for (const id of [ROCK, "soi-con", "ken-ngai"]) assert.ok(!C.isToken(id) && C.monsterCard(id).stars >= 1, id);
  assert.ok(!C.isToken({ cardId: D.KURIBOH, copy: true }), "bản sao Kuriboh là quái thật");
});

test("Quái token thuần tuý (không sao, như Chân kén) vào mộ: không tính", () => {
  const s = board({ me: { mirror: true, field: [{ slot: 0, mon: mon("k1", CHRYSALIS, 0) }] } });
  const next = doom(s, 1, "k1");
  assert.ok(!next.players[0].field.some((m) => m?.uid === "k1"), next.live);
  assert.equal(next.players[1].hp, 16, next.live);
});

test("Linh hồn bị đánh cắp (token không sao) bị hạ: không vào mộ, không tính", () => {
  const set = { ...board({ hand: ["danh-cap-linh-hon"], me: { mirror: true }, foe: { field: [{ slot: 0, mon: mon("f1", A, 0) }] } }), turn: 0, round: 0 };
  const stolen = flush(D.castSpell(set, 0, "f1"));
  const soul = stolen.players[0].field.find((m) => m?.wraith?.of === "f1");
  assert.ok(soul, stolen.live);
  const next = doom(stolen, 1, soul.uid);
  assert.ok(!next.players[0].field.some((m) => m?.uid === soul.uid), next.live);
  assert.equal(next.players[1].hp, 16, next.live);
});

test("Quái bị thổi về bộ (Nổi gió): không vào mộ, không tính", () => {
  const s = board({ me: { mirror: true, field: [{ slot: 0, mon: mon("m1", B, 0) }] }, foe: { field: [{ slot: 0, mon: mon("gio", "than-gio", 0) }] } });
  const next = flush(D.useSkill({ ...s, turn: 1, round: 1 }, "gio", "m1", 0));
  assert.ok(!next.players[0].field.some((m) => m?.uid === "m1"), next.live);
  assert.equal(count(next.players[0].spent, B), 0);
  assert.equal(next.players[1].hp, 16);
});

test("Bị kéo từ tay/bộ xuống mộ (Giải thoát linh hồn án ngữ) cũng tính: 1 chết + 2 kéo = 3 sát thương", () => {
  const s = board({ me: { mirror: true, soul: true, field: [{ slot: 0, mon: mon("m1", B, 0) }], hand: [B], deck: [B] } });
  const next = doom(s, 1, "m1");
  assert.equal(count(next.players[0].spent, B), 3, next.live);
  assert.equal(next.players[1].hp, 13, next.live);
});

test("Quái đã nằm mộ từ trước lúc gương án ngữ: không tính", () => {
  const s = board({ hand: [G], me: { spent: [B, A] }, foe: { spent: [B] } });
  const next = flush(D.castSpell(s, 0, null));
  assert.equal(next.players[0].soulMirror, true);
  assert.equal(next.players[0].hp, 16);
  assert.equal(next.players[1].hp, 16);
});

test("Về 0 máu: kết thúc ván", () => {
  const s = board({ me: { mirror: true, field: [{ slot: 0, mon: mon("m1", B, 0) }] }, foe: { hp: 1 } });
  const next = doom(s, 1, "m1");
  assert.equal(next.players[1].hp, 0, next.live);
  assert.equal(next.winner, 0);
});

test("Nổi gió '|souls' thổi gương về bộ: hết hiệu ứng", () => {
  const s = board({ me: { mirror: true, field: [{ slot: 0, mon: mon("m1", B, 0) }] }, foe: { field: [{ slot: 0, mon: mon("gio", "than-gio", 0) }] } });
  const blown = flush(D.useSkill({ ...s, turn: 1, round: 1 }, "gio", null, 0, false, "souls"));
  assert.ok(!blown.players[0].soulMirror, blown.live);
  const p = blown.players[0];
  assert.equal([...p.spellDeck, ...p.hand].filter((id) => id === G).length, 1, "lá về bộ (hoặc vừa rút lên tay)");
  const next = doom(blown, 1, "m1");
  assert.equal(next.players[1].hp, 16, "hết gương: quái chết không tính " + next.live);
});

test("Nổi gió '|souls' khi đối thủ không có gương: không thổi", () => {
  const s = board({ foe: { field: [{ slot: 0, mon: mon("gio", "than-gio", 0) }] } });
  const next = D.useSkill({ ...s, turn: 1, round: 1 }, "gio", null, 0, false, "souls");
  assert.notEqual(next.step, "respond", next.live);
});

test("Pháo kích '|souls' phá gương đối thủ: lá vào mộ chủ nó, đạn chết sau nên không tính với gương đó", () => {
  const s = board({ me: { field: [{ slot: 3, mon: mon("t", TURTLE, 3) }, { slot: 0, mon: mon("ammo", A, 0) }] }, foe: { mirror: true } });
  const next = flush(D.useSkill(s, "t", null, 0, false, "ammo|souls"));
  assert.ok(!next.players[1].soulMirror, next.live);
  assert.equal(count(next.players[1].spent, G), 1, "lá bị phá vào mộ đối thủ");
  assert.equal(count(next.players[0].spent, A), 1, "đạn vào mộ");
  assert.equal(next.players[1].hp, 16, "đạn chết sau khi gương vỡ: không tính");
});

test("Pháo kích '|souls' khi bên kia còn gương: đạn chết vẫn tính với gương còn lại", () => {
  const s = board({ me: { mirror: true, field: [{ slot: 3, mon: mon("t", TURTLE, 3) }, { slot: 0, mon: mon("ammo", A, 0) }] }, foe: { mirror: true } });
  const next = flush(D.useSkill(s, "t", null, 0, false, "ammo|souls"));
  assert.ok(!next.players[1].soulMirror && next.players[0].soulMirror, next.live);
  assert.equal(next.players[1].hp, 15, next.live);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
