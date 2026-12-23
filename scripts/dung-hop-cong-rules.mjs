// Cổng dung hợp (chủ game 21/12, luật mới 23/12): lá môi trường ngoài bộ, tự lên sân khi bộ bài là "Bộ bài dung hợp" (làm được ít
// nhất 5 loại quái dung hợp). Mở cổng: 1 mana mỗi lượt chung, chọn 1 nguyên liệu, rút 1 lá cùng nhóm. Trở về: ngay lúc ghép,
// nguyên liệu vào bộ bài rồi xáo; nguyên liệu chết thì về bộ, quái dung hợp chết thì biến mất, đều không vào mộ. Dung hợp thành
// công: rút 1 lá mỗi bậc, sau khi xáo. Giải trừ hợp nhất gọi đúng lá nguyên liệu thật.
// Chạy từ thư mục repo: node scripts/dung-hop-cong-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");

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
const CAVALIER = "chien-binh-ky-nhong";
const PUP = "rong-con";
const HARE = "tho-den-tinh-nghich";
const REVIVE = "hoi-sinh-quai-thu";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, row: slot < 3 ? undefined : "back", dim: false, used: false, level: 1, ...extra };
};
const pile = (id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp });

/** `gate`: true = có Cổng dung hợp. `more`: thêm trường cho người chơi (tường thành, lượt...). */
function board({ me = {}, foe = {} } = {}) {
  const s = D.createDuel({ monsters: [WOLF, WOLF, WOLF], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const field = (list = []) => Array.from({ length: 6 }, (_, i) => list.find((m) => m.slot === i)?.mon ?? null);
  const shape = (p, o) => ({
    ...p,
    hand: o.spells ?? [],
    tolls: (o.spells ?? []).map(() => false),
    reserve: (o.hand ?? []).map((card) => (typeof card === "string" ? pile(card) : card)),
    monsterDeck: (o.deck ?? [WOLF, WOLF, WOLF, WOLF, WOLF, WOLF]).map(pile),
    spellDeck: o.spellDeck ?? [],
    spellTax: (o.spellDeck ?? []).map(() => false),
    order: undefined,
    spent: o.spent ?? [],
    field: field(o.field),
    fuseGate: o.gate ? {} : undefined,
    envHold: o.envHold,
    hp: 16,
    orb: 5,
    flask: 0,
    stars: 7,
    starGems: 0,
    draws: 0,
    summons: 0,
    fresh: [],
    ...(o.more ?? {}),
  });
  const players = s.players.map((p, i) => shape(p, i === 0 ? me : foe));
  return { ...s, mode: "test", gateSeen: undefined, players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3, clock: 3 };
}
const flush = (s) => {
  let next = s;
  for (let i = 0; i < 8 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
};
/** Số lá đã rút từ bộ của bên `side` giữa hai trạng thái. */
/** Số lá bên 0 vừa rút nhờ dung hợp thành công. */
const drawn = (was, now) => ((now.fuseGateDraw?.seq ?? 0) === (was.fuseGateDraw?.seq ?? 0) ? 0 : now.fuseGateDraw.sides.filter((row) => row.side === 0).reduce((sum, row) => sum + row.n, 0));
/** Mọi bản của lá `id` bên 0: bộ bài + tay (nguyên liệu vừa vào bộ có thể được rút lên ngay). */
const held = (s, id) => count(s.players[0].monsterDeck, id) + count(s.players[0].reserve, id);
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
  assert.equal(
    card.effect,
    `Tự đưa lên sân, khi bộ bài của bạn là "Bộ bài dung hợp",
Mở cổng: Mỗi lượt, bạn được phép tiêu hao 1 mana, để chọn 1 lá bài nguyên liệu dung hợp ở trên tay hoặc trên sân, sau đó rút 1 lá bài nguyên liệu cùng nhóm lên tay.
Trở về: Khi các lá bài nguyên liệu và bài dung hợp hy sinh, nó được trả về bộ bài dưới dạng các lá bài nguyên liệu mà không đi vào mộ.
Mỗi khi bạn dung hợp và triệu hồi thành công, với mỗi bậc dung hợp bạn được rút 1 lá bài.
Lưu ý:
Bộ bài dung hợp, là bộ bài có ít nhất 5 quái thú hợp nhất trở lên.`,
  );
  assert.equal(D.fuseGateCost(), 1);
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

const count = (list, id) => list.filter((row) => (row.id ?? row) === id).length;
const deck = (s, side, id) => count(s.players[side].monsterDeck, id);
const grave = (s, side) => s.players[side].spent ?? [];
/** Về lại lượt chính của bên 0, được triệu hồi tiếp. */
/** Bên 0 dùng Giải trừ hợp nhất lên Tập sự của mình. */
const cast = (s) => flush(D.castSpell(s, s.players[0].hand.indexOf(D.UNFUSE_CARD), `kill:${find(s, 0, ADEPT).uid}`));
const again = (s, more = {}) => ({ ...s, turn: 0, round: 0, step: "main", pending: null, hold: null, players: s.players.map((p, i) => (i === 0 ? { ...p, summons: 0, fresh: [], orb: 5, stars: 7, ...more } : p)) });

/* ── Dung hợp thành công: rút theo bậc, nguyên liệu không vào mộ ── */

test("Dung hợp từ tay (2 tí hơn ra Tập sự, bậc 1): 2 tí hơn bay vào bộ rồi xáo, sau đó mới rút 1; không lá nào vào mộ", () => {
  const s = board({ me: { gate: true, hand: [TINY, TINY], deck: [], spellDeck: [] } });
  const next = D.fuseSet(s, 0, ADEPT, 0);
  const adept = find(next, 0, ADEPT);
  assert.ok(adept, next.live);
  // Bộ bài trống trước khi ghép mà vẫn rút được: rút xảy ra sau khi nguyên liệu đã vào bộ.
  assert.equal(drawn(s, next), 1, next.live);
  assert.deepEqual(next.players[0].reserve.map((card) => card.id), [TINY]);
  assert.equal(deck(next, 0, TINY), 1);
  assert.deepEqual(grave(next, 0), []);
  assert.equal(next.players[0].order.length, 1);
  assert.equal((next.shuffles?.[0] ?? 0) - (s.shuffles?.[0] ?? 0), 1, "xáo bộ 1 lần");
  assert.match(next.log.join(" "), /Cổng dung hợp: .* về bộ bài và xáo lại/);
  assert.deepEqual(next.fuseGateFeed, {
    seq: 1,
    side: 0,
    cards: [{ id: TINY, from: "hand", index: 0, to: "deck" }, { id: TINY, from: "hand", index: 1, to: "deck" }],
    result: { id: ADEPT, uids: [adept.uid] },
  });
});

test("Nguyên liệu vào bộ đầy máu, sạch trạng thái, dù trên sân đang mất máu hay có buff", () => {
  const card = C.monsterCard(TINY);
  const s = board({ me: { gate: true, hand: [TINY], deck: [], spellDeck: [], field: [{ slot: 4, mon: mon("t", TINY, 4, { hp: 1, maxHp: card.hp + 3, atk: 9, raised: { atk: 5, def: 0, mdef: 0, hp: 3 }, stun: 0 }) }] } });
  const next = D.fuseSet(s, 0, ADEPT, 0);
  const all = [...next.players[0].monsterDeck, ...next.players[0].reserve];
  assert.equal(all.length, 2, next.live);
  for (const pile of all) assert.deepEqual([pile.id, pile.hp, pile.maxHp, pile.saved], [TINY, card.hp, card.hp, undefined]);
  assert.deepEqual(next.fuseGateFeed.cards, [{ id: TINY, from: "hand", index: 0, to: "deck" }, { id: TINY, from: "field", slot: 4, uid: "t", to: "deck" }]);
});

test("Không có Cổng dung hợp: không rút, nguyên liệu vào mộ như thường, chết vào mộ như thường", () => {
  const s = board({ me: { hand: [TINY, TINY] } });
  const next = D.fuseSet(s, 0, ADEPT, 0);
  assert.equal(drawn(s, next), 0);
  assert.deepEqual(grave(next, 0), [TINY, TINY]);
  const dead = doom(next, 1, find(next, 0, ADEPT).uid);
  assert.ok(grave(dead, 0).includes(ADEPT));
  assert.equal(deck(dead, 0, TINY), 0);
});

test("Bậc 2 làm thẳng (3 tí hơn ra Bậc thầy): rút 2; Bậc thầy chết thì biến mất, không vào mộ, bộ không thêm lá nào", () => {
  const s = board({ me: { gate: true, hand: [TINY, TINY, TINY] } });
  const next = D.fuseSet(s, 0, MASTER, 0);
  const master = find(next, 0, MASTER);
  assert.ok(master, next.live);
  assert.equal(drawn(s, next), 2, next.live);
  assert.equal(held(next, TINY), 3);
  const dead = doom(next, 1, master.uid);
  assert.ok(!find(dead, 0, MASTER), dead.live);
  assert.equal(dead.players[0].reserve.length, next.players[0].reserve.length, "chết không rút");
  assert.equal(dead.players[0].monsterDeck.length, next.players[0].monsterDeck.length, "bộ không thêm lá");
  assert.equal(held(dead, TINY), 3);
  assert.equal(held(dead, MASTER), 0);
  assert.deepEqual(grave(dead, 0), []);
  assert.deepEqual(dead.fuseGateBack?.sides, [{ side: 0, gone: [MASTER], ids: [] }]);
});

test("Nâng bậc 1 lên bậc 2: Tập sự rút 1, lên Bậc thầy rút thêm 1; lá Tập sự biến mất, chỉ tí hơn vào bộ", () => {
  const s = board({ me: { gate: true, hand: [TINY, TINY, TINY] } });
  let next = D.fuseSet(s, 0, ADEPT, 0);
  assert.equal(drawn(s, next), 1, next.live);
  const mid = again(next, { reserve: [pile(TINY)], monsterDeck: [TINY, TINY, WOLF].map(pile) });
  const adept = find(mid, 0, ADEPT);
  next = D.fuseSet(mid, 0, MASTER, 0);
  const master = find(next, 0, MASTER);
  assert.ok(master, next.live);
  assert.equal(drawn(mid, next), 1, next.live);
  assert.deepEqual(grave(next, 0), []);
  assert.equal(held(next, TINY), 3);
  assert.equal(held(next, ADEPT), 0);
  assert.deepEqual(next.fuseGateFeed.cards, [{ id: TINY, from: "hand", index: 0, to: "deck" }, { id: ADEPT, from: "field", slot: 0, uid: adept.uid, to: "gone" }]);
  const dead = doom(next, 1, master.uid);
  assert.equal(held(dead, TINY), 3, dead.live);
  assert.deepEqual(grave(dead, 0), []);
});

test("Dung hợp trên sân (Mặc giáp + 1 mắt ra Thủ lĩnh): rút 1; 1 mắt vào bộ, Mặc giáp biến mất, mộ trống", () => {
  const s = board({ me: { gate: true, field: [{ slot: 0, mon: mon("m1", ARMOR, 0, { fusedFrom: [EYE, EYE] }) }, { slot: 1, mon: mon("e1", EYE, 1) }] } });
  const next = D.fuseField(s, ["m1", "e1"], 0);
  assert.ok(find(next, 0, CHIEF), next.live);
  assert.equal(drawn(s, next), 1, next.live);
  assert.deepEqual(grave(next, 0), []);
  assert.equal(held(next, EYE), 1 + held(s, EYE));
  assert.deepEqual(next.fuseGateFeed.cards.map((row) => [row.id, row.to]), [[ARMOR, "gone"], [EYE, "deck"]]);
});

test("Ba hiệp sĩ (1 trên tay, 2 trên sân): cả ba vào bộ, rút 1, không lá nào vào mộ; quái ra chết không thêm lá", () => {
  const s = board({ me: { gate: true, hand: [KNIGHTS[0]], field: [{ slot: 0, mon: mon("k2", KNIGHTS[1], 0) }, { slot: 1, mon: mon("k3", KNIGHTS[2], 1) }] } });
  const next = D.fuse(s, 0, "k2", 0);
  const mystic = find(next, 0, "hiep-si-huyen-bi");
  assert.ok(mystic, next.live);
  assert.equal(drawn(s, next), 1, next.live);
  assert.deepEqual(grave(next, 0), []);
  const dead = doom(next, 1, mystic.uid);
  for (const id of KNIGHTS) assert.equal(held(next, id), 1), assert.equal(held(dead, id), 1, `${id}: ${dead.live}`);
  assert.deepEqual(grave(dead, 0), []);
});

test("Không giới hạn mỗi loại 1 lần: Tập sự chết rồi dung hợp Tập sự lần hai vẫn rút 1", () => {
  const s = board({ me: { gate: true, hand: [TINY, TINY] } });
  const first = D.fuseSet(s, 0, ADEPT, 0);
  const dead = doom(first, 1, find(first, 0, ADEPT).uid);
  const set = again(dead, { reserve: [TINY, TINY].map(pile) });
  const second = D.fuseSet(set, 0, ADEPT, 0);
  assert.ok(find(second, 0, ADEPT), second.live);
  assert.equal(drawn(set, second), 1, second.live);
});

test("Quái dung hợp triệu hồi lại từ tay không phải dung hợp: không rút", () => {
  const home = again(board({ me: { gate: true, hand: [ADEPT] } }));
  const back = D.summon(home, 0, 0);
  assert.ok(find(back, 0, ADEPT), back.live);
  assert.equal(drawn(home, back), 0, back.live);
});

test("Bộ bài không đủ lá: rút được bao nhiêu hay bấy nhiêu, không lỗi", () => {
  // Nguyên liệu là bản sao nên không vào bộ: bộ vẫn trống.
  const twin = { ...pile(TINY), copied: true };
  const s = board({ me: { gate: true, hand: [twin, twin].map((card) => ({ ...card })), deck: [], spellDeck: [] } });
  const next = D.fuseSet(s, 0, ADEPT, 0);
  assert.ok(find(next, 0, ADEPT), next.live);
  assert.equal(next.players[0].reserve.length + next.players[0].monsterDeck.length, 0);
  assert.deepEqual(next.fuseGateFeed.cards.map((row) => row.to), ["gone", "gone"]);
  assert.match(next.live ?? "", /hết bài để rút/);
});

/* ── Trở về ── */

test("Trở về: nguyên liệu chết vì phép về bộ đầy máu, sạch trạng thái, không vào mộ", () => {
  const card = C.monsterCard(GAZ);
  const s = board({ me: { gate: true, field: [{ slot: 0, mon: mon("g", GAZ, 0, { hp: 1, maxHp: card.hp + 4, atk: 9, stun: 2, raised: { atk: 5, def: 0, mdef: 0, hp: 4 } }) }] } });
  const dead = doom(s, 1, "g");
  assert.ok(!find(dead, 0, GAZ), dead.live);
  assert.deepEqual(grave(dead, 0), []);
  const back = dead.players[0].monsterDeck.filter((held) => held.id === GAZ);
  assert.equal(back.length, 1);
  assert.equal(back[0].hp, card.hp);
  assert.equal(back[0].maxHp, card.hp);
  assert.equal(back[0].saved, undefined);
  assert.deepEqual(dead.fuseGateBack?.sides, [{ side: 0, gone: [GAZ], ids: [GAZ] }]);
  assert.equal(dead.players[0].order.filter((kind) => kind === "monster").length, dead.players[0].monsterDeck.length);
});

test("Trở về: quái không phải nguyên liệu vẫn vào mộ như thường", () => {
  const s = board({ me: { gate: true, field: [{ slot: 0, mon: mon("w", WOLF, 0) }] } });
  const dead = doom(s, 1, "w");
  assert.deepEqual(grave(dead, 0), [WOLF]);
  assert.equal(deck(dead, 0, WOLF), deck(s, 0, WOLF));
});

test("Trở về: nguyên liệu chết vì bị đánh", () => {
  const s = board({ me: { gate: true, field: [{ slot: 0, mon: mon("t", TINY, 0, { hp: 1, dim: true, noBlock: true }) }] }, foe: { field: [{ slot: 0, mon: mon("e", EYE, 0, { atk: 9 }) }] } });
  const dead = flush(D.attackMonster({ ...s, turn: 1, round: 1 }, "e", "t"));
  assert.ok(!find(dead, 0, TINY), dead.live);
  assert.deepEqual(grave(dead, 0), []);
  assert.equal(deck(dead, 0, TINY), 1, dead.live);
});

test("Trở về: nguyên liệu bị hiến tế lúc triệu hồi về bộ", () => {
  const big = "rong-ngan-tuoi";
  const s = board({ me: { gate: true, hand: [big], field: [{ slot: 0, mon: mon("t", TINY, 0) }] } });
  const next = D.summonVow(s, 0, 1, ["t"]);
  assert.ok(find(next, 0, big), next.live);
  assert.ok(!find(next, 0, TINY));
  assert.ok(!grave(next, 0).includes(TINY), "không vào mộ");
  assert.equal(deck(next, 0, TINY), 1, next.live);
});

test("Trở về: vỡ trên tay (hết máu lúc hết lượt): nguyên liệu về bộ, quái dung hợp biến mất", () => {
  const hurt = (id, extra = {}) => {
    const { uid: _uid, ...saved } = mon("x", id, 0, { hp: 1, mdef: 0, blaze: true, ...extra });
    return { id, hp: 1, maxHp: saved.maxHp, saved };
  };
  const s = board({ me: { gate: true, hand: [hurt(GAZ), hurt(ADEPT, { fusedFrom: [TINY, TINY] })], more: { orb: 0 } }, foe: { more: { orb: 0 } } });
  let next = s;
  for (let i = 0; i < 4 && next.players[0].reserve.length; i += 1) next = flush(D.endTurn(next));
  assert.equal(next.players[0].reserve.filter((held) => held.saved).length, 0, next.live);
  assert.deepEqual(grave(next, 0).filter((id) => id !== WOLF), []);
  assert.equal(deck(next, 0, GAZ) + count(next.players[0].reserve, GAZ), 1);
  assert.equal(held(next, TINY) + held(next, ADEPT), 0);
});

test("Chị em Harpie: 2 Harpie Lady vào bộ lúc ghép, rút 1; cả nhóm chết thì biến mất, bộ không thêm lá", () => {
  const s = board({ me: { gate: true, hand: [HARPY, HARPY] } });
  const next = D.fuseSet(s, 0, SISTERS, 0);
  const kin = next.players[0].field.filter((m) => m?.kin);
  assert.equal(kin.length, 3, next.live);
  assert.equal(next.fuseGateFeed.result.uids.length, 3);
  assert.equal(drawn(s, next), 1, next.live);
  assert.equal(held(next, HARPY), 2);
  const dead = doom(next, 1, kin[0].uid);
  assert.equal(dead.players[0].field.filter(Boolean).length, 0, dead.live);
  assert.equal(held(dead, HARPY), 2, dead.live);
  assert.deepEqual(grave(dead, 0), []);
  assert.deepEqual(dead.fuseGateBack?.sides, [{ side: 0, gone: [SISTERS], ids: [] }]);
});

test("Bản sao của Kính vạn hoa: chết thì biến mất; làm nguyên liệu thì quái dung hợp chết không trả bản sao", () => {
  const s = board({ me: { gate: true, spells: [D.PRISM_CARD], field: [{ slot: 0, mon: mon("t", TINY, 0) }] } });
  const got = again(flush(D.castSpell(s, 0, "t")));
  const at = got.players[0].reserve.findIndex((held) => held.id === TINY);
  assert.ok(at >= 0, got.live);
  const out = D.summon(got, at, 1);
  const twin = out.players[0].field[1];
  assert.equal(twin?.cardId, TINY, out.live);
  const dead = doom(out, 1, twin.uid);
  assert.equal(deck(dead, 0, TINY), 0, dead.live);
  assert.deepEqual(grave(dead, 0).filter((id) => id === TINY), []);
  const fused = D.fuseSet(got, at, ADEPT, 0);
  const adept = find(fused, 0, ADEPT);
  assert.ok(adept, fused.live);
  const gone = doom(fused, 1, adept.uid);
  assert.equal(held(fused, TINY), 1, "chỉ lá thật vào bộ lúc ghép");
  assert.equal(held(gone, TINY), 1);
});

test("Hiệu ứng khi bị tiêu diệt vẫn chạy: Berfomet còn công tích ra đòn cuối", () => {
  const field = (gate) => board({ me: { gate, field: [{ slot: 0, mon: mon("b", BER, 0, { wrath: { p: 3, s: 0 } }) }] }, foe: { field: [{ slot: 0, mon: mon("e", EYE, 0, { hp: 20, maxHp: 20 }) }] } });
  const plain = doom(field(false), 1, "b");
  const gated = doom(field(true), 1, "b");
  assert.ok(find(plain, 1, EYE).hp < 20, plain.live);
  assert.equal(find(gated, 1, EYE).hp, find(plain, 1, EYE).hp);
  assert.equal(deck(gated, 0, BER), 1);
});

test("Nổi gió thổi quái dung hợp về bộ: không phải chết, lá quái dung hợp về bộ như cũ", () => {
  const s = board({ me: { gate: true, field: [{ slot: 0, mon: mon("c1", CHIM, 0) }] }, foe: { field: [{ slot: 0, mon: mon("gio", "than-gio", 0) }] } });
  const next = flush(D.useSkill({ ...s, turn: 1, round: 1 }, "gio", "c1", 0));
  assert.ok(!find(next, 0, CHIM), next.live);
  assert.equal(deck(next, 0, GAZ), 0);
  assert.deepEqual(grave(next, 0), []);
});

test("Giải trừ hợp nhất: đúng 2 lá thật rời bộ bài hoặc tay ra sân, không nhân đôi, quái dung hợp không vào mộ", () => {
  for (const where of ["monsterDeck", "reserve"]) {
    const made = again(D.fuseSet(board({ me: { gate: true, hand: [TINY, TINY], deck: [TINY, WOLF], spellDeck: [] } }), 0, ADEPT, 0), { hand: [D.UNFUSE_CARD] });
    const all = [...made.players[0].monsterDeck, ...made.players[0].reserve];
    assert.equal(all.filter((card) => card.cid).length, 2);
    const s = again(made, { monsterDeck: [], reserve: [], [where]: all });
    const next = cast(s);
    const out = next.players[0].field.filter((m) => m?.cardId === TINY);
    assert.equal(out.length, 2, next.live);
    assert.ok(out.every((m) => m.cid && m.hp === 1));
    assert.deepEqual(next.players[0][where].map((card) => card.id).sort(), [TINY, WOLF].sort(), "lá tí hơn không dùng để ghép ở lại");
    assert.ok(next.players[0][where].every((card) => !card.cid));
    assert.deepEqual(grave(next, 0), [D.UNFUSE_CARD]);
  }
});

test("Giải trừ hợp nhất: lá thật đang ở trên sân thì để yên; lá đã bị huỷ mới tạo bản mới", () => {
  const made = again(D.fuseSet(board({ me: { gate: true, hand: [TINY, TINY], deck: [], spellDeck: [] } }), 0, ADEPT, 0));
  const all = [...made.players[0].monsterDeck, ...made.players[0].reserve];
  // 1 lá đã được triệu hồi ra sân, 1 lá còn trong bộ.
  const out = D.summon(again(made, { reserve: [all[0]], monsterDeck: [all[1]] }), 0, 1);
  const stood = out.players[0].field[1];
  assert.equal(stood?.cid, all[0].cid, out.live);
  const next = cast(again(out, { hand: [D.UNFUSE_CARD] }));
  const now = next.players[0].field.filter((m) => m?.cardId === TINY);
  assert.equal(now.length, 2, next.live);
  assert.ok(now.some((m) => m.uid === stood.uid && m.hp === stood.hp), "con đang đứng giữ nguyên");
  assert.equal(held(next, TINY), 0);
  // Cả 2 lá đã bị huỷ (không còn ở đâu).
  const lost = D.summon(again(made, { reserve: [pile(WOLF)], monsterDeck: [] }), 0, 1);
  const fresh = cast(again(lost, { hand: [D.UNFUSE_CARD] }));
  assert.equal(fresh.players[0].field.filter((m) => m?.cardId === TINY).length, 2, fresh.live);
});

test("Giải trừ hợp nhất: lá thật ở bộ thì lá cùng tên trong mộ giữ nguyên; dung hợp lúc cổng tạm dừng thì lấy lá từ mộ", () => {
  const base = { gate: true, hand: [TINY, TINY], deck: [WOLF] };
  const use = (s) => cast(again(s, { hand: [D.UNFUSE_CARD], ...(s.players[0].envHold ? {} : { envHold: undefined }) }));
  const one = use(D.fuseSet(board({ me: { ...base, more: { spent: [TINY] } } }), 0, ADEPT, 0));
  assert.equal(count(one.players[0].field.filter(Boolean).map((m) => m.cardId), TINY), 2, one.live);
  assert.equal(count(grave(one, 0), TINY), 1);
  assert.equal(held(one, TINY), 0);
  const paused = D.fuseSet(board({ me: { ...base, envHold: { fuse: 7 } } }), 0, ADEPT, 0);
  assert.equal(count(grave(paused, 0), TINY), 2);
  assert.equal(paused.fuseGateFeed, undefined);
  for (const envHold of [{ fuse: 7 }, undefined]) {
    const two = use(again(paused, { envHold }));
    assert.equal(count(two.players[0].field.filter(Boolean).map((m) => m.cardId), TINY), 2, two.live);
    assert.equal(count(grave(two, 0), TINY), 0, two.live);
    assert.equal(held(two, TINY), 0);
  }
});

test("Lá thật vào mộ lúc cổng tạm dừng rồi được Hồi sinh quái thú gọi lên: Giải trừ hợp nhất để yên con đó", () => {
  const made = again(D.fuseSet(board({ me: { gate: true, hand: [TINY, TINY], deck: [], spellDeck: [] } }), 0, ADEPT, 0), { envHold: { fuse: 7 } });
  const all = [...made.players[0].monsterDeck, ...made.players[0].reserve];
  const out = D.summon(again(made, { envHold: { fuse: 7 }, reserve: [all[0]], monsterDeck: [all[1]] }), 0, 1);
  const dead = doom(out, 1, out.players[0].field[1].uid);
  assert.deepEqual(grave(dead, 0), [TINY], dead.live);
  assert.equal(dead.cardBook[all[0].cid]?.grave, true);
  const ready = again(dead, { hand: [REVIVE], envHold: { fuse: 7 } });
  const up = flush(D.castSpell(ready, 0, D.reviveCode({ from: 0, cardId: TINY, slot: 2 })));
  const risen = up.players[0].field.find((m) => m?.cardId === TINY);
  if (!risen) return assert.fail(up.live);
  assert.equal(risen.cid, all[0].cid);
  const next = cast(again(up, { hand: [D.UNFUSE_CARD], envHold: { fuse: 7 } }));
  assert.equal(next.players[0].field.filter((m) => m?.cardId === TINY).length, 2, next.live);
  assert.equal(held(next, TINY) + count(grave(next, 0), TINY), 0);
});

test("Quái của đối thủ không có cổng chết: vào mộ đối thủ; hai bên có cổng thì mỗi bên tính bài của mình", () => {
  const one = doom(board({ me: { gate: true }, foe: { field: [{ slot: 0, mon: mon("f1", CHIM, 0) }] } }), 0, "f1");
  assert.deepEqual(grave(one, 1), [CHIM]);
  const two = doom(board({ me: { gate: true }, foe: { gate: true, field: [{ slot: 0, mon: mon("f1", CHIM, 0) }] } }), 0, "f1");
  assert.deepEqual(grave(two, 1), []);
  assert.equal(deck(two, 1, GAZ) + deck(two, 1, BER) + deck(two, 1, CHIM), 0);
  const three = doom(board({ me: { gate: true }, foe: { gate: true, field: [{ slot: 0, mon: mon("f1", GAZ, 0) }] } }), 0, "f1");
  assert.deepEqual([deck(three, 1, GAZ), deck(three, 0, GAZ), grave(three, 1).length], [1, 0, 0]);
});

test("Quái bị Tẩy não chết bên kia: về bộ của chủ gốc có cổng", () => {
  const s = board({ me: { gate: true }, foe: { field: [{ slot: 0, mon: mon("g", GAZ, 0, { mind: { from: 0, slot: 0 } }) }] } });
  const dead = doom(s, 0, "g");
  assert.ok(!find(dead, 1, GAZ), dead.live);
  assert.equal(deck(dead, 0, GAZ), 1, dead.live);
  assert.deepEqual([...grave(dead, 0), ...grave(dead, 1)].filter((id) => id === GAZ), []);
});

/* ── Không vào mộ: không kích Gương, không kích Giải thoát linh hồn / Xiềng xích phá hoại ── */

test("Gương của các linh hồn: nguyên liệu và quái dung hợp về bộ không kích; quái thường vẫn kích", () => {
  const make = (gate, id) => board({ me: { gate, field: [{ slot: 0, mon: mon("x", id, 0) }] }, foe: { more: { soulMirror: true } } });
  const lost = (gate, id) => {
    const s = make(gate, id);
    return s.players[1].hp - doom(s, 1, "x").players[1].hp;
  };
  assert.equal(lost(false, GAZ), 1);
  assert.equal(lost(true, GAZ), 0);
  assert.equal(lost(true, CHIM), 0);
  assert.equal(lost(true, WOLF), 1);
});

for (const card of [D.RELEASE_CARD, D.RELEASE_TWIN]) {
  test(`${card} đang án ngữ: nguyên liệu chết không kéo lá cùng tên; quái thường vẫn kéo`, () => {
    const make = (gate) => board({ me: { gate, hand: [TINY], deck: [TINY, WOLF], field: [{ slot: 0, mon: mon("x", TINY, 0) }, { slot: 1, mon: mon("y", TINY, 1) }] }, foe: { more: { soulWall: true, soulCard: card } } });
    const plain = doom(make(false), 1, "x");
    assert.equal(count(grave(plain, 0), TINY), 4, plain.live);
    const gated = doom(make(true), 1, "x");
    assert.deepEqual(grave(gated, 0), [], gated.live);
    assert.equal(deck(gated, 0, TINY), 2);
    assert.equal(count(gated.players[0].reserve, TINY), 1);
    assert.ok(gated.players[0].field.some((m) => m?.uid === "y"));
  });
}

/* ── Cổng bị tạm dừng ── */

test("Cổng tạm dừng: không rút, nguyên liệu và quái dung hợp vào mộ như thường, không Mở cổng được", () => {
  const paused = board({ me: { gate: true, hand: [TINY, TINY], deck: [TINY, WOLF], envHold: { fuse: 7 } } });
  assert.equal(D.fuseGateLive(paused.players[0]), false);
  assert.match(D.fuseGateBar(paused, 0) ?? "", /tạm dừng/);
  const next = D.fuseSet(paused, 0, ADEPT, 0);
  assert.ok(find(next, 0, ADEPT), next.live);
  assert.equal(drawn(paused, next), 0, next.live);
  assert.deepEqual(grave(next, 0), [TINY, TINY]);
  const dead = doom(next, 1, find(next, 0, ADEPT).uid);
  assert.deepEqual(grave(dead, 0), [TINY, TINY, ADEPT]);
  // Cổng chạy lại: lá đã nằm mộ từ trước ở lại mộ.
  const live = again(dead, { envHold: undefined, reserve: [pile(WOLF)] });
  const after = D.summon(live, 0, 1);
  assert.ok(after.players[0].field[1], after.live);
  assert.deepEqual(grave(after, 0), [TINY, TINY, ADEPT]);
});

test("Dung hợp lúc cổng chạy, chết lúc cổng tạm dừng: chỉ lá quái dung hợp vào mộ, nguyên liệu vẫn ở bộ hoặc tay", () => {
  for (const card of [D.RELEASE_CARD, D.RELEASE_TWIN]) {
    const s = again(D.fuseSet(board({ me: { gate: true, hand: [TINY, TINY], deck: [WOLF], spellDeck: [] }, foe: { more: { soulMirror: true, soulWall: true, soulCard: card } } }), 0, ADEPT, 0), { envHold: { fuse: 7 } });
    const dead = doom(s, 1, find(s, 0, ADEPT).uid);
    assert.deepEqual(grave(dead, 0), [ADEPT], dead.live);
    assert.equal(held(dead, TINY), 2);
    assert.equal(s.players[1].hp - dead.players[1].hp, 1, "Gương tính 1 lá");
  }
});

test("Lúc cổng tạm dừng, Tập sự làm nguyên liệu lên Bậc thầy: Tập sự và tí hơn vừa dùng vào mộ, 2 tí hơn cũ vẫn ở bộ; giải trừ gọi đủ 3 lá thật", () => {
  const s = D.fuseSet(board({ me: { gate: true, hand: [TINY, TINY], deck: [], spellDeck: [] } }), 0, ADEPT, 0);
  const set = again(s, { envHold: { fuse: 7 }, monsterDeck: [...s.players[0].monsterDeck, ...s.players[0].reserve], reserve: [pile(TINY)] });
  const up = D.fuseSet(set, 0, MASTER, 0);
  assert.ok(find(up, 0, MASTER), up.live);
  assert.deepEqual([...grave(up, 0)].sort(), [ADEPT, TINY].sort());
  assert.equal(held(up, TINY), 2);
  const ready = again(up, { envHold: { fuse: 7 }, hand: [D.UNFUSE_CARD] });
  const next = flush(D.castSpell(ready, 0, `kill:${find(ready, 0, MASTER).uid}`));
  assert.equal(next.players[0].field.filter((m) => m?.cardId === TINY).length, 3, next.live);
  assert.equal(held(next, TINY) + count(grave(next, 0), TINY), 0);
});

test("Quái dung hợp bị thổi về bộ rồi rút, triệu hồi lại: vẫn nhớ nguyên liệu thật, giải trừ không nhân đôi", () => {
  const made = again(D.fuseSet(board({ me: { gate: true, hand: [TINY, TINY], deck: [WOLF] }, foe: { field: [{ slot: 0, mon: mon("gio", "than-gio", 0) }] } }), 0, ADEPT, 0));
  const blown = flush(D.useSkill({ ...made, turn: 1, round: 1 }, "gio", find(made, 0, ADEPT).uid, 0));
  const all = [...blown.players[0].monsterDeck, ...blown.players[0].reserve];
  assert.equal(count(all, TINY), 2, blown.live);
  const card = all.find((row) => row.id === ADEPT);
  assert.ok(card?.cid);
  const back = D.summon(again(blown, { reserve: [card], monsterDeck: all.filter((row) => row !== card) }), 0, 0);
  const next = cast(again(back, { hand: [D.UNFUSE_CARD] }));
  assert.equal(next.players[0].field.filter((m) => m?.cardId === TINY).length, 2, next.live);
  assert.equal(held(next, TINY), 0);
});

test("Safe mode của Valkyrion có Cổng: gọi đúng 3 nam châm thật ở bộ hoặc tay ra, không nhân đôi", () => {
  const MAGS = ["chien-binh-nam-cham-alpha", "chien-binh-nam-cham-beta", "chien-binh-nam-cham-gramma"];
  const made = again(D.fuseSet(board({ me: { gate: true, hand: MAGS, deck: [WOLF], spellDeck: [] } }), 0, D.VALK, 0));
  const valk = find(made, 0, D.VALK);
  assert.ok(valk, made.live);
  for (const id of MAGS) assert.equal(held(made, id), 1, id);
  const weak = again(made, { reserve: [pile(WOLF)], monsterDeck: [...made.players[0].monsterDeck, ...made.players[0].reserve].filter((card) => card.id !== WOLF), field: made.players[0].field.map((m) => (m?.uid === valk.uid ? { ...m, hp: 2 } : m)) });
  const next = D.summon(weak, 0, weak.players[0].field.findIndex((m) => !m));
  assert.ok(!find(next, 0, D.VALK), next.live);
  for (const id of MAGS) assert.equal(held(next, id) + next.players[0].field.filter((m) => m?.cardId === id).length, 1, `${id}: ${next.live}`);
});

test("Dung hợp lúc cổng tạm dừng, chết lúc cổng chạy lại: quái dung hợp biến mất, nguyên liệu vẫn nằm trong mộ", () => {
  const paused = board({ me: { gate: true, hand: [TINY, TINY], envHold: { fuse: 7 } } });
  const next = again(D.fuseSet(paused, 0, ADEPT, 0), { envHold: undefined });
  const dead = doom(next, 1, find(next, 0, ADEPT).uid);
  assert.deepEqual(grave(dead, 0), [TINY, TINY], dead.live);
  assert.equal(held(dead, TINY), held(paused, TINY) - 2);
});

test("Phá giải phép thuật của đối thủ chọn env:fuse: cổng tạm dừng 7 lượt", () => {
  const s = board({ me: { gate: true }, foe: { spells: ["pha-giai-phep-thuat"] } });
  assert.ok(D.despellEnvs(s.players[0]).includes("fuse"));
  const next = flush(D.castSpell({ ...s, turn: 1, round: 1 }, 0, "env:fuse"));
  assert.equal(next.players[0].envHold?.fuse, 7, next.live);
  assert.equal(D.fuseGateLive(next.players[0]), false);
});

/* ── Mở cổng ── */

test("Nhóm = mọi nguyên liệu chung một công thức, gồm bản cùng tên", () => {
  assert.deepEqual(D.fuseGroup(TINY).sort(), [ADEPT, TINY].sort());
  assert.deepEqual(D.fuseGroup(CAVALIER).sort(), [CAVALIER, HARE, PUP].sort());
  assert.deepEqual(D.fuseGroup(PUP).sort(), [CAVALIER, PUP].sort());
  assert.deepEqual(D.fuseGroup(KNIGHTS[0]).sort(), [...KNIGHTS].sort());
  assert.deepEqual(D.fuseGroup("ky-si-bong-toi").sort(), ["ky-si-bong-toi", "loi-nguyen-cua-rong"].sort());
  assert.deepEqual(D.fuseGroup(WOLF), []);
});

test("Mở cổng, bộ còn 1 loại cùng nhóm (nhiều bản): tự rút, mất 1 mana, lá chọn không mất, nhường quyền", () => {
  const s = board({ me: { gate: true, hand: [TINY, WOLF], deck: [WOLF, TINY, TINY] } });
  assert.deepEqual(D.fuseGatePicks(s, 0), [{ pick: "r:0", id: TINY, draws: [{ id: TINY, n: 2 }] }]);
  assert.ok(D.fuseGateReady(s, 0));
  const next = D.openFuseGate(s, 0, "r:0");
  assert.equal(next.players[0].orb, 4, next.live);
  assert.deepEqual(next.players[0].reserve.map((held) => held.id), [TINY, WOLF, TINY]);
  assert.equal(deck(next, 0, TINY), 1);
  assert.equal(next.turn, D.OUT_COMBAT_YIELDS ? 1 : 0);
  assert.match(next.live ?? "", /Cổng dung hợp: .*Mở cổng/);
  assert.equal(next.fuseGateDraw?.sides?.[0]?.side, 0);
});

test("Mở cổng, từ 2 loại: phải chọn loại hợp lệ; chọn quái trên sân; thiếu hay sai thì không mất gì", () => {
  const s = board({ me: { gate: true, field: [{ slot: 0, mon: mon("k", CAVALIER, 0) }], deck: [PUP, HARE, HARE, WOLF] } });
  const row = D.fuseGatePicks(s, 0)[0];
  assert.equal(row.pick, "f:k");
  assert.deepEqual([...row.draws].sort((a, b) => a.n - b.n), [{ id: PUP, n: 1 }, { id: HARE, n: 2 }]);
  for (const bad of [null, WOLF, TINY]) {
    const no = D.openFuseGate(s, 0, "f:k", bad);
    assert.equal(no.players, s.players);
    assert.equal(no.turn, 0);
  }
  const next = D.openFuseGate(s, 0, "f:k", HARE);
  assert.deepEqual(next.players[0].reserve.map((held) => held.id), [HARE], next.live);
  assert.ok(find(next, 0, CAVALIER));
  assert.equal(next.players[0].order.length, next.players[0].monsterDeck.length + next.players[0].spellDeck.length);
});

test("Mở cổng: mỗi lượt chung 1 lần, lượt sau dùng lại được; lượt chung của đối thủ vẫn dùng được khi tới quyền", () => {
  const s = board({ me: { gate: true, hand: [TINY], deck: [TINY, TINY, TINY] } });
  const foeRound = { ...s, round: 1 };
  assert.ok(D.fuseGateReady(foeRound, 0));
  assert.ok(!D.fuseGateReady(s, 1));
  const next = { ...D.openFuseGate(foeRound, 0, "r:0"), turn: 0 };
  assert.match(D.fuseGateBar(next, 0) ?? "", /đã Mở cổng/);
  assert.equal(D.openFuseGate(next, 0, "r:0").players, next.players);
  assert.ok(D.fuseGateReady({ ...next, clock: next.clock + 1 }, 0));
});

test("Mở cổng không dùng được: thiếu mana, chưa tới quyền, trong chuỗi, bộ hết lá cùng nhóm, không có cổng", () => {
  const base = { gate: true, hand: [TINY], deck: [TINY] };
  const ok = board({ me: base });
  assert.ok(D.fuseGateReady(ok, 0));
  assert.ok(!D.fuseGateReady({ ...ok, players: ok.players.map((p) => ({ ...p, orb: 0 })) }, 0));
  assert.ok(!D.fuseGateReady({ ...ok, turn: 1 }, 0));
  assert.ok(!D.fuseGateReady(board({ me: { ...base, deck: [WOLF] } }), 0));
  assert.ok(!D.fuseGateReady(board({ me: { ...base, gate: false } }), 0));
  const foe = board({ me: base, foe: { field: [{ slot: 0, mon: mon("e", EYE, 0) }] } });
  const hit = D.attackFace({ ...foe, turn: 1, round: 1 }, "e");
  assert.equal(hit.step, "respond");
  assert.ok(!D.fuseGateReady(hit, 0));
});

test("Máy biết Mở cổng: nước đi rút lá ghép được ngay", () => {
  const s = { ...board({ foe: { gate: true, hand: [CAVALIER, GAZ], deck: [HARE, WOLF, GAZ, BER] } }), turn: 1, round: 1, mode: "ai" };
  const moves = B.mainMoves(s).filter((move) => move.act[0] === "gate");
  assert.equal(moves.length, 1);
  const next = B.runAct(s, moves[0].act);
  const got = next.players[1].reserve.at(-1).id;
  assert.ok([HARE, BER].includes(got), got);
  assert.equal(next.players[1].orb, 4);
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
