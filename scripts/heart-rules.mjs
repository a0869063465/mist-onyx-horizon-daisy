// Luật vòng/token/6 ô (chủ game 28/10): chạy duel.ts thật qua Vite SSR. Chạy từ thư mục repo: node scripts/round-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
import assert2 from "node:assert/strict";
const H = "trai-tim-thien-su";
const DECK = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con"], spells: ["vong-xoay-bao-ho", "soi-xich-dia-nguc"] };
function board(mine, theirs) {
  let s = D.createDuel(DECK, "test");
  for (const [side, spots] of [[0, mine], [1, theirs]]) {
    const field = Array(6).fill(null);
    for (const [slot, [id, stats]] of Object.entries(spots)) {
      s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, field: Array(6).fill(null) } : p)) }, side, id, true);
      field[Number(slot)] = { ...s.players[side].field[0], dim: false, ...(stats ?? {}) };
    }
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field, hand: [], tolls: [], orb: 8, flask: 0, stars: 4 } : p)) };
  }
  return { ...s, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}
const give = (s, side, ids) => ({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, hand: [...p.hand, ...ids], tolls: [...(p.tolls ?? []), ...ids.map(() => false)] } : p)) });
const at = (s, side, slot) => s.players[side].field[slot];
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Lượt chính: giải trừ trạng thái bất lợi, hồi đầy máu, không Bất khả xâm phạm (không bị nhắm)", () => {
  let s = board({ 0: ["may-chem", { hp: 2, maxHp: 6, stun: 3, bleed: 2, chain: 2 }] }, { 0: ["khong-lo-mot-mat"] });
  s = give(s, 0, [H]);
  const next = D.castSpell(s, 0, at(s, 0, 0).uid);
  const mon = at(next, 0, 0);
  assert.equal(mon.hp, 6, next.live);
  assert.equal(mon.stun, 0);
  assert.equal(mon.bleed, 0);
  assert.equal(mon.chain, 0);
  assert.equal(mon.holy, undefined);
  assert.ok(!next.players[0].hand.includes(H));
  assert.equal(next.players[0].orb, 7);
});

test("Bị đánh thường nhắm: Bất khả xâm phạm, đòn vẫn xảy ra nhưng không mất máu; hết chuỗi thì mất", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 20, dim: false }] }, { 0: ["may-chem", { hp: 3, maxHp: 6, def: 0, mdef: 0 }] });
  s = give(s, 1, [H]);
  const swung = D.attackMonster(s, at(s, 0, 0).uid, at(s, 1, 0).uid);
  assert.equal(swung.hold?.priority, 1, swung.live);
  const cast = D.castSpell(swung, swung.players[1].hand.indexOf(H), at(s, 1, 0).uid);
  assert.ok(at(cast, 1, 0).holy, cast.live);
  assert.equal(at(cast, 1, 0).hp, 6);
  const done = D.passResponse(D.passResponse(cast));
  const mon = done.players[1].field.find((m) => m?.uid === at(s, 1, 0).uid);
  assert.ok(mon, `vẫn sống: ${done.live}`);
  assert.equal(mon.hp, 6, done.live);
  assert.equal(mon.holy, undefined);
});

test("Huỷ diệt (phép tiêu diệt) nhắm: vẫn sống", () => {
  let s = board({ 0: ["khong-lo-mot-mat"] }, { 0: ["may-chem", { hp: 6, maxHp: 6 }] });
  s = give(give(s, 0, [D.DOOM_CARD]), 1, [H]);
  const doom = D.castSpell(s, 0, at(s, 1, 0).uid);
  assert.equal(doom.hold?.priority, 1, doom.live);
  const cast = D.castSpell(doom, doom.players[1].hand.indexOf(H), at(s, 1, 0).uid);
  assert.ok(!cast.players[1].hand.includes(H), cast.live);
  let done = cast;
  for (let n = 0; n < 4 && done.step === "respond"; n += 1) done = D.passResponse(done);
  const mon = done.players[1].field.find((m) => m?.uid === at(s, 1, 0).uid);
  assert.ok(mon, `vẫn sống: ${done.live}`);
  assert.equal(mon.hp, 6);
});

test("Skill nhắm (Rồng con): không mất máu", () => {
  let s = board({ 0: ["rong-con", { hp: 20, maxHp: 20 }] }, { 0: ["may-chem", { hp: 6, maxHp: 6, def: 0, mdef: 0 }] });
  s = give(s, 1, [H]);
  const breath = D.declareSkill(s, at(s, 0, 0).uid, at(s, 1, 0).uid, 0);
  assert.equal(breath.hold?.priority, 1, breath.live);
  const cast = D.castSpell(breath, breath.players[1].hand.indexOf(H), at(s, 1, 0).uid);
  let done = cast;
  for (let n = 0; n < 4 && done.step === "respond"; n += 1) done = D.passResponse(done);
  const mon = done.players[1].field.find((m) => m?.uid === at(s, 1, 0).uid);
  assert.ok(mon, done.live);
  assert.equal(mon.hp, 6, done.live);
});

test("Đối chứng: không có Trái tim thì đòn đánh thường giết, Huỷ diệt giết", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 20, dim: false }] }, { 0: ["may-chem", { hp: 3, maxHp: 6, def: 0, mdef: 0 }] });
  let done = D.attackMonster(s, at(s, 0, 0).uid, at(s, 1, 0).uid);
  for (let n = 0; n < 4 && done.step === "respond"; n += 1) done = D.passResponse(done);
  assert.ok(!done.players[1].field.some((m) => m?.uid === at(s, 1, 0).uid), done.live);
  let t = give(board({ 0: ["khong-lo-mot-mat"] }, { 0: ["may-chem", { hp: 6, maxHp: 6 }] }), 0, [D.DOOM_CARD]);
  let doom = D.castSpell(t, 0, at(t, 1, 0).uid);
  for (let n = 0; n < 4 && doom.step === "respond"; n += 1) doom = D.passResponse(doom);
  assert.ok(!doom.players[1].field.some((m) => m?.uid === at(t, 1, 0).uid), doom.live);
});

test("Giải giới vẫn vào quái Bất khả xâm phạm", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 1, dim: false }] }, { 0: ["may-chem", { def: 0, mdef: 0 }] });
  s = give(s, 1, [H]);
  const swung = D.attackMonster(s, at(s, 0, 0).uid, at(s, 1, 0).uid);
  const cast = D.castSpell(swung, swung.players[1].hand.indexOf(H), at(s, 1, 0).uid);
  const numbed = D.disarmMon(cast, 1, at(s, 1, 0).uid, "Giải giới");
  let done = numbed;
  for (let n = 0; n < 4 && done.step === "respond"; n += 1) done = D.passResponse(done);
  const mon = done.players[1].field.find((m) => m?.uid === at(s, 1, 0).uid);
  assert.ok(mon?.disarm, done.live);
  assert.equal(mon.hp, at(s, 1, 0).maxHp, "không mất máu ngoài phần Giải giới");
});

test("Chọn quái địch thì không dùng được", () => {
  let s = board({ 0: ["may-chem"] }, { 0: ["khong-lo-mot-mat"] });
  s = give(s, 0, [H]);
  const next = D.castSpell(s, 0, at(s, 1, 0).uid);
  assert.ok(next.players[0].hand.includes(H));
});

const SOUL = "linh-hon-bat-diet";
test("Linh hồn bất diệt (08/12): chỉ chọn được Nhà ảo thuật bóng tối đồng minh, giải trừ + hồi đầy máu như Trái tim", () => {
  let s = board({ 0: ["may-chem", { hp: 2, maxHp: 6, stun: 2 }], 1: ["nha-ao-thuat-bong-toi", { hp: 1, maxHp: 5, stun: 2 }] }, { 0: ["khong-lo-mot-mat"] });
  s = give(s, 0, [SOUL]);
  assert.deepEqual(D.heartTargets(s, 0, SOUL), [at(s, 0, 1).uid]);
  const wrong = D.castSpell(s, 0, at(s, 0, 0).uid);
  assert.ok(wrong.players[0].hand.includes(SOUL), "không dùng lên quái khác");
  const next = D.castSpell(s, 0, at(s, 0, 1).uid);
  assert.equal(at(next, 0, 1).hp, 5, next.live);
  assert.equal(next.players[0].orb, 8, "0 mana");
  assert.equal(at(next, 0, 1).stun, 0);
  // Hắc pháp sư trao lá mới ngẫu nhiên (có thể lại là Linh hồn bất diệt), nên kiểm lá đã dùng vào mộ.
  assert.ok((next.players[0].spent ?? []).includes(SOUL), "lá đã dùng");
});
test("Linh hồn bất diệt: không có Nhà ảo thuật bóng tối trên sân thì không dùng được", () => {
  let s = board({ 0: ["may-chem", { hp: 2, maxHp: 6 }] }, { 0: ["khong-lo-mot-mat"] });
  s = give(s, 0, [SOUL]);
  assert.equal(D.heartReady(s, 0, SOUL), false);
  assert.equal(D.heartReady(s, 0), true);
});
test("Linh hồn bất diệt: Nhà ảo thuật bị đánh nhắm thì Bất khả xâm phạm", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 20, dim: false }] }, { 0: ["nha-ao-thuat-bong-toi", { hp: 3, maxHp: 5, def: 0, mdef: 0 }] });
  s = give(s, 1, [SOUL]);
  const swung = D.attackMonster(s, at(s, 0, 0).uid, at(s, 1, 0).uid);
  const cast = D.castSpell(swung, swung.players[1].hand.indexOf(SOUL), at(s, 1, 0).uid);
  assert.ok(at(cast, 1, 0).holy, cast.live);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
