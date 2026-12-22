// Chị em Harpie bị thu 1 con về tay thì cả 3 con về trong cùng việc đó, thành 1 lá Chị em Harpie (chủ game 22/12). Kiểm mọi
// đường đưa về tay / về bộ. Kèm: Cò quay của Thương quản long nổ xong không để kết quả né dính sang hành động kế tiếp.
// Chạy từ thư mục repo: node scripts/chi-em-ve-tay-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { bamOk } from "./bam-ok.mjs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = bamOk(await server.ssrLoadModule("/src/lib/duel.ts"));
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const KIN = "chi-em-harpie";
const card = (id) => C.monsterCard(id);
const pile = (id) => ({ id, hp: card(id).hp, maxHp: card(id).hp });
const mon = (uid, cardId, extra = {}) => {
  const c = card(cardId);
  assert.ok(c, cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, bleed: 0, vulnerable: 0, curse: false, noBlock: false, charge: 0, held: false, copy: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, dim: false, used: false, ...extra };
};
function board(mine, theirs, me = {}, them = {}) {
  const s = D.createDuel({ monsters: ["may-chem", "may-chem"], spells: ["phuc-kich"] }, "test");
  const row = (list) => Array.from({ length: 6 }, (_, i) => (list[i] ? { ...list[i], ...(i >= 3 ? { row: "back" } : {}) } : null));
  const base = { hand: [], tolls: [], reserve: [], monsterDeck: [], spellDeck: [], order: undefined, spent: [], orb: 3, flask: 0, stars: 7, draws: 1, mirror: 0, summons: 0, fresh: [], env: undefined, sea: false };
  const players = s.players.map((p, i) => ({ ...p, ...base, field: row(i === 0 ? mine : theirs), ...(i === 0 ? me : them) }));
  return { ...s, mode: "test", players, turn: 0, round: 0, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, gemCap: null, gemWarn: null, turns: 3, clock: 3 };
}
/** Bàn có 3 chị em ở sân `side` (triệu hồi thật), `rest` đặt vào các ô còn trống của sân kia. */
function trio(side, foes = [], extra = {}) {
  let s = board([], [], { reserve: [pile(KIN)] });
  s = D.summon(s, 0, 1);
  const field = s.players[0].field.map((m) => (m ? { ...m, dim: false, used: false } : m));
  const sisters = field.filter((m) => m?.kin);
  assert.equal(sisters.length, 3, s.live);
  const b = board(foes, foes);
  const players = b.players.map((p, at) => (at === side ? { ...p, field } : p));
  if (extra.players) extra.players(players);
  return { s: { ...b, seq: s.seq + 10, players }, uids: sisters.map((m) => m.uid) };
}
const onField = (s, side) => s.players[side].field.filter((m) => m?.kin).length;
/** Cả 3 đã rời sân, đúng 1 lá Chị em Harpie ở `zone`, không vào mộ. */
function allHome(s, side, zone = "reserve") {
  assert.equal(onField(s, side), 0, `còn chị em trên sân: ${s.log.slice(-4).join(" / ")}`);
  assert.equal(s.players[side][zone].filter((c) => c.id === KIN).length, 1, `${zone}: ${s.players[side][zone].map((c) => c.id)}`);
  assert.ok(!(s.players[side].spent ?? []).some((id) => id === KIN || id.startsWith("harpie")), "không vào mộ");
}
const ready = (s) => ({ ...s, turn: 0, step: "main" });
const passAll = (s) => {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  return s;
};

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.stack.split("\n").slice(0, 6).join("\n  ")); }
}

test("Hoán vị từ trường (nam châm) đẩy 1 lá: cả 3 về tay ngay trong việc đó", () => {
  for (let n = 0; n < 3; n += 1) {
    const { s, uids } = trio(1);
    const ask = { ...ready(s), magnetAsk: [{ side: 0, from: D.MAG_ALPHA, kind: "swap" }] };
    const code = D.magnetChoices(ask).find((row) => row.verb === "hand" && row.uid === uids[n])?.code;
    assert.ok(code, "có lựa chọn đẩy");
    const done = D.answerMagnet(ask, code);
    allHome(done, 1);
    assert.ok(done.players[1].shown?.includes(KIN), "về tay ngửa");
  }
});

test("Hoán vị từ trường đổi hàng 1 lá: 3 lá vẫn trên sân", () => {
  const { s, uids } = trio(1);
  const ask = { ...ready(s), magnetAsk: [{ side: 0, from: D.MAG_ALPHA, kind: "swap" }] };
  const code = D.magnetChoices(ask).find((row) => row.verb === "row" && row.uid === uids[0])?.code;
  if (code) assert.equal(onField(D.answerMagnet(ask, code), 1), 3);
});

test("Hoán vị từ trường của Valkyrion: đẩy 1 lá hoặc chọn 2 lá cùng nhóm đều cho cả 3 về tay", () => {
  const VALK = "chien-binh-nam-cham-valkyrion";
  const skill = card(VALK).skills?.length ?? 0;
  for (const count of [1, 2]) {
    let hit = false;
    const { s, uids } = trio(1, [mon("v", VALK)]);
    for (let index = 0; index <= Math.max(3, skill); index += 1) {
      const next = D.useSkill(ready(s), "v", uids[0], index, false, uids.slice(0, count).map((uid) => `${uid}=hand`).join(","));
      if (onField(next, 1) === 3) continue;
      hit = true;
      allHome(next, 1);
      assert.equal(next.players[0].orb, s.players[0].orb - 1, "tốn 1 mana");
      break;
    }
    assert.ok(hit, `dùng được với ${count} lá`);
  }
});

test("Thế thân của shien: 1 lá bị nhắm về tay thì cả 3 về, Thế thân đứng vào ô đó", () => {
  const { s, uids } = trio(1, [mon("a", "may-chem", { hp: 40, maxHp: 40, atk: 9 })], { players: (p) => { p[1] = { ...p[1], reserve: [pile("the-than-cua-shien")] }; } });
  let next = D.attackMonster(ready(s), "a", uids[0]);
  for (let i = 0; i < 4 && next.step === "respond" && next.hold?.priority !== 1; i += 1) next = D.passResponse(next);
  assert.ok(D.canStandHand(next, 1), next.live);
  next = D.standIn(next, 0);
  allHome(next, 1);
  assert.ok(next.players[1].field.some((m) => m?.cardId === "the-than-cua-shien"));
  passAll(next);
});

test("Hoán đổi 1 lá với quái dự bị: cả 3 về tay, quái dự bị đứng vào ô đó", () => {
  const { s, uids } = trio(0, [], { players: (p) => { p[0] = { ...p[0], reserve: [pile("may-chem")] }; } });
  const next = D.pickSwap({ ...ready(s), swap: { first: `f:${uids[1]}`, side: 0 } }, "r:0");
  allHome(next, 0);
  assert.equal(next.players[0].field.filter((m) => m?.cardId === "may-chem").length, 1, next.live);
});

test("Phủ sương mù đổi 1 lá: cả 3 về bộ bài", () => {
  const { s, uids } = trio(0, [], { players: (p) => { p[0] = { ...p[0], monsterDeck: [pile("may-chem")] }; } });
  const next = D.answerFog({ ...ready(s), fogAsk: { side: 0, uid: uids[2], picks: [0] } }, 0);
  allHome(next, 0, "monsterDeck");
});

test("Thu hồi quái thú: cả 3 về thành 1 lá", () => {
  const { s } = trio(0, [], { players: (p) => { p[0] = { ...p[0], hand: ["thu-hoi-quai-thu"], tolls: [false] }; } });
  const next = passAll(D.castSpell(ready(s), 0, null));
  assert.equal(onField(next, 0), 0, next.live);
  assert.equal([...next.players[0].reserve, ...next.players[0].monsterDeck].filter((c) => c.id === KIN).length, 1);
});

test("Cò quay nổ xong: sổ né sạch, loé né gắn đúng việc đó", () => {
  let rolled = 0;
  for (let i = 0; i < 40; i += 1) {
    let s = D.declareSkill(board([mon("g", "thuong-quan-long")], [mon("l", "chien-binh-ky-nhong", { hp: 60, maxHp: 60 }), mon("t", "tho-den-tinh-nghich", { hp: 60, maxHp: 60 })]), "g", null, 0);
    s = passAll(s);
    if (s.reel?.phase === "wait") s = D.pullReel(s);
    const before = s.dodge?.id ?? 0;
    s = D.settleReel(s);
    const left = D.apart(null, () => null).carry;
    assert.deepEqual(left.maps[0], [], "không còn kết quả né");
    assert.deepEqual(left.lists[0], [], "không còn loé né chờ");
    if ((s.dodge?.id ?? 0) !== before) rolled += 1;
  }
  assert.ok(rolled > 0, "có lần né trong 40 lần nổ");
});

console.log(failed ? `${failed} bài hỏng` : "Tất cả đạt");
await server.close();
process.exit(failed ? 1 : 0);
