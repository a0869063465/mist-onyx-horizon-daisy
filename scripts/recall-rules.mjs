// Luật Thu hồi quái thú (chủ game 08/12): rút quái theo sao hiện tại (trọng số x1,5 mỗi bậc), chọn theo tổng sao, mana từ quái thứ 2.
// Chạy từ thư mục repo: node scripts/recall-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const byStar = (n) => C.MONSTERS.find((m) => m.stars === n && !m.form)?.id ?? C.MONSTERS.find((m) => m.stars === n)?.id;
const pile = (id) => ({ id, hp: 3, maxHp: 3 });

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

test("Chọn quái: tổng sao ≤ tổng sao đã thu, số quái không quá số đã thu", () => {
  assert.ok(D.recallFits([2, 3], [5]));
  assert.ok(D.recallFits([2, 3], [4, 1]));
  assert.ok(!D.recallFits([2, 3], [6]));
  assert.ok(!D.recallFits([2, 3], [1, 1, 1]));
  assert.deepEqual(D.recallLeft([2, 3], [4]), [1]);
  assert.deepEqual(D.recallLeft([2, 3], [5]), []);
});

test("Mana: quái thứ 1 không tốn thêm, từ quái thứ 2 mỗi quái từ 5 sao tốn thêm 1", () => {
  assert.equal(D.recallCost([5]), 0);
  assert.equal(D.recallCost([5, 5]), 1);
  assert.equal(D.recallCost([1, 5, 6]), 2);
  assert.equal(D.recallCost([5, 4, 3]), 0);
});

test("Rút quái: không rút quái sao lớn hơn sao hiện tại; sao bằng sao hiện tại ra nhiều nhất (tỉ lệ x1,5)", () => {
  const ids = [1, 2, 3, 4, 5, 6].map(byStar);
  assert.ok(ids.every(Boolean), "đủ quái 1–6 sao: " + ids);
  const counts = {};
  for (let run = 0; run < 400; run++) {
    let s = D.createDuel({ monsters: [ids[0]], spells: ["thu-hoi-quai-thu"] }, "test");
    const deck = [];
    for (const id of ids) for (let k = 0; k < 6; k++) deck.push(pile(id));
    const field = [{ ...s.players[0].field[0] }, null, null, null, null, null];
    const f0 = s.players[0].field.find(Boolean) ?? null;
    s = {
      ...s, turn: 0, step: "main", pending: null, hold: null, upkeep: null,
      players: s.players.map((p, i) => (i === 0 ? { ...p, stars: 5, orb: 5, hand: ["thu-hoi-quai-thu"], tolls: [false], reserve: [pile(ids[0])], monsterDeck: deck, field: f0 ? [{ ...f0, dim: false }, null, null, null, null, null] : p.field } : p)),
    };
    const after = D.castSpell(s, 0, null);
    for (const r of after.players[0].reserve) counts[ids.indexOf(r.id) + 1] = (counts[ids.indexOf(r.id) + 1] ?? 0) + 1;
  }
  assert.ok(!counts[6], "không rút 6 sao: " + JSON.stringify(counts));
  assert.ok((counts[5] ?? 0) > (counts[4] ?? 0) && (counts[4] ?? 0) > (counts[2] ?? 0), JSON.stringify(counts));
});

test("Chọn hàng: theo hàng chọn, hàng đầy thì sang hàng kia, sao cao giữ hàng trước", () => {
  const s = D.createDuel({ monsters: [byStar(1)], spells: [] }, "test");
  const empty = { ...s.players[0], field: [null, null, null, null, null, null], locked: [], reserve: [pile(byStar(2)), pile(byStar(4)), pile(byStar(1)), pile(byStar(3))] };
  assert.deepEqual(D.recallPlan(empty, [0, 1], ["back", "front"]), [3, 0]);
  const tight = { ...empty, field: [null, null, null, { uid: "x" }, { uid: "y" }, null] };
  // Hàng sau còn 1 ô: quái 4 sao (chọn sau) vẫn giữ hàng sau, quái 2 sao sang hàng trước.
  assert.deepEqual(D.recallPlan(tight, [0, 1], ["back", "back"]), [0, 5]);
  const full = { ...empty, field: [{ uid: "a" }, { uid: "b" }, { uid: "c" }, null, null, null] };
  assert.deepEqual(D.recallPlan(full, [2], ["front"]), [3]);
});

await server.close();
if (failed) process.exit(1);
console.log("Tất cả đạt");
