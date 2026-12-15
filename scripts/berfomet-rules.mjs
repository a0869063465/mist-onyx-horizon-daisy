// Berfomet (chủ game 15/12): Cuồng nộ. node scripts/berfomet-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const B = "berfomet";
const PLAIN = "soi-con";

const mon = (uid, cardId, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, dim: false, used: false, ...extra };
};
const brute = (uid, atk, extra = {}) => mon(uid, PLAIN, { atk, def: 0, mdef: 0, hp: 20, maxHp: 20, ...extra });
// mine/theirs: mảng [slot, quái]
function board(mine, theirs) {
  const s = D.createDuel({ monsters: ["soi-con", "soi-con", "soi-con"], spells: ["hap-thu-ma-phap"] }, "test");
  const field = (rows) => {
    const f = Array.from({ length: 6 }, () => null);
    for (const [slot, m] of rows) f[slot] = { ...m, ...(slot >= 3 ? { row: "back" } : {}) };
    return f;
  };
  const players = s.players.map((p, i) => ({ ...p, field: field(i === 0 ? mine : theirs), orb: 3, flask: 0, stars: 4, draws: 0, hand: [], tolls: [] }));
  return { ...s, mode: "test", players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3 };
}
function settle(n) {
  for (let i = 0; i < 8 && n.step === "respond" && n.hold; i += 1) n = D.passResponse(n);
  return n;
}
// answer: "skip" bỏ Trả đòn, "pick" Trả đòn.
function fight(s, a, d, answer = "skip") {
  let n = settle(D.attackMonster(s, a, d));
  if (n.counterAsk) n = settle(answer === "pick" ? D.pickCounter(n, "phys") : D.skipCounter(n));
  return n;
}
const find = (s, uid) => s.players.flatMap((p) => p.field).find((m) => m?.uid === uid) ?? null;
const stats = (s, uid) => {
  const side = s.players[0].field.some((m) => m?.uid === uid) ? 0 : 1;
  return D.visibleStats(find(s, uid), s.players[side].field);
};
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (e) { failed += 1; console.log("FAIL", name, "\n ", e.message); }
}

test("Thủ 3 bị đánh 2 (không đánh trả được): thủ còn 1, công 5, máu không mất", () => {
  const n = fight(board([[0, brute("a", 2)]], [[3, mon("b", B)]]), "a", "b");
  const st = stats(n, "b");
  assert.equal(st.def, 1);
  assert.equal(st.atk, 5);
  assert.equal(find(n, "b").hp, 3);
});

test("Cộng dồn qua 2 lần bị đánh, rồi đánh: đòn phép bằng công đã tích, sau đó về lại 3/3", () => {
  let s = board([[0, brute("a", 2)], [1, brute("a2", 2)]], [[3, mon("b", B)]]);
  s = fight(s, "a", "b");
  s = fight({ ...s, turn: 0, step: "main" }, "a2", "b");
  let st = stats(s, "b");
  assert.equal(st.def, 0, "thủ 3 chặn 2 rồi chặn 1");
  assert.equal(st.atk, 6);
  assert.equal(find(s, "b").hp, 2);
  // Berfomet đánh lại quái 0 phòng ngự.
  const players = s.players.map((p, i) => ({ ...p, field: p.field.map((m) => (m ? { ...m, dim: false, used: false } : m)) }));
  const t = fight({ ...s, players, turn: 1, round: 1, step: "main", pending: null, hold: null }, "b", "a");
  assert.equal(find(t, "a").hp, 20 - 6, t.log.slice(-3).join(" | ") + " / " + t.live);
  st = stats(t, "b");
  assert.equal(st.atk, 3);
  assert.equal(st.def, 3);
  assert.equal(find(t, "b").wrath, undefined);
});

test("Không đánh trả, không Trả đòn (chủ game 15/12): công đã tích giữ tới đòn tấn công của nó", () => {
  const s0 = board([[0, brute("a", 2)]], [[0, mon("b", B)]]);
  const n0 = settle(D.attackMonster({ ...s0, players: s0.players.map((p) => ({ ...p, orb: 5 })) }, "a", "b"));
  assert.equal(n0.counterAsk ?? null, null, "không hỏi Trả đòn");
  assert.equal(find(n0, "a").hp, 20, "không đánh trả");
  assert.equal(n0.players[1].orb, 5, "không trừ mana");
  const st = stats(n0, "b");
  assert.equal(st.atk, 5);
  assert.equal(st.def, 1);
});

test("Sát thương phép chặn bằng thủ phép", () => {
  const n = fight(board([[0, brute("a", 2, { horn: undefined })]], [[3, mon("b", B)]]), "a", "b");
  assert.ok(find(n, "b"));
  const mage = board([[0, mon("m", "dong-ho-hung-bao", { atk: 2, hp: 20, maxHp: 20, def: 0, mdef: 0 })]], [[3, mon("b", B)]]);
  const m = fight(mage, "m", "b");
  const st = stats(m, "b");
  assert.equal(st.mdef, 1);
  assert.equal(st.def, 3);
  assert.equal(st.atk, 5);
});

test("Chết khi chưa kịp đánh: đòn cuối lên quái địch mạnh nhất bằng công đã tích", () => {
  const big = mon("big", PLAIN, { atk: 1, def: 0, mdef: 0, hp: 20, maxHp: 20 });
  const n = fight(board([[0, brute("a", 7, { hp: 5, maxHp: 5 })], [1, big]], [[3, mon("b", B)]]), "a", "b");
  assert.equal(find(n, "b"), null);
  // công 3 + chặn 3 = 6, đòn đánh phép, quái mạnh nhất là big (20 máu).
  assert.equal(find(n, "big").hp, 14);
  assert.equal(find(n, "a").hp, 5);
  assert.match(n.log.join(" "), /Cuồng nộ: Berfomet ra đòn cuối cùng lên Sói con, gây 6 sát thương phép/);
});

test("Chết mà chưa tích được công (thủ 0): không ra đòn cuối", () => {
  const n = fight(board([[0, brute("a", 9)], [1, brute("big", 1)]], [[3, mon("b", B, { def: 0 })]]), "a", "b");
  assert.equal(find(n, "b"), null);
  assert.equal(find(n, "big").hp, 20);
  assert.doesNotMatch(n.log.join(" "), /Cuồng nộ/);
});

// Chimera (chủ game 15/12): Cuồng nộ như Berfomet + Hỗn thú (tấn công thì phòng ngự về 0, +50% tổng thủ + thủ phép vào công).
const CH = "chimera";
test("Chimera: Hỗn thú đánh quái, công 2 + 4 = 6, Trả đòn đến sau khi phòng ngự đã về lại", () => {
  const s0 = board([[0, mon("c", CH)]], [[0, brute("x", 1)]]);
  const n = fight({ ...s0, players: s0.players.map((p) => ({ ...p, orb: 5 })) }, "c", "x", "pick");
  assert.equal(find(n, "x").hp, 20 - 6, n.log.slice(-3).join(" | "));
  assert.equal(find(n, "c").hp, 6, "Trả đòn đến sau đòn của Chimera: phòng ngự đã về 4, chặn hết 1");
  const st = stats(n, "c");
  // Cuồng nộ: thủ chặn 1 của đòn Trả đòn nên thủ 3, công 3.
  assert.equal(st.atk, 3);
  assert.equal(st.def, 3);
  assert.equal(st.mdef, 4);
});

test("Chimera: không đánh trả, Cuồng nộ tích công rồi Hỗn thú cộng thêm", () => {
  let s = fight(board([[0, brute("a", 2)]], [[0, mon("c", CH)]]), "a", "c");
  assert.equal(find(s, "a").hp, 20, "không đánh trả");
  let st = stats(s, "c");
  assert.equal(st.def, 2);
  assert.equal(st.atk, 4);
  const players = s.players.map((p) => ({ ...p, field: p.field.map((m) => (m ? { ...m, dim: false, used: false } : m)) }));
  const t = fight({ ...s, players, turn: 1, round: 1, step: "main", pending: null, hold: null }, "c", "a");
  // công 2 + Cuồng nộ 2 + Hỗn thú round((2 + 4) / 2) = 3
  assert.equal(find(t, "a").hp, 20 - 7, t.log.slice(-3).join(" | "));
  st = stats(t, "c");
  assert.equal(st.atk, 2);
  assert.equal(st.def, 4);
  assert.equal(find(t, "c").wrath, undefined);
  assert.equal(find(t, "c").beast, undefined);
});

test("Chimera: đánh thẳng người chơi cũng có Hỗn thú", () => {
  const s0 = board([[0, mon("c", CH)]], []);
  const hp0 = s0.players[1].hp;
  const n = settle(D.attackFace(s0, "c"));
  assert.equal(n.players[1].hp, hp0 - 6, n.log.slice(-3).join(" | "));
  const st = stats(n, "c");
  assert.equal(st.atk, 2);
  assert.equal(st.def, 4);
});

await server.close();
console.log(failed ? `${failed} bài lỗi` : "berfomet-rules đạt");
process.exit(failed ? 1 : 0);
