// Kiếm sĩ diệt rồng: Rút kiếm + Diệt rồng (chủ game 15/12). node scripts/slayer-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { bamOk } from "./bam-ok.mjs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = bamOk(await server.ssrLoadModule("/src/lib/duel.ts"));
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const SLAYER = "kiem-si-diet-rong";

const mon = (uid, cardId, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, dim: false, used: false, row: "front", ...extra };
};
function board(mine, theirs) {
  const s = D.createDuel({ monsters: ["soi-con", "soi-con", "soi-con"], spells: ["hap-thu-ma-phap"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, field: field(i === 0 ? mine : theirs), orb: 3, flask: 0, stars: 6, draws: 0, hand: [], tolls: [] }));
  return { ...s, mode: "test", players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3 };
}
const settle = (n) => {
  for (let i = 0; i < 10 && n.step === "respond" && n.hold; i += 1) n = D.passResponse(n);
  return n;
};
const find = (n, uid) => n.players.flatMap((p) => p.field).find((m) => m?.uid === uid) ?? null;
const hit = (s, a, d) => settle(D.attackMonster(s, a, d));
const calm = (n) => { for (let i = 0; i < 4 && n.counterAsk; i += 1) n = D.skipCounter(n); return n; };
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (e) { failed += 1; console.log("FAIL", name, "\n ", e.message); }
}

test("Catalog: 6 sao 1 mana 3/2/1/7", () => {
  const c = C.monsterCard(SLAYER);
  assert.deepEqual([c.stars, c.gems, c.atk, c.def, c.mdef, c.hp], [6, 1, 3, 2, 1, 7]);
});

test("Đánh quái thường: hồi 3 máu, +4 công cho đòn đó, bị đánh trả bình thường, công về 3", () => {
  const s = board([mon("k", SLAYER, { hp: 2 })], [mon("f", "soi-con", { hp: 9, maxHp: 9 })]);
  const n = hit(s, "k", "f");
  assert.equal(find(n, "f").hp, 9 - 7);
  assert.equal(find(n, "k").hp, 5, "hồi 3, đánh trả 1 bị thủ 2 chặn hết");
  assert.equal(find(n, "k").atk, 3);
  assert.match(n.log.join(" "), /Rút kiếm/);
});

test("Đánh rồng: nhân đôi (hồi 6, +8 công), rồng không đánh trả", () => {
  const s = board([mon("k", SLAYER, { hp: 1, def: 0 })], [mon("r", "rong-con", { hp: 20, maxHp: 20 })]);
  const n = hit(s, "k", "r");
  assert.equal(find(n, "r").hp, 20 - 11);
  assert.equal(find(n, "k").hp, 7, "hồi 6 (kẹp 7), không bị đánh trả");
  assert.equal(find(n, "k").atk, 3);
});

test("Quái thường đánh nó: Trả đòn có Rút kiếm (hồi 3, +4 công)", () => {
  const s = board([mon("f", "soi-con", { atk: 5, hp: 20, maxHp: 20 })], [mon("k", SLAYER, { hp: 6, maxHp: 7, def: 0 })]);
  let n = settle(D.attackMonster(s, "f", "k"));
  assert.equal(find(n, "k").hp, 1);
  assert.equal(n.counterAsk?.uid, "k", "được hỏi Trả đòn");
  n = settle(D.pickCounter({ ...n, players: n.players.map((p, i) => (i === 1 ? { ...p, orb: 3 } : p)) }, "phys"));
  assert.equal(find(n, "f").hp, 20 - 7);
  assert.equal(find(n, "k").hp, 4);
  assert.equal(find(n, "k").atk, 3);
});

test("Nó đánh rồng: rồng không được hỏi Trả đòn", () => {
  const s = board([mon("k", SLAYER)], [mon("r", "rong-con", { hp: 30, maxHp: 30 })]);
  const n = hit(s, "k", "r");
  assert.equal(n.counterAsk ?? null, null);
});

const robBoard = (dragon, slayer) => board([mon("r", "rong-con", dragon)], [mon("k", SLAYER, slayer)]);
const toRob = (s) => {
  let n = D.attackMonster(s, "r", "k");
  n = settle(n);
  return n;
};

test("Rồng đánh nó: hỏi cướp lượt trước khi đòn nổ", () => {
  const n = toRob(robBoard({ atk: 9 }, { hp: 3, def: 0 }));
  assert.equal(n.counterAsk?.uid, "k");
  assert.equal(n.counterAsk?.rob, true);
  assert.equal(find(n, "k").hp, 3, "đòn rồng chưa nổ");
});

test("Cướp lượt: tốn 1 mana, nhân đôi Rút kiếm, hạ rồng thì rồng không gây sát thương", () => {
  const s = robBoard({ atk: 9 }, { hp: 3, def: 0 });
  const orb = s.players[1].orb;
  const n = D.pickCounter(toRob(s), "phys");
  assert.equal(find(n, "r"), null, "rồng chết");
  assert.equal(find(n, "k").hp, 7, "hồi 6 (kẹp 7), không bị đánh");
  assert.equal(find(n, "k").atk, 3);
  assert.equal(n.players[1].orb, orb - 1);
  assert.equal(n.counterAsk ?? null, null);
  assert.equal(n.step, "main");
  assert.match(n.log.join(" "), /Rút kiếm \(Diệt rồng nhân đôi\)/);
});

test("Cướp lượt: rồng còn sống thì đánh tiếp, nó không Trả đòn lần nữa", () => {
  const n = D.pickCounter(toRob(robBoard({ atk: 4, hp: 30, maxHp: 30, mdef: 0 }, { hp: 7, def: 0 })), "phys");
  assert.equal(find(n, "r").hp, 30 - 11);
  assert.equal(find(n, "k").hp, 7 - 4);
  assert.equal(n.counterAsk ?? null, null);
  assert.equal(n.step, "main");
});

test("Không cướp lượt: rồng đánh như thường, không được Trả đòn sau, không mất mana", () => {
  const s = robBoard({ atk: 4, hp: 30, maxHp: 30 }, { hp: 7, def: 0 });
  const n = D.skipCounter(toRob(s));
  assert.equal(find(n, "k").hp, 3);
  assert.equal(find(n, "r").hp, 30);
  assert.equal(n.counterAsk ?? null, null);
  assert.equal(n.players[1].orb, s.players[1].orb);
  assert.equal(n.step, "main");
});

test("Thiếu mana: không hỏi, rồng đánh như thường", () => {
  let s = robBoard({ atk: 4, hp: 30, maxHp: 30 }, { hp: 7, def: 0 });
  s = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, orb: 0 } : p)) };
  const n = toRob(s);
  assert.equal(n.counterAsk ?? null, null);
  assert.equal(find(n, "k").hp, 3);
});

test("Quái không phải rồng đánh nó: không hỏi cướp lượt", () => {
  const s = board([mon("f", "soi-con", { atk: 2 })], [mon("k", SLAYER, { hp: 7, def: 0 })]);
  const n = settle(D.attackMonster(s, "f", "k"));
  assert.equal(n.counterAsk?.rob ?? false, false);
  assert.equal(find(n, "k").hp, 5, "đòn đã nổ, Trả đòn thường hỏi sau");
});

test("Đánh vào người: hồi 3 máu, gây 7", () => {
  const s = board([mon("k", SLAYER, { hp: 2 })], []);
  const n = settle(D.attackFace(s, "k"));
  assert.equal(n.players[1].hp, s.players[1].hp - 7);
  assert.equal(find(n, "k").hp, 5);
  assert.equal(find(n, "k").atk, 3);
});

test("Bị Giải giới: không Rút kiếm, rồng đánh trả bình thường", () => {
  const s = board([mon("k", SLAYER, { hp: 5, def: 0, disarm: { keep: {}, cut: 1 } })], [mon("r", "rong-con", { hp: 20, maxHp: 20 })]);
  const n = hit(s, "k", "r");
  assert.equal(n.counterAsk?.uid, "r", "rồng được Trả đòn như thường");
  assert.equal(find(n, "r").hp, 20 - 3);
});

await server.close();

// Diệt rồng với skill (chủ game 15/12): skill sát thương của rồng trúng nó (đơn hoặc lan) cũng hỏi cướp lượt.
const FIRE = "rong-phun-hoa-cau";
const fireBoard = (dragon, slayer, more = []) => board([mon("r", FIRE, dragon)], [mon("k", SLAYER, slayer), ...more]);
const fireAt = (s, target = "k") => settle(D.declareSkill(s, "r", target, 1));

test("Skill: Hoả cầu nhắm nó thì hỏi cướp lượt trước khi nổ", () => {
  const n = fireAt(fireBoard({ hp: 30, maxHp: 30 }, { hp: 5 }));
  assert.equal(n.counterAsk?.uid, "k");
  assert.equal(n.counterAsk?.rob, true);
  assert.equal(find(n, "k").hp, 5, "skill chưa nổ");
});

test("Skill: cướp lượt hạ rồng thì skill huỷ, tốn 1 mana", () => {
  const s = fireAt(fireBoard({ hp: 5, maxHp: 5, def: 0 }, { hp: 5 }));
  const orb = s.players[1].orb;
  const n = settle(D.pickCounter(s, "phys"));
  assert.equal(find(n, "r"), null, "rồng chết");
  assert.equal(find(n, "k").hp, 7, "hồi 6 (kẹp 7), skill không nổ");
  assert.equal(n.players[1].orb, orb - 1);
  assert.equal(n.counterAsk ?? null, null);
  assert.equal(n.pending ?? null, null);
});

test("Skill: cướp lượt mà rồng còn sống thì skill vẫn nổ, không Trả đòn lần hai", () => {
  const s = fireAt(fireBoard({ hp: 30, maxHp: 30, def: 0 }, { hp: 5, mdef: 0 }));
  const n = settle(D.pickCounter(s, "phys"));
  assert.equal(find(n, "r").hp, 30 - 11);
  assert.ok(find(n, "k").hp < 7, "skill đã nổ lên nó");
  assert.equal(n.counterAsk ?? null, null);
});

test("Skill: không cướp lượt thì skill nổ, không Trả đòn sau", () => {
  const s = fireAt(fireBoard({ hp: 30, maxHp: 30 }, { hp: 5, mdef: 0 }));
  const orb = s.players[1].orb;
  const n = settle(D.skipCounter(s));
  assert.ok(find(n, "k").hp < 5, "skill đã nổ");
  assert.equal(find(n, "r").hp, 30);
  assert.equal(n.players[1].orb, orb);
  assert.equal(n.counterAsk ?? null, null);
});

test("Skill lan: Địa ngục lửa nhắm quái khác cùng hàng, nó vẫn được hỏi cướp lượt; quái kia vẫn Trả đòn như thường", () => {
  const curse = "loi-nguyen-cua-rong";
  const s0 = board([mon("r", curse, { hp: 40, maxHp: 40, def: 0 })], [mon("k", SLAYER, { hp: 7 }), mon("w", "soi-con", { hp: 9, maxHp: 9, def: 0, mdef: 0 })]);
  let n = settle(D.declareSkill(s0, "r", "w", 0));
  assert.equal(n.counterAsk?.uid, "k", "Kiếm sĩ bị lan trúng: hỏi cướp lượt");
  assert.equal(n.counterAsk?.rob, true);
  n = settle(D.pickCounter(n, "phys"));
  assert.equal(find(n, "r").hp, 40 - 11);
  assert.equal(n.counterAsk?.uid ?? null, "w", "Sói con Trả đòn như thường, Kiếm sĩ không lần hai");
});

console.log(failed ? `${failed} FAIL` : "ALL PASS");
process.exit(failed ? 1 : 0);
