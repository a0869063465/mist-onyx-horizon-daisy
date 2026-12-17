// Máy (brain.ts) bấm được các nút riêng (16/12): Điều động, Nghi thức + Nhà ảo thuật hỗn mang, Hiến tế hỗn mang của Gaia.
// Chạy từ thư mục repo: node scripts/brain-buttons-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");

const DECK = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con", "khong-lo-mot-mat", "may-chem"], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] };

function board(mine, theirs, extra = {}) {
  let s = D.createDuel(DECK, "test");
  for (const [side, spots] of [[0, mine], [1, theirs]]) {
    const field = Array(6).fill(null);
    for (const [slot, [id, stats]] of Object.entries(spots)) {
      s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, field: Array(6).fill(null) } : p)) }, side, id, true);
      const mon = s.players[side].field[0];
      field[Number(slot)] = { ...mon, dim: false, ...(Number(slot) >= 3 ? { row: "back" } : {}), ...(stats ?? {}) };
    }
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field, reserve: [] } : p)) };
  }
  return { ...s, mode: "ai", turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, ...extra };
}
const at = (s, side, slot) => s.players[side].field[slot];
const uid = (s, side, slot) => at(s, side, slot).uid;
const withOrb = (s, orb) => ({ ...s, players: s.players.map((p) => ({ ...p, orb, flask: 0 })) });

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

test("Điều động: quái yếu của máy bị nhắm thì máy đổi chỗ với Hiệp sĩ hộ vệ để hiệp sĩ đỡ đòn", () => {
  let s = board({ 0: ["may-chem", { atk: 8 }] }, { 0: ["rong-con", { hp: 3, maxHp: 3, def: 0, mdef: 0 }], 1: ["hiep-si-ho-ve", { hp: 20, maxHp: 20, def: 0, mdef: 0, level: 2 }] });
  s = withOrb(s, 3);
  const target = uid(s, 1, 0);
  const knight = uid(s, 1, 1);
  const hit = D.attackMonster(s, uid(s, 0, 0), target);
  assert.equal(hit.hold?.priority, 1, "máy giữ quyền phản ứng: " + hit.live);
  assert.equal(D.canDispatch(hit, knight), true);
  const act = B.brainChoose(hit, 400);
  assert.deepEqual(act, ["dispatch", knight, `f:${knight}`], JSON.stringify(act));
  const done = B.runAct(hit, act);
  assert.equal(done.swap, null, "không kẹt ở bước chọn quái");
  assert.equal(done.players[1].orb, 2, "trả 1 mana");
  assert.equal(done.players[1].field[0]?.uid, knight, "hiệp sĩ sang ô bị nhắm");
  assert.equal(done.players[1].field[1]?.uid, target);
});

test("Điều động: đổi không có hiệp sĩ thì không phải nước đi (máy không kẹt ở bước chọn)", () => {
  let s = board({ 0: ["may-chem", { atk: 8 }] }, { 0: ["rong-con", { hp: 3, maxHp: 3, def: 0, mdef: 0 }], 1: ["hiep-si-ho-ve", { hp: 20, maxHp: 20, level: 2 }], 2: ["khong-lo-mot-mat", { hp: 20, maxHp: 20 }] });
  s = withOrb(s, 3);
  const hit = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  const bad = B.runAct(hit, ["dispatch", uid(s, 1, 1), `f:${uid(s, 1, 2)}`]);
  assert.ok(bad.swap, "luật từ chối đổi 2 quái không phải hiệp sĩ");
  const act = B.brainChoose(hit, 400);
  assert.ok(act[0] !== "dispatch" || act[2] === `f:${uid(s, 1, 1)}`, JSON.stringify(act));
});

test("Điều động: thiếu mana thì máy không dùng", () => {
  let s = board({ 0: ["may-chem", { atk: 8 }] }, { 0: ["rong-con", { hp: 3, maxHp: 3 }], 1: ["hiep-si-ho-ve", { hp: 20, maxHp: 20, level: 2 }] });
  s = withOrb(s, 0);
  const hit = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  const act = B.brainChoose(hit, 400);
  assert.notEqual(act?.[0], "dispatch");
});

const mine = (s, f) => ({ ...s, turn: 1, round: 1, players: s.players.map((p, i) => (i === 1 ? f(p) : p)) });

test("Nghi thức: máy có nước hiến 2 quái 1–3 sao, chạy ra Vùng hỗn mang đếm 6", () => {
  let s = board({ 0: ["may-chem", { atk: 6 }] }, { 0: ["nha-ao-thuat-bong-toi", { hp: 1 }] });
  s = mine(s, (p) => ({ ...p, orb: 3, flask: 0, draws: 1, reserve: [{ id: "khong-lo-mot-mat" }, { id: "robot-mini" }] }));
  const mage = uid(s, 1, 0);
  const rites = B.mainMoves(s).filter((m) => m.act[0] === "rite");
  assert.ok(rites.length >= 1, "có nước Nghi thức");
  const done = B.runAct(s, rites[0].act);
  assert.deepEqual(done.players[1].chaos, { left: 6 });
  assert.ok(!done.players[1].field.some((m) => m?.uid === mage), "Phù Thuỷ Áo Đen rời sân");
  assert.ok(B.judge(done) > B.judge({ ...done, players: done.players.map((p, i) => (i === 1 ? { ...p, chaos: undefined } : p)) }), "Vùng hỗn mang được chấm điểm");
});

test("Vùng hỗn mang về 0: máy gọi Nhà ảo thuật hỗn mang xuống ô trống", () => {
  let s = board({}, {});
  s = mine(s, (p) => ({ ...p, orb: 3, draws: 1, chaos: { left: 0 } }));
  const act = B.brainChoose(s, 400);
  assert.equal(act?.[0], "chaos", JSON.stringify(act));
  const done = B.runAct(s, act);
  assert.ok(done.players[1].field.some((m) => m?.cardId === "nha-ao-thuat-hon-mang"));
  assert.equal(done.players[1].chaos, undefined);
});

test("Gaia: máy dùng Hiến tế khi bộ bài còn quái 1 sao để kéo về tay", () => {
  let s = board({ 0: ["may-chem", {}] }, { 0: ["ky-si-bong-toi", {}] });
  s = mine(s, (p) => ({ ...p, orb: 3, draws: 1, monsterDeck: [{ id: "khong-lo-mot-mat" }, { id: "robot-mini" }, { id: "khong-lo-mot-mat" }] }));
  const act = B.brainChoose(s, 400);
  assert.deepEqual(act, ["gaia", uid(s, 1, 0)], JSON.stringify(act));
  const done = B.runAct(s, act);
  assert.equal(at(done, 1, 0).path, 5);
  assert.equal(done.players[1].reserve.length, 3);
});

test("Gaia đang băng qua hỗn mang: máy hiến quái 1 sao trên tay qua Vùng hỗn mang", () => {
  let s = board({ 0: ["may-chem", {}] }, { 0: ["ky-si-bong-toi", { atk: 0, def: 0, mdef: 0, path: 4, fed: 0 }] });
  s = mine(s, (p) => ({ ...p, orb: 3, draws: 1, reserve: [{ id: "khong-lo-mot-mat" }] }));
  const act = B.brainChoose(s, 400);
  assert.deepEqual(act, ["feed", 0], JSON.stringify(act));
  const done = B.runAct(s, act);
  assert.equal(at(done, 1, 0).fed, 1);
  assert.equal(at(done, 1, 0).def, 1);
  assert.equal(done.players[1].reserve.length, 0);
});

test("Hiến tế thêm: Vùng hỗn mang ở số 1 chớp hồng thì máy gọi Nhà ảo thuật hỗn mang sớm và bắn quái địch", () => {
  let s = board({ 0: ["may-chem", { hp: 6, maxHp: 6, mdef: 0 }] }, {});
  s = mine(s, (p) => ({ ...p, orb: 3, draws: 1, chaos: { left: 1, cue: true }, reserve: [{ id: "khong-lo-mot-mat" }] }));
  const foe = uid(s, 0, 0);
  assert.equal(D.chaosEarlyReady(s, 1), true);
  const act = B.brainChoose(s, 400);
  assert.equal(act?.[0], "early", JSON.stringify(act));
  assert.equal(act[3], foe);
  const done = B.quiet(B.runAct(s, act));
  assert.ok(done.players[1].field.some((m) => m?.cardId === "nha-ao-thuat-hon-mang"), "Nhà ảo thuật hỗn mang lên sân");
  assert.equal(done.players[1].chaos, undefined);
  assert.equal(done.players[1].reserve.length, 0, "quái trên tay bị hiến");
});

test("Kẻ đào mộ: máy lấy quái mạnh nhất đã rời sân của đối thủ về tay", () => {
  let s = board({}, {});
  s = mine(s, (p) => ({ ...p, orb: 3, draws: 1, hand: ["ke-dao-mo"], tolls: [false] }));
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, spent: ["khong-lo-mot-mat", "long-than-hoan", "hap-thu-ma-phap"] } : p)) };
  const act = B.brainChoose(s, 400);
  assert.deepEqual(act, ["dig", 0, "long-than-hoan"], JSON.stringify(act));
  const done = B.runAct(s, act);
  assert.ok(!done.players[1].hand.includes("ke-dao-mo"));
  assert.equal(done.players[1].reserve.at(-1)?.id, "long-than-hoan");
});

const VALK = "chien-binh-nam-cham-valkyrion";

test("Hoán vị từ trường: máy có Valkyrion + 1 mana thì đẩy quái địch mạnh nhất về tay", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 9, hp: 14, maxHp: 14 }], 1: ["rong-con", {}] }, { 0: [VALK, { dim: true, used: true }] });
  s = mine(s, (p) => ({ ...p, orb: 2, flask: 0, draws: 1, hand: [], tolls: [] }));
  const valk = uid(s, 1, 0);
  const big = uid(s, 0, 0);
  assert.equal(D.valkSwapReady(s, valk), true);
  const moves = B.mainMoves(s).filter((m) => m.act[0] === "skill" && m.act[1] === valk);
  assert.ok(moves.some((m) => String(m.act[5]).includes(",")), "có nước chọn 2 kẻ địch");
  const act = B.brainChoose(s, 400);
  assert.equal(act?.[0], "skill", JSON.stringify(act));
  assert.equal(act[3], D.VALK_SWAP_SKILL);
  assert.ok(String(act[5]).includes(`${big}=hand`), JSON.stringify(act));
  const done = B.runAct(s, act);
  assert.ok(!done.players[0].field.some((m) => m?.uid === big), "quái mạnh rời sân");
  assert.ok(done.players[0].reserve.some((r) => r.id === "khong-lo-mot-mat"), "về tay đối thủ");
  assert.equal(done.players[1].orb, 1, "trả 1 mana");
  assert.equal(done.turn, 1, "không nhường lượt");
  assert.equal(B.mainMoves(done).filter((m) => m.act[0] === "skill" && m.act[1] === valk).length, 0, "mỗi lượt chung 1 lần");
});

test("Hoán vị từ trường: hết mana thì máy không dùng", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 9, hp: 14, maxHp: 14 }] }, { 0: [VALK, { dim: true, used: true }] });
  s = mine(s, (p) => ({ ...p, orb: 0, flask: 0, draws: 1, hand: [], tolls: [] }));
  assert.equal(B.mainMoves(s).filter((m) => m.act[0] === "skill" && m.act[1] === uid(s, 1, 0)).length, 0);
});

await server.close();
if (failed) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("Tất cả đạt");
