// "Khi triệu hồi" theo đường lên sân (chủ game 28/12, "không, mượn xác thì có"): quái lên sân bằng Phủ sương mù, Hoán đổi, Thu hồi quái
// thú KHÔNG tính là được triệu hồi; bằng Mượn xác hoàn hồn thì CÓ, hiệu ứng "Khi triệu hồi" của chính nó chạy đúng một lần.
// Chạy từ thư mục repo: node scripts/len-san-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const DEAL = "giao-keo-voi-ac-quy";
const BORROW = "muon-xac-hoan-hon";
const X = "khong-lo-mot-mat";
const SANGAN = "sangan";
const HARP = "tinh-linh-dan-hac";
const ROBOT = "robot-mini";
const GRAVE = "mo-voi-ma-mut";
const BIRD = "dieu-long-nho";
const HARPIE = "my-dieu-nhan";
const MAGE = "nha-ao-thuat-bong-toi";
const [ALPHA, BETA] = ["chien-binh-nam-cham-alpha", "chien-binh-nam-cham-beta"];
/** Mọi quái có hiệu ứng "Khi triệu hồi". */
const CALLED = [SANGAN, HARP, ROBOT, GRAVE, BIRD, HARPIE, MAGE, ALPHA];

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const pile = (id, extra = {}) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp, ...extra });
function board({ mine = [], foe = [mon("f0", X, 0, { atk: 0, hp: 40, maxHp: 40 })], hand = [DEAL, BORROW, "hap-thu-ma-phap"], reserve = [], spent = [], deck = [X, X, X, "rong-con", "rong-con", BETA].map((id) => pile(id)) } = {}) {
  const s = D.createDuel({ monsters: [X, X, X], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({
    ...p, hand: i === 0 ? hand : [], tolls: i === 0 ? hand.map(() => false) : [], reserve: i === 0 ? reserve : [], monsterDeck: i === 0 ? deck : p.monsterDeck,
    order: undefined, field: field(i === 0 ? mine : foe), orb: 3, flask: 0, stars: 7, starGems: 0, draws: 1, summons: 0, hp: 40, spent: i === 0 ? spent : [], env: undefined, sea: false,
  }));
  return { ...s, players, turn: 0, round: 0, turns: 3, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null };
}
const find = (s, cardId) => s.players[0].field.find((m) => m?.cardId === cardId) ?? null;
/** Dấu vết "Khi triệu hồi" của `id` có trên trận `s` (so với trận `was`) không. */
function fired(was, s, id) {
  const m = find(s, id);
  assert.ok(m, `${id} phải ở trên sân: ${s.live}`);
  if (id === SANGAN) return Boolean(s.sanganAsk);
  if (id === HARP) return s.log.slice(was.log.length).some((line) => line.includes("Tiếng nhạc du dương"));
  if (id === ROBOT) return Boolean(s.rescueAsk?.length);
  if (id === GRAVE) return Boolean(m.erode);
  if (id === BIRD) return (s.players[0].sigils ?? 0) > (was.players[0].sigils ?? 0);
  if (id === HARPIE) return Boolean(s.wileAsk?.length);
  if (id === MAGE) return Boolean(s.mageAsk);
  return Boolean(m.flux?.length);
}
/** Một việc bất kỳ sau đó (kết thúc lượt), để lộ hiệu ứng nào chạy trễ theo trạng thái. */
const after = (s) => D.endTurn({ ...s, turn: 0, step: "main", sanganAsk: null });
const level = (id) => (id === MAGE ? { saved: undefined } : {});

const WAYS = {
  "Phủ sương mù": (id) => {
    const s = board({ mine: [mon("fog", "vua-suong-mu", 0), mon("m0", X, 1, { hp: C.monsterCard(id).hp, maxHp: 40 })], deck: [pile(id, level(id))] });
    const asked = D.useSkill(s, "fog", "m0", 0);
    assert.ok(asked.fogAsk, asked.live);
    const next = D.answerFog(asked, 0);
    return [asked, next];
  },
  "Hoán đổi": (id) => {
    const s = { ...board({ mine: [mon("m0", X, 0)], reserve: [pile(id, level(id))] }), swap: { first: "f:m0", side: 0 } };
    return [s, D.pickSwap(s, "r:0")];
  },
  "Thu hồi quái thú": (id) => {
    const s = { ...board({ reserve: [pile(id, level(id))] }), recall: { side: 0, caps: [9] } };
    return [s, D.confirmRecall(s, [0])];
  },
};

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

for (const [way, go] of Object.entries(WAYS)) {
  for (const id of CALLED) {
    test(`${way}: ${C.monsterCard(id).name} lên sân không chạy "Khi triệu hồi", kể cả ở việc sau và khi lật lên`, () => {
      const [was, now] = go(id);
      assert.notEqual(now.players, was.players, now.live);
      assert.equal(fired(was, now, id), false, `ngay khi lên: ${now.live}`);
      const later = after(now);
      if (find(later, id)) assert.equal(fired(was, later, id), false, `việc sau: ${later.live}`);
      if (find(now, id).lurk) {
        assert.ok(find(now, id).lurk.quiet, "úp: nhớ là không phải được triệu hồi");
        const cells = now.players[0].field.map((m) => (m ? { ...m, dim: false, used: false } : m));
        const open = D.attackFace({ ...now, turn: 0, step: "main", players: [{ ...now.players[0], field: cells }, now.players[1]] }, find(now, id).uid);
        assert.ok(!find(open, id).lurk, `lật lên: ${open.live}`);
        assert.equal(fired(was, open, id), false, `lật lên: ${open.live}`);
      }
    });
  }
}

for (const id of CALLED) {
  test(`Mượn xác hoàn hồn: ${C.monsterCard(id).name} về sân chạy "Khi triệu hồi" đúng một lần`, () => {
    let s = D.castSpell(board({ mine: [mon("m0", X, 0)], spent: [id] }), 0, "m0");
    for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
    assert.ok(s.borrowAsk?.picks.includes(id), s.live);
    const next = D.answerBorrow(s, id);
    assert.equal(fired(s, next, id), true, next.live);
    if (id === HARP) assert.equal(next.players[0].starGems, s.players[0].starGems + 3, "1 mana trả lá + 2 mana trao, một lần");
    if (id === BIRD) assert.equal(next.players[0].sigils ?? 0, (s.players[0].sigils ?? 0) + 1, "1 dấu ấn");
    if (id === ROBOT) assert.equal(next.rescueAsk.length, 1);
    if (id === HARPIE) assert.equal(next.wileAsk.length, 1);
    if (id === ALPHA) assert.deepEqual(find(next, id).flux.length, 1);
    if (id === SANGAN) assert.equal(next.sanganAsk.uid, find(next, id).uid);
  });
}

test("Phù Thuỷ Áo Đen lên bằng Hoán đổi: hết 2 lượt vẫn được 2 lá Hắc pháp sư như chữ lá; phù thuỷ triệu hồi thật thì được ngay", () => {
  let [, s] = WAYS["Hoán đổi"](MAGE);
  const open = s.clock;
  for (let i = 0; i < 12 && !s.mageAsk; i += 1) s = D.endTurn({ ...s, swap: null, gemCap: null, gemWarn: null });
  assert.ok(s.mageAsk, "có bảng chọn");
  assert.equal(s.clock - open, 2, "sau đúng 2 lượt");
  const [, quiet] = WAYS["Hoán đổi"](MAGE);
  const real = D.castSpell({ ...quiet, turn: 0, step: "main", players: [{ ...quiet.players[0], hand: ["hoi-sinh-quai-thu"], tolls: [false], spent: [MAGE] }, quiet.players[1]] }, 0, null, false, D.reviveCode({ from: 0, cardId: MAGE, slot: 2 }));
  let done = real;
  for (let i = 0; i < 8 && done.step === "respond"; i += 1) done = D.passResponse(done);
  assert.equal(done.players[0].field.filter((m) => m?.cardId === MAGE).length, 2, done.live);
  assert.ok(done.mageAsk, "phù thuỷ hồi sinh: chọn 2 lá ngay");
});

test("Harpie Lady lên bằng Hoán đổi: vẫn nhận 1 lá ở lượt thứ 3 như chữ lá", () => {
  let [, s] = WAYS["Hoán đổi"](HARPIE);
  const open = s.clock;
  for (let i = 0; i < 12 && !s.wileAsk?.length; i += 1) s = D.endTurn({ ...s, swap: null, gemCap: null, gemWarn: null });
  assert.ok(s.wileAsk?.length, "có bảng Giảo hoạt");
  assert.equal(s.clock - open, 3);
});

await server.close();
if (failed) process.exit(1);
console.log("Tất cả đạt");
