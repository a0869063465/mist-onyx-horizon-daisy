// Luật Giải thoát linh hồn (chủ game 03/12): phép chậm 1 mana, chỉ dùng khi mộ đối thủ có quái; nổ thì xoá quái trong mộ
// cả 2 bên và huỷ mọi lá cùng tên trên tay, trong bộ bài, trên sân của cả 2 bên (không vào mộ). Về sau chết vẫn vào mộ.
// Chạy từ thư mục repo: node scripts/release-rules.mjs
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
const K = "rong-con";

const mon = (uid, cardId, slot) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });

function board({ mySpent = [], foeSpent = [], myField = [], foeField = [], myHand = [], foeHand = [], myDeck = [], foeDeck = [], orb = 3 } = {}) {
  const s = D.createDuel({ monsters: [A, A, A], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand: [R], tolls: [false], reserve: myHand.map(pile), monsterDeck: myDeck.map(pile), order: undefined, spent: mySpent, field: field(myField), orb, flask: 0, stars: 2 }
      : { ...p, hand: [], tolls: [], reserve: foeHand.map(pile), monsterDeck: foeDeck.map(pile), order: undefined, spent: foeSpent, field: field(foeField), orb: 3, flask: 0, stars: 2 },
  );
  return { ...s, players, turn: 0, round: 1, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}

/** Thi triển rồi cả 2 bên bỏ qua cho chuỗi nổ. */
function resolve(s) {
  let next = D.castSpell(s, 0, null);
  for (let i = 0; i < 6 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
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

test("Mộ đối thủ không có quái: không dùng được (mộ mình có cũng không)", () => {
  const s = board({ mySpent: [A], foeSpent: ["hap-thu-ma-phap"] });
  assert.equal(D.releaseReady(s, 0), false);
  const next = D.castSpell(s, 0, null);
  assert.equal(next.players[0].hand.length, 1, "lá còn trên tay");
  assert.equal(next.players[0].orb, 3, "không trừ mana");
});

test("Mộ đối thủ có quái: dùng được ở lượt chính, là phép chậm (mở chuỗi, trừ 1 mana)", () => {
  const s = board({ foeSpent: [B] });
  assert.equal(D.releaseReady(s, 0), true);
  const next = D.castSpell(s, 0, null);
  assert.equal(next.step, "respond", "mở chuỗi");
  assert.equal(next.players[0].orb, 2);
});

test("Nổ: mộ 2 bên hết quái (lá phép trong mộ giữ), lá cùng tên trên tay/bộ bài/sân 2 bên bị huỷ, không vào mộ", () => {
  const s = board({
    mySpent: [K, "vong-xoay-bao-ho"],
    foeSpent: [B, B],
    myField: [mon("m1", B, 0), mon("m2", A, 1)],
    foeField: [mon("f1", K, 0), mon("f2", A, 1)],
    myHand: [B, A],
    foeHand: [K, A],
    myDeck: [B, K, A],
    foeDeck: [B, A],
  });
  const next = resolve(s);
  const [me, foe] = next.players;
  for (const p of [me, foe]) {
    assert.ok(!p.field.some((m) => m && (m.cardId === B || m.cardId === K)), "trên sân hết B, K: " + next.live);
    assert.ok(!p.reserve.some((c) => c.id === B || c.id === K), "trên tay hết B, K");
    assert.ok(!p.monsterDeck.some((c) => c.id === B || c.id === K), "trong bộ bài hết B, K");
    assert.ok(!(p.spent ?? []).some((id) => id === B || id === K), "mộ hết B, K (bị huỷ không vào mộ)");
  }
  assert.ok(me.field.some((m) => m?.cardId === A) && foe.field.some((m) => m?.cardId === A), "quái khác tên còn trên sân");
  assert.ok(me.reserve.some((c) => c.id === A) && foe.monsterDeck.some((c) => c.id === A), "lá khác tên còn trên tay/bộ bài");
  assert.ok(me.spent.includes("vong-xoay-bao-ho") && !me.spent.includes(R) && me.soulWall, "lá phép trong mộ giữ, lá Giải thoát án ngữ làm tường (08/12)");
  assert.equal((me.order ?? []).filter((k) => k === "monster").length, me.monsterDeck.length, "thứ tự rút khớp bộ bài");
});

test("Chỉ lúc đó: quái cùng tên lên sân rồi chết về sau vẫn vào mộ như thường", () => {
  const s = board({ foeSpent: [B] });
  const after = resolve(s);
  assert.equal(after.turn, 1, "phép chậm nhường lượt");
  // Lá B mới của mình lên sân sau đó, rồi đối thủ dùng Huỷ diệt lên nó: B vào mộ như thường.
  const set = { ...after, players: after.players.map((x, i) => (i === 0 ? { ...x, field: x.field.map((m, k) => (k === 0 ? mon("m9", B, 0) : m)) } : { ...x, hand: ["huy-diet"], tolls: [false], orb: 3 })) };
  let next = D.castSpell(set, 0, "m9");
  for (let i = 0; i < 6 && next.step === "respond"; i += 1) next = D.passResponse(next);
  assert.ok(next.players[0].spent.includes(B), "quái chết vào mộ: " + next.live);
});

test("Quái 5 sao trong mộ cũng được giải thoát", () => {
  const FIVE = "hiep-si-huyen-bi";
  const s = board({ foeSpent: [FIVE], foeDeck: [FIVE, A] });
  const next = resolve(s);
  assert.ok(!next.players[1].spent.includes(FIVE));
  assert.ok(!next.players[1].monsterDeck.some((c) => c.id === FIVE));
});

test("Lá chỉ dùng ở lượt chính, không đáp trong chuỗi", () => {
  const s = board({ foeSpent: [B] });
  const held = { ...s, step: "respond", hold: { priority: 0, passed: [false, false], blocker: null, blockerSkill: false, armed: null, seed: 1 }, pending: { kind: "spell", owner: 1, cardId: "mua-ma-thuat", target: null, source: null } };
  assert.equal(D.releaseReady(held, 0), false);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
