// Long thần hoàn đổi 13/12: Bạch hổ đóng băng 1 lượt + tắt skill bị động; Kiếm vương chỉ xoá phòng ngự + xuyên chặn
// (đòn đánh tay); từ 4 sao dạng sau ra nhiều hơn dạng đầu 133%.
// Chạy từ thư mục repo: node scripts/dragon-forms-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { bamOk } from "./bam-ok.mjs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = bamOk(await server.ssrLoadModule("/src/lib/duel.ts"));
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const DRAGON = D.DRAGON;
const TIGER = D.DRAGON_CARDS.tiger;
const BLADE = D.DRAGON_HIGH_CARDS.blade;
const ONE = "khong-lo-mot-mat";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, ...(slot >= 3 ? { row: "back" } : {}), dim: false, used: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, copy: false, ...extra };
};
const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
const dragon = (guise, extra = {}) => mon("d1", DRAGON, 0, { atk: 6, def: 1, mdef: 1, hp: 9, maxHp: 9, guise: { id: guise }, dragon: { last: 1, up: true }, ...extra });
const foe = (uid, extra = {}) => mon(uid, ONE, 0, { atk: 1, def: 2, mdef: 2, hp: 3, maxHp: 3, ...extra });

function board({ myField = [], foeField = [], stars = 3 } = {}) {
  const s = D.createDuel({ monsters: [ONE, ONE, ONE], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const clock = s.clock ?? 1;
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand: [], tolls: [], reserve: [], order: undefined, spent: [], field: field(myField), orb: 3, flask: 0, stars, summons: 0 }
      : { ...p, hand: [], tolls: [], reserve: [], order: undefined, spent: [], field: field(foeField), orb: 3, flask: 0, stars: 3 },
  );
  return { ...s, clock, players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
function resolve(s) {
  let next = s;
  for (let i = 0; i < 8 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
}
const find = (s, uid) => s.players.flatMap((p) => p.field).find((x) => x?.uid === uid) ?? null;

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

test("Bạch hổ: đòn chờ trong chuỗi thì quái bị nhắm tắt skill bị động, không mất phòng ngự", () => {
  const s = board({ myField: [dragon(TIGER)], foeField: [foe("f1", { hp: 20, maxHp: 20 })] });
  const a = D.attackMonster(s, "d1", "f1");
  const t = find(a, "f1");
  assert.ok(t.foil, "có flow");
  assert.notEqual(t.foil.mute, false, "tắt bị động");
  assert.equal(t.foil.blade, false, "không xoá phòng ngự");
});

test("Bạch hổ: đánh xong quái bị đánh đóng băng 1 lượt, phòng ngự vẫn trừ", () => {
  const s = board({ myField: [dragon(TIGER)], foeField: [foe("f1", { hp: 20, maxHp: 20 })] });
  const r = resolve(D.attackMonster(s, "d1", "f1"));
  const t = find(r, "f1");
  assert.equal(t.stun, 1);
  assert.equal(t.stunBy, "frost");
  assert.equal(t.hp, 20 - (6 - 2), "công 6 trừ thủ 2");
  assert.ok(!t.foil, "flow mất");
});

test("Kiếm vương: flow chỉ xoá phòng ngự, không tắt bị động", () => {
  const s = board({ myField: [dragon(BLADE)], foeField: [foe("f1", { hp: 20, maxHp: 20 })] });
  const a = D.attackMonster(s, "d1", "f1");
  const t = find(a, "f1");
  assert.ok(t.foil);
  assert.equal(t.foil.blade, true);
  assert.equal(t.foil.mute, false);
});

test("Kiếm vương: hạ quái thì sát thương dư vào người chơi (xuyên chặn)", () => {
  const s = board({ myField: [dragon(BLADE)], foeField: [foe("f1")] });
  const hp = s.players[1].hp;
  const r = resolve(D.attackMonster(s, "d1", "f1"));
  assert.equal(find(r, "f1"), null, "quái bị hạ");
  // Phòng ngự bị xoá: 6 sát thương vào quái 3 máu, dư 3.
  assert.equal(r.players[1].hp, hp - 3);
  assert.ok(r.log.some((l) => /Xuyên chặn gây 3/.test(typeof l === "string" ? l : l.text ?? "")), "dòng thông báo Xuyên chặn");
});

test("Kiếm vương: không hạ được quái thì không xuyên", () => {
  const s = board({ myField: [dragon(BLADE)], foeField: [foe("f1", { hp: 20, maxHp: 20 })] });
  const hp = s.players[1].hp;
  const r = resolve(D.attackMonster(s, "d1", "f1"));
  assert.equal(r.players[1].hp, hp);
});

test("Dạng khác (Cuồng quyền) không xuyên chặn, không flow", () => {
  const s = board({ myField: [dragon(D.DRAGON_CARDS.fist)], foeField: [foe("f1", { def: 0 })] });
  const hp = s.players[1].hp;
  const a = D.attackMonster(s, "d1", "f1");
  assert.ok(!find(a, "f1").foil);
  const r = resolve(a);
  assert.equal(r.players[1].hp, hp);
});

test("Kiếm vương: Trả đòn hạ kẻ đánh thì cũng xuyên chặn", () => {
  let u = board({ myField: [dragon(BLADE, { hp: 20, maxHp: 20 })], foeField: [foe("f1", { atk: 1 })] });
  u = { ...u, turn: 1, round: 1 };
  const hp = u.players[1].hp;
  u = D.attackMonster(u, "f1", "d1");
  for (let n = 0; n < 4 && u.step === "respond"; n += 1) u = D.passResponse(u);
  if (u.counterAsk) u = D.pickCounter(u, "phys");
  for (let n = 0; n < 4 && u.step === "respond"; n += 1) u = D.passResponse(u);
  assert.equal(find(u, "f1"), null, "kẻ đánh bị hạ: " + u.live);
  assert.equal(u.players[1].hp, hp - 3);
});

test("Tỉ lệ dạng từ 4 sao: dạng sau ~57%, dạng đầu ~43%", () => {
  const s = board({ stars: 4 });
  const high = new Set(Object.values(D.DRAGON_HIGH_CARDS));
  let hi = 0, lo = 0;
  const N = 30000;
  for (let i = 0; i < N; i += 1) {
    const picks = D.dragonOffer(s, 0);
    assert.equal(picks.length, 3);
    assert.equal(new Set(picks).size, 3);
    for (const id of picks) (high.has(id) ? hi++ : lo++);
  }
  const pHi = hi / 3 / N, pLo = lo / 3 / N;
  assert.ok(Math.abs(pHi - 0.571) < 0.015, `dạng sau ${pHi}`);
  assert.ok(Math.abs(pLo - 0.429) < 0.015, `dạng đầu ${pLo}`);
});

test("Dưới 4 sao: mời đủ 3 dạng đầu (chủ game 18/12)", () => {
  const s = board({ stars: 3 });
  const high = new Set(Object.values(D.DRAGON_HIGH_CARDS));
  for (let i = 0; i < 200; i += 1) {
    const picks = D.dragonOffer(s, 0);
    assert.equal(picks.length, 3);
    assert.ok(picks.every((id) => !high.has(id)));
  }
});

await server.close();
console.log(failed ? `${failed} FAIL` : "ALL PASS");
process.exit(failed ? 1 : 0);
