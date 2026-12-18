// Băng rừng của Vua huyễn thú Gazelle (chủ game 14/12). node scripts/gazelle-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const GAZ = "vua-huyen-thu-gazelle";
const GAZ_HP = () => C.monsterCard(GAZ).hp; // 18/12: máu 3 -> 1, bài thử đọc theo lá
const FIRE = "kiem-si-lua-thieng";

const mon = (uid, cardId, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, dim: false, used: false, ...extra };
};
/** mine/theirs: mảng 6 ô. Bên 0 đang đi, Gazelle ở bên 1. */
function board(mine, theirs, orbs = [3, 1]) {
  const s = D.createDuel({ monsters: ["soi-con", "soi-con", "soi-con"], spells: ["hap-thu-ma-phap"] }, "test");
  const fill = (row) => Array.from({ length: 6 }, (_, i) => row[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, field: fill(i === 0 ? mine : theirs), orb: orbs[i], flask: 0, stars: 4, draws: 0, hand: [], tolls: [] }));
  return { ...s, mode: "test", players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3 };
}
const settle = (n) => {
  for (let i = 0; i < 8 && n.step === "respond" && n.hold; i += 1) n = D.passResponse(n);
  return n;
};
const find = (s, side, uid) => s.players[side].field.findIndex((m) => m?.uid === uid);
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (e) { failed += 1; console.log("FAIL", name, "\n ", e.message); }
}

test("Bị đánh tay: né, trả 1 mana, ra hàng trước, xám, đánh quái mạnh nhất hàng trước đối thủ", () => {
  const s = board([mon("a", "soi-con"), mon("b", "khong-lo-mot-mat")], [null, null, null, mon("g", GAZ)]);
  const n = settle(D.attackMonster(s, "a", "g"));
  const at = find(n, 1, "g");
  const g = n.players[1].field[at];
  assert.ok(at >= 0 && at < 3, `Gazelle ra hàng trước (ô ${at})`);
  assert.equal(g.hp, GAZ_HP(), "không mất máu");
  assert.ok(g.dim, "xám");
  assert.equal(n.players[1].orb, 0, "trả 1 mana");
  const big = n.players[0].field[1];
  const want = Math.max(0, 5 - C.monsterCard("khong-lo-mot-mat").def);
  assert.equal(big?.hp ?? 0, Math.max(0, C.monsterCard("khong-lo-mot-mat").hp - want), "đánh Khổng lồ (mạnh hơn Sói con)");
  assert.match(n.log.join(" "), /Băng rừng/);
});

test("Không đủ mana thì không né, chịu đòn", () => {
  const s = board([mon("a", "khong-lo-mot-mat")], [null, null, null, mon("g", GAZ)], [3, 0]);
  const n = settle(D.attackMonster(s, "a", "g"));
  const at = find(n, 1, "g");
  assert.ok(at < 0 || (n.players[1].field[at]?.hp ?? 0) < GAZ_HP(), "bị đánh trúng");
  assert.doesNotMatch(n.log.join(" "), /Băng rừng/);
});

test("Đã xám (né rồi) thì lần 2 không né", () => {
  const s = board([mon("a", "soi-con", { atk: 1 })], [mon("g", GAZ, { dim: true })], [3, 2]);
  const n = settle(D.attackMonster(s, "a", "g"));
  assert.equal(n.players[1].orb, 2, "không trả mana");
  assert.doesNotMatch(n.log.join(" "), /Băng rừng/);
});

test("Bị skill nhắm: né về hàng sau, vẫn đánh quái địch mạnh nhất dù nó ở hàng trước", () => {
  const s = board([mon("f", FIRE), null, null, mon("w", "soi-con")], [mon("g", GAZ)]);
  const n = settle(D.declareSkill(s, "f", "g", 0));
  const at = find(n, 1, "g");
  assert.ok(at >= 3, `Gazelle về hàng sau (ô ${at})`);
  assert.equal(n.players[1].field[at].hp, GAZ_HP(), "không mất máu");
  const fire = C.monsterCard(FIRE);
  assert.equal(n.players[0].field[0].hp, fire.hp - Math.max(0, 5 - fire.def), "đánh Kiếm sĩ lửa thiêng (mạnh nhất, hàng trước)");
  assert.equal(n.players[0].field[3]?.hp, C.monsterCard("soi-con").hp, "Sói con hàng sau không bị đánh");
});

test("Hàng sau đầy thì sang hàng trước khi bị skill", () => {
  const s = board([mon("f", FIRE)], [null, mon("g", GAZ), null, mon("x", "soi-con"), mon("y", "soi-con"), mon("z", "soi-con")]);
  const n = settle(D.declareSkill(s, "f", "g", 0));
  const at = find(n, 1, "g");
  assert.ok(at >= 0 && at < 3 && at !== 1, `nhảy sang ô trống khác ở hàng trước (ô ${at})`);
  assert.equal(n.players[1].field[at].hp, GAZ_HP(), "vẫn né");
});

test("Đứng sẵn ở hàng ưu tiên: vẫn phải nhảy sang 1 ô trống khác cùng hàng để né (chủ game 15/12)", () => {
  const s = board([mon("a", "soi-con")], [mon("g", GAZ)]);
  const n = settle(D.attackMonster(s, "a", "g"));
  const at = find(n, 1, "g");
  assert.ok(at > 0 && at < 3, `nhảy sang ô khác ở hàng trước (ô ${at})`);
  assert.equal(n.players[1].field[at].hp, GAZ_HP(), "né");
  assert.match(n.log.join(" "), /Băng rừng/);
});

test("Không còn ô trống nào để nhảy thì không né: chịu đòn, không tốn mana, không xám (chủ game 15/12)", () => {
  const full = [mon("g", GAZ), mon("p", "soi-con"), mon("q", "soi-con"), mon("x", "soi-con"), mon("y", "soi-con"), mon("z", "soi-con")];
  const s = board([mon("a", "khong-lo-mot-mat")], full, [3, 2]);
  const n = settle(D.attackMonster(s, "a", "g"));
  const at = find(n, 1, "g");
  assert.ok(at < 0 || (n.players[1].field[at]?.hp ?? 0) < GAZ_HP(), "bị đánh trúng");
  assert.equal(n.players[1].orb, 2, "không trả mana");
  assert.doesNotMatch(n.log.join(" "), /Băng rừng/);
});

await server.close();
console.log(failed ? `${failed} bài lỗi` : "gazelle-rules đạt");
process.exit(failed ? 1 : 0);
