// Dung hợp ngay trên sân (chủ game 18/12): mọi nguyên liệu đều đang trên sân thì dung hợp được luôn, tốn thêm 1 mana;
// mọi điều kiện khác như dung hợp kéo từ tay. Đường cũ (còn nguyên liệu trên tay) vẫn 0 mana.
// Chạy từ thư mục repo: node scripts/field-fuse-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const FU = await server.ssrLoadModule("/src/lib/fusion.ts");

const GAZ = "vua-huyen-thu-gazelle";
const BER = "berfomet";
const CHIM = "chimera";
const EYE = "khong-lo-mot-mat";
const ARMOR = "khong-lo-mac-giap";
const CHIEF = "khong-lo-thu-linh";
const KNIGHTS = ["hiep-si-cua-vua", "hiep-si-ho-ve", "hiep-si-cua-hau"];
const ACE = "hiep-si-huyen-bi";
const HARPY = "my-dieu-nhan";
const SISTERS = "chi-em-harpie";

const mon = (uid, cardId, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, dim: false, used: false, ...extra };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
function board(mine, { orb = 3, stars = 7, summons = 0, fresh = [], reserve = [] } = {}) {
  const s = D.createDuel({ monsters: ["soi-con", "soi-con", "soi-con"], spells: ["hap-thu-ma-phap"] }, "test");
  const field = (rows) => {
    const f = Array.from({ length: 6 }, () => null);
    for (const [slot, m] of rows) f[slot] = { ...m, ...(slot >= 3 ? { row: "back" } : {}) };
    return f;
  };
  const players = s.players.map((p, i) => ({
    ...p,
    field: field(i === 0 ? mine : []),
    orb: i === 0 ? orb : 3,
    flask: 0,
    stars: i === 0 ? stars : 3,
    starGems: 0,
    draws: 0,
    hand: [],
    tolls: [],
    reserve: i === 0 ? reserve : [],
    summons: i === 0 ? summons : 0,
    fresh: i === 0 ? fresh : [],
  }));
  return { ...s, mode: "test", players, turn: 0, round: 2, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3, clock: 3 };
}
const done = (before, after) => after.players !== before.players;
const at = (s, slot) => s.players[0].field[slot];

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (e) { failed += 1; console.log("FAIL", name, "\n ", e.message); }
}

test("Hai nguyên liệu trên sân: fieldFusionsFor liệt kê Chimera, tốn 1 mana", () => {
  const s = board([[0, mon("g", GAZ)], [1, mon("b", BER)]]);
  const ways = D.fieldFusionsFor(s, 0, "g");
  assert.deepEqual(ways, [{ result: CHIM, uids: ["g", "b"], cost: 1 }]);
  assert.equal(D.FIELD_FUSE_COST, 1);
  assert.deepEqual(D.fieldFusionsFor(s, 0, "b").map((w) => w.result), [CHIM]);
});

test("Dung hợp trên sân trừ 1 mana, tính 1 lượt triệu hồi, kết quả đúng ô, nguyên liệu rời sân, nhường lượt", () => {
  const s = board([[0, mon("g", GAZ)], [1, mon("b", BER)]]);
  const n = D.fuseField(s, ["g", "b"], 1);
  assert.ok(done(s, n), n.live);
  const p = n.players[0];
  assert.equal(p.orb, 2);
  assert.equal(at(n, 1)?.cardId, CHIM);
  assert.equal(at(n, 0), null);
  assert.ok(!p.field.some((m) => m && (m.uid === "g" || m.uid === "b")));
  assert.equal(p.summons, 1);
  assert.ok(n.events?.some((e) => e.kind === "fuse" && e.ok));
  assert.ok(n.log.some((line) => line.includes("trở thành")), n.log.slice(-3).join(" | "));
});

test("Đặt vào ô trống khác được; ô có quái không phải nguyên liệu thì không được", () => {
  const s = board([[0, mon("g", GAZ)], [1, mon("b", BER)], [2, mon("x", "soi-con")]]);
  const n = D.fuseField(s, ["g", "b"], 4);
  assert.ok(done(s, n), n.live);
  assert.equal(at(n, 4)?.cardId, CHIM);
  assert.equal(at(n, 0), null);
  assert.equal(at(n, 1), null);
  const bad = D.fuseField(s, ["g", "b"], 2);
  assert.ok(!done(s, bad));
});

test("Thiếu mana thì không được", () => {
  const s = board([[0, mon("g", GAZ)], [1, mon("b", BER)]], { orb: 0 });
  const n = D.fuseField(s, ["g", "b"], 0);
  assert.ok(!done(s, n));
});

test("Thiếu sao thì không được (cần sao quái ra - 1)", () => {
  const need = C.monsterCard(CHIM).stars - 1;
  const s = board([[0, mon("g", GAZ)], [1, mon("b", BER)]], { stars: need - 1 });
  assert.ok(!done(s, D.fuseField(s, ["g", "b"], 0)));
  const ok = board([[0, mon("g", GAZ)], [1, mon("b", BER)]], { stars: need });
  assert.ok(done(ok, D.fuseField(ok, ["g", "b"], 0)));
});

test("Đã triệu hồi vòng này thì không được; nguyên liệu là quái vừa triệu hồi thì được (như đường cũ)", () => {
  const s = board([[0, mon("g", GAZ)], [1, mon("b", BER)]], { summons: 1 });
  assert.ok(!done(s, D.fuseField(s, ["g", "b"], 0)));
  const fresh = board([[0, mon("g", GAZ)], [1, mon("b", BER)]], { summons: 1, fresh: ["b"] });
  assert.ok(done(fresh, D.fuseField(fresh, ["g", "b"], 0)));
});

test("Bộ nguyên liệu sai hoặc thiếu thì không được", () => {
  const s = board([[0, mon("g", GAZ)], [1, mon("b", BER)], [2, mon("x", "soi-con")]]);
  assert.ok(!done(s, D.fuseField(s, ["g", "x"], 0)));
  assert.ok(!done(s, D.fuseField(s, ["g"], 0)));
  assert.ok(!done(s, D.fuseField(s, ["g", "g"], 0)));
});

test("Đường cũ (1 nguyên liệu trên tay) vẫn 0 mana", () => {
  const s = board([[1, mon("b", BER)]], { reserve: [pile(GAZ)] });
  assert.deepEqual(D.fieldFusionsFor(s, 0, "b"), []);
  const n = D.fuseSet(s, 0, CHIM, 1);
  assert.ok(done(s, n), n.live);
  assert.equal(n.players[0].orb, 3);
  assert.equal(at(n, 1)?.cardId, CHIM);
});

test("Khổng lồ: 3 Khổng lồ 1 mắt trên sân mở Mặc giáp (2 lá) và Thủ lĩnh (3 lá)", () => {
  const s = board([[0, mon("e1", EYE)], [1, mon("e2", EYE)], [2, mon("e3", EYE)]]);
  const ways = D.fieldFusionsFor(s, 0, "e1");
  assert.deepEqual(ways.map((w) => [w.result, w.uids.length]).sort(), [[ARMOR, 2], [CHIEF, 3]].sort());
  const n = D.fuseField(s, ["e1", "e2", "e3"], 2);
  assert.ok(done(s, n), n.live);
  assert.equal(at(n, 2)?.cardId, CHIEF);
  assert.equal(n.players[0].orb, 2);
});

test("Ba hiệp sĩ trên sân dung hợp ra Hiệp sĩ át chủ bài, tốn 1 mana", () => {
  const s = board(KNIGHTS.map((id, i) => [i, mon(`k${i}`, id)]));
  const ways = D.fieldFusionsFor(s, 0, "k1");
  assert.deepEqual(ways.map((w) => w.result), [ACE]);
  const n = D.fuseField(s, ways[0].uids, 0);
  assert.ok(done(s, n), n.live);
  assert.equal(at(n, 0)?.cardId, ACE);
  assert.equal(n.players[0].field.filter(Boolean).length, 1);
  assert.equal(n.players[0].orb, 2);
});

test("Chị em Harpie: 2 Harpie Lady trên sân tự chia 3 ô, tốn 1 mana", () => {
  const s = board([[0, mon("h1", HARPY)], [3, mon("h2", HARPY)]]);
  const ways = D.fieldFusionsFor(s, 0, "h1");
  assert.deepEqual(ways.map((w) => w.result), [SISTERS]);
  const n = D.fuseField(s, ["h1", "h2"], 0);
  assert.ok(done(s, n), n.live);
  assert.equal(n.players[0].field.filter(Boolean).length, 3);
  assert.equal(n.players[0].orb, 2);
});

test("Không phải lượt chính (đang đáp) thì không được", () => {
  const s = { ...board([[0, mon("g", GAZ)], [1, mon("b", BER)]]), step: "respond" };
  assert.ok(!done(s, D.fuseField(s, ["g", "b"], 0)));
});

// Gc8 (chủ game 19/12): sao người chơi >= sao quái dung hợp thì hành động ngay; sao Max (7) đủ cho cả quái 7 và 8 sao.
const ALPHA = "chien-binh-nam-cham-alpha";
const BETA = "chien-binh-nam-cham-beta";
const GRAMMA = "chien-binh-nam-cham-gramma";
const VALK = "chien-binh-nam-cham-valkyrion";
const magnets = () => [[0, mon("a", ALPHA)], [1, mon("b", BETA)], [2, mon("g", GRAMMA)]];
const valkOf = (s) => s.players[0].field.find((m) => m?.cardId === VALK) ?? null;
const withGems = (s, starGems) => ({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, starGems } : p)) });

test("Gc8: sao Max (7) dung hợp Valkyrion 7 sao trên sân thì hành động ngay (không khoá)", () => {
  const s = board(magnets(), { stars: 7 });
  const n = D.fuseField(s, ["a", "b", "g"], 0);
  const v = valkOf(n);
  assert.ok(v, n.live);
  assert.equal(v.fuseRest, undefined, "không khoá dung hợp");
  assert.equal(v.dim, false);
});

test("Gc8: 6 sao, mana dung hợp trên sân đẩy lên Max thì Valkyrion hành động ngay", () => {
  const s = withGems(board(magnets(), { stars: 6 }), 3);
  const n = D.fuseField(s, ["a", "b", "g"], 0);
  assert.equal(n.players[0].stars, 7, "trả 1 mana lên sao Max");
  const v = valkOf(n);
  assert.ok(v, n.live);
  assert.equal(v.fuseRest, undefined);
  assert.equal(v.dim, false);
});

test("Gc8: 6 sao và mana dung hợp không đủ lên Max thì Valkyrion vẫn khoá như cũ", () => {
  const s = withGems(board(magnets(), { stars: 6 }), 0);
  const n = D.fuseField(s, ["a", "b", "g"], 0);
  assert.equal(n.players[0].stars, 6);
  const v = valkOf(n);
  assert.ok(v, n.live);
  assert.equal(v.fuseRest, 2);
  assert.equal(v.dim, true);
});

test("Gc8: dung hợp từ tay (Valkyrion, 1 nguyên liệu trên tay) ở sao Max cũng hành động ngay", () => {
  const s = board([[0, mon("a", ALPHA)], [1, mon("b", BETA)]], { stars: 7, reserve: [pile(GRAMMA)] });
  const way = D.setFusionsFor(s, 0, 0).find((f) => f.result === VALK);
  assert.ok(way, "có cách dung hợp từ tay");
  const n = D.fuseSet(s, 0, VALK, 0);
  const v = valkOf(n);
  assert.ok(v, n.live);
  assert.equal(v.fuseRest, undefined);
  assert.equal(v.dim, false);
});

test("Gc8: sao Max (7) đủ cho quái dung hợp 8 sao (công thức tạm Osiris, chỉ trong bài thử)", () => {
  const F = { id: "than-rong-bau-troi-osiris" };
  assert.equal(C.monsterCard(F.id).stars, 8);
  const WOLF = "soi-con";
  const row = { result: F.id, materials: [WOLF, WOLF] };
  FU.SET_FUSIONS.push(row);
  try {
    const s = board([[0, mon("e", WOLF)], [1, mon("r", WOLF)]], { stars: 7 });
    const n = D.fuseField(s, ["e", "r"], 0);
    const o = n.players[0].field.find((m) => m?.cardId === F.id) ?? null;
    assert.ok(o, n.live);
    assert.equal(o.fuseRest, undefined, "sao Max không khoá quái 8 sao");
  } finally {
    FU.SET_FUSIONS.splice(FU.SET_FUSIONS.indexOf(row), 1);
  }
});

// Chủ game 20/12: quái dung hợp đang khoá vì thiếu sao mở NGAY khi sao người chơi tăng đủ giữa lượt (không đợi đủ vòng khoá).
const lockedValk = () => mon("v", VALK, { fuseRest: 2, dim: true });

test("20/12: Valkyrion khoá ở 6 sao, triệu hồi trả mana làm sao lên Max thì mở ngay trong lượt", () => {
  const s = withGems(board([[0, lockedValk()]], { stars: 6, reserve: [pile(GAZ)] }), 3);
  const n = D.summon(s, 0, 1);
  assert.equal(n.players[0].stars, 7, "trả mana lên sao Max");
  const v = valkOf(n);
  assert.ok(v, n.live);
  assert.equal(v.fuseRest, undefined, "hết khoá dung hợp");
  assert.equal(v.dim, false, "hết xám, hành động được");
});

test("20/12: sao chưa đủ sau khi trả mana thì Valkyrion vẫn khoá", () => {
  const s = withGems(board([[0, lockedValk()]], { stars: 6, reserve: [pile(GAZ)] }), 0);
  const n = D.summon(s, 0, 1);
  assert.equal(n.players[0].stars, 6);
  const v = valkOf(n);
  assert.equal(v.fuseRest, 2);
  assert.equal(v.dim, true);
});

test("20/12: áp mọi quái dung hợp (Chimera 4 sao khoá ở 3 sao, sao lên 4 thì mở)", () => {
  const s = withGems(board([[0, mon("c", CHIM, { fuseRest: 1, dim: true })]], { stars: 3, reserve: [pile(GAZ)] }), 3);
  const n = D.summon(s, 0, 1);
  assert.equal(n.players[0].stars, 4);
  const c = n.players[0].field.find((m) => m?.cardId === CHIM);
  assert.equal(c.fuseRest, undefined);
  assert.equal(c.dim, false);
});

test("20/12: quái dung hợp khoá của đối thủ không mở theo sao của mình", () => {
  const s0 = withGems(board([], { stars: 6, reserve: [pile(GAZ)] }), 3);
  const foeField = s0.players[1].field.map((m, i) => (i === 0 ? lockedValk() : m));
  const s = { ...s0, players: s0.players.map((p, i) => (i === 1 ? { ...p, field: foeField } : p)) };
  const n = D.summon(s, 0, 1);
  assert.equal(n.players[0].stars, 7);
  const v = n.players[1].field[0];
  assert.equal(v.fuseRest, 2);
  assert.equal(v.dim, true);
});

await server.close();
console.log(failed ? `${failed} bài hỏng` : "Tất cả bài đạt");
process.exit(failed ? 1 : 0);
