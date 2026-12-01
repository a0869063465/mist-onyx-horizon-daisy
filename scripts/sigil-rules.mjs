// Dấu ấn Điểu long nhỏ (chủ game 29/11): chạy duel.ts thật qua Vite SSR. Chạy từ thư mục repo: node scripts/sigil-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");

const DECK = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con", "khong-lo-mot-mat", "may-chem"], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] };
function board(mine, theirs) {
  let s = D.createDuel(DECK, "test");
  for (const [side, spots] of [[0, mine], [1, theirs]]) {
    const field = Array(6).fill(null);
    for (const [slot, [id, stats]] of Object.entries(spots)) {
      s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, field: Array(6).fill(null) } : p)) }, side, id, true);
      field[Number(slot)] = { ...s.players[side].field[0], dim: false, ...(stats ?? {}) };
    }
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field } : p)) };
  }
  return { ...s, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, sigilSeen: [], players: s.players.map((p) => ({ ...p, orb: 5, flask: 0, stars: 4, summons: 0, sigils: p.sigils ?? 0 })) };
}
/** Bên `side` triệu hồi lá `id` từ dự bị vào ô trống `slot` (giữ lượt cho bên đó). */
function call(s, side, id, slot) {
  let t = D.testGrant({ ...s, turn: side, players: s.players.map((p, i) => (i === side ? { ...p, summons: 0 } : p)) }, side, id, false);
  const index = t.players[side].reserve.findIndex((p) => p.id === id);
  return D.summon(t, index, slot);
}
const sig = (s, side) => s.players[side].sigils ?? 0;
const orb = (s, side) => s.players[side].orb;

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

test("Triệu hồi Điểu long nhỏ: tốn 2 mana, để lại 1 dấu ấn, không tự kích ấn của mình", () => {
  const s = board({}, {});
  const t = call(s, 0, D.DRAGON_BIRD, 0);
  assert.equal(t.players[0].field[0]?.cardId, D.DRAGON_BIRD, t.live);
  assert.equal(sig(t, 0), 1, "1 ấn: " + t.live);
  assert.equal(orb(t, 0), 3, "2 mana, không thu lại");
  assert.match(t.live, /để lại dấu ấn/);
});

test("Chim/rồng đồng minh triệu hồi sau đó kích 1 ấn: ấn mất, thu lại 1 mana", () => {
  const s = { ...board({ 0: [D.DRAGON_BIRD] }, {}), players: board({}, {}).players.map((p, i) => (i === 0 ? { ...p, sigils: 1 } : p)) };
  const placed = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, field: board({ 0: [D.DRAGON_BIRD] }, {}).players[0].field } : p)) };
  const t = call(placed, 0, "rong-con", 1);
  assert.equal(t.players[0].field[1]?.cardId, "rong-con", t.live);
  assert.equal(sig(t, 0), 0, "ấn mất");
  assert.equal(orb(t, 0), 6, "Rồng con 0 mana, thu lại 1");
  assert.match(t.live, /kích hoạt/);
});

test("Kích ấn (01/12): quái vừa kích +1 công vĩnh viễn, +1 sát thương kỹ năng (skillUp); không kích thì không cộng", () => {
  const s = { ...board({ 0: [D.DRAGON_BIRD] }, {}), players: board({}, {}).players.map((p, i) => (i === 0 ? { ...p, sigils: 2 } : p)) };
  const placed = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, field: board({ 0: [D.DRAGON_BIRD] }, {}).players[0].field } : p)) };
  const t = call(placed, 0, "rong-con", 1);
  const plain = call(board({}, {}), 0, "rong-con", 1).players[0].field[1];
  const mon = t.players[0].field[1];
  assert.equal(mon.atk, plain.atk + 1, "+1 công");
  assert.equal(mon.skillUp ?? 0, 1, "+1 sát thương kỹ năng");
  assert.equal(mon.raised?.atk ?? 0, 1, "công tăng hiện màu buff");
  assert.equal(sig(t, 0), 1, "mỗi con chỉ kích 1 ấn");
  assert.match(t.live, /\+1 công, \+1 sát thương kỹ năng/);
  const other = t.players[0].field[0];
  assert.equal(other.skillUp ?? 0, 0, "Điểu long nhỏ đặt ấn không tự cộng");
});

test("Quái không phải chim/rồng không kích ấn", () => {
  const s = board({}, {});
  const withSig = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, sigils: 1 } : p)) };
  const t = call(withSig, 0, "may-chem", 0);
  assert.ok(t.players[0].field[0], t.live);
  assert.equal(sig(t, 0), 1);
});

test("Mọi lá trong danh sách chim/rồng (NEST_KINDS) đều kích ấn, kể cả Long thần hoàn (30/11)", () => {
  for (const id of ["long-than-hoan", "mat-do-tan-pha", "thuong-quan-long", "trai-tim-hai-long", "chien-binh-rong"]) {
    const s = board({}, {});
    const withSig = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, sigils: 1 } : p)) };
    const t = call(withSig, 0, id, 0);
    assert.ok(t.players[0].field[0], id + ": " + t.live);
    assert.equal(sig(t, 0), 0, id + " phải kích ấn: " + t.live);
  }
});

test("Mỗi con chỉ kích 1 ấn; Điểu long nhỏ thứ hai kích ấn cũ rồi đặt ấn mới", () => {
  const s = board({}, {});
  const withSig = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, sigils: 2 } : p)) };
  const t = call(withSig, 0, D.DRAGON_BIRD, 0);
  assert.equal(sig(t, 0), 2, "2 - 1 + 1: " + t.live);
  assert.equal(orb(t, 0), 4, "5 - 2 + 1");
});

test("Ấn chỉ cho đồng minh: chim/rồng của đối thủ không kích ấn của mình", () => {
  const s = board({}, {});
  const withSig = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, sigils: 1 } : p)) };
  const t = call(withSig, 1, "rong-con", 0);
  assert.ok(t.players[1].field[0], t.live);
  assert.equal(sig(t, 0), 1);
  assert.equal(orb(t, 1), 5);
});

test("Ô thành đầy (6 ô, 2 ấn mỗi ô, Gương chiếm 1 ô = tối đa 10 ấn) thì không đặt thêm ấn", () => {
  const s = board({}, {});
  const full = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, sigils: 10, mirror: 2 } : p)) };
  assert.equal(D.sigilRoom(full.players[0]), 0);
  const quiet = call(full, 0, "may-chem", 0);
  assert.equal(sig(quiet, 0), 10);
  const t = call({ ...full, players: full.players.map((p, i) => (i === 0 ? { ...p, sigils: 10 } : p)) }, 0, D.DRAGON_BIRD, 1);
  assert.ok(t.players[0].field[1], t.live);
  assert.equal(sig(t, 0), 10, "kích 1 ấn cũ (còn 9) rồi đặt lại 1 ấn (10)");
  const noWall = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, sigils: 12, mirror: 0 } : p)) };
  assert.equal(D.sigilRoom(noWall.players[0]), 0, "không có Gương: 6 ô x 2 = 12 ấn");
});

test("Quái Ẩn úp xuống chưa kích ấn (chưa có thông tin), lật lên mới kích; Điểu long nhỏ úp chưa đặt ấn", () => {
  const s = board({}, {});
  const withSig = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, sigils: 1 } : p)) };
  let t = D.testGrant({ ...withSig, turn: 0 }, 0, "rong-con", false);
  t = D.summonHidden(t, t.players[0].reserve.findIndex((p) => p.id === "rong-con"), 0);
  const hid = t.players[0].field[0];
  assert.ok(hid?.lurk, "úp: " + t.live);
  assert.equal(sig(t, 0), 1, "úp chưa kích");
  const mana = orb(t, 0);
  const ready = { ...t, turn: 0, step: "main", pending: null, hold: null, players: t.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map((m) => (m?.uid === hid.uid ? { ...m, lurk: { ...m.lurk, ready: true } } : m)) } : p)) };
  const woke = D.wakeLurk(ready, hid.uid);
  assert.ok(!woke.players[0].field[0]?.lurk, "đã lật: " + woke.live);
  assert.equal(sig(woke, 0), 0, "lật thì kích ấn");
  assert.equal(orb(woke, 0), mana + 1);
  let u = D.testGrant({ ...board({}, {}), turn: 0 }, 0, D.DRAGON_BIRD, false);
  u = D.summonHidden(u, u.players[0].reserve.findIndex((p) => p.id === D.DRAGON_BIRD), 0);
  assert.ok(u.players[0].field[0]?.lurk, u.live);
  assert.equal(sig(u, 0), 0, "Điểu long nhỏ úp chưa đặt ấn");
});

test("Triệu hồi Điểu long nhỏ: 1 lá rồng hoặc chim ngẫu nhiên trong bộ bài lên trên cùng xấp (lần rút kế ra nó); không còn thì thôi", () => {
  for (let n = 0; n < 6; n += 1) {
    const s = board({}, {});
    const deck = ["may-chem", "khong-lo-mot-mat", "rong-con", "may-chem", "mat-xanh-huy-diet", "khong-lo-mot-mat"].map((id) => ({ ...s.players[0].monsterDeck[0], id, hp: 1, maxHp: 1 }));
    const order = ["spell", "spell", ...deck.map(() => "monster"), ...s.players[0].spellDeck.slice(2).map(() => "spell")];
    const set = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, monsterDeck: deck, order: order.slice(0, deck.length + p.spellDeck.length) } : p)) };
    const t = call(set, 0, D.DRAGON_BIRD, 0);
    const top = t.players[0].monsterDeck[0]?.id;
    assert.ok(["rong-con", "mat-xanh-huy-diet"].includes(top), "lá trên cùng xấp quái: " + top);
    assert.equal(t.players[0].order[0], "monster", "lần rút kế là quái");
    assert.equal(t.players[0].monsterDeck.length, deck.length, "không mất lá");
    assert.match(t.live, /lên trên cùng xấp bài/);
  }
  const s = board({}, {});
  const none = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, monsterDeck: p.monsterDeck.filter((c) => !D.NEST_KINDS.has(c.id)) } : p)) };
  const t = call(none, 0, D.DRAGON_BIRD, 0);
  assert.doesNotMatch(t.live, /lên trên cùng xấp bài/, "không còn lá rồng/chim thì không kích hoạt");
});

let failed = 0;
for (const [name, fn] of tests) {
  try {
    fn();
    console.log("ok  ", name);
  } catch (error) {
    failed += 1;
    console.log("FAIL", name, "\n     ", error.message);
  }
}
console.log(`${tests.length - failed}/${tests.length}`);
await server.close();
process.exit(failed ? 1 : 0);
