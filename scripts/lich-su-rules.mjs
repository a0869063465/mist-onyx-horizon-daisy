// Lịch sử trong trận (chủ game 25/12): mỗi việc hiện đủ lá bị tác động (bị huỷ, bỏ, về tay, rút, đổi chủ). Lá đối thủ từ bộ bài
// lên tay thì úp, chỉ biết số lá; lá bị huỷ, vào mộ, từ sân hay mộ về tay thì ngửa. Quái về tay không bị tính là chết.
// Chạy từ thư mục repo: node scripts/lich-su-rules.mjs   (DUMP=<thư mục>: ghi các ván mẫu ra JSON để chụp hình)
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const { buildLog } = await server.ssrLoadModule("/src/lib/duel-log.ts");

const W = "bao-mon-sinh-menh";
const GIANT = "khong-lo-mot-mat";
const [ALPHA, BETA, GRAMMA] = ["alpha", "beta", "gramma"].map((name) => `chien-binh-nam-cham-${name}`);
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false, ...extra };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
function board(sides, extra = {}) {
  const s = D.createDuel({ monsters: [GIANT, GIANT, GIANT], spells: ["hoan-doi", "vong-xoay-bao-ho"] }, "test");
  const players = s.players.map((p, i) => {
    const { hand = [], reserve = [], field = [], monsters = ["cuc-bong-ma-quai", "rong-con"], spells = ["phuc-kich", "hoan-doi"], ...rest } = sides[i] ?? {};
    return { ...p, hand, tolls: hand.map(() => false), reserve: reserve.map(pile), monsterDeck: monsters.map(pile), spellDeck: spells, spellTax: spells.map(() => false), order: undefined, field: Array.from({ length: 6 }, (_, at) => field[at] ?? null), orb: 5, flask: 0, stars: 4, hp: 20, spent: [], env: undefined, sea: false, draws: 0, ...rest };
  });
  return { ...s, players, events: [], turn: 0, round: 0, clock: 3, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, ...extra };
}
function settle(s) {
  for (let i = 0; i < 12; i += 1) {
    if (s.fast) s = D.releaseFast(s);
    else if (s.counterAsk) s = D.skipCounter(s);
    else if (s.step === "respond") s = D.passResponse(s);
    else break;
  }
  return s;
}
const lines = (s, viewer) => buildLog(s, viewer).flatMap((round) => round.blocks.flatMap((block) => block.lines));
const moves = (s, viewer, from, to) => lines(s, viewer).flatMap((line) => line.moves.filter((move) => move.from === from && move.to === to));
const faces = (rows) => rows.map((move) => move.card.id).sort();
const dump = (name, s) => process.env.DUMP && writeFileSync(`${process.env.DUMP}/${name}.json`, JSON.stringify(s));

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.message); }
}

test("Kiếm phong ấn thẻ bài: hai bên đều thấy mặt lá bị xé, gạch chéo; lá phép vừa dùng không kể lại", () => {
  const s = settle(D.castSpell(board([{ hand: ["kiem-phong-an-the-bai"] }, { hand: ["hoan-doi"] }]), 0, null));
  for (const viewer of [0, 1]) {
    const line = lines(s, viewer).find((row) => row.act === "spell");
    assert.deepEqual(line.moves.map((move) => [move.card.id, move.card.side, move.from, move.lost]), [["hoan-doi", 1, "hand", true]], s.live);
  }
  dump("kiem-phong-an", s);
});

test("Bào mòn sinh mệnh nổ: hiện từng lá trên tay đối thủ bị huỷ", () => {
  let s = board([{ hand: [W, "phuc-kich"], wither: undefined }, { hand: ["hoan-doi"], reserve: [GIANT, "cuc-bong-ma-quai"] }]);
  s = settle(D.castSpell(s, 0, null, false, null));
  if (!s.players[0].wither) s = settle(D.castSpell(board([{ hand: [W, "phuc-kich"] }, { hand: ["hoan-doi"], reserve: [GIANT, "cuc-bong-ma-quai"] }]), 0, "s:1"));
  assert.ok(s.players[0].wither, s.live);
  assert.deepEqual(faces(moves(s, 1, "hand", "gone").concat(moves(s, 1, "hand", "grave"))), ["phuc-kich"], "lá trả giá");
  for (let i = 0; i < 16 && s.players[0].wither; i += 1) {
    s = settle(D.endTurn({ ...s, trimAsk: null, gemCap: null, gemWarn: null, players: s.players.map((p) => ({ ...p, orb: 0, flask: 0 })) }));
  }
  assert.equal(s.players[1].hand.length + s.players[1].reserve.length, 0, s.live);
  const last = lines(s, 0).find((line) => line.act === "effect" && line.card?.id === W);
  assert.ok(last, "dòng của Bào mòn sinh mệnh");
  const lost = last.moves.filter((move) => move.card.side === 1 && move.lost);
  assert.ok(lost.length >= 3 && lost.every((move) => move.card.id && move.from === "hand"), JSON.stringify(last));
  dump("bao-mon", s);
});

test("Chiến binh nam châm Gramma và Beta đưa quái đối thủ về tay: thấy mặt, không gạch, không tính là chết", () => {
  let s = board([{ reserve: [BETA] }, { field: [mon("1-9", GIANT, 0), mon("1-8", GRAMMA, 1)] }]);
  s = settle(D.summon(s, 0, 0));
  for (let i = 0; i < 4 && s.magnetAsk?.length; i += 1) s = D.answerMagnet(s, D.magnetChoices(s).find((row) => row.verb === "hand")?.code ?? null);
  const back = moves(s, 0, "field", "hand");
  assert.ok(back.length >= 1, s.log.join("\n"));
  assert.ok(back.every((move) => move.card.id && !move.lost));
  assert.ok(lines(s, 0).every((line) => line.hits.every((hit) => !hit.dead)));
  dump("nam-cham", s);
});

test("Rút bài và lấy từ bộ bài lên tay: mình thấy mặt, đối thủ chỉ thấy lưng và số lá", () => {
  const s = settle(D.castSpell(board([{ hand: ["bi-kip-ma-thuat"] }, {}]), 0, null));
  const t = D.draw(board([{}, {}]));
  assert.equal(lines(t, 1)[0].card.veil, "back");
  assert.equal(lines(t, 1)[0].moves.length, 0);
  for (const move of moves(s, 1, "deck", "hand")) assert.equal(move.card.id, null);
  for (const move of moves(s, 0, "deck", "hand")) assert.ok(move.card.id);
});

test("Trao đổi: hai lá đổi chủ, cả hai bên thấy mặt; lá rút thêm của đối thủ vẫn úp", () => {
  let s = D.castSpell(board([{ hand: ["trao-doi", "phuc-kich"] }, { hand: ["hoan-doi"] }]), 0, null);
  s = D.answerTrade(D.answerTrade(s, 0, "s:0"), 1, "s:0");
  for (const viewer of [0, 1]) assert.deepEqual(faces(moves(s, viewer, "hand", "hand")), ["hoan-doi", "phuc-kich"]);
  const drawn = moves(s, 1, "deck", "hand");
  assert.ok(drawn.length >= 1 && drawn.every((move) => move.card.veil === "back" && move.card.id === null));
  assert.ok(moves(s, 0, "deck", "hand").every((move) => move.card.id));
  dump("trao-doi", s);
});

test("Quái bị hạ: nằm trong kết quả sát thương (dead), không kể lặp ở hàng lá đổi chỗ", () => {
  const s = settle(D.attackMonster(board([{ field: [mon("0-9", GIANT, 0, { atk: 20 })] }, { field: [mon("1-9", "cuc-bong-ma-quai", 0)] }]), "0-9", "1-9"));
  const line = lines(s, 0)[0];
  assert.ok(line.hits.some((hit) => hit.dead && hit.card.id === "cuc-bong-ma-quai"), JSON.stringify(line));
  assert.equal(line.moves.length, 0);
  dump("ha-quai", s);
});

test("Ghi nhật ký không đổi trận: bỏ nhật ký ra thì hai bên y như nhau, so lại không còn lá nào sót", () => {
  const a = board([{ hand: ["kiem-phong-an-the-bai"] }, { hand: ["hoan-doi"] }]);
  assert.deepEqual(D.cardMoves(a, settle(D.castSpell(a, 0, null))), []);
});

await server.close();
console.log(failed ? `${failed} bài HỎNG` : "Đạt hết");
process.exit(failed ? 1 : 0);
