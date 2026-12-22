// Cổng dung hợp (chủ game 21/12): lá môi trường ngoài bộ, tự lên sân khi bộ bài là "Bộ bài dung hợp" (làm được ít nhất 5 loại
// quái dung hợp). Mỗi khi bên đó triệu hồi 1 quái dung hợp hoặc nó xuống mộ: rút 1 lá (bậc 2: 2 lá; bậc 2 làm từ bậc 1: 1 lá).
// Chạy từ thư mục repo: node scripts/dung-hop-cong-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const TINY = "phu-thuy-ti-hon";
const ADEPT = "phu-thuy-tap-su";
const MASTER = "phu-thuy-bac-thay";
const EYE = "khong-lo-mot-mat";
const ARMOR = "khong-lo-mac-giap";
const CHIEF = "khong-lo-thu-linh";
const GAZ = "vua-huyen-thu-gazelle";
const BER = "berfomet";
const CHIM = "chimera";
const HARPY = "my-dieu-nhan";
const SISTERS = "chi-em-harpie";
const KNIGHTS = ["hiep-si-cua-vua", "hiep-si-ho-ve", "hiep-si-cua-hau"];
const WOLF = "soi-con";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, row: slot < 3 ? undefined : "back", dim: false, used: false, level: 1, ...extra };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });
const book = (watch = []) => ({ seen: watch.map((row) => row.id), dead: [], rate: Object.fromEntries(watch.map((row) => [row.id, row.n])), watch, grave: [] });

/** `gate`: true = có Cổng dung hợp (sổ trống) hoặc sổ cho các quái dung hợp đặt sẵn trên sân. */
function board({ me = {}, foe = {} } = {}) {
  const s = D.createDuel({ monsters: [WOLF, WOLF, WOLF], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list = []) => Array.from({ length: 6 }, (_, i) => list.find((m) => m.slot === i)?.mon ?? null);
  const shape = (p, o) => ({
    ...p,
    hand: o.spells ?? [],
    tolls: (o.spells ?? []).map(() => false),
    reserve: (o.hand ?? []).map(pile),
    monsterDeck: (o.deck ?? [WOLF, WOLF, WOLF, WOLF, WOLF, WOLF]).map(pile),
    spellDeck: o.spellDeck ?? [],
    spellTax: (o.spellDeck ?? []).map(() => false),
    order: undefined,
    spent: o.spent ?? [],
    field: field(o.field),
    fuseGate: o.gate === true ? book() : o.gate || undefined,
    envHold: o.envHold,
    hp: 16,
    orb: 5,
    flask: 0,
    stars: 7,
    starGems: 0,
    draws: 0,
    summons: 0,
    fresh: [],
  });
  const players = s.players.map((p, i) => shape(p, i === 0 ? me : foe));
  return { ...s, mode: "test", players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3, clock: 3 };
}
const flush = (s) => {
  let next = s;
  for (let i = 0; i < 8 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
};
/** Số lá đã rút từ bộ của bên `side` giữa hai trạng thái. */
const drawn = (a, b, side = 0) => a.players[side].monsterDeck.length + a.players[side].spellDeck.length - (b.players[side].monsterDeck.length + b.players[side].spellDeck.length);
const find = (s, side, id) => s.players[side].field.find((m) => m?.cardId === id) ?? null;

/** Bên `by` dùng Huỷ diệt lên quái `uid` (bên nào cũng được). */
function doom(s, by, uid) {
  const set = { ...s, turn: by, round: by, step: "main", players: s.players.map((p, i) => (i === by ? { ...p, hand: ["huy-diet"], tolls: [false], orb: 5 } : p)) };
  return flush(D.castSpell(set, 0, uid));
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

test("Lá có trong catalog: lá môi trường 0 mana, chữ chủ game", () => {
  const card = C.spellCard(C.FUSE_GATE_CARD);
  assert.ok(card?.env);
  assert.equal(card.name, "Cổng dung hợp");
  assert.equal(card.gems, 0);
  assert.match(card.effect, /Bộ bài dung hợp/);
  assert.equal(D.fusionDeckNeed(), 5);
});

test("Bậc theo lá: Tập sự, Mặc giáp, Chimera, Chị em Harpie bậc 1; Bậc thầy, Thủ lĩnh bậc 2; quái thường 0", () => {
  assert.equal(D.fuseTier(ADEPT), 1);
  assert.equal(D.fuseTier(ARMOR), 1);
  assert.equal(D.fuseTier(CHIM), 1);
  assert.equal(D.fuseTier(SISTERS), 1);
  assert.equal(D.fuseTier("harpie-chi-thu"), 1);
  assert.equal(D.fuseTier("hiep-si-huyen-bi"), 1);
  assert.equal(D.fuseTier(MASTER), 2);
  assert.equal(D.fuseTier(CHIEF), 2);
  assert.equal(D.fuseTier(TINY), 0);
  assert.equal(D.fuseTier(WOLF), 0);
});

test("Đếm bộ dung hợp: mỗi loại kết quả 1 lần, cách cơ bản (tí hơn 2 lá = 1, 3 lá = 2)", () => {
  assert.equal(D.fusionDeckCount([TINY]), 0);
  assert.equal(D.fusionDeckCount([TINY, TINY]), 1);
  assert.equal(D.fusionDeckCount([TINY, TINY, TINY]), 2);
  assert.equal(D.fusionDeckCount([TINY, TINY, TINY, TINY, TINY, TINY]), 2);
  assert.equal(D.fusionDeckCount([EYE, EYE, EYE]), 2);
  assert.equal(D.fusionDeckCount(KNIGHTS), 1);
  assert.equal(D.fusionDeckCount(KNIGHTS.slice(0, 2)), 0);
  assert.equal(D.fusionDeckCount([HARPY, HARPY]), 1);
  assert.equal(D.fusionDeckCount([GAZ, BER]), 1);
});

test("Bộ có 5 loại kết quả: Cổng dung hợp tự lên sân (4 loại thì không)", () => {
  // Tập sự, Bậc thầy, Mặc giáp, Thủ lĩnh, Chimera = 5; bỏ Berfomet còn 4.
  const five = [TINY, TINY, TINY, EYE, EYE, EYE, GAZ, BER, WOLF];
  const four = [TINY, TINY, TINY, EYE, EYE, EYE, GAZ, WOLF];
  assert.equal(D.fusionDeckCount(five), 5);
  assert.equal(D.fusionDeckCount(four), 4);
  assert.equal(D.fusionDeck(five), true);
  assert.equal(D.fusionDeck(four), false);
  const s = D.createDuel({ monsters: five, spells: ["hap-thu-ma-phap"] }, "test");
  assert.ok(s.players[0].fuseGate);
  assert.notEqual(s.players[0].env, C.GATE_CARD);
  const t = D.createDuel({ monsters: four, spells: ["hap-thu-ma-phap"] }, "test");
  assert.equal(t.players[0].fuseGate, undefined);
});

test("Bộ vừa độc nhất vừa dung hợp: có cả GX-01 lẫn Cổng dung hợp", () => {
  const unique = [GAZ, BER, ...KNIGHTS, "chien-binh-ky-nhong", "rong-con", "nha-ao-thuat-bong-toi", "kiem-si-diet-rong", "chien-binh-nam-cham-alpha", "chien-binh-nam-cham-beta", "chien-binh-nam-cham-gramma"];
  assert.ok(D.uniqueDeck(unique, ["hap-thu-ma-phap"]));
  assert.ok(D.fusionDeck(unique));
  const s = D.createDuel({ monsters: unique, spells: ["hap-thu-ma-phap"] }, "test");
  assert.equal(s.players[0].env, C.GATE_CARD);
  assert.ok(s.players[0].fuseGate);
  assert.ok(s.players[0].gate);
});

test("Dung hợp từ tay (2 tí hơn ra Tập sự, bậc 1): rút 1", () => {
  const s = board({ me: { gate: true, hand: [TINY, TINY] } });
  const next = D.fuseSet(s, 0, ADEPT, 0);
  assert.ok(find(next, 0, ADEPT), next.live);
  assert.equal(drawn(s, next), 1, next.live);
  assert.match(next.live ?? "", /Cổng dung hợp/);
  assert.equal(next.fuseGateDraw?.sides?.[0]?.n, 1);
});

test("Dung hợp từ tay 2 lá khác nhau (Gazelle + Berfomet ra Chimera): rút 1", () => {
  const s = board({ me: { gate: true, hand: [GAZ, BER] } });
  const next = D.fuseSet(s, 0, CHIM, 0);
  assert.ok(find(next, 0, CHIM), next.live);
  assert.equal(drawn(s, next), 1);
});

test("Không có Cổng dung hợp: dung hợp không rút", () => {
  const s = board({ me: { hand: [TINY, TINY] } });
  const next = D.fuseSet(s, 0, ADEPT, 0);
  assert.ok(find(next, 0, ADEPT), next.live);
  assert.equal(drawn(s, next), 0);
});

test("Bậc 2 KHÔNG qua bậc 1 (3 tí hơn ra Bậc thầy): rút 2; Bậc thầy chết: rút 2", () => {
  const s = board({ me: { gate: true, hand: [TINY, TINY, TINY] } });
  const next = D.fuseSet(s, 0, MASTER, 0);
  const master = find(next, 0, MASTER);
  assert.ok(master, next.live);
  assert.equal(drawn(s, next), 2, next.live);
  const dead = doom(next, 1, master.uid);
  assert.ok(!find(dead, 0, MASTER), dead.live);
  assert.equal(drawn(next, dead), 2, dead.live);
});

test("Ví dụ chủ game: Tập sự (đã ra sân) làm nguyên liệu vào mộ rút 1, Bậc thầy ra rút 1, Bậc thầy chết rút 1", () => {
  // Tập sự đã tính lúc triệu hồi (sổ ghi sẵn).
  const s = board({ me: { gate: book([{ key: "a1", id: ADEPT, n: 1 }]), field: [{ slot: 0, mon: mon("a1", ADEPT, 0) }], hand: [TINY] } });
  const next = D.fuseSet(s, 0, MASTER, 0);
  const master = find(next, 0, MASTER);
  assert.ok(master, next.live);
  assert.ok(next.players[0].spent.includes(ADEPT), "Tập sự vào mộ");
  assert.equal(drawn(s, next), 2, next.live);
  const dead = doom(next, 1, master.uid);
  assert.equal(drawn(next, dead), 1, dead.live);
});

test("Cả chuỗi: 2 tí hơn ra Tập sự (rút 1), rồi Tập sự + tí hơn ra Bậc thầy (rút 2), chết (rút 1): tổng 4", () => {
  const s = board({ me: { gate: true, hand: [TINY, TINY, TINY] } });
  let next = D.fuseSet(s, 0, ADEPT, 0);
  assert.equal(drawn(s, next), 1, next.live);
  next = { ...next, turn: 0, round: 0, step: "main", players: next.players.map((p, i) => (i === 0 ? { ...p, summons: 0, fresh: [] } : p)) };
  const tiny = next.players[0].reserve.findIndex((c) => c.id === TINY);
  const mid = next;
  next = D.fuseSet(next, tiny, MASTER, 0);
  const master = find(next, 0, MASTER);
  assert.ok(master, next.live);
  assert.equal(drawn(mid, next), 2, next.live);
  const dead = doom(next, 1, master.uid);
  assert.equal(drawn(mid, dead), 3, dead.live);
  assert.equal(drawn(s, dead), 4);
});

test("Dung hợp trên sân (Tập sự + tí hơn trên sân ra Bậc thầy): rút 1 (Tập sự vào mộ) + 1 (Bậc thầy)", () => {
  const s = board({ me: { gate: book([{ key: "a1", id: ADEPT, n: 1 }]), field: [{ slot: 0, mon: mon("a1", ADEPT, 0) }, { slot: 1, mon: mon("t1", TINY, 1) }] } });
  const next = D.fuseField(s, ["a1", "t1"], 0);
  assert.ok(find(next, 0, MASTER), next.live);
  assert.equal(drawn(s, next), 2, next.live);
});

test("Dung hợp trên sân Khổng lồ (Mặc giáp + 1 mắt ra Thủ lĩnh): như phù thuỷ, rút 2", () => {
  const s = board({ me: { gate: book([{ key: "m1", id: ARMOR, n: 1 }]), field: [{ slot: 0, mon: mon("m1", ARMOR, 0) }, { slot: 1, mon: mon("e1", EYE, 1) }] } });
  const next = D.fuseField(s, ["m1", "e1"], 0);
  assert.ok(find(next, 0, CHIEF), next.live);
  assert.equal(drawn(s, next), 2, next.live);
});

test("Dung hợp trên sân bậc 1 (Gazelle + Berfomet): rút 1; Chimera chết: rút 1", () => {
  const s = board({ me: { gate: true, field: [{ slot: 0, mon: mon("g", GAZ, 0) }, { slot: 1, mon: mon("b", BER, 1) }] } });
  const next = D.fuseField(s, ["g", "b"], 0);
  const chim = find(next, 0, CHIM);
  assert.ok(chim, next.live);
  assert.equal(drawn(s, next), 1, next.live);
  const dead = doom(next, 1, chim.uid);
  assert.ok(!find(dead, 0, CHIM), dead.live);
  assert.equal(drawn(next, dead), 1, dead.live);
});

test("Chị em Harpie (3 lá trên sân) chỉ rút 1 lúc ra; cả nhóm xuống mộ chỉ rút 1", () => {
  const s = board({ me: { gate: true, hand: [HARPY, HARPY] } });
  const next = D.fuseSet(s, 0, SISTERS, 0);
  const kin = next.players[0].field.filter((m) => m && ["harpie-chi-thu", "harpie-chi-ca", "harpie-em-ut"].includes(m.cardId));
  assert.equal(kin.length, 3, next.live);
  assert.equal(drawn(s, next), 1, next.live);
  // Huỷ diệt 1 chị em: cả nhóm chung máu nên cùng xuống mộ.
  const dead = doom(next, 1, kin[0].uid);
  assert.equal(dead.players[0].field.filter(Boolean).length, 0, dead.live);
  assert.equal(drawn(next, dead), 1, dead.live);
});

test("Quái dung hợp đặt sẵn mà chưa ghi sổ (vd hồi sinh, đường khác) cũng tính là triệu hồi ở việc kế tiếp, chỉ 1 lần", () => {
  const s = board({ me: { gate: true, field: [{ slot: 0, mon: mon("c1", CHIM, 0) }] } });
  // Một việc bất kỳ đi qua `traced`: triệu hồi Sói con.
  const set = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, reserve: [pile(WOLF), pile(WOLF)] } : p)) };
  const next = D.summon(set, 0, 1);
  assert.ok(next.players[0].field[1], next.live);
  assert.equal(drawn(set, next), 1, next.live);
  const again = D.summon({ ...next, turn: 0, round: 0, step: "main", players: next.players.map((p, i) => (i === 0 ? { ...p, summons: 0 } : p)) }, 0, 2);
  assert.ok(again.players[0].field[2], again.live);
  assert.equal(drawn(next, again), 0, again.live);
});

// Sổ theo LOẠI lá (chủ game 22/12): mỗi loại chỉ rút 1 lần khi triệu hồi, 1 lần khi xuống mộ trong cả trận.
const again = (s, more = {}) => ({ ...s, turn: 0, round: 0, step: "main", pending: null, hold: null, players: s.players.map((p, i) => (i === 0 ? { ...p, summons: 0, fresh: [], orb: 5, stars: 7, ...more } : p)) });

test("Theo loại: Tập sự chết rồi dung hợp Tập sự thứ hai: không rút lại lúc triệu hồi lẫn lúc xuống mộ", () => {
  const s = board({ me: { gate: true, hand: [TINY, TINY] } });
  const first = D.fuseSet(s, 0, ADEPT, 0);
  assert.equal(drawn(s, first), 1, first.live);
  const dead = doom(first, 1, find(first, 0, ADEPT).uid);
  assert.equal(drawn(first, dead), 1, dead.live);
  const set = again(dead, { reserve: [TINY, TINY].map(pile) });
  const second = D.fuseSet(set, 0, ADEPT, 0);
  assert.ok(find(second, 0, ADEPT), second.live);
  assert.equal(drawn(set, second), 0, second.live);
  assert.doesNotMatch(second.live ?? "", /Cổng dung hợp/);
  const gone = doom(second, 1, find(second, 0, ADEPT).uid);
  assert.ok(!find(gone, 0, ADEPT), gone.live);
  assert.equal(drawn(second, gone), 0, gone.live);
});

test("Theo loại: đẩy về tay rồi triệu hồi lại không rút, lần đầu xuống mộ vẫn rút 1", () => {
  const s = board({ me: { gate: true, hand: [TINY, TINY] } });
  const first = D.fuseSet(s, 0, ADEPT, 0);
  // Về tay: rời sân, không vào mộ; lá Tập sự nằm trên tay.
  const home = again(first, { field: [null, null, null, null, null, null], reserve: [pile(ADEPT)] });
  const back = D.summon(home, 0, 0);
  const adept = find(back, 0, ADEPT);
  assert.ok(adept, back.live);
  assert.notEqual(adept.uid, find(first, 0, ADEPT).uid);
  assert.equal(drawn(home, back), 0, back.live);
  const dead = doom(back, 1, adept.uid);
  assert.equal(drawn(back, dead), 1, dead.live);
});

test("Theo loại: Bậc thầy làm từ Tập sự (tính 1) về tay rồi ra lại: không rút, chết rút 1 chứ không phải 2", () => {
  const s = board({ me: { gate: book([{ key: "a1", id: ADEPT, n: 1 }]), field: [{ slot: 0, mon: mon("a1", ADEPT, 0) }], hand: [TINY] } });
  const first = D.fuseSet(s, 0, MASTER, 0);
  assert.equal(drawn(s, first), 2, first.live);
  const home = again(first, { field: [{ ...mon("m2", MASTER, 0) }, null, null, null, null, null], reserve: [pile(WOLF)] });
  const next = D.summon(home, 0, 1);
  assert.equal(drawn(home, next), 0, next.live);
  const dead = doom(next, 1, "m2");
  assert.ok(!find(dead, 0, MASTER), dead.live);
  assert.equal(drawn(next, dead), 1, dead.live);
});

test("Theo loại: Tập sự thứ hai làm nguyên liệu khi loại Tập sự đã rút lúc xuống mộ: chỉ Bậc thầy rút 1", () => {
  const gate = { ...book([{ key: "a2", id: ADEPT, n: 1 }]), dead: [ADEPT], grave: [ADEPT] };
  const s = board({ me: { gate, spent: [ADEPT], field: [{ slot: 0, mon: mon("a2", ADEPT, 0) }], hand: [TINY] } });
  const next = D.fuseSet(s, 0, MASTER, 0);
  assert.ok(find(next, 0, MASTER), next.live);
  assert.equal(drawn(s, next), 1, next.live);
});

test("Theo loại: hai Chimera chết cùng trận chỉ rút 1; loại khác vẫn rút riêng", () => {
  const s = board({
    me: {
      gate: book([{ key: "c1", id: CHIM, n: 1 }, { key: "c2", id: CHIM, n: 1 }, { key: "a1", id: ADEPT, n: 1 }]),
      field: [{ slot: 0, mon: mon("c1", CHIM, 0) }, { slot: 1, mon: mon("c2", CHIM, 1) }, { slot: 2, mon: mon("a1", ADEPT, 2) }],
    },
  });
  const one = doom(s, 1, "c1");
  assert.equal(drawn(s, one), 1, one.live);
  const two = doom(one, 1, "c2");
  assert.equal(two.players[0].field.filter((m) => m?.cardId === CHIM).length, 0, two.live);
  assert.equal(drawn(one, two), 0, two.live);
  const three = doom(two, 1, "a1");
  assert.equal(drawn(two, three), 1, three.live);
});

test("Theo loại: Chị em Harpie là 1 loại, nhóm thứ hai không rút", () => {
  const s = board({ me: { gate: { ...book(), seen: [SISTERS], dead: [SISTERS], rate: { [SISTERS]: 1 } }, hand: [HARPY, HARPY] } });
  const next = D.fuseSet(s, 0, SISTERS, 0);
  const kin = next.players[0].field.filter((m) => m?.kin);
  assert.equal(kin.length, 3, next.live);
  assert.equal(drawn(s, next), 0, next.live);
  const dead = doom(next, 1, kin[0].uid);
  assert.equal(drawn(next, dead), 0, dead.live);
});

test("Quái dung hợp của đối thủ chết: mình không rút; đối thủ có cổng thì đối thủ rút", () => {
  const s = board({
    me: { gate: true },
    foe: { gate: book([{ key: "f1", id: CHIM, n: 1 }]), field: [{ slot: 0, mon: mon("f1", CHIM, 0) }] },
  });
  const next = doom(s, 0, "f1");
  assert.ok(!find(next, 1, CHIM), next.live);
  assert.equal(drawn(s, next, 0), 0, next.live);
  assert.equal(drawn(s, next, 1), 1, next.live);
});

test("Hai bên cùng có cổng: mỗi bên rút theo quái của mình", () => {
  const s = board({
    me: { gate: book([{ key: "c1", id: CHIM, n: 1 }]), field: [{ slot: 0, mon: mon("c1", CHIM, 0) }] },
    foe: { gate: true, hand: [TINY, TINY] },
  });
  const dead = doom(s, 1, "c1");
  assert.equal(drawn(s, dead, 0), 1, dead.live);
  const foeTurn = { ...dead, turn: 1, round: 1, step: "main", pending: null, players: dead.players.map((p, i) => (i === 1 ? { ...p, summons: 0, fresh: [] } : p)) };
  const idx = foeTurn.players[1].reserve.findIndex((c) => c.id === TINY);
  const fused = D.fuseSet(foeTurn, idx, ADEPT, 0);
  assert.ok(find(fused, 1, ADEPT), fused.live);
  assert.equal(drawn(foeTurn, fused, 1), 1, fused.live);
  assert.equal(drawn(foeTurn, fused, 0), 0);
});

test("Thổi về bộ (Nổi gió): không phải xuống mộ, không rút", () => {
  const s = board({
    me: { gate: book([{ key: "c1", id: CHIM, n: 1 }]), field: [{ slot: 0, mon: mon("c1", CHIM, 0) }] },
    foe: { field: [{ slot: 0, mon: mon("gio", "than-gio", 0) }] },
  });
  const next = flush(D.useSkill({ ...s, turn: 1, round: 1 }, "gio", "c1", 0));
  assert.ok(!find(next, 0, CHIM), next.live);
  assert.equal(next.players[0].spent.includes(CHIM), false);
  // Nổi gió: Chimera về bộ, chủ rút 1 quái (luật Nổi gió); Cổng dung hợp không rút thêm.
  assert.equal(drawn(s, next), 0, next.live);
  assert.doesNotMatch(next.live ?? "", /Cổng dung hợp/);
  assert.equal(next.players[0].fuseGate.watch.length, 0);
});

test("Hết bộ bài: không rút được thì bỏ qua, không lỗi", () => {
  const s = board({ me: { gate: true, hand: [TINY, TINY], deck: [], spellDeck: [] } });
  const next = D.fuseSet(s, 0, ADEPT, 0);
  assert.ok(find(next, 0, ADEPT), next.live);
  assert.equal(next.players[0].reserve.length, 0);
  assert.match(next.live ?? "", /hết bài để rút/);
});

test("Phá giải phép thuật tạm dừng được Cổng dung hợp (env:fuse): đang dừng thì không rút, vẫn ghi sổ", () => {
  const s = board({ me: { gate: true, hand: [TINY, TINY] } });
  assert.ok(D.despellEnvs(s.players[0]).includes("fuse"));
  assert.ok(D.despellPicks({ ...s, turn: 1 }, 1).includes("env:fuse"));
  const paused = board({ me: { gate: true, hand: [TINY, TINY], envHold: { fuse: 7 } } });
  assert.equal(D.fuseGateLive(paused.players[0]), false);
  const next = D.fuseSet(paused, 0, ADEPT, 0);
  assert.ok(find(next, 0, ADEPT), next.live);
  assert.equal(drawn(paused, next), 0, next.live);
  assert.equal(next.players[0].fuseGate.watch.length, 1);
});

test("Phá giải phép thuật của đối thủ chọn env:fuse: cổng tạm dừng 7 lượt", () => {
  const s = board({ me: { gate: true }, foe: { spells: ["pha-giai-phep-thuat"] } });
  const set = { ...s, turn: 1, round: 1 };
  const next = flush(D.castSpell(set, 0, "env:fuse"));
  assert.equal(next.players[0].envHold?.fuse, 7, next.live);
  assert.equal(D.fuseGateLive(next.players[0]), false);
});

// Môi trường và tường thành DÙNG CHUNG 6 ô thành (chủ game 21/12): mỗi môi trường (lá môi trường/GX-01, Cổng dung hợp,
// Vùng hỗn mang) chiếm 1 ô, tính ngay từ đầu trận với lá tự lên sân; môi trường tạm dừng vẫn chiếm ô.
test("Ô thành dùng chung: Cổng dung hợp tự lên sân chiếm 1 ô ngay từ đầu trận", () => {
  const deck = { monsters: [TINY, TINY, TINY, EYE, EYE, EYE, HARPY, HARPY, WOLF], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] };
  const s = D.createDuel(deck, "test", deck);
  assert.ok(s.players[0].fuseGate);
  assert.equal(D.wallSlotsFree(s, 0), D.WALL_SLOTS - 1);
  assert.equal(D.sigilRoom(s, 0), (D.WALL_SLOTS - 1) * 2);
});

test("Ô thành dùng chung: GX-01 + Cổng dung hợp + Vùng hỗn mang = 3 ô; tạm dừng vẫn chiếm ô", () => {
  const s = board({ me: { gate: true } });
  const p = { ...s.players[0], env: C.GATE_CARD, chaos: { left: 6 } };
  const free = (player) => D.wallSlotsFree({ ...s, players: [player, s.players[1]] }, 0);
  assert.equal(free(p), D.WALL_SLOTS - 3);
  assert.equal(free({ ...p, envHold: { card: 7, fuse: 7, chaos: 7 }, envMute: 2 }), D.WALL_SLOTS - 3);
  assert.equal(free({ ...p, sigils: 3 }), D.WALL_SLOTS - 5);
});

test("Ô thành dùng chung: môi trường + tường thành đủ 6 ô thì lá tường thành mới không dùng được", () => {
  const s = board({ me: { gate: true } });
  const full = { ...s.players[0], env: C.GATE_CARD, chaos: { left: 6 }, mirror: 3, soulWall: true, wither: 1 };
  const set = { ...s, players: [full, s.players[1]] };
  assert.equal(D.wallSlotsFree(set, 0), 0);
  assert.equal(D.sigilRoom(set, 0), 0);
  assert.equal(D.soulMirrorBar(set, 0), "Không còn ô thành trống.");
  const roomy = { ...s, players: [{ ...full, wither: undefined }, s.players[1]] };
  assert.equal(D.soulMirrorBar(roomy, 0), null);
});

await server.close();
console.log(failed ? `${failed} FAIL` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
