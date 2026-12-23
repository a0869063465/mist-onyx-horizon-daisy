// Nút + glow Dung hợp cùng một nguồn với luật (chủ game báo lỗi 23/12): `handFusionsFor` (từ tay) và `playTook` (từ tay + trên sân).
// Lỗi cũ: Cổng dung hợp rút bù ngay 1 lá quái nên tay không vơi lá, giao diện tưởng dung hợp hụt và giấu nút; Chị em Harpie trên sân
// ra 3 lá con khác id nên nút trên sân cũng mất; glow không xét ô trống / câu hỏi đang chờ.
// Chạy từ thư mục repo: node scripts/dung-hop-tay-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const FU = await server.ssrLoadModule("/src/lib/fusion.ts");

const WOLF = "soi-con";
const SPELL = "hap-thu-ma-phap";
const EYE = "khong-lo-mot-mat";
const HARPY = "my-dieu-nhan";
const SISTERS = "chi-em-harpie";
const KNIGHTS = ["hiep-si-cua-vua", "hiep-si-ho-ve", "hiep-si-cua-hau"];
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, row: slot < 3 ? undefined : "back", dim: false, used: false, level: 1, ...extra };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
/** `gate`: null = không có Cổng dung hợp; "m"/"s" = có cổng, bộ bài chỉ còn lá quái / lá phép. */
function board(hand, field, { gate = null, ...extra } = {}, top = {}) {
  const s = D.createDuel({ monsters: [WOLF, WOLF, WOLF], spells: [SPELL] }, "test");
  const f = Array.from({ length: 6 }, () => null);
  field.forEach((id, at) => { f[at] = id ? mon(`m${at}`, id, at) : null; });
  const players = s.players.map((p, i) => ({
    ...p, hand: [], tolls: [], reserve: i ? [] : hand.map(pile), monsterDeck: gate === "m" ? Array(5).fill(WOLF).map(pile) : [], spellDeck: gate === "s" ? Array(5).fill(SPELL) : [], spellTax: [], order: undefined, spent: [],
    field: i ? Array(6).fill(null) : f, fuseGate: gate && !i ? { seen: [], dead: [], rate: {}, watch: [], grave: [] } : undefined,
    orb: 3, flask: 0, stars: 7, starGems: 0, draws: 0, summons: 0, fresh: [], ...(i ? {} : extra),
  }));
  return { ...s, players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3, clock: 3, ...top };
}
const results = (s, index = 0) => D.handFusionsFor(s, 0, index).map((way) => way.result);

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (e) { failed += 1; console.log("FAIL", name, "\n ", e.message); }
}

const recipes = [...FU.FUSIONS, { result: "hiep-si-huyen-bi", materials: KNIGHTS }, ...FU.SET_FUSIONS];
const inField = (s, id) => s.players[0].field.some((m) => m && (id === SISTERS ? D.isSister(m.cardId) : m.cardId === id));
for (const gate of [null, "s", "m"]) {
  const where = gate === null ? "không cổng" : gate === "s" ? "cổng rút lá phép" : "cổng rút lá quái";
  test(`Từ tay, ${where}: mọi công thức mở được và dung hợp ra đúng quái`, () => {
    for (const row of recipes) {
      // Cặp 2 lá và ba hiệp sĩ chỉ kéo đúng 1 lá từ tay; dung hợp lá giống nhau thì chia tay/sân kiểu nào cũng được.
      const most = FU.SET_FUSIONS.includes(row) ? row.materials.length : 1;
      for (let n = 1; n <= most; n += 1) {
        const s = board(row.materials.slice(0, n), row.materials.slice(n), { gate });
        const way = D.handFusionsFor(s, 0, 0).find((one) => one.result === row.result);
        assert.ok(way, `${row.result} tay ${n}`);
        assert.equal(way.cost, 0, "từ tay không tốn mana");
        const next = way.mats ? D.fuseSet(s, 0, way.result, way.slot) : D.fuse(s, 0, way.uid, way.slot);
        assert.ok(D.playTook(s, next, 0) && inField(next, row.result), row.result);
      }
    }
  });
  test(`Trên sân, ${where}: \`playTook\` nhận mọi công thức (gồm Chị em Harpie)`, () => {
    for (const row of recipes) {
      const s = board([], row.materials, { gate });
      const way = D.fieldFusionsFor(s, 0, "m0").find((one) => one.result === row.result);
      const next = D.fuseField(s, way.uids, 0);
      assert.ok(D.playTook(s, next, 0) && inField(next, row.result), row.result);
    }
  });
}

test("Không đủ điều kiện thì không có cách nào (không glow, không nút)", () => {
  const ok = () => board([EYE], [EYE]);
  assert.deepEqual(results(ok()), ["khong-lo-mac-giap"]);
  const need = C.monsterCard("khong-lo-mac-giap").stars - 1;
  assert.equal(results(board([EYE], [EYE], { stars: need })).length, 1, "đúng mốc sao");
  assert.equal(results(board([EYE], [EYE], { stars: need - 1 })).length, 0, "thiếu sao");
  assert.equal(results(board([EYE], [EYE], { summons: 1 })).length, 0, "hết lượt triệu hồi");
  assert.equal(results(board([EYE], [EYE], { summons: 1, fresh: ["m0"] })).length, 1, "nguyên liệu vừa triệu hồi thì còn");
  assert.equal(results(board([EYE], [EYE], { locked: [2, 2, 2, 2, 2, 2] })).length, 0, "mọi ô ngập");
  assert.equal(D.handFusionsFor(board([EYE], [EYE], { locked: [2, 0, 0, 0, 0, 0] }), 0, 0)[0].slot, 1, "ô nguyên liệu ngập thì lấy ô khác");
  assert.equal(results(board([EYE, EYE], Array(6).fill(WOLF))).length, 0, "hết ô");
  assert.equal(results({ ...ok(), gemCap: 0 }).length, 0, "đang hỏi giải phóng ma lực");
  assert.equal(results({ ...ok(), turn: 1 }).length, 0, "không phải lượt mình");
  assert.equal(results(board([HARPY, HARPY], [WOLF, WOLF, WOLF])).length, 0, "Chị em Harpie thiếu ô hàng trước");
  assert.equal(results(board([HARPY, HARPY], [])).length, 1);
});

test("Dung hợp / triệu hồi bị từ chối thì `playTook` = false; dung hợp trên sân thiếu mana cũng vậy", () => {
  const s = board([EYE], [EYE], { summons: 1 });
  assert.equal(D.playTook(s, D.fuseSet(s, 0, "khong-lo-mac-giap", 0), 0), false);
  assert.equal(D.playTook(s, D.summon(s, 0, 1), 0), false);
  const dry = board([], [EYE, EYE], { orb: 0 });
  assert.equal(D.playTook(dry, D.fuseField(dry, ["m0", "m1"], 0), 0), false);
});

test("Lá dung hợp đã về tay triệu hồi lại, có cổng (luật mới không rút khi triệu hồi): vẫn tính là triệu hồi được", () => {
  const s = board(["khong-lo-mac-giap"], [], { gate: "m" });
  const next = D.summon(s, 0, 0);
  assert.equal(next.players[0].reserve.length, 0);
  assert.equal(D.playTook(s, next, 0), true);
});

test("Chạy thử không đổi trận", () => {
  const s = board([EYE, EYE], [EYE], { gate: "m" });
  const was = JSON.stringify(s);
  D.handFusionsFor(s, 0, 0);
  assert.equal(JSON.stringify(s), was);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "Đạt hết");
process.exit(failed ? 1 : 0);
