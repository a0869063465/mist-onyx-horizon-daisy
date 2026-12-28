// Mọi kiểu quái rời sân đi qua MỘT cửa chung (chủ game 28/12): `traced`, hoặc `leaveDoor` cho việc không ghi sự kiện (trả lời
// bảng hỏi, hiến tế, vòng quay, Rình rập…). Phần 1: từng đường từng bị sót. Phần 2: dò src/lib/duel.ts, hàm mới quên cửa thì đỏ.
// Chạy từ thư mục repo: node scripts/roi-san-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const DRAGON = "long-than-hoan";
const ROBOT = "robot-mini";
const ALPHA = "chien-binh-nam-cham-alpha";
const PLAIN = "khong-lo-mot-mat";
const WITCH = "phu-thuy-thoi-gian";
const IMP = "tieu-quy-tinh-nghich";
const GAIA = "ky-si-bong-toi";
const GUN = "thuong-quan-long";
const FOG = "vua-suong-mu";
const RA = D.RA ?? "ra";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, row: slot < 3 ? undefined : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
function board({ mine = {}, foe = {}, reserve = [], deck = [], me = {}, them = {}, ...rest } = {}) {
  const s = D.createDuel({ monsters: [ALPHA, PLAIN], spells: ["hap-thu-ma-phap"] }, "test");
  const field = (row) => Array.from({ length: 6 }, (_, i) => row[i] ?? null);
  const players = s.players.map((p, i) => ({
    ...p, field: field(i === 0 ? mine : foe), orb: 6, flask: 0, stars: 3, draws: 0, summons: 0, hand: [], tolls: [], hp: 20, env: undefined, sea: false,
    reserve: i === 0 ? reserve.map(pile) : [], monsterDeck: i === 0 ? deck.map(pile) : [], spellDeck: [], order: undefined, spent: [], ...(i === 0 ? me : them),
  }));
  return { ...s, mode: "test", players, turn: 0, round: 0, clock: 3, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3, ...rest };
}
/** Long thần hoàn (uid "d", ô 0) và 3 Robot mini hàng sau đang lắp ghép vào nó. */
const dragonRow = (extra = {}) => ({ 0: mon("d", DRAGON, 0, { dragon: { last: 3, tier: 3 }, ...extra }), 3: mon("r1", ROBOT, 3, { dock: "d" }), 4: mon("r2", ROBOT, 4, { dock: "d" }), 5: mon("r3", ROBOT, 5, { dock: "d" }) });
const uids = (s, side = 0) => s.players[side].field.filter(Boolean).map((m) => m.uid);
const hand = (s, side = 0) => s.players[side].reserve.map((p) => p.id);
const robotsHome = (s, side = 0) => {
  assert.ok(!uids(s, side).some((uid) => /^r\d$/.test(uid)), `Robot mini còn trên sân: ${uids(s, side)}`);
  assert.equal(hand(s, side).filter((id) => id === ROBOT).length, 3, `Robot mini trên tay: ${hand(s, side)}`);
};

let failed = 0;
let ran = 0;
function test(name, fn) {
  ran += 1;
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", String(error.message).split("\n").slice(0, 4).join("\n  "), error.stack?.split("\n").find((l) => l.includes("roi-san"))); }
}

test("Phủ sương mù đưa Long thần hoàn về bộ bài: 3 Robot mini về tay ngay", () => {
  const s = board({ mine: { ...dragonRow(), 1: mon("k", FOG, 1) }, deck: [PLAIN], fogAsk: { side: 0, uid: "d", picks: [0] } });
  const n = D.answerFog(s, 0);
  assert.ok(n.players[0].monsterDeck.some((p) => p.id === DRAGON), "Long thần hoàn phải về bộ bài");
  robotsHome(n);
});

test("Hoán đổi Long thần hoàn với quái dự bị: 3 Robot mini về tay ngay", () => {
  const s = board({ mine: dragonRow(), reserve: [PLAIN], swap: { first: null, side: 0, locked: "f:d" } });
  const n = D.confirmSwap(s, "f:d", "r:0");
  assert.ok(hand(n).includes(DRAGON), n.live);
  robotsHome(n);
  assert.match(n.live, /Hoán đổi quái.*Robot mini trở về tay/, "thông báo chính phải còn, câu dọn nối sau");
});

test("Nam châm Alpha rời sân vì Hoán đổi hoặc Phủ sương mù: bảng của nó hiện ngay", () => {
  const foe = { 0: mon("x", PLAIN, 0) };
  const swap = D.confirmSwap(board({ mine: { 0: mon("a", ALPHA, 0) }, foe, reserve: [PLAIN], swap: { first: null, side: 0, locked: "f:a" } }), "f:a", "r:0");
  assert.equal(D.magnetPicking(swap)?.from, ALPHA, swap.live);
  const fog = D.answerFog(board({ mine: { 0: mon("a", ALPHA, 0), 1: mon("k", FOG, 1) }, foe, deck: [PLAIN], fogAsk: { side: 0, uid: "a", picks: [0] } }), 0);
  assert.equal(D.magnetPicking(fog)?.from, ALPHA, fog.live);
});

test("Phủ sương mù, Hoán đổi: quái vừa lên sân không tự có hiệu ứng khi triệu hồi (giữ như cũ)", () => {
  const n = D.answerFog(board({ mine: { 0: mon("a", PLAIN, 0), 1: mon("k", FOG, 1), 2: mon("m", ALPHA, 2) }, foe: { 0: mon("x", PLAIN, 0) }, deck: [ROBOT, DRAGON], fogAsk: { side: 0, uid: "a", picks: [0] } }), 0);
  assert.ok(n.players[0].field.some((m) => m?.cardId === ROBOT));
  assert.ok(!n.rescueAsk?.length);
  assert.ok(!n.magnetAsk?.length);
});

test("Hiến tế của Gaia đưa Robot mini đang lắp ghép về tay: Long thần hoàn mất phần cộng ngay", () => {
  const s = board({ mine: { ...dragonRow({ dockBuff: 3 }), 1: mon("g", GAIA, 1) } });
  const n = D.offerVow(s, "g");
  const left = n.players[0].field.filter((m) => m?.dock === "d").length;
  assert.ok(left < 3, `Gaia phải đưa Robot mini về tay: ${n.live}`);
  assert.equal(n.players[0].field.find((m) => m?.uid === "d").dockBuff ?? 0, left);
});

test("Hiến tế quái trên tay cho hỗn mang: Gương của các linh hồn địch tính ngay", () => {
  const s = board({ mine: { 0: mon("g", GAIA, 0, { path: 3, vowSide: 0, fed: 0 }) }, reserve: [ROBOT], them: { soulMirror: true }, mirrorSeen: [[], []] });
  assert.ok(D.vowFeedReady(s, 0), "chưa đủ điều kiện hiến tế");
  const n = D.vowFeed(s, 0);
  assert.deepEqual(n.players[0].spent, [ROBOT]);
  assert.equal(n.players[1].hp, 19, n.live);
});

test("Vòng quay trượt, Phù thuỷ thời gian tự huỷ: hỏi Mượn xác hoàn hồn ngay, trả lời xong mới nhường lượt", () => {
  const s = board({ mine: { 0: mon("w", WITCH, 0) }, foe: { 0: mon("x", PLAIN, 0) }, me: { hand: [D.BORROW_CARD], tolls: [false], spent: [PLAIN] }, wheel: { id: 9, uid: "w", target: "x", index: 1, sector: 1 } });
  const n = D.settleWheel(s);
  assert.ok(!uids(n).includes("w"), n.live);
  assert.equal(n.borrowAsk?.dead, WITCH, n.live);
  assert.equal(n.turn, 0, "chưa trả lời thì chưa nhường");
  const done = D.answerBorrow(n, null);
  assert.equal(done.turn, 1, "trả lời xong thì nhường lượt");
});

test("Vòng quay trượt không có câu hỏi nào: nhường lượt như cũ", () => {
  const n = D.settleWheel(board({ mine: { 0: mon("w", WITCH, 0), 1: mon("p", PLAIN, 1) }, foe: { 0: mon("x", PLAIN, 0) }, wheel: { id: 9, uid: "w", target: "x", index: 1, sector: 1 } }));
  assert.ok(!n.borrowAsk);
  assert.equal(n.turn, 1);
});

test("Cò quay hạ Long thần hoàn: 3 Robot mini về tay ngay", () => {
  const s = board({ mine: { 0: mon("q", GUN, 0) }, foe: dragonRow({ hp: 1, def: 0, mdef: 0 }), reel: { id: 3, uid: "q", kind: "gun", order: ["phys", "spell", "tru"], faces: ["phys", "spell", "tru"], phase: "spin", seed: 7 } });
  let hit = null;
  for (let seed = 1; seed < 60 && !hit; seed += 1) {
    const n = D.settleReel({ ...s, reel: { ...s.reel, seed } });
    if (!uids(n, 1).includes("d")) hit = n;
  }
  assert.ok(hit, "không lần nào cò quay hạ được Long thần hoàn");
  assert.equal(hit.players[1].field.filter((m) => m?.dock).length, 0, "Robot mini còn lắp ghép");
});

test("Rình rập hạ Long thần hoàn: Robot mini không còn trên sân", () => {
  const s = board({ mine: { 0: mon("i", IMP, 0, { atk: 9 }) }, foe: dragonRow({ hp: 1, def: 0, mdef: 0 }), turn: 1, fast: { id: 5, kind: "imp", by: 0, side: 0, uid: "i", target: "d", skill: null, cardId: null } });
  const n = D.releaseFast(s);
  assert.ok(!uids(n, 1).includes("d"), n.live);
  robotsHome(n, 1);
});

test("Mượn xác hồi sinh Ra, hiến tế Long thần hoàn: 3 Robot mini về tay ngay", () => {
  const s = board({ mine: dragonRow(), me: { hand: [D.BORROW_CARD], tolls: [false], spent: [RA], stars: 7 }, borrowAsk: { side: 0, dead: PLAIN, hp: 9, slot: 1, picks: [RA] } });
  const n = D.answerBorrow(s, RA, ["d"]);
  assert.ok(n.players[0].field.some((m) => m?.cardId === RA), n.live);
  robotsHome(n);
});

test("Mê hoặc, không dùng skill né: Long thần hoàn địch bị hạ thì 3 Robot mini về tay ngay", () => {
  const s = board({ mine: { 0: mon("h", "my-dieu-nhan", 0, { atk: 30, def: 9, hp: 30, maxHp: 30 }) }, foe: dragonRow({ hp: 1, def: 0, mdef: 0 }), plumeAsk: { bird: "h", foe: "d" } });
  const n = D.answerPlume(s, false);
  assert.ok(!uids(n, 1).includes("d"), n.live);
  robotsHome(n, 1);
});

test("Cửa chung không ghi thêm hành động, không đụng cửa sổ Bẫy thú đang mở", () => {
  const s = board({ mine: { ...dragonRow(), 1: mon("k", FOG, 1) }, deck: [PLAIN], fogAsk: { side: 0, uid: "d", picks: [0] }, trap: { side: 1, uids: ["k"] } });
  const n = D.answerFog(s, 0);
  assert.equal(n.events?.length ?? 0, s.events?.length ?? 0);
  assert.deepEqual(n.trap, s.trap);
});

// ---- Phần 2: dò mã nguồn ----
const source = readFileSync(new URL("../src/lib/duel.ts", import.meta.url), "utf8");
const bodies = new Map();
for (const match of source.matchAll(/^(export )?function (\w+)(?:<[^>\n]*>)?\(([\s\S]*?)\n\}$/gm)) bodies.set(match[2], { open: Boolean(match[1]), text: match[0], at: match.index });
/** Hàm công khai `(state: Duel, …): Duel`: những việc trang trận và máy gọi thẳng. */
const doors = [...bodies].filter(([, fn]) => fn.open && /^export function \w+\(\s*\w+: Duel\b/.test(fn.text) && /\): Duel \{/.test(fn.text.slice(0, fn.text.indexOf("{\n") + 2)));
/** Các bước dọn chỉ được gọi trong `settleAll`/`settleTail`. Tên trong ngoặc: chỗ cũ gọi lẻ khi đang ở giữa một việc sẽ qua cửa. */
const LONE = {
  settleDock: [], settleMagnet: [], settleRescue: [], settleWrath: [], settleHaunt: [], settleBorrow: [], settleBorrowWall: [], settleMult: [], settleGuardOath: [], settleValk: [], settleThunder: [], settleSigils: [], settleFist: [], settleHatHits: [], settleTail: ["settleAll"], settleAll: ["traced", "leaveDoor"],
};

test("Bước dọn chỉ chạy từ một chỗ chung", () => {
  assert.ok(bodies.has("settleAll") && bodies.has("leaveDoor"), "mất cửa chung");
  for (const [step, extra] of Object.entries(LONE)) {
    const callers = [...bodies].filter(([name, fn]) => name !== step && new RegExp(`\\b${step}\\(`).test(fn.text.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, ""))).map(([name]) => name);
    const allowed = new Set(["settleAll", "settleTail", ...extra]);
    const stray = callers.filter((name) => !allowed.has(name));
    assert.deepEqual(stray, [], `${step} bị gọi lẻ ở ${stray.join(", ")}: trả kết quả qua leaveDoor thay vì gọi riêng`);
  }
});

/**
 * Hàm công khai không cần cửa, xếp theo lý do. Hàm mới bị báo đỏ thì TRẢ KẾT QUẢ QUA `leaveDoor`; chỉ thêm vào đây khi chắc chắn nó
 * không bao giờ làm quái rời sân.
 */
const NO_LEAVE = {
  "gọi tiếp một hàm khác đã qua cửa": "answerSword summonHidden skipCounter releaseFast pickCounter assignCover startParley pickParley declareSkill castSpell summonIntoHat confirmSwap settleReel harpyWard harpyLash summonClock useSkill swordFollow swordLast endTurn aiStep blockLockStrike",
  "chỉ mở, đóng hay chỉnh hàng chờ, câu hỏi": "pullWheel stageHold confirmStage startReel dispatchKnight aceDispatch answerGemCap answerGemWarn",
  "chỉ đụng tay bài, bộ bài, mộ, mana": "openerSwap openingDraw digGrave answerSangan answerTrim answerWile answerDragon answerRescue answerTrade answerHex answerLink answerMage answerNightTutor useMagnetField openFuseGate toggleGateLock",
  "chỉ đổi chỉ số, dạng hay thế của quái đang đứng": "answerRhino guardCover boostGnawOnChain disarmMon chooseClock evolveBird setCover toggleStance answerFairy armHorn answerHaunt",
  "chỉ đưa quái lên sân (hiệu ứng khi triệu hồi chờ chủ game chốt)": "answerPrey answerLurk confirmHats answerLegs confirmRecall",
  "chỉ chạy bên trong một việc đã qua cửa, trang trận không gọi": "resolveFace answerGnaw",
  "nút thử nghiệm": "testGrant testEnv testReset",
};
const excused = new Set(Object.values(NO_LEAVE).flatMap((row) => row.split(" ")));
test("Hàm công khai nào đổi sân cũng qua cửa chung", () => {
  const through = ([, fn]) => /\b(traced|leaveDoor)\(/.test(fn.text);
  const lost = doors.filter((row) => !through(row) && !excused.has(row[0])).map(([name]) => name);
  assert.deepEqual(lost, [], `chưa qua traced/leaveDoor: ${lost.join(", ")}`);
  const stale = [...excused].filter((name) => !bodies.has(name));
  assert.deepEqual(stale, [], `tên không còn trong duel.ts: ${stale.join(", ")}`);
});

await server.close();
console.log(`${ran - failed}/${ran} đạt`);
if (failed) process.exit(1);
