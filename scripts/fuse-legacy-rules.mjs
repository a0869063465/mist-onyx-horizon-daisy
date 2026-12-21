// Dung hợp truyền phần có lợi (chủ game 21/12): quái nguyên liệu truyền mọi thứ có lợi CỦA CHÍNH NÓ sang quái dung hợp
// (chỉ số cộng thêm vĩnh viễn, skillUp, số quái Cầu sấm đã hạ, Sừng lôi phá, Điện lưu nam châm → Valkyrion), cộng dồn.
// Không truyền: hào quang của quái khác, bất lợi/khống chế, chỉ số tạm, Cuồng nộ của Berfomet.
// Chạy từ thư mục repo: node scripts/fuse-legacy-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const EYE = "khong-lo-mot-mat";
const ARMOR = "khong-lo-mac-giap";
const CHIEF = "khong-lo-thu-linh";
const TINY = "phu-thuy-ti-hon";
const APPR = "phu-thuy-tap-su";
const MASTER = "phu-thuy-bac-thay";
const ALPHA = "chien-binh-nam-cham-alpha";
const BETA = "chien-binh-nam-cham-beta";
const GRAMMA = "chien-binh-nam-cham-gramma";
const VALK = "chien-binh-nam-cham-valkyrion";
const GAZ = "vua-huyen-thu-gazelle";
const BER = "berfomet";
const CHIM = "chimera";
const KNIGHTS = ["hiep-si-cua-vua", "hiep-si-ho-ve", "hiep-si-cua-hau"];
const ACE = "hiep-si-huyen-bi";
const HARPY = "my-dieu-nhan";
const SISTERS = "chi-em-harpie";
const FAIRY = "yeu-tinh-chuc-phuc";

const card = (id) => C.monsterCard(id);
const mon = (uid, cardId, extra = {}) => {
  const c = card(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, dim: false, used: false, bleed: 0, curse: false, vulnerable: 0, noBlock: false, level: 1, ...extra };
};
/** Quái đã được cộng vĩnh viễn (như Đập phá / thưởng hiến tế): chỉ số và `raised` cùng tăng. */
const grown = (uid, cardId, add, extra = {}) => {
  const c = card(cardId);
  const r = { atk: add.atk ?? 0, def: add.def ?? 0, mdef: add.mdef ?? 0, hp: add.hp ?? 0 };
  return mon(uid, cardId, { atk: c.atk + r.atk, def: c.def + r.def, mdef: c.mdef + r.mdef, maxHp: c.hp + r.hp, hp: c.hp + r.hp, raised: r, ...extra });
};
const pile = (id, saved) => ({ id, hp: card(id).hp, maxHp: card(id).hp, ...(saved ? { saved, hp: saved.hp, maxHp: saved.maxHp } : {}) });
function board(mine, { orb = 3, stars = 7, reserve = [], theirs = [] } = {}) {
  const s = D.createDuel({ monsters: ["soi-con", "soi-con", "soi-con"], spells: ["hap-thu-ma-phap"] }, "test");
  const field = (rows) => {
    const f = Array.from({ length: 6 }, () => null);
    for (const [slot, m] of rows) f[slot] = { ...m, ...(slot >= 3 ? { row: "back" } : {}) };
    return f;
  };
  const players = s.players.map((p, i) => ({
    ...p,
    field: field(i === 0 ? mine : theirs),
    orb: i === 0 ? orb : 3,
    flask: 0,
    stars: i === 0 ? stars : 3,
    starGems: 0,
    draws: 0,
    hand: [],
    tolls: [],
    reserve: i === 0 ? reserve : [],
    summons: 0,
    fresh: [],
  }));
  return { ...s, mode: "test", players, turn: 0, round: 2, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3, clock: 3 };
}
const done = (before, after) => after.players !== before.players;
const at = (s, slot) => s.players[0].field[slot];
const find = (s, id) => s.players[0].field.find((m) => m?.cardId === id) ?? null;

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (e) { failed += 1; console.log("FAIL", name, "\n ", e.message); }
}

test("Khổng lồ 1 mắt đã Đập phá 3 lần + 1 lần: Mặc giáp nhận +4 công (cộng dồn, dung hợp trên sân)", () => {
  const s = board([[0, grown("a", EYE, { atk: 3 })], [1, grown("b", EYE, { atk: 1 })]]);
  const n = D.fuseField(s, ["a", "b"], 0);
  assert.ok(done(s, n), n.live);
  const out = at(n, 0);
  assert.equal(out.cardId, ARMOR);
  assert.equal(out.atk, card(ARMOR).atk + 4);
  assert.equal(out.raised.atk, 4, "hiện xanh");
});

test("Khổng lồ từ tay (lá từng ở sân giữ chỉ số) + trên sân: cả hai truyền", () => {
  const saved = (({ uid, ...rest }) => rest)(grown("h", EYE, { atk: 2, hp: 3 }));
  const s = board([[1, grown("b", EYE, { atk: 1 })]], { reserve: [pile(EYE, saved)] });
  const n = D.fuseSet(s, 0, ARMOR, 1);
  assert.ok(done(s, n), n.live);
  const out = find(n, ARMOR);
  assert.equal(out.atk, card(ARMOR).atk + 3);
  assert.equal(out.maxHp, card(ARMOR).hp + 3, "máu tối đa cộng");
  assert.equal(out.hp, card(ARMOR).hp + 3, "máu hiện tại tăng theo");
});

test("Phù thuỷ tí hơn hạ quái bằng Cầu sấm: đếm hexKills (Cầu sấm của nó không tăng)", () => {
  const s = { ...board([[0, mon("t", TINY)]], { stars: 3, theirs: [[0, mon("x", "may-chem", { hp: 1, maxHp: 1, def: 0, mdef: 0 })]] }), round: 0 };
  const n = D.passResponse(D.useSkill(s, "t", "x", 0, false, null));
  assert.equal(n.players[1].field[0], null, n.live);
  assert.equal(at(n, 0).hexKills, 1);
  assert.ok(!at(n, 0).skillUp, "tí hơn không tăng Cầu sấm");
});

test("Tí hơn (2 + 1 quái đã hạ) → Tập sự giữ hexKills 3; Tập sự (3) + tí hơn (1) → Bậc thầy Cầu sấm +4", () => {
  const s = board([[0, mon("a", TINY, { hexKills: 2 })], [1, mon("b", TINY, { hexKills: 1 })]]);
  const n = D.fuseField(s, ["a", "b"], 0);
  assert.ok(done(s, n), n.live);
  assert.equal(at(n, 0).cardId, APPR);
  assert.equal(at(n, 0).hexKills, 3);
  assert.ok(!at(n, 0).skillUp);
  const s2 = board([[0, mon("c", APPR, { hexKills: 3 })], [1, mon("d", TINY, { hexKills: 1 })]]);
  const n2 = D.fuseField(s2, ["c", "d"], 0);
  assert.ok(done(s2, n2), n2.live);
  assert.equal(at(n2, 0).cardId, MASTER);
  assert.equal(at(n2, 0).skillUp, 4);
  assert.ok(!at(n2, 0).hexKills, "đã đổi thành Cầu sấm");
});

test("skillUp truyền, Bí kíp ma thuật (tome) truyền vẫn là phần chờ dùng, môi trường Núi không truyền", () => {
  const s = board([[0, mon("a", TINY, { skillUp: 4, tome: 2 })], [1, mon("b", TINY, { skillUp: 2, envSkill: true })]]);
  const n = D.fuseField(s, ["a", "b"], 0);
  assert.equal(at(n, 0).skillUp, 5);
  assert.equal(at(n, 0).tome, 2);
});

test("Valkyrion nhận Điện lưu của 3 nam châm (3 + 2 + 1 stack = 6 lần: +12 công, +6 phòng ngự)", () => {
  const s = board([
    [0, mon("a", ALPHA, { flux: ["a", "b", "g"] })],
    [1, mon("b", BETA, { flux: ["b", "a"] })],
    [2, mon("g", GRAMMA, { flux: ["g"] })],
  ]);
  const n = D.fuseField(s, ["a", "b", "g"], 0);
  assert.ok(done(s, n), n.live);
  const v = find(n, VALK);
  assert.ok(v, "ra Valkyrion");
  assert.deepEqual(v.valk, { atk: 12, guard: 6 });
  assert.equal(D.liveAtk(v), card(VALK).atk + 12);
});

test("Valkyrion kéo từ tay: nam châm trên sân vẫn truyền Điện lưu", () => {
  const s = board([[1, mon("b", BETA, { flux: ["b", "a"] })], [2, mon("g", GRAMMA, { flux: ["g", "b"] })]], { reserve: [pile(ALPHA)] });
  const n = D.fuseSet(s, 0, VALK, 0);
  assert.ok(done(s, n), n.live);
  assert.deepEqual(find(n, VALK).valk, { atk: 8, guard: 4 });
});

test("Sừng lôi phá truyền (sừng + 3 công đòn đầu chưa dùng)", () => {
  assert.ok(D.hornFit(ARMOR), "Khổng lồ mang sừng được");
  const s = board([[0, grown("a", EYE, { atk: 3 }, { horn: "plain", hornFirst: 3 })], [1, mon("b", EYE)]]);
  const n = D.fuseField(s, ["a", "b"], 0);
  const out = at(n, 0);
  assert.equal(out.horn, "plain");
  assert.equal(out.hornFirst, 3);
  assert.equal(out.atk, card(ARMOR).atk + 3);
});

test("Hào quang (Yêu tinh chúc phúc) không truyền: chỉ số ra như lá", () => {
  const s = board([[0, mon("a", EYE)], [1, mon("b", EYE)], [2, mon("f", FAIRY)]]);
  const n = D.fuseField(s, ["a", "b"], 0);
  const out = at(n, 0);
  assert.equal(out.def, card(ARMOR).def);
  assert.equal(out.mdef, card(ARMOR).mdef);
  assert.ok(!out.raised);
});

test("Buff tạm truyền, giữ nguyên tính chất tạm (Trăng tròn, Xông trận, Siêu giáp, Trang bị, Suối nguồn, lá chắn)", () => {
  const a = grown("a", EYE, { atk: 3, def: 2, mdef: 1 }, { moon: [{ n: 1, left: 1 }], rally: [2], coat: [2], gear: [{ id: "x", atk: 0, def: 1, mdef: 0, hp: 0 }], aegis: 2, blessAtk: 2 });
  const b = mon("b", EYE, { spring: 2, maxHp: card(EYE).hp + 2, hp: card(EYE).hp + 2, kGuard: { def: 1, mdef: 0 } });
  const s = board([[0, a], [1, b]]);
  const out = at(D.fuseField(s, ["a", "b"], 0), 0);
  assert.equal(out.atk, card(ARMOR).atk + 3);
  assert.deepEqual(out.moon, [{ n: 1, left: 1 }]);
  assert.deepEqual(out.rally, [2]);
  assert.deepEqual(out.coat, [2]);
  assert.equal(out.gear.length, 1);
  assert.equal(out.def, card(ARMOR).def + 2);
  assert.equal(out.mdef, card(ARMOR).mdef + 1);
  assert.equal(out.spring, 2);
  assert.equal(out.maxHp, card(ARMOR).hp + 2, "Suối nguồn nằm trong máu tối đa");
  assert.equal(out.aegis, 2);
  assert.equal(out.blessAtk, 2);
  assert.deepEqual(out.kGuard, { def: 1, mdef: 0 });
  assert.ok(!out.raised.hp, "Suối nguồn không thành cộng vĩnh viễn");
});

test("Chỉ số tạm Long thần hoàn truyền sang quái dung hợp, mất sau lần ra đòn kế", () => {
  const a = grown("a", EYE, { atk: 2 }, { dragonBoost: { atk: 2, def: 0, mdef: 0 } });
  const s = { ...board([[0, a], [1, mon("b", EYE)]], { theirs: [[0, mon("x", "may-chem", { hp: 30, maxHp: 30 })]] }), round: 0 };
  const n = D.fuseField(s, ["a", "b"], 0);
  const out = at(n, 0);
  assert.equal(out.atk, card(ARMOR).atk + 2);
  assert.deepEqual(out.dragonBoost, { atk: 2, def: 0, mdef: 0 });
  let t = { ...n, turn: 0, players: n.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map((m) => (m ? { ...m, dim: false, used: false, fuseRest: undefined } : m)) } : p)) };
  t = D.attackMonster(t, out.uid, "x");
  for (let k = 0; k < 4 && (t.pending || t.hold); k += 1) t = D.passResponse(t);
  const after = t.players[0].field.find((m) => m?.uid === out.uid);
  assert.ok(after, t.live);
  assert.ok(!after.dragonBoost, "hết sau đòn");
  assert.equal(after.atk, card(ARMOR).atk + 1, "chỉ còn phần Đập phá của đòn này"); 
});

test("Bất lợi và khống chế không truyền", () => {
  const bad = { stun: 2, bleed: 2, curse: true, vulnerable: 1, poison: { stacks: 2, left: 3, perfect: false, from: 1, kind: "giant" }, blaze: { from: 1 }, chain: 2, hex: { left: 3 } };
  const s = board([[0, mon("a", EYE, bad)], [1, mon("b", EYE, { gag: 3, erode: { from: 1, left: 2, layers: [2] } })]]);
  const out = at(D.fuseField(s, ["a", "b"], 0), 0);
  assert.equal(out.stun, 0);
  assert.equal(out.bleed, 0);
  assert.equal(out.curse, false);
  assert.ok(!out.poison && !out.blaze && !out.chain && !out.hex && !out.gag && !out.erode);
});

test("Lão hoá đã ăn mất phần cộng: không truyền số âm", () => {
  const s = board([[0, mon("a", EYE, { atk: 1, raised: { atk: -2, def: 0, mdef: 0, hp: 0 }, aged: true })], [1, mon("b", EYE)]]);
  const out = at(D.fuseField(s, ["a", "b"], 0), 0);
  assert.equal(out.atk, card(ARMOR).atk);
  assert.ok(!out.aged);
});

test("Berfomet giữ nguyên: Cuồng nộ (tạm tới đòn kế) không sang Chimera", () => {
  const s = board([[0, mon("g", GAZ)], [1, mon("r", BER, { wrath: { p: 2, s: 1 } })]]);
  const n = D.fuseField(s, ["g", "r"], 0);
  assert.ok(done(s, n), n.live);
  const out = find(n, CHIM);
  assert.ok(out);
  assert.ok(!out.wrath);
  assert.equal(out.atk, card(CHIM).atk);
});

test("Ba hiệp sĩ (kéo từ tay): mọi hiệp sĩ rời sân truyền, cộng dồn", () => {
  const s = board([[0, grown("k1", KNIGHTS[1], { def: 1, mdef: 1, hp: 3 })], [1, grown("k2", KNIGHTS[2], { atk: 2 })]], { reserve: [pile(KNIGHTS[0])] });
  const n = D.fuse(s, 0, "k1", 0);
  assert.ok(done(s, n), n.live);
  const out = find(n, ACE);
  assert.equal(out.atk, card(ACE).atk + 2);
  assert.equal(out.def, card(ACE).def + 1);
  assert.equal(out.maxHp, card(ACE).hp + 3);
});

test("Chị em Harpie: Harpie Lady gốc giữ luật cũ, Harpie Lady thứ hai truyền thêm phần cộng", () => {
  const s = board([[0, mon("h1", HARPY)], [1, grown("h2", HARPY, { atk: 2 })]]);
  const n = D.fuseField(s, ["h1", "h2"], 0);
  assert.ok(done(s, n), n.live);
  const sis = n.players[0].field.filter((m) => m?.kin);
  assert.equal(sis.length, 3);
  for (const m of sis) assert.equal(m.atk, card(SISTERS).atk + 2);
});

console.log(failed ? `\n${failed} bài lỗi` : "\nTất cả đạt");
await server.close();
process.exit(failed ? 1 : 0);
