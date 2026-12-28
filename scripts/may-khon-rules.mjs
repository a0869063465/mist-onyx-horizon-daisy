// Máy (brain.ts) chơi khôn hơn (chủ game 28/12): biết dùng Hồi sinh quái thú, Gươm ánh sáng, Bí kíp ma thuật, Phục kích; nhìn trước đòn đáp.
// Chạy từ thư mục repo: node scripts/may-khon-rules.mjs (BRAIN=<tệp brain.ts khác> để thử bản khác)
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ configFile: false, resolve: { alias: { "@": `${process.cwd()}/src` } }, server: { middlewareMode: true, hmr: false, watch: null, ws: false }, appType: "custom", logLevel: "error", plugins: process.env.BRAIN ? [{ name: "nao", enforce: "pre", load: (id) => (id.endsWith("/src/lib/brain.ts") ? readFileSync(process.env.BRAIN, "utf8") : null) }] : [] });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");

const DECK = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con", "khong-lo-mot-mat", "may-chem"], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] };

/** Thế cờ: quái của người chơi, quái của máy, phần chỉnh riêng của từng bên. */
function board(mine, theirs, { you = {}, bot = {}, ...extra } = {}) {
  let s = D.createDuel(DECK, "test");
  for (const [side, spots] of [[0, mine], [1, theirs]]) {
    const field = Array(6).fill(null);
    for (const [slot, [id, stats]] of Object.entries(spots)) {
      s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, field: Array(6).fill(null) } : p)) }, side, id, true);
      field[Number(slot)] = { ...s.players[side].field[0], dim: false, ...(Number(slot) >= 3 ? { row: "back" } : {}), ...(stats ?? {}) };
    }
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field, reserve: [], hand: [], draws: 1, orb: 3, flask: 0, ...(i ? bot : you) } : p)) };
  }
  return { ...s, mode: "ai", turn: 1, round: 1, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, ...extra };
}
const uid = (s, side, slot) => s.players[side].field[slot].uid;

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

test("Hồi sinh quái thú: lượt chính, mộ có quái mạnh thì máy gọi về", () => {
  const s = board({}, {}, { bot: { hand: ["hoi-sinh-quai-thu"], spent: ["may-chem", "chien-binh-rong"] } });
  const act = B.brainChoose(s, 400);
  assert.equal(act[0], "spell", JSON.stringify(act));
  assert.match(act[2], /chien-binh-rong/);
});

test("Hồi sinh quái thú: máy sắp thua vì một đòn thì gọi quái ra chặn", () => {
  const s = board({ 0: ["chien-binh-rong", { atk: 5 }] }, {}, { turn: 0, round: 0, bot: { hp: 3, hand: ["hoi-sinh-quai-thu"], spent: ["khong-lo-mot-mat"] } });
  const hit = D.attackFace(s, uid(s, 0, 0));
  assert.equal(hit.hold?.priority, 1, hit.live);
  const act = B.brainChoose(hit, 400);
  assert.equal(act[0], "spell", JSON.stringify(act));
});

test("Gươm ánh sáng: đối thủ đông quái đánh được thì máy dùng", () => {
  const s = board({ 0: ["khong-lo-mot-mat"], 1: ["tho-den-tinh-nghich"], 2: ["chien-binh-rong"] }, {}, { bot: { hand: ["thanh-guom-anh-sang"] } });
  const act = B.brainChoose(s, 400);
  assert.deepEqual(act.slice(0, 2), ["spell", 0], JSON.stringify(act));
});

test("Gươm ánh sáng: sân đối thủ trống thì máy giữ lá", () => {
  const s = board({}, { 0: ["khong-lo-mot-mat"] }, { bot: { hand: ["thanh-guom-anh-sang"] } });
  assert.notEqual(B.brainChoose(s, 400)[0], "spell");
});

test("Bí kíp ma thuật: có quái ngửa ra skill sát thương được thì máy dùng cho nó", () => {
  const s = board({ 0: ["chien-binh-rong"] }, { 0: ["phu-thuy-ti-hon"] }, { bot: { hand: ["bi-kip-ma-thuat"] } });
  const act = B.brainChoose(s, 400);
  assert.deepEqual(act.slice(0, 3), ["spell", 0, uid(s, 1, 0)], JSON.stringify(act));
});

test("Bí kíp ma thuật: quái đã hành động rồi thì máy giữ lá", () => {
  const s = board({}, { 0: ["phu-thuy-ti-hon", { dim: true }] }, { bot: { hand: ["bi-kip-ma-thuat"] } });
  assert.notEqual(B.brainChoose(s, 400)[0], "spell");
});

test("Phục kích: đối thủ ra skill sát thương vào quái của máy thì máy đánh trước", () => {
  const s = board({ 0: ["phu-thuy-ti-hon"] }, { 0: ["tho-den-tinh-nghich"] }, { turn: 0, round: 0, bot: { hand: ["phuc-kich"] } });
  const hit = D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0);
  assert.equal(hit.hold?.priority, 1, hit.live);
  const act = B.brainChoose(hit, 400);
  assert.equal(act[0], "spell", JSON.stringify(act));
});

test("Chặn đòn: quái hàng sau của máy bị đánh thì quái hàng trước lao ra đỡ khi có lợi", () => {
  const s = board({ 0: ["khong-lo-mot-mat"] }, { 0: ["khong-lo-mot-mat", { def: 3, mdef: 3, hp: 6, maxHp: 6 }], 3: ["phu-thuy-ti-hon"] }, { turn: 0, round: 0 });
  const hit = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 3));
  assert.equal(hit.hold?.priority, 1, hit.live);
  assert.deepEqual(B.brainChoose(hit, 400), ["block", uid(s, 1, 0), false]);
});

test("Chặn đòn: skill nhắm hàng sau cũng đỡ", () => {
  const s = board({ 0: ["phu-thuy-ti-hon"] }, { 0: ["khong-lo-mot-mat", { def: 3, mdef: 3, hp: 6, maxHp: 6 }], 3: ["phu-thuy-ti-hon", { hp: 1, mdef: 0 }] }, { turn: 0, round: 0 });
  const hit = D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 3), 0);
  assert.equal(hit.hold?.priority, 1, hit.live);
  assert.deepEqual(B.brainChoose(hit, 400), ["block", uid(s, 1, 0), false]);
});

test("Thấy trước cú chặn: không lao quái yếu vào hàng sau khi quái hàng trước đối thủ đỡ được và đánh chết nó", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 5, def: 3, hp: 6, maxHp: 6 }], 3: ["phu-thuy-ti-hon", { hp: 3 }] }, { 0: ["khong-lo-mot-mat"] });
  assert.notDeepEqual(B.brainChoose(s, 400), ["hit", uid(s, 1, 0), uid(s, 0, 3)]);
});

console.log(failed ? `HỎNG ${failed}` : "ĐẠT");
await server.close();
process.exit(failed ? 1 : 0);
