// Khoá quái dung hợp thiếu sao (chủ game 25/12): khoá đúng 2 lượt chung dù ai giữ token; trong lúc khoá có 1 lá chắn (đỡ một lần
// ra đòn rồi vỡ), hành động được (hết khoá hoặc đủ sao) thì mất; chỉ gỡ lá chắn do khoá, lá chắn nguồn khác còn nguyên.
// Chạy từ thư mục repo: node scripts/khoa-dung-hop-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { bamOk } from "./bam-ok.mjs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = bamOk(await server.ssrLoadModule("/src/lib/duel.ts"));
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const FU = await server.ssrLoadModule("/src/lib/fusion.ts");

const EYE = "khong-lo-mot-mat";
const CHIEF = "khong-lo-thu-linh";
const PLAIN = "may-chem";
const ANGEL = "thien-than-be-nho";
const SISTERS = "chi-em-harpie";
const UNFUSE = "giai-tru-hop-nhat";
const LOCK = 1000;

const card = (id) => C.monsterCard(id);
const pile = (id) => ({ id, hp: card(id).hp, maxHp: card(id).hp });
const mon = (uid, cardId, extra = {}) => {
  const c = card(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, bleed: 0, vulnerable: 0, curse: false, noBlock: false, charge: 0, held: false, copy: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, dim: false, used: false, ...extra };
};
/** `mine`/`theirs`: [[ô, quái], …]. `round`: bên giữ token (quyền tấn công) của lượt chung này. */
function board(mine, theirs = [], { me = {}, them = {}, turn = 0, round = turn } = {}) {
  const s = D.createDuel({ monsters: ["soi-con", "soi-con", "soi-con"], spells: ["hap-thu-ma-phap"] }, "test");
  const row = (list) => {
    const out = Array(6).fill(null);
    for (const [slot, m] of list) out[slot] = { ...m, ...(slot >= 3 ? { row: "back" } : {}) };
    return out;
  };
  const base = { hand: [], tolls: [], reserve: [], monsterDeck: Array(6).fill("soi-con").map(pile), spellDeck: ["phuc-kich", "phuc-kich"], order: undefined, spent: [], orb: 3, flask: 0, stars: 4, starGems: 0, draws: 1, mirror: 0, summons: 0, fresh: [], env: undefined, sea: false };
  const players = s.players.map((p, i) => ({ ...p, ...base, field: row(i === 0 ? mine : theirs), ...(i === 0 ? me : them) }));
  return { ...s, mode: "test", players, turn, round, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, gemCap: null, gemWarn: null, turns: 3, clock: 3 };
}
const all = (s) => s.players.flatMap((p) => p.field).filter(Boolean);
const find = (s, uid) => all(s).find((m) => m.uid === uid) ?? null;
const fresh = (s) => ({ ...s, step: "main", pending: null, hold: null, counterAsk: null });
const setMon = (s, uid, extra) => ({ ...s, players: s.players.map((p) => ({ ...p, field: p.field.map((m) => (m?.uid === uid ? { ...m, ...extra } : m)) })) });
const setMe = (s, extra) => ({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, ...extra } : p)) });
/** Hết lượt chung: cả hai bỏ lượt; giữ sao (không để mana tự lên sao). */
function nextRound(s) {
  const r0 = s.round;
  let n = s;
  for (let k = 0; k < 8 && n.round === r0; k += 1) n = D.endTurn({ ...n, gemCap: null, gemWarn: null, upkeep: null, wileAsk: null, players: n.players.map((p) => ({ ...p, orb: 0, flask: 0 })) });
  assert.notEqual(n.round, r0, n.live);
  return n;
}
/** Khổng lồ thủ lĩnh 5 sao khoá ở 4 sao, uid của nó. */
function locked(round = 0, mats = [EYE, EYE, EYE], theirs = []) {
  const s = D.fuseSet(board([], theirs, { round, me: { reserve: mats.map((m) => (typeof m === "string" ? pile(m) : m)) } }), 0, CHIEF, 0);
  const boss = all(s).find((m) => m.cardId === CHIEF);
  assert.ok(boss, s.live);
  return [s, boss.uid];
}
function settle(s) {
  let n = s;
  for (let i = 0; i < 8 && n.step === "respond"; i += 1) n = D.passResponse(n);
  return n;
}

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.stack.split("\n").slice(0, 5).join("\n  ")); }
}

for (const round of [0, 1]) {
  test(`Khoá đúng 2 lượt chung khi ${round === 0 ? "mình" : "đối thủ"} giữ token lúc dung hợp; lá chắn còn suốt lúc khoá, mở thì mất`, () => {
    let [s, uid] = locked(round);
    assert.deepEqual([find(s, uid).fuseRest, find(s, uid).dim, find(s, uid).aegis], [2, true, LOCK]);
    const hp = find(s, uid).hp;
    s = nextRound(s);
    assert.deepEqual([find(s, uid).fuseRest, find(s, uid).dim, find(s, uid).aegis], [1, true, LOCK], "lượt 2 còn khoá, lá chắn không tự hết");
    const before = s;
    s = nextRound(s);
    assert.deepEqual([find(s, uid).fuseRest, find(s, uid).dim, find(s, uid).aegis], [undefined, false, undefined], "lượt 3 hành động được");
    assert.equal(s.round, round);
    assert.equal(find(s, uid).hp, hp);
    assert.deepEqual(D.shieldBreaks(before, s), [], "không phải bị đánh vỡ");
  });
}

test("Lượt 3 của đối thủ giữ token: quái vừa mở chặn được đòn", () => {
  let [s, uid] = locked(1, undefined, [[0, mon("x", PLAIN, { atk: 2, hp: 30, maxHp: 30 })]]);
  const strike = (from) => D.assignBlock(D.attackFace({ ...fresh(from), turn: 1 }, "x"), uid).hold?.blocker;
  assert.notEqual(strike(s), uid, "lượt 1 khoá");
  s = nextRound(s);
  s = nextRound(s);
  assert.equal(strike(s), uid, "lượt 3 chặn được");
});

test("Lá chắn đỡ trọn 1 lần ra đòn rồi vỡ, không tạo lại; đòn sau ăn máu; hết khoá vẫn đúng hạn", () => {
  let [s, uid] = locked(1, undefined, [[0, mon("x", PLAIN, { atk: 4, hp: 30, maxHp: 30 })], [1, mon("y", PLAIN, { atk: 4, hp: 30, maxHp: 30 })]]);
  s = setMon(s, uid, { def: 0 });
  const hp = find(s, uid).hp;
  const start = { ...fresh(s), turn: 1 };
  const one = settle(D.attackMonster(start, "x", uid));
  assert.deepEqual([find(one, uid).hp, find(one, uid).aegis, find(one, uid).fuseRest], [hp, undefined, 2], one.live);
  assert.deepEqual(D.shieldBreaks(start, one), [uid], "hiệu ứng vỡ lá chắn");
  const two = settle(D.attackMonster({ ...fresh(one), turn: 1 }, "y", uid));
  assert.ok((find(two, uid)?.hp ?? 0) < hp, two.live);
  const later = nextRound(fresh(one));
  assert.deepEqual([find(later, uid).aegis, find(later, uid).fuseRest], [undefined, 1], "không tạo lại, vẫn khoá");
  assert.equal(find(nextRound(later), uid).fuseRest, undefined);
});

test("Đủ sao mở sớm: hành động được ngay và mất lá chắn, không tính là vỡ", () => {
  const [s, uid] = locked();
  const n = D.draw(setMe(s, { stars: 5 }));
  assert.deepEqual([find(n, uid).fuseRest, find(n, uid).dim, find(n, uid).aegis], [undefined, false, undefined], n.live);
  assert.deepEqual(D.shieldBreaks(s, n), []);
});

test("Nguyên liệu đang có lá chắn: mở khoá sớm thì lá chắn của nguyên liệu còn, đếm lượt như thường", () => {
  const start = board([[0, mon("a", EYE, { aegis: 2 })]], [], { me: { reserve: [EYE, EYE].map(pile) } });
  const s = D.fuseSet(start, 0, CHIEF, 1);
  const uid = all(s).find((m) => m.cardId === CHIEF)?.uid;
  assert.equal(find(s, uid)?.aegis, LOCK + 2, s.live);
  assert.equal(find(D.draw(setMe(s, { stars: 5 })), uid).aegis, 2, "mở ngay: còn 2 lượt của nguyên liệu");
  const n = nextRound(s);
  assert.equal(find(n, uid).aegis, LOCK + 1);
  assert.equal(find(D.draw(setMe(n, { stars: 5 })), uid).aegis, 1);
  assert.equal(find(nextRound(n), uid).aegis, undefined);
});

test("Quái đang khoá làm nguyên liệu: lá chắn của khoá không truyền sang quái mới đủ sao", () => {
  const WOLF = "soi-con";
  const row = { result: "than-rong-bau-troi-osiris", materials: [CHIEF, WOLF] };
  FU.SET_FUSIONS.push(row);
  try {
    const s = D.fuseField(board([[0, mon("c", CHIEF, { fuseRest: 2, dim: true, aegis: LOCK })], [1, mon("w", WOLF)]], [], { me: { stars: 7 } }), ["c", "w"], 0);
    const o = s.players[0].field.find((m) => m?.cardId === row.result);
    assert.ok(o, s.live);
    assert.deepEqual([o.fuseRest, o.aegis], [undefined, undefined]);
  } finally {
    FU.SET_FUSIONS.splice(FU.SET_FUSIONS.indexOf(row), 1);
  }
});

test("Tinh linh hộ mệnh ban lá chắn trong lúc khoá: hết khoá vẫn còn; Giải trừ hợp nhất chỉ gỡ lá chắn đó, giữ lá chắn của khoá", () => {
  const boss = mon("b", CHIEF, { fuseRest: 1, dim: true, aegis: LOCK });
  let s = board([[0, boss], [3, mon("g", ANGEL)]], [[0, mon("x", PLAIN, { atk: 4 })]], { turn: 1, them: { hand: [UNFUSE], tolls: [false], stars: 7 } });
  assert.deepEqual(D.unfuseStrips(s, 1), [], "lá chắn của khoá không phải buff ngoài");
  s = D.attackMonster(s, "x", "b");
  assert.deepEqual(D.spiritTargets(s, "g"), ["b"], s.live);
  const warded = D.spiritWard(s, "g", "b");
  assert.equal(find(warded, "b").aegis, LOCK + 2, warded.live);
  const open = fresh(warded);
  assert.equal(find(nextRound(open), "b").aegis, 1, "hết khoá: chỉ mất lá chắn của khoá");
  assert.deepEqual(D.unfuseStrips(open, 1), ["b"]);
  const cut = settle(D.castSpell({ ...open, turn: 1 }, 0, "strip:b"));
  assert.equal(find(cut, "b").aegis, LOCK, cut.live);
});

test("Giải giới lúc khoá rồi trả lại sau khi mở: không sống lại lá chắn của khoá", () => {
  const boss = mon("b", CHIEF, { fuseRest: 1, dim: true, aegis: LOCK });
  const s = D.disarmMon(board([[0, boss]]), 0, "b", "Giải giới");
  assert.equal(find(s, "b").aegis, undefined);
  assert.deepEqual([find(nextRound(s), "b").fuseRest, find(nextRound(s), "b").aegis], [undefined, undefined]);
  const early = nextRound(D.draw(setMe(D.disarmMon(board([[0, { ...boss, fuseRest: 2 }]]), 0, "b", "Giải giới"), { stars: 5 })));
  assert.deepEqual([find(early, "b").disarm, find(early, "b").aegis], [undefined, undefined]);
});

test("Về tay (Thế thân): lá trên tay không giữ khoá hay lá chắn của khoá, vẫn giữ lá chắn nguồn khác", () => {
  for (const [aegis, kept] of [[LOCK, undefined], [LOCK + 1, 1]]) {
    const start = board([[0, mon("b", CHIEF, { fuseRest: 2, dim: true, aegis })]], [[0, mon("x", PLAIN, { atk: 4, hp: 30, maxHp: 30 })]], { turn: 1, me: { reserve: [pile("the-than-cua-shien")] } });
    const out = D.standIn(D.attackMonster(start, "x", "b"), 0);
    const held = out.players[0].reserve.find((row) => row.id === CHIEF);
    assert.ok(held, out.live);
    assert.deepEqual([held.saved.fuseRest, held.saved.aegis], [undefined, kept]);
  }
});

test("Cỗ máy thời gian không khoá lại quái đã mở, không trả lại lá chắn của khoá", () => {
  let [s, uid] = locked();
  s = nextRound(nextRound(s));
  s = { ...setMe(s, { hand: ["co-may-thoi-gian"], tolls: [false], orb: 3, stars: 4 }), turn: 0 };
  const foe = { ...s, turn: 1, round: 1, players: s.players.map((p, i) => (i === 1 ? { ...p, field: p.field.map((m, k) => (k === 0 ? mon("x", PLAIN, { atk: 1, hp: 30, maxHp: 30 }) : m)) } : p)) };
  let n = D.attackMonster(foe, "x", uid);
  n = D.castSpell(n, 0, uid);
  n = settle(n);
  assert.match(n.log.map((l) => l.text ?? l).join("\n") + n.live, /Cỗ máy thời gian/);
  assert.deepEqual([find(n, uid)?.fuseRest, find(n, uid)?.aegis], [undefined, undefined], n.live);
});

test("Chị em Harpie: cả 3 lá cùng khoá, chung một lá chắn; đúng 2 lượt thì cả 3 mở và mất lá chắn", () => {
  const stars = card(SISTERS).stars - 1;
  const start = board([[0, mon("a", "my-dieu-nhan")]], [[0, mon("x", PLAIN, { atk: 4, hp: 30, maxHp: 30 })]], { me: { stars, reserve: [pile("my-dieu-nhan")] }, round: 1 });
  let s = D.fuseSet(start, 0, SISTERS, 0);
  const kin = (d) => d.players[0].field.filter((m) => m?.kin);
  assert.equal(kin(s).length, 3, s.live);
  assert.ok(kin(s).every((m) => m.fuseRest === 2 && m.aegis === LOCK && m.dim));
  const front = kin(s).find((m) => m.row !== "back");
  const hit = settle(D.attackMonster({ ...fresh(s), turn: 1, wileAsk: null }, "x", front.uid));
  assert.ok(kin(hit).every((m) => !m.aegis && m.hp === front.hp), hit.live);
  s = nextRound(s);
  assert.ok(kin(s).every((m) => m.fuseRest === 1 && m.aegis === LOCK));
  s = nextRound(s);
  assert.ok(kin(s).length === 3 && kin(s).every((m) => m.fuseRest === undefined && !m.aegis && !m.dim));
});

test("Mọi công thức nhiều lá, từ tay và trên sân: thiếu 1 sao thì khoá 2 lượt kèm lá chắn, đủ sao thì không", () => {
  let seen = 0;
  for (const { result, materials } of FU.SET_FUSIONS) {
    const need = Math.min(card(result).stars, 7);
    for (const stars of [card(result).stars - 1, need]) {
      const hand = D.fuseSet(board([], [], { me: { stars, reserve: materials.map(pile) } }), 0, result, 0);
      const onField = materials.length <= 6 ? D.fuseField(board(materials.map((id, i) => [i, mon(`m${i}`, id)]), [], { me: { stars, starGems: 0 } }), materials.map((_, i) => `m${i}`), 0) : hand;
      for (const s of [hand, onField]) {
        const out = s.players[0].field.filter((m) => m && (m.cardId === result || m.kin));
        assert.ok(out.length, `${result}: ${s.live}`);
        const lock = s.players[0].stars < need;
        for (const m of out) assert.deepEqual([m.fuseRest, m.aegis, m.dim], lock ? [2, LOCK, true] : [undefined, undefined, false], `${result} ở ${stars} sao`);
        seen += 1;
      }
    }
  }
  assert.ok(seen > 10);
});

console.log(failed ? `${failed} bài hỏng` : "Tất cả đạt");
await server.close();
process.exit(failed ? 1 : 0);
