// Luật tường thành Giải thoát linh hồn (chủ game 07–08/12): lá nổ xong án ngữ ô thành (mỗi bên tối đa 1); còn ít nhất
// 1 tường thì quái chết kéo mọi lá cùng tên của CHỦ nó (tay, sân, bộ bài) xuống mộ; Pháo kích "|soul" phá tường.
// Chạy từ thư mục repo: node scripts/soul-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const R = "giai-thoat-linh-hon";
const A = "khong-lo-mot-mat";
const B = "phu-thuy-ti-hon";
const TURTLE = "rua-may-ban-da";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, row: slot < 3 ? undefined : "back", dim: false, used: false, ...extra };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });

function board({ me = {}, foe = {}, hand = [] } = {}) {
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
    soulWall: o.wall || undefined,
    orb: 5,
    flask: 0,
    stars: 5,
    draws: 0,
  });
  const players = s.players.map((p, i) => (i === 0 ? shape(p, me, hand) : shape(p, foe, [])));
  return { ...s, mode: "test", players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3 };
}
const flush = (s) => {
  let next = s;
  for (let i = 0; i < 8 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
};
const count = (list, id) => list.filter((x) => x === id).length;

/** Đối thủ (bên 1) dùng Huỷ diệt lên quái `uid` của mình (bên 0). */
function killMine(s, uid) {
  const set = { ...s, turn: 1, step: "main", players: s.players.map((p, i) => (i === 1 ? { ...p, hand: ["huy-diet"], tolls: [false], orb: 5 } : p)) };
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

test("Nổ xong: lá án ngữ ô thành (không vào mộ), tường chiếm 1 ô thành", () => {
  const s = board({ hand: [R], foe: { spent: [B] } });
  const next = flush(D.castSpell(s, 0, null));
  assert.equal(next.players[0].soulWall, true, next.live);
  assert.equal(count(next.players[0].spent, R), 0, "lá không vào mộ");
  assert.equal(D.soulWallActive(next), true);
});

test("Lá thứ 2 cùng bên vẫn nổ, nhưng không thêm tường (vào mộ như thường)", () => {
  const s = board({ hand: [R], me: { wall: true }, foe: { spent: [B] } });
  const next = flush(D.castSpell(s, 0, null));
  assert.equal(next.players[0].soulWall, true);
  assert.equal(count(next.players[0].spent, R), 1, "lá thứ 2 vào mộ");
  assert.ok(!next.players[1].spent.includes(B), "vẫn giải thoát mộ: " + next.live);
});

test("Có tường: quái chết kéo lá cùng tên của chủ nó (tay, sân, bộ bài) xuống mộ chủ đó; lá đối thủ không đụng", () => {
  const s = board({
    me: { wall: true, field: [{ slot: 0, mon: mon("m1", B, 0) }, { slot: 1, mon: mon("m2", B, 1) }, { slot: 2, mon: mon("m3", A, 2) }], hand: [B, A], deck: [B, A, B] },
    foe: { field: [{ slot: 0, mon: mon("f1", B, 0) }], hand: [B], deck: [B] },
  });
  const next = killMine(s, "m1");
  const me = next.players[0];
  const foe = next.players[1];
  assert.ok(!me.field.some((m) => m?.cardId === B), "sân mình hết B: " + next.live);
  assert.ok(!me.reserve.some((c) => c.id === B) && !me.monsterDeck.some((c) => c.id === B), "tay/bộ bài mình hết B");
  assert.equal(count(me.spent, B), 5, "5 lá B vào mộ mình (2 sân + 1 tay + 2 bộ bài)");
  assert.ok(me.field.some((m) => m?.uid === "m3") && me.reserve.some((c) => c.id === A) && me.monsterDeck.some((c) => c.id === A), "lá khác tên giữ");
  assert.equal((me.order ?? []).filter((k) => k === "monster").length, me.monsterDeck.length, "thứ tự rút khớp bộ bài");
  assert.ok(foe.field.some((m) => m?.uid === "f1") && foe.reserve.some((c) => c.id === B) && foe.monsterDeck.some((c) => c.id === B), "lá B của đối thủ giữ");
});

test("Tường của đối thủ cũng tính: quái mình chết vẫn kéo", () => {
  const s = board({ me: { field: [{ slot: 0, mon: mon("m1", B, 0) }], hand: [B] }, foe: { wall: true } });
  const next = killMine(s, "m1");
  assert.equal(count(next.players[0].spent, B), 2, next.live);
});

test("Không có tường: quái chết vào mộ như thường, không kéo", () => {
  const s = board({ me: { field: [{ slot: 0, mon: mon("m1", B, 0) }], hand: [B], deck: [B] } });
  const next = killMine(s, "m1");
  assert.equal(count(next.players[0].spent, B), 1, next.live);
  assert.ok(next.players[0].reserve.some((c) => c.id === B) && next.players[0].monsterDeck.some((c) => c.id === B));
});

test("Pháo kích '|soul' phá tường đối thủ: lá vào mộ chủ nó; bên kia còn tường thì hiệu ứng còn", () => {
  const s = board({
    me: { wall: true, field: [{ slot: 3, mon: mon("t", TURTLE, 3) }, { slot: 0, mon: mon("ammo", A, 0) }], deck: [A] },
    foe: { wall: true },
  });
  const next = flush(D.useSkill(s, "t", null, 0, false, "ammo|soul"));
  assert.equal(next.players[1].soulWall ?? false, false, next.live);
  assert.equal(count(next.players[1].spent, R), 1, "lá bị phá vào mộ đối thủ");
  assert.equal(D.soulWallActive(next), true, "tường mình còn nên hiệu ứng còn");
  assert.ok(!next.players[0].monsterDeck.some((c) => c.id === A), "đạn chết kéo lá cùng tên trong bộ bài mình");
});

test("Phá tường cuối cùng: hiệu ứng tắt", () => {
  const s = board({ me: { field: [{ slot: 3, mon: mon("t", TURTLE, 3) }, { slot: 0, mon: mon("ammo", A, 0) }], deck: [A] }, foe: { wall: true } });
  const next = flush(D.useSkill(s, "t", null, 0, false, "ammo|soul"));
  assert.equal(D.soulWallActive(next), false, next.live);
  // Chủ game 08/12: tường vỡ xong, hiệu ứng hết rồi đạn mới chết, nên không kéo.
  assert.ok(next.players[0].monsterDeck.some((c) => c.id === A), "tường cuối vỡ trước: đạn chết không kéo");
  assert.equal(next.players[1].spent.filter((x) => x === R).length, 1, "lá bị phá vào mộ đối thủ");
  const after = killMine({ ...next, players: next.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map((m, k) => (k === 1 ? mon("m9", B, 1) : m)), reserve: [pile(B)] } : p)) }, "m9");
  assert.ok(after.players[0].reserve.some((c) => c.id === B), "hết tường: quái chết không kéo: " + after.live);
});

test("Pháo kích '|soul' khi đối thủ không có tường: không bắn", () => {
  const s = board({ me: { field: [{ slot: 3, mon: mon("t", TURTLE, 3) }, { slot: 0, mon: mon("ammo", A, 0) }] } });
  const next = flush(D.useSkill(s, "t", null, 0, false, "ammo|soul"));
  assert.ok(next.players[0].field.some((m) => m?.uid === "ammo"), next.live);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
