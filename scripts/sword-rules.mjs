// Kiếm tiên của Kiếm sĩ tiên tộc (chủ game 07/12) + sát thương gây ra tính đủ, không kẹp theo máu còn lại.
// Hồi = min(sát thương thật gây ra, công gốc 3) cho quái đồng minh khác mất máu nhiều nhất, không ai mất máu thì người chơi;
// phần dư thành công cộng thêm cho lần ra đòn kế tiếp. Chạy từ thư mục repo: node scripts/sword-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { bamOk } from "./bam-ok.mjs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = bamOk(await server.ssrLoadModule("/src/lib/duel.ts"));
const SWORD = "ke-giam-ho-linh-hon";
const DECK = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con"], spells: ["vong-xoay-bao-ho"] };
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
const at = (s, side, slot) => s.players[side].field[slot];
const find = (s, side, uid) => s.players[side].field.find((m) => m?.uid === uid) ?? null;
const settle = (s) => {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  for (let i = 0; i < 4 && s.counterAsk; i += 1) s = D.skipCounter(s);
  return s;
};
let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}
// Bao cát: không đánh trả (công 0), máu nhiều.
const bag = (stats = {}) => ["rong-con", { atk: 0, def: 0, mdef: 0, hp: 20, maxHp: 20, ...stats }];
const sword = (stats = {}) => [SWORD, { atk: 3, def: 0, mdef: 1, hp: 3, maxHp: 3, ...stats }];
const hurt = (hp, maxHp) => ["may-chem", { hp, maxHp }];
function strike(s, side = 0, from = 0, to = 0) {
  return settle(D.attackMonster(s, at(s, side, from).uid, at(s, 1 - side, to).uid));
}

test("Chỉ số lá: 3 sao, 1 mana, 3/0/1/3", () => {
  const s = board({ 0: [SWORD] }, {});
  const mon = at(s, 0, 0);
  assert.deepEqual([mon.atk, mon.def, mon.mdef, mon.maxHp], [3, 0, 1, 3]);
});

test("Đánh thường: hồi 3 máu cho đồng minh mất máu", () => {
  const s = board({ 0: sword(), 1: hurt(1, 5) }, { 0: bag() });
  const done = strike(s);
  assert.equal(find(done, 0, at(s, 0, 1).uid).hp, 4, done.live);
});

test("Đánh quá máu: quái 1 máu vẫn tính đủ 3 sát thương, hồi 3", () => {
  const s = board({ 0: sword(), 1: hurt(1, 5) }, { 0: bag({ hp: 1, maxHp: 1 }) });
  const done = strike(s);
  assert.equal(find(done, 0, at(s, 0, 1).uid).hp, 4, done.live);
});

test("Thủ trừ trước: công 3 đánh thủ 2 chỉ hồi 1", () => {
  const s = board({ 0: sword(), 1: hurt(1, 5) }, { 0: bag({ def: 2 }) });
  const done = strike(s);
  assert.equal(find(done, 0, at(s, 0, 1).uid).hp, 2, done.live);
});

test("Bị chặn hết: không hồi", () => {
  const s = board({ 0: sword(), 1: hurt(1, 5) }, { 0: bag({ def: 5 }) });
  const done = strike(s);
  assert.equal(find(done, 0, at(s, 0, 1).uid).hp, 1, done.live);
});

test("Công cộng thêm trừ vào thủ trước: công 5 (+2) đánh thủ 2 vẫn hồi 3, công cộng thêm mất sau đòn", () => {
  const s = board({ 0: sword({ atk: 5, edge: 2, raised: { atk: 2, def: 0, mdef: 0, hp: 0 } }), 1: hurt(1, 5) }, { 0: bag({ def: 2 }) });
  const done = strike(s);
  assert.equal(find(done, 0, at(s, 0, 1).uid).hp, 4, done.live);
  const me = find(done, 0, at(s, 0, 0).uid);
  assert.equal(me.atk, 3, "công về 3");
  assert.equal(me.edge ?? 0, 0);
});

test("Chọn đồng minh mất máu nhiều nhất, không chọn chính nó", () => {
  const s = board({ 0: sword({ hp: 1 }), 1: hurt(4, 5), 2: hurt(2, 5) }, { 0: bag() });
  const done = strike(s);
  assert.equal(find(done, 0, at(s, 0, 2).uid).hp, 5, done.live);
  assert.equal(find(done, 0, at(s, 0, 1).uid).hp, 4);
  assert.equal(find(done, 0, at(s, 0, 0).uid).hp, 1, "chính nó không được hồi");
});

test("Không quái nào mất máu: hồi cho người chơi", () => {
  let s = board({ 0: sword(), 1: hurt(5, 5) }, { 0: bag() });
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, hp: 10 } : p)) };
  const done = strike(s);
  assert.equal(done.players[0].hp, 13, done.live);
});

test("Hồi dư thành công cộng thêm: đồng minh mất 1 máu, +2 công", () => {
  const s = board({ 0: sword(), 1: hurt(4, 5) }, { 0: bag() });
  const done = strike(s);
  assert.equal(find(done, 0, at(s, 0, 1).uid).hp, 5);
  const me = find(done, 0, at(s, 0, 0).uid);
  assert.equal(me.atk, 5, done.live);
  assert.equal(me.edge, 2);
  assert.ok(done.swordRise, "có swordRise cho hiệu ứng");
});

test("Mọi người đầy máu: cả 3 thành công, cộng dồn tới lần ra đòn kế", () => {
  let s = board({ 0: sword() }, { 0: bag({ hp: 30, maxHp: 30 }) });
  let done = strike(s);
  assert.equal(find(done, 0, at(s, 0, 0).uid).atk, 6, done.live);
  // Đòn kế tiếp: dùng công 6 (gây 6), hồi tối đa 3 vẫn dư 3: công về 3 rồi +3.
  done = { ...done, turn: 0, step: "main", players: done.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map((m) => (m ? { ...m, dim: false, used: false } : m)) } : p)) };
  const before = find(done, 1, at(s, 1, 0).uid).hp;
  const again = strike(done);
  assert.equal(before - find(again, 1, at(s, 1, 0).uid).hp, 6, again.live);
  assert.equal(find(again, 0, at(s, 0, 0).uid).atk, 6);
  assert.equal(find(again, 0, at(s, 0, 0).uid).edge, 3);
});

test("Đánh vào người chơi: hồi theo sát thương", () => {
  const s = board({ 0: sword(), 1: hurt(1, 5) }, {});
  const done = settle(D.attackFace(s, at(s, 0, 0).uid));
  assert.equal(find(done, 0, at(s, 0, 1).uid).hp, 4, done.live);
});

test("Nó chết ngay sau đòn đó (bị Trả đòn) vẫn hồi", () => {
  const s = board({ 0: sword({ hp: 1 }), 1: hurt(1, 5) }, { 0: bag({ atk: 5 }) });
  let next = D.attackMonster(s, at(s, 0, 0).uid, at(s, 1, 0).uid);
  for (let i = 0; i < 8 && next.step === "respond"; i += 1) next = D.passResponse(next);
  if (next.counterAsk) next = D.pickCounter(next, "phys");
  next = settle(next);
  assert.equal(find(next, 0, at(s, 0, 0).uid), null, "Kiếm sĩ chết");
  assert.equal(find(next, 0, at(s, 0, 1).uid).hp, 4, next.live);
});

test("Trả đòn cũng hồi", () => {
  const s = board({ 0: ["rong-con", { atk: 1, def: 0, hp: 20, maxHp: 20, row: "back" }] }, { 0: sword({ hp: 3 }), 1: hurt(1, 5) });
  let next = D.attackMonster(s, at(s, 0, 0).uid, at(s, 1, 0).uid);
  for (let i = 0; i < 8 && next.step === "respond"; i += 1) next = D.passResponse(next);
  if (next.counterAsk) next = D.pickCounter(next, "phys");
  next = settle(next);
  assert.equal(find(next, 1, at(s, 1, 1).uid).hp, 4, next.live);
});

test("Giải giới tắt Kiếm tiên", () => {
  let s = board({ 0: sword(), 1: hurt(1, 5) }, { 0: bag() });
  s = D.disarmMon(s, 0, at(s, 0, 0).uid, "test");
  const done = strike(s);
  assert.equal(find(done, 0, at(s, 0, 1).uid).hp, 1, done.live);
});

test("Tê giác bé con 2 công đánh quái 1 máu: tính đủ 2 sát thương tiến hoá", () => {
  const s = board({ 0: ["te-giac-be-con", { atk: 2 }] }, { 0: bag({ hp: 1, maxHp: 1 }), 1: bag() });
  const done = strike(s);
  const rhino = find(done, 0, at(s, 0, 0).uid);
  const progress = D.rhinoProgress(rhino);
  assert.ok((rhino.rush ?? 0) >= 2 || (rhino.level ?? 1) > 1, `rush=${rhino.rush} level=${rhino.level} ${progress} ${done.live}`);
});

test("Thông báo Trả đòn ghi đủ sát thương", () => {
  const s = board({ 0: ["rong-con", { atk: 1, def: 0, hp: 1, maxHp: 1, row: "back" }] }, { 0: ["may-chem", { atk: 4, hp: 5, maxHp: 5 }] });
  let next = D.attackMonster(s, at(s, 0, 0).uid, at(s, 1, 0).uid);
  for (let i = 0; i < 8 && next.step === "respond"; i += 1) next = D.passResponse(next);
  if (next.counterAsk) next = D.pickCounter(next, "phys");
  assert.ok(next.log.some((line) => /trả đòn, gây 4 sát thương/.test(line)), next.log.slice(-4).join(" | "));
});

await server.close();
console.log(failed ? `${failed} FAIL` : "OK");
process.exit(failed ? 1 : 0);
