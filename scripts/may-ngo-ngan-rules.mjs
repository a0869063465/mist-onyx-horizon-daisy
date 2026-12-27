// Các nước ngớ ngẩn của máy (brain.ts) đã sửa, mỗi lỗi một bài dựng lại đúng thế cờ gặp khi cho máy đấu máy (scripts/dau-may.mjs).
// Chạy từ thư mục repo: node scripts/may-ngo-ngan-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, watch: null, hmr: false }, optimizeDeps: { noDiscovery: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");
const G = await server.ssrLoadModule("/src/lib/combo-guide.ts");

const DECK = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con", "khong-lo-mot-mat", "may-chem"], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] };

/** Lượt của máy (bên 1), máy giữ token tấn công, tay hai bên trống. */
function board(mine, theirs, extra = {}) {
  let s = D.createDuel(DECK, "test");
  for (const [side, spots] of [[0, mine], [1, theirs]]) {
    const field = Array(6).fill(null);
    for (const [slot, [id, stats]] of Object.entries(spots)) {
      s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, field: Array(6).fill(null) } : p)) }, side, id, true);
      field[Number(slot)] = { ...s.players[side].field[0], dim: false, ...(Number(slot) >= 3 ? { row: "back" } : {}), ...(stats ?? {}) };
    }
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field, reserve: [], hand: [], tolls: [] } : p)) };
  }
  return { ...s, mode: "ai", turn: 1, round: 1, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, ...extra };
}
const uid = (s, side, slot) => s.players[side].field[slot].uid;
const edit = (s, side, change) => ({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, ...change } : p)) });

/** Cho máy nghĩ `n` lần, mỗi lần một dãy may rủi khác nhau. */
function think(s, n = 24) {
  const real = Math.random;
  const acts = [];
  for (let seed = 1; seed <= n; seed += 1) {
    let a = seed * 2654435761;
    Math.random = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    try {
      acts.push(B.brainChoose(s, 2000));
    } finally {
      Math.random = real;
    }
  }
  return acts;
}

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

test("May rủi: máy không đổi ý theo một lần gieo may, đánh quái né 60% chỉ khi tính theo tỉ lệ thật vẫn lợi hơn", () => {
  // Bộ 1 đấu bộ 1, hạt 640, bước 11: Thỏ đen của máy có 60% bị né; đánh thẳng mặt trống lợi hơn.
  let s = board({ 0: ["tho-den-tinh-nghich", { dim: true }] }, { 0: ["tho-den-tinh-nghich"] });
  s = edit(edit(s, 0, { orb: 0, flask: 0 }), 1, { orb: 0, flask: 0 });
  const acts = think(s);
  const kinds = [...new Set(acts.map((act) => JSON.stringify(act)))];
  assert.deepEqual(kinds, [JSON.stringify(["face", uid(s, 1, 0)])], kinds.join(" / "));
});

test("Kết liễu: có đòn thắng ngay thì đánh luôn, không đi thêm bước combo nam châm trước", () => {
  // Bộ 2, hạt 660, bước 111: Ra và ba nam châm đứng trước đối thủ 4 máu sân trống mà máy bấm Từ trường, hiến quái rồi mới đánh.
  let s = board({}, { 0: ["chien-binh-nam-cham-gramma"], 1: ["chien-binh-nam-cham-beta"] });
  s = edit(edit(s, 0, { hp: 3 }), 1, { orb: 3, flask: 0, magnet: {}, spent: ["chien-binh-nam-cham-alpha"] });
  assert.equal(G.comboGuide(s, 1).field, true, "đường combo đang mời bấm Từ trường");
  for (const act of think(s, 4)) {
    const done = B.quiet(B.runAct(s, act));
    assert.equal(done.winner, 1, `máy đi ${JSON.stringify(act)} thay vì kết liễu`);
  }
});

test("Thu hồi quái thú: máy không xáo thử theo từng quái rồi tin lần rút đẹp nhất", () => {
  // Bộ 3, hạt 620, bước 49: triệu hồi được chấm hơn 17 điểm mà máy vẫn Thu hồi vì một trong các lần xáo thử ra lá đẹp.
  // Ở đây bộ bài có 1 Khổng lồ 1 mắt trên 9 Kuriboh: đổi Sangan lấy lần rút đó thường là lỗ.
  let s = board({ 0: ["khong-lo-mot-mat"] }, { 0: ["sangan", { dim: true }] });
  const piles = [...Array(9).fill("cuc-bong-ma-quai"), "khong-lo-mot-mat"].map((id) => ({ id, hp: id === "khong-lo-mot-mat" ? 3 : 1, maxHp: id === "khong-lo-mot-mat" ? 3 : 1 }));
  s = edit(s, 1, { hand: ["thu-hoi-quai-thu"], tolls: [false], spellDeck: [], spellTax: [], orb: 0, flask: 0, stars: 3, monsterDeck: piles, order: piles.map(() => "monster"), draws: 1 });
  const acts = think(s, 40);
  assert.ok(acts.filter((act) => act[0] === "spell").length <= 3, `máy Thu hồi ${acts.filter((act) => act[0] === "spell").length}/40 lần`);
});

test("Nước bị luật từ chối không phải nước đi (skill của Rồng dơi quỷ khi chưa tới vòng tấn công)", () => {
  // Bộ 3 đấu bộ 3, hạt 702, bước 9: luật từ chối nhưng ghi `grit: 0` lên Tê giác hiếu thắng; có điểm thói quen là máy chọn nước vô ích này.
  let s = board({ 0: ["te-giac-hieu-thang", { dim: true }] }, { 0: ["rong-doi-quy"] }, { round: 0 });
  s = edit(s, 1, { orb: 3, flask: 0, draws: 1 });
  const act = ["declare", uid(s, 1, 0), uid(s, 0, 0), 0];
  assert.match(B.runAct(s, act).live, /Chưa đến vòng/);
  B.setHabitBook({ uni: { "skill:rong-doi-quy:0": { pick: 9, seen: 9 } }, bi: {}, lead: {} });
  try {
    for (const got of think(s, 4)) assert.notEqual(got?.[0], "declare", `máy chọn nước bị từ chối ${JSON.stringify(got)}`);
  } finally {
    B.setHabitBook(null);
  }
});

test("Rình rập của đối thủ (25% mỗi hành động): máy không bỏ nước tốt chỉ vì lần thử nước đó dính bẫy", () => {
  // Bộ 2 đấu bộ 3, hạt 3, bước 55: lúc thử, một đòn bị luật từ chối mà dính Rình rập trông như đã có việc xảy ra.
  let s = board({ 0: ["tieu-quy-tinh-nghich", { dim: true, hp: 9, maxHp: 9 }] }, { 0: ["cuc-bong-ma-quai"], 1: ["khong-lo-mac-giap"] });
  s = edit(edit(s, 0, { orb: 0, flask: 0 }), 1, { orb: 0, flask: 0, draws: 1 });
  const kinds = [...new Set(think(s, 40).map((act) => JSON.stringify(act)))];
  assert.equal(kinds.length, 1, kinds.join(" / "));
});

await server.close();
console.log(failed ? `${failed} bài hỏng` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
