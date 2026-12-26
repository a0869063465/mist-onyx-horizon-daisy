// Luật vòng/token/6 ô (chủ game 28/10): chạy duel.ts thật qua Vite SSR. Chạy từ thư mục repo: node scripts/round-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { bamOk } from "./bam-ok.mjs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D0 = bamOk(await server.ssrLoadModule("/src/lib/duel.ts"));
// Giải phóng ma lực lúc bấm chuyển lượt (chủ game 10/12) không phải đề tài của bài này: tự trả lời Không rồi chuyển lượt.
const D = { ...D0, endTurn: (s) => { let n = D0.endTurn(s); for (let i = 0; i < 4 && n.gemEnd && n.gemCap === n.turn; i += 1) n = D0.endTurn(D0.answerGemCap(n, false)); return n; } };
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");
const P = await server.ssrLoadModule("/src/lib/preview.ts");
const K = await server.ssrLoadModule("/src/lib/keywords.ts");
const H = await server.ssrLoadModule("/src/lib/hidden-kinds.ts");
const SB = await server.ssrLoadModule("/src/lib/skill-book.ts");
const SP = await server.ssrLoadModule("/src/lib/disarm-passives.ts");

/** Gắn tạm quái ẩn (luật L2) trong lúc chạy fn (HIDDEN_CARDS thật đang rỗng). */
function withHidden(map, fn) {
  Object.assign(H.HIDDEN_CARDS, map);
  try {
    fn();
  } finally {
    for (const id of Object.keys(map)) delete H.HIDDEN_CARDS[id];
  }
}

/** Cả hai bỏ lượt: hết vòng. */
function closeRound(s) {
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 1, flask: 0 })) };
  return D.endTurn(D.endTurn(s));
}

/** Gắn tạm keyword cho một quái trong lúc chạy fn (CARD_KEYWORDS thật đang rỗng). */
function withKeywords(id, list, fn) {
  K.CARD_KEYWORDS[id] = list;
  try {
    fn();
  } finally {
    delete K.CARD_KEYWORDS[id];
  }
}

const DECK = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con", "khong-lo-mot-mat", "may-chem"], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] };

/** A test duel with the given monsters at given slots: mine/theirs = { slot: [cardId, stats] }. */
function board(mine, theirs, extra = {}) {
  let s = D.createDuel(DECK, "test");
  for (const [side, spots] of [[0, mine], [1, theirs]]) {
    const field = Array(6).fill(null);
    for (const [slot, [id, stats]] of Object.entries(spots)) {
      s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, field: Array(6).fill(null) } : p)) }, side, id, true);
      const mon = s.players[side].field[0];
      field[Number(slot)] = { ...mon, dim: false, ...(Number(slot) >= 3 ? { row: "back" } : {}), ...(stats ?? {}) };
    }
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field } : p)) };
  }
  s = { ...s, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, ...extra };
  // patch() fixes rows; a no-op summon-free nudge is enough: run through endTurn-less path by a fake patch via testGrant of nothing.
  return s;
}
const at = (s, side, slot) => s.players[side].field[slot];
/** Harpie Lady đã nhận đủ 4 kỹ năng qua Giảo hoạt (để thử từng kỹ năng). */
const ALL_WIT = { wit: { born: 1, last: 1, picked: ["armor", "gust", "charm", "lash"], deeds: [] } };
const uid = (s, side, slot) => at(s, side, slot).uid;
const rows = (s) => s.players.map((p) => p.field.map((m) => (m ? `${m.cardId}${m.row === "back" ? "(sau)" : ""}` : "-")).join(" "));

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

test("triệu hồi nhường quyền, không thêm mana, vòng giữ nguyên; rút bài không nhường", () => {
  let s = board({}, {});
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0, stars: 4 })) };
  s = D.testGrant(s, 0, "may-chem", false);
  const index = s.players[0].reserve.findIndex((p) => p.id === "may-chem");
  const drawn = D.draw(s, "spell");
  assert.equal(drawn.turn, 0, "rút bài không nhường quyền");
  const summoned = D.summon(s, index, 0);
  assert.equal(summoned.turn, 1);
  assert.equal(summoned.round, 0);
  assert.equal(summoned.players[1].orb, 3);
  const foe = D.testGrant(summoned, 1, "may-chem", false);
  const theirs = D.summon(foe, foe.players[1].reserve.findIndex((p) => p.id === "may-chem"), 0);
  assert.ok(theirs.players[1].field[0], "người không giữ token vẫn triệu hồi được");
  assert.equal(theirs.turn, 0);
  assert.match(D.summon(D.testGrant(theirs, 0, "may-chem", false), theirs.players[0].reserve.length, 1).live, /Mỗi vòng chỉ triệu hồi 1 lần/);
});

test("lượt đầu được tấn công; đánh xong quyền sang đối thủ, vòng giữ nguyên", () => {
  let s = board({ 0: ["khong-lo-mot-mat"] }, {}, { opening: true });
  const swung = D.attackFace(s, uid(s, 0, 0));
  assert.equal(swung.pending?.kind, "face");
  const done = D.passResponse(swung);
  assert.equal(done.turn, 1);
  assert.equal(done.round, 0);
  assert.ok(done.players[1].hp < s.players[1].hp);
});

test("người không giữ token không tấn công được; cả hai bỏ lượt thì hết vòng, cả hai +2 mana (mana mới 07/12)", () => {
  let s = board({ 0: ["khong-lo-mot-mat"] }, { 0: ["khong-lo-mot-mat"] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 0, flask: 0 })) };
  const passed = D.endTurn(s);
  assert.equal(passed.turn, 1);
  assert.equal(passed.round, 0);
  const stolen = D.attackFace(passed, uid(passed, 1, 0));
  assert.notEqual(stolen.pending?.kind, "face");
  assert.match(stolen.live, /Chưa đến vòng/);
  const closed = D.endTurn(passed);
  assert.equal(closed.round, 1, "token sang người kia");
  assert.equal(closed.turn, 1);
  assert.equal(closed.players[0].orb, 2, "mỗi lượt chung +2, không còn mana thêm");
  assert.equal(closed.players[1].orb, 2);
  assert.equal(D.attackFace(closed, uid(closed, 1, 0)).pending?.kind, "face");
});

test("Trả đòn bằng đánh thường không tốn mana; 0 mana vẫn được hỏi Trả đòn", () => {
  const make = (orb) => {
    let s = board({ 0: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 10, maxHp: 10 }] }, { 0: ["khong-lo-mot-mat", { atk: 4, def: 0, hp: 20, maxHp: 20 }] });
    s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: i === 0 ? 3 : orb })) };
    return D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  };
  const open = make(2);
  assert.equal(open.counterAsk?.uid, uid(open, 1, 0));
  const hit = D.pickCounter(open, "phys");
  assert.equal(hit.players[1].orb, 2, "không tốn mana");
  const broke = make(0);
  assert.equal(broke.counterAsk?.uid, uid(broke, 1, 0), "0 mana vẫn Trả đòn");
});

test("Trả đòn bằng kỹ năng chỉ tốn mana kỹ năng, không tính là hành động", () => {
  const make = (orb) => {
    let s = board({ 0: ["khong-lo-mot-mat", { atk: 2, def: 0, mdef: 0, hp: 20, maxHp: 20 }] }, { 0: ["rong-con", { hp: 20, maxHp: 20, def: 0 }] });
    s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: i === 0 ? 3 : orb })) };
    return D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  };
  const open = make(3);
  assert.equal(open.counterAsk?.uid, uid(open, 1, 0));
  const declared = D.declareSkill(open, uid(open, 1, 0), uid(open, 0, 0), 0);
  assert.equal(declared.step, "main", "Trả đòn đánh ngay, không qua hàng chờ: " + declared.live);
  assert.equal(declared.hold, null);
  assert.equal(declared.players[1].orb, 2, "chỉ tốn 1 mana của kỹ năng");
  assert.equal(declared.players[1].field[0].dim, open.players[1].field[0].dim, "giữ trạng thái như trước khi Trả đòn");
  const awake = { ...open, players: open.players.map((p, i) => (i === 1 ? { ...p, field: p.field.map((m, at) => (at === 0 ? { ...m, dim: false } : m)) } : p)) };
  const after = D.declareSkill(awake, uid(awake, 1, 0), uid(awake, 0, 0), 0).players[1].field[0];
  assert.equal(after.dim, false, "Trả đòn bằng kỹ năng không làm quái mệt");
  assert.ok(!after.used);
  const poor = make(0);
  const refused = D.declareSkill(poor, uid(poor, 1, 0), uid(poor, 0, 0), 0);
  assert.equal(refused.players[1].orb, 0, "thiếu mana cho kỹ năng: không đánh được");
  assert.equal(refused.counterAsk?.uid, uid(poor, 1, 0), "vẫn còn được Trả đòn bằng đánh thường");
});

test("Trả đòn bằng Hoả cầu: tự nhắm kẻ ra đòn, đánh ngay, đối thủ không phản được", () => {
  let s = board({ 0: ["hoa-an-thit-nguoi", { atk: 3, hp: 20, maxHp: 20, def: 0, mdef: 0 }] }, { 0: ["rong-phun-hoa-cau", { hp: 20, maxHp: 20 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3 })), counterAsk: { uid: uid(s, 1, 0), from: uid(s, 0, 0) }, turn: 1 };
  const next = D.useSkill(s, uid(s, 1, 0), uid(s, 0, 0), 1);
  assert.equal(next.hold, null, next.live);
  assert.ok(at(next, 0, 0).hp < 20, next.live);
});

test("bỏ lượt rồi đối thủ hành động thì đếm bỏ lượt lại từ đầu", () => {
  let s = board({ 0: ["khong-lo-mot-mat"] }, {});
  s = D.testGrant(s, 1, "may-chem", false);
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, stars: 4 })) };
  const passed = D.endTurn(s);
  const summoned = D.summon(passed, passed.players[1].reserve.findIndex((p) => p.id === "may-chem"), 0);
  assert.equal(summoned.turn, 0);
  assert.deepEqual(summoned.skipped, [false, false]);
  const again = D.endTurn(summoned);
  assert.equal(again.round, 0, "một lần bỏ lượt sau hành động chưa hết vòng");
});

test("mỗi quái một lần mỗi vòng, quái khác vẫn đánh được", () => {
  let s = board({ 0: ["khong-lo-mot-mat"], 1: ["khong-lo-mot-mat"] }, {});
  const first = D.passResponse(D.attackFace(s, uid(s, 0, 0)));
  const back = D.endTurn(first);
  assert.equal(back.turn, 0);
  assert.equal(back.round, 0);
  assert.notEqual(D.attackFace(back, uid(back, 0, 0)).pending?.kind, "face");
  assert.equal(D.attackFace(back, uid(back, 0, 1)).pending?.kind, "face");
});

test("hàng trước đánh hàng trước: bên bị đánh còn sống được Trả đòn riêng", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 10, maxHp: 10 }] }, { 0: ["khong-lo-mot-mat", { atk: 4, def: 0, hp: 20, maxHp: 20 }] });
  const open = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  assert.equal(at(open, 0, 0).hp, 10, "kẻ đánh chưa bị trừ máu");
  assert.ok(at(open, 1, 0).hp < 20);
  assert.equal(open.counterAsk?.uid, uid(s, 1, 0));
  assert.equal(open.turn, 1);
  assert.match(D.endTurn(open).live, /Trả đòn/, "không bỏ lượt được khi chưa trả đòn");
  const hit = D.pickCounter(open, "phys");
  assert.equal(at(hit, 0, 0).hp, 10 - D.liveAtk(at(open, 1, 0)));
  assert.equal(hit.counterAsk, null);
  assert.equal(hit.turn, 1, "trả đòn xong quyền ở bên vừa trả");
});

test("Đập phá (25/12): chỉ cộng công khi chính nó ra đòn, bị đánh mà không đánh trả thì không", () => {
  const big = { atk: 3, def: 0, hp: 30, maxHp: 30 };
  let s = board({ 0: ["khong-lo-mot-mat", { ...big }] }, { 0: ["khong-lo-mot-mat", { ...big }], 3: ["khong-lo-mot-mat", { ...big }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3 })) };
  const open = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  assert.equal(at(open, 0, 0).atk, 4, "kẻ ra đòn được cộng");
  assert.equal(at(open, 1, 0).atk, 3, "chưa đánh trả thì chưa cộng");
  assert.equal(at(D.pickCounter(open, "phys"), 1, 0).atk, 4, "Trả đòn là ra đòn");
  const back = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 3)));
  assert.equal(at(back, 1, 3).atk, 3, "hàng sau không đánh trả");
});

test("hàng trước giết chết thì không có Trả đòn", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 9, def: 0, hp: 10 }] }, { 0: ["khong-lo-mot-mat", { atk: 4, def: 0, hp: 2 }] });
  const done = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  assert.equal(done.counterAsk ?? null, null);
  assert.equal(at(done, 0, 0).hp, 10);
  assert.equal(done.turn, 1);
});

test("hàng sau đánh chớp nhoáng: không bị trả đòn", () => {
  let s = board({ 3: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 10 }] }, { 0: ["khong-lo-mot-mat", { atk: 4, def: 0, hp: 20 }] });
  assert.equal(at(D.endTurn(D.endTurn(s)), 0, 3)?.row ?? at(s, 0, 3).row, "back");
  const done = D.passResponse(D.attackMonster(s, uid(s, 0, 3), uid(s, 1, 0)));
  assert.equal(done.counterAsk ?? null, null);
  assert.equal(at(done, 0, 3).hp, 10);
  assert.ok(at(done, 1, 0).hp < 20);
});

test("quái hàng sau bị đánh thẳng thì không phản đòn", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 10 }] }, { 3: ["khong-lo-mot-mat", { atk: 4, def: 0, hp: 20 }] });
  const done = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 3)));
  assert.equal(at(done, 0, 0).hp, 10);
  assert.ok(at(done, 1, 3).hp < 20);
  assert.equal(done.counterAsk ?? null, null);
});

test("chặn: hàng trước chặn cho hàng sau; đánh hàng trước thì không ai chặn hộ; hàng sau không chặn", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 10 }] }, { 0: ["khong-lo-mot-mat", { atk: 2, def: 0, hp: 9 }], 1: ["may-chem", { hp: 9 }], 3: ["may-chem", { hp: 9 }], 4: ["may-chem", { hp: 9 }] });
  s = D.endTurn(D.endTurn(s));
  s = { ...s, turn: 0, round: 0 };
  const onBack = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 3));
  assert.equal(onBack.pending?.kind, "melee");
  assert.match(onBack.live, /Có thể chặn/);
  const blocked = D.assignBlock(onBack, uid(s, 1, 0));
  assert.equal(blocked.hold?.blocker, uid(s, 1, 0));
  assert.match(D.assignBlock(onBack, uid(s, 1, 4)).live, /hàng sau không chặn/i);
  const traded = D.passResponse(blocked);
  assert.equal(at(traded, 1, 3).hp, 9, "quái hàng sau không bị đánh");
  assert.equal(traded.counterAsk?.uid, uid(s, 1, 0), "quái chặn còn sống được Trả đòn");
  const onFront = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 1));
  assert.match(D.assignBlock(onFront, uid(s, 1, 0)).live, /hàng trước thì không ai chặn hộ/);
});

test("Ngăn chặn phòng ngự: dùng sau khi quái lao ra chặn; quái bị chọn bỏ chặn, không che và không ai che cho nó tới hết vòng", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { hp: 20, maxHp: 20 }], 1: ["rong-con"] }, { 0: ["may-chem", { hp: 20, maxHp: 20 }], 1: ["kizuran", { hp: 20, maxHp: 20 }], 3: ["rong-con", { hp: 20, maxHp: 20 }] });
  s = D.testGrant(s, 0, "ngan-chan-phong-ngu", false);
  s = D.endTurn(D.endTurn(s));
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })), turn: 0, round: 0 };
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 3));
  const idx = swung.players[0].hand.indexOf("ngan-chan-phong-ngu");
  assert.equal(swung.hold?.priority, 1, swung.live);
  assert.deepEqual(D.shelterPicks(swung), [], "chưa ai chặn thì chưa có ai để chọn");
  const blocked = D.assignBlock(swung, uid(s, 1, 0));
  assert.equal(blocked.hold?.blocker, uid(s, 1, 0), blocked.live);
  assert.deepEqual([...D.shelterPicks(blocked)].sort(), [uid(s, 1, 0), uid(s, 1, 3)].sort(), "chọn được quái chặn hoặc quái được che");
  // Pick the blocker: it no longer blocks, and cannot cover again this round.
  const a = D.castSpell(blocked, idx, uid(s, 1, 0));
  assert.equal(a.hold?.blocker ?? null, null, a.live);
  assert.equal(at(a, 1, 0).noBlock, true);
  assert.match(D.assignBlock(a, uid(s, 1, 0)).live, /không chặn được/i);
  // Pick the one covered: nobody covers it any more, the hit stands on it.
  const b = D.castSpell(blocked, idx, uid(s, 1, 3));
  assert.equal(b.hold?.blocker ?? null, null);
  assert.equal(at(b, 1, 3).noCover, true);
  assert.match(D.assignBlock(b, uid(s, 1, 1)).live, /không được che chắn/);
});

test("đánh người chơi: hàng trước chặn, chặn xong được Trả đòn", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 10 }] }, { 0: ["khong-lo-mot-mat", { atk: 2, def: 0, hp: 9 }] });
  const swung = D.attackFace(s, uid(s, 0, 0));
  const blocked = D.assignBlock(swung, uid(s, 1, 0));
  const done = D.passResponse(blocked);
  assert.equal(done.players[1].hp, s.players[1].hp);
  assert.equal(done.counterAsk?.uid, uid(s, 1, 0));
});

test("kỹ năng gây sát thương chỉ người giữ token dùng; kỹ năng tự do vẫn dùng", () => {
  let s = board({ 0: ["rong-con"] }, { 0: ["khong-lo-mot-mat", { hp: 20 }] }, { round: 1 });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3 })) };
  const denied = D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0);
  assert.match(denied.live, /Chưa đến vòng/);
  const allowed = D.declareSkill({ ...s, round: 0 }, uid(s, 0, 0), uid(s, 1, 0), 0);
  assert.equal(allowed.step, "respond");
  const done = D.passResponse(allowed);
  assert.equal(done.turn, 1, "kỹ năng xong quyền sang đối thủ");
  assert.ok(at(done, 0, 0).used);
});

test("Vòng xoáy bảo hộ chặn đòn và kết thúc vòng", () => {
  let s = board({ 0: ["khong-lo-mot-mat"] }, {});
  s = D.testGrant(s, 1, "vong-xoay-bao-ho", false);
  const swung = D.attackFace(s, uid(s, 0, 0));
  const cast = D.castSpell(swung, swung.players[1].hand.indexOf("vong-xoay-bao-ho"));
  assert.equal(cast.round, 1);
  assert.equal(cast.players[1].hp, s.players[1].hp);
});

test("Gương phòng hộ nằm ngang tự dựng khi bị đánh: đối thủ OK rồi chủ gương OK mới chặn, cướp nửa chỉ số, không tốn lượt", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 4, def: 2, mdef: 2, hp: 10, maxHp: 10 }] }, { 0: ["may-chem", { hp: 20, maxHp: 20 }] });
  s = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, mirror: 2 } : p)) };
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(swung.hold?.mirror, "up", swung.live);
  assert.equal(swung.hold?.priority, 0, "gương dựng là hành động của chủ gương, quyền sang bên đánh");
  const set = D.passResponse(swung);
  assert.equal(set.step, "respond", "chưa nổ");
  assert.equal(set.hold?.mirror, "set");
  assert.equal(set.hold?.priority, 1);
  const done = D.passResponse(set);
  assert.equal(done.step, "main");
  assert.equal(at(done, 1, 0).hp, 20, "quái bị đánh không mất máu");
  assert.equal(at(done, 0, 0).atk, 2, "kẻ đánh còn nửa công");
  assert.equal(done.players[1].mirror, 2, "chặn không tốn lượt");
  // Đánh vào người chơi cũng bị chặn; kỹ năng thì không.
  const face = D.passResponse(D.passResponse(D.attackFace(s, uid(s, 0, 0))));
  assert.equal(face.players[1].hp, s.players[1].hp);
});

test("Gương phòng hộ dùng từ tay lúc bị đánh: dựng lên, đặt 3 lượt, chuỗi qua 2 lần OK", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 4, def: 2, mdef: 2, hp: 10, maxHp: 10 }] }, { 0: ["may-chem", { hp: 20, maxHp: 20 }] });
  s = D.testGrant(s, 1, "guong-phong-ho", false);
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(swung.hold?.priority, 1);
  const cast = D.castSpell(swung, swung.players[1].hand.indexOf("guong-phong-ho"));
  assert.equal(cast.players[1].mirror, 3, cast.live);
  assert.equal(cast.hold?.mirror, "up");
  assert.equal(cast.hold?.priority, 0);
  const done = D.passResponse(D.passResponse(cast));
  assert.equal(at(done, 1, 0).hp, 20);
  assert.equal(at(done, 0, 0).atk, 2);
});

test("Phục kích chặn kỹ năng gây sát thương, quái chọn đánh trả kẻ dùng; không dùng được với đòn đánh thường", () => {
  let s = board({ 0: ["rong-con", { hp: 20, maxHp: 20, def: 0, mdef: 0 }], 1: ["khong-lo-mot-mat", { atk: 3 }] }, { 0: ["may-chem", { hp: 20, maxHp: 20, def: 0, mdef: 0, atk: 3 }] });
  s = D.testGrant(s, 1, "phuc-kich", false);
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const breath = D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0);
  assert.equal(breath.step, "respond", breath.live);
  const waiting = D.castSpell(breath, breath.players[1].hand.indexOf("phuc-kich"), uid(s, 1, 0));
  assert.equal(waiting.pending?.kind, "beam", "Phục kích chờ trong chuỗi, chưa nổ");
  assert.deepEqual(waiting.hold?.ambush, { ally: uid(s, 1, 0), foe: uid(s, 0, 0) }, waiting.live);
  assert.equal(waiting.hold?.priority, 0, "quyền sang bên dùng kỹ năng");
  assert.equal(at(waiting, 0, 0).hp, 20);
  const cast = D.passResponse(waiting);
  assert.equal(cast.pending ?? null, null, cast.live);
  assert.equal(at(cast, 1, 0).hp, 20, "kỹ năng bị chặn");
  assert.ok(at(cast, 0, 0).hp < 20, "kẻ dùng kỹ năng bị đánh trả");
  const swung = D.attackMonster(s, uid(s, 0, 1), uid(s, 1, 0));
  const refused = D.castSpell(swung, swung.players[1].hand.indexOf("phuc-kich"), uid(s, 1, 0));
  assert.equal(refused.pending?.kind, "melee", "đòn đánh thường không bị Phục kích chặn");
});

test("Cỗ máy thời gian chờ trong chuỗi, chỉ lùi quái khi chuỗi nổ", () => {
  let s = board({ 0: ["rong-con", { hp: 20, maxHp: 20, def: 0, mdef: 0 }] }, { 0: ["khong-lo-mot-mat", { hp: 20, maxHp: 20, def: 0, mdef: 0 }] });
  s = D.testGrant(s, 1, "co-may-thoi-gian", false);
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const ally = uid(s, 1, 0);
  s = { ...s, born: { [ally]: { mon: { ...at(s, 1, 0), def: 5, mdef: 5 }, slot: 0 } } };
  const breath = D.declareSkill(s, uid(s, 0, 0), ally, 0);
  assert.equal(breath.step, "respond", breath.live);
  const waiting = D.castSpell(breath, breath.players[1].hand.indexOf("co-may-thoi-gian"), ally);
  assert.deepEqual(waiting.hold?.rewind, { ally }, waiting.live);
  assert.equal(at(waiting, 1, 0).def, 0, "chưa lùi khi còn chờ");
  assert.equal(waiting.hold?.priority, 0, "quyền sang bên dùng kỹ năng");
  const landed = D.passResponse(waiting);
  assert.equal(at(landed, 1, 0).def, 5, landed.live);
  assert.ok(!landed.hold?.rewind, "đã lùi xong");
});

test("Giáp cơ khí buff và so công ngay lúc dùng: đủ công thì phản, không đủ thì kỹ năng vẫn vào", () => {
  const make = (atk) => {
    let s = board({ 0: ["rong-con", { hp: 20, maxHp: 20, def: 0, mdef: 0 }] }, { 0: ["khong-lo-mot-mat", { hp: 20, maxHp: 20, def: 0, mdef: 0, atk }] });
    s = D.testGrant(s, 1, "giap-co-khi", false);
    s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
    const breath = D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0);
    return D.castSpell(breath, breath.players[1].hand.indexOf("giap-co-khi"), uid(s, 1, 0));
  };
  const strong = make(10);
  assert.equal(at(strong, 1, 0).atk, 12, "tăng ngay lúc dùng");
  assert.equal(strong.pending?.back, true, "đủ công: phản ngay");
  const weak = make(0);
  assert.equal(at(weak, 1, 0).atk, 2);
  assert.ok(!weak.pending?.back, "không đủ công: không phản");
});

test("Phục kích chặn cả kỹ năng nhiều mục tiêu (Con nước lớn tàn phá)", () => {
  const tough = { hp: 40, maxHp: 40, def: 0, mdef: 0 };
  let s = board({ 1: ["trai-tim-hai-long", { hp: 30, maxHp: 30, def: 0 }] }, { 0: ["khong-lo-mot-mat", tough], 1: ["may-chem", tough], 3: ["kazura", tough] });
  s = D.testGrant(s, 1, "phuc-kich", false);
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const staged = D.stageHold(D.declareSkill(s, uid(s, 0, 1), uid(s, 1, 3), 1));
  const { sure } = spreadWith(staged, (row) => row.length >= 2);
  const waiting = D.castSpell(sure, sure.players[1].hand.indexOf("phuc-kich"), uid(s, 1, 1));
  assert.ok(waiting.hold?.ambush, waiting.live);
  const done = D.passResponse(waiting);
  for (const slot of [0, 1, 3]) assert.equal(at(done, 1, slot).hp, 40, "không nhánh nào trúng");
  assert.ok(at(done, 0, 1).hp < 30, "kẻ dùng kỹ năng bị đánh trả");
});

test("Vs Máy: máy được Trả đòn thì tự trả", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 10 }] }, { 0: ["khong-lo-mot-mat", { atk: 4, def: 0, hp: 20 }] }, { mode: "ai" });
  const done = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  assert.equal(done.counterAsk, null);
  assert.ok(at(done, 0, 0).hp < 10);
});

test("Trả đòn bằng kỹ năng (Rồng con dùng Hơi thở rồng), xong quyền ở bên vừa trả", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 2, def: 0, mdef: 0, hp: 20, maxHp: 20 }] }, { 0: ["rong-con", { hp: 20, maxHp: 20, def: 0 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3 })) };
  const open = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  assert.equal(open.counterAsk?.uid, uid(s, 1, 0));
  const declared = D.declareSkill(open, uid(s, 1, 0), uid(s, 0, 0), 0);
  assert.equal(declared.step, "main", "Trả đòn đánh ngay, không qua hàng chờ: " + declared.live);
  assert.equal(declared.counterAsk, null);
  const done = declared;
  assert.ok(at(done, 0, 0).hp < 20, "kẻ đánh trúng hơi thở");
  assert.equal(done.counterAsk ?? null, null, "không trả đòn ngược lại");
  assert.equal(done.turn, 1);
  assert.equal(done.countering ?? null, null);
});

test("kỹ năng nhắm quái hàng sau: hàng trước chặn thay", () => {
  let s = board({ 0: ["rong-con"] }, { 0: ["khong-lo-mot-mat", { hp: 20, maxHp: 20 }], 3: ["may-chem", { hp: 9 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3 })) };
  const declared = D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 3), 0);
  assert.equal(declared.pending?.kind, "beam");
  const blocked = D.assignBlock(declared, uid(s, 1, 0));
  assert.equal(blocked.hold?.blocker, uid(s, 1, 0), blocked.live);
  const done = D.passResponse(blocked);
  assert.equal(at(done, 1, 3).hp, 9);
  assert.ok(at(done, 1, 0).hp < 20);
});

test("hàng chờ: đòn đang xếp chờ xác nhận, đối thủ chưa chặn được; tick xong mới chặn và giải quyết", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 10 }] }, { 0: ["khong-lo-mot-mat", { atk: 2, def: 0, hp: 9 }] });
  const staged = D.stageHold(D.attackFace(s, uid(s, 0, 0)));
  assert.equal(staged.hold?.stage, true);
  assert.equal(D.passResponse(staged), staged, "chưa xác nhận thì chưa giải quyết");
  assert.equal(D.assignBlock(staged, uid(s, 1, 0)), staged, "chưa xác nhận thì đối thủ chưa chặn");
  const sure = D.confirmStage(staged);
  assert.equal(sure.hold?.stage, undefined);
  const blocked = D.assignBlock(sure, uid(s, 1, 0));
  assert.equal(blocked.hold?.blocker, uid(s, 1, 0));
  assert.equal(blocked.hold?.seed, sure.hold?.seed, "chặn giữ nguyên mầm quay");
  assert.equal(D.passResponse(blocked).players[1].hp, s.players[1].hp);
});

test("hàng chờ: hành động ngẫu nhiên quay lúc xác nhận, cùng mầm thì cùng kết quả", () => {
  let s = board({ 0: ["may-nem-bom-hinh-nhen"] }, { 0: ["khong-lo-mot-mat", { hp: 30, maxHp: 30, def: 0, mdef: 0 }], 1: ["khong-lo-mot-mat", { hp: 30, maxHp: 30, def: 0, mdef: 0 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const staged = D.stageHold(D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0));
  assert.equal(staged.step, "respond");
  const outcome = (seed) => {
    const done = D.passResponse(D.confirmStage(staged, seed));
    return `${done.players[1].field.map((m) => m?.hp ?? 0).join(",")}|${done.players[1].hp}`;
  };
  assert.equal(outcome(5), outcome(5));
  assert.ok(new Set([1, 2, 3, 4, 5, 6, 7, 8].map(outcome)).size > 1, "mầm khác thì có lúc khác");
});

/** A skill that lands on several, waiting to resolve, confirmed with the first seed where `want(hits)` holds. */
function spreadWith(staged, want) {
  for (let seed = 1; seed < 400; seed += 1) {
    const sure = D.confirmStage(staged, seed);
    const hits = D.spreadHits(sure);
    if (hits && want(hits)) return { sure, hits };
  }
  throw new Error("không tìm được mầm phù hợp");
}

test("chặn nhiều nhánh: Súng phóng lựu vào người chơi, quái hàng trước không bị trúng chặn nhánh vào người chơi", () => {
  const tough = { hp: 40, maxHp: 40, def: 0, mdef: 0 };
  let s = board({ 0: ["may-nem-bom-hinh-nhen"] }, { 0: ["khong-lo-mot-mat", tough], 1: ["may-chem", tough], 3: ["kazura", tough] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5, hp: 30 })) };
  const staged = D.stageHold(D.declareSkill(s, uid(s, 0, 0), null, 0));
  const guard = uid(s, 1, 1);
  const { sure } = spreadWith(staged, (hits) => hits.includes("face:1") && !hits.includes(guard) && !hits.includes(uid(s, 1, 3)) && hits.length >= 2);
  assert.match(D.assignCover(sure, guard, uid(s, 1, 3)).live, /Nhánh này không trúng ai|Quái/, "nhánh không trúng thì không chặn");
  const covered = D.assignCover(sure, guard, "face:1");
  assert.deepEqual(covered.hold?.covers, [{ blocker: guard, target: "face:1" }], covered.live);
  assert.match(D.assignCover({ ...covered, hold: { ...covered.hold, priority: 1 } }, guard, "face:1").live, /một nhánh|đã có/);
  const open = D.passResponse(D.passResponse({ ...covered, hold: { ...covered.hold, priority: 0 } }));
  const done = open.counterAsk ? D.pickCounter(open, "phys") : open;
  assert.equal(done.players[1].hp, 30, "người chơi không mất máu");
  assert.ok(at(done, 1, 1).hp < 40, "quái chặn chịu đòn thay");
});

test("chặn nhiều nhánh: Con nước lớn tàn phá, quái chặn chịu cả sát thương lẫn ướt; quái đang bị nhắm không chặn hộ", () => {
  const tough = { hp: 40, maxHp: 40, def: 0, mdef: 0 };
  let s = board({ 1: ["trai-tim-hai-long"] }, { 0: ["khong-lo-mot-mat", tough], 1: ["may-chem", tough], 3: ["kazura", tough] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const staged = D.stageHold(D.declareSkill(s, uid(s, 0, 1), uid(s, 1, 3), 1));
  assert.equal(staged.pending?.kind, "beam", staged.live);
  const { sure, hits } = spreadWith(staged, (row) => row.includes(uid(s, 1, 3)) && row.includes(uid(s, 1, 0)));
  assert.equal(hits.length, 2);
  assert.match(D.assignCover(sure, uid(s, 1, 0), uid(s, 1, 3)).live, /đang bị nhắm/);
  const covered = D.assignCover(sure, uid(s, 1, 1), uid(s, 1, 3));
  assert.equal(covered.hold?.covers?.length, 1, covered.live);
  let done = D.passResponse(covered);
  while (done.counterAsk) done = D.pickCounter(done, "phys");
  assert.equal(at(done, 1, 3).hp, 40, "Kazura không mất máu");
  assert.ok(at(done, 1, 1).hp < 40 && (at(done, 1, 1).wet ?? 0) > 0, "Máy chém chịu đòn và bị ướt");
  assert.ok(at(done, 1, 0).hp < 40, "nhánh kia vẫn trúng");
});

test("chặn nhiều nhánh: máy cho quái hàng trước không bị trúng chặn nhánh vào quái hàng sau sắp chết; con mắt tính cả quái chặn", () => {
  const tough = { hp: 40, maxHp: 40, def: 0, mdef: 0 };
  let s = board({ 1: ["trai-tim-hai-long"] }, { 0: ["khong-lo-mot-mat", tough], 1: ["may-chem", tough], 3: ["kazura", { hp: 2, maxHp: 2, def: 0, mdef: 0 }] }, { mode: "ai" });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5, hand: [], reserve: [], tolls: [] })) };
  const staged = D.stageHold(D.declareSkill(s, uid(s, 0, 1), uid(s, 1, 3), 1));
  const { sure } = spreadWith(staged, (row) => row.includes(uid(s, 1, 3)) && row.includes(uid(s, 1, 0)) && !row.includes(uid(s, 1, 1)));
  assert.equal(sure.hold?.priority, 1, sure.live);
  const act = B.brainChoose(sure);
  assert.deepEqual(act, ["cover", uid(s, 1, 1), uid(s, 1, 3)], JSON.stringify(act));
  const covered = B.runAct(sure, act);
  assert.equal(covered.hold?.covers?.length, 1, covered.live);
  const [seen] = P.queueRuns(covered, "answer", 1);
  assert.equal(at(seen, 1, 3)?.hp, 2, "xem trước: Kazura không mất máu");
  assert.ok(at(seen, 1, 1).hp < 40, "xem trước: Máy chém chịu đòn thay");
  // Máy chặn tối đa 1 nhánh.
  assert.notEqual(B.brainChoose({ ...covered, hold: { ...covered.hold, priority: 1 } })?.[0], "cover");
});

test("trả đòn kỹ năng nhiều mục tiêu: lần lượt từ trái sang phải, mỗi lần một quái", () => {
  const tough = { hp: 40, maxHp: 40, def: 0, mdef: 0, atk: 1 };
  let s = board({ 1: ["trai-tim-hai-long", { hp: 30, maxHp: 30, def: 0 }] }, { 0: ["khong-lo-mot-mat", tough], 1: ["may-chem", tough] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const staged = D.stageHold(D.declareSkill(s, uid(s, 0, 1), uid(s, 1, 1), 1));
  const { sure } = spreadWith(staged, (hits) => hits.length === 2);
  const first = D.passResponse(sure);
  assert.equal(first.counterAsk?.uid, uid(s, 1, 0), "quái bên trái trả đòn trước");
  const second = D.pickCounter(first, "phys");
  assert.equal(second.counterAsk?.uid, uid(s, 1, 1), "rồi tới quái bên phải");
  const done = D.pickCounter(second, "phys");
  assert.equal(done.counterAsk ?? null, null);
  assert.equal(at(done, 0, 1).hp, 28, "trúng 2 lần trả đòn");
});

test("trả đòn kỹ năng nhiều mục tiêu: kẻ phát động chết thì các lượt trả đòn còn lại huỷ", () => {
  const tough = { hp: 40, maxHp: 40, def: 0, mdef: 0, atk: 30 };
  let s = board({ 1: ["trai-tim-hai-long", { hp: 10, maxHp: 10, def: 0 }] }, { 0: ["khong-lo-mot-mat", tough], 1: ["may-chem", tough] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const staged = D.stageHold(D.declareSkill(s, uid(s, 0, 1), uid(s, 1, 1), 1));
  const { sure } = spreadWith(staged, (hits) => hits.length === 2);
  const first = D.passResponse(sure);
  const done = D.pickCounter(first, "phys");
  assert.equal(done.counterAsk ?? null, null, "không còn ai để trả đòn");
});

test("skill chậm: kỹ năng diện rộng không dùng để Trả đòn", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 2, def: 0, hp: 20, maxHp: 20 }] }, { 0: ["trai-tim-hai-long", { hp: 20, maxHp: 20, def: 0 }], 1: ["may-chem"] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const open = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  assert.equal(open.counterAsk?.uid, uid(s, 1, 0));
  assert.equal(D.slowSkill(open, uid(s, 1, 0), 1), true);
  assert.equal(D.slowSkill(open, uid(s, 1, 0), 0), false);
  assert.match(D.declareSkill(open, uid(s, 1, 0), uid(s, 0, 0), 1).live, /Kỹ năng chậm/);
  assert.ok(at(D.declareSkill(open, uid(s, 1, 0), uid(s, 0, 0), 0), 0, 0).hp < 20, "kỹ năng một mục tiêu vẫn trả đòn được");
});

test("Sừng lôi phá chỉ dùng trong vòng tấn công của mình", () => {
  let s = board({ 0: ["khong-lo-mot-mat"] }, { 0: ["khong-lo-mot-mat"] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5, hand: ["sung-loi-pha"], tolls: [false] })) };
  const off = D.castSpell({ ...s, round: 1 }, 0, uid(s, 0, 0));
  assert.match(off.live, /vòng tấn công/);
  assert.equal(at(off, 0, 0).horn ?? null, null);
  const on = D.castSpell(s, 0, uid(s, 0, 0));
  assert.ok(at(on, 0, 0).horn, on.live);
  // Chủ game 16/11: gắn sừng là +3 công ngay, không còn bảng chọn Lan / +3.
  assert.equal(at(on, 0, 0).atk, at(s, 0, 0).atk + 3);
  assert.ok(!at(on, 0, 0).hornNew);
});

const BIG = {
  monsters: ["khong-lo-mot-mat", "may-chem", "rong-con", "kazura", "kizuran", "ma-dao-si", "chien-binh-rong", "hiep-si-ho-ve", "hiep-si-cua-vua", "hiep-si-cua-hau", "my-dieu-nhan", "phu-thuy-ti-hon", "rong-boc-trung"],
  spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho", "phuc-kich", "guong-phong-ho", "hoan-doi", "virus-an-mon", "mua-ma-thuat"],
};
const cards = (p) => p.reserve.length + p.hand.length;

test("xấp chung: đầu trận 3 lá bất kỳ, thứ tự xấp khớp số lá", () => {
  let monstersSeen = 0;
  for (let n = 0; n < 400; n += 1) {
    const s = D.createDuel(BIG, "net");
    for (const p of s.players) {
      assert.equal(cards(p), 3);
      assert.equal(p.order.length, p.monsterDeck.length + p.spellDeck.length);
      assert.equal(p.order.filter((k) => k === "monster").length, p.monsterDeck.length);
      monstersSeen += p.reserve.length;
    }
  }
  const share = monstersSeen / (400 * 2 * 3);
  assert.ok(Math.abs(share - 13 / 20) < 0.05, `tỉ lệ quái trên tay đầu trận ${share.toFixed(3)} (mong 0.65)`);
});

test("rút bài: một nút, lấy đúng loại lá đầu xấp, không nhường quyền", () => {
  let s = D.createDuel(BIG, "test");
  s = { ...s, opening: false };
  for (let n = 0; n < 6; n += 1) {
    const me = s.players[0];
    const kind = me.order[0];
    const next = D.draw({ ...s, players: [{ ...me, draws: 0, orb: 3 }, s.players[1]] });
    const after = next.players[0];
    assert.equal(cards(after), cards(me) + 1);
    if (kind === "monster") assert.equal(after.reserve.length, me.reserve.length + 1);
    else assert.equal(after.hand.length, me.hand.length + 1);
    assert.equal(after.order.length, D.pileLeft(after));
    assert.equal(next.turn, 0);
    s = next;
  }
});

test("đổi bài đầu trận: lá mới lấy từ đầu xấp chung, vẫn 3 lá, lá bị đổi về xấp", () => {
  for (let n = 0; n < 200; n += 1) {
    const s = D.createDuel(BIG, "net");
    const p = s.players[0];
    const total = cards(p) + D.pileLeft(p);
    const pick = { reserve: p.reserve.map((_, i) => i), hand: p.hand.map((_, i) => i) };
    const swapped = D.openerSwap(s, 0, pick).players[0];
    assert.equal(cards(swapped), 3);
    assert.equal(cards(swapped) + D.pileLeft(swapped), total);
    assert.equal(swapped.order.length, D.pileLeft(swapped));
    const old = [...p.reserve.map((m) => m.id), ...p.hand];
    const now = [...swapped.reserve.map((m) => m.id), ...swapped.hand];
    assert.ok(now.every((id) => !old.includes(id)), "không rút lại đúng lá vừa đổi");
  }
});

test("luật bộ bài (04/12): 24–36 lá, quái và phép không bắt buộc số lá riêng", () => {
  assert.equal(C.deckLegal(16, 8), true, "bộ Fusion 24 lá");
  assert.equal(C.deckLegal(36, 0), true);
  assert.equal(C.deckLegal(0, 24), true, "không còn tối thiểu quái");
  assert.equal(C.deckLegal(15, 8), false, "23 lá");
  assert.equal(C.deckLegal(30, 7), false, "37 lá");
  assert.equal(C.DEFAULT_DECK.monsters.length + C.DEFAULT_DECK.spells.length, 24, "bộ khởi đầu = Fusion 24 lá");
});

test("Virus ăn mòn: chỉ dùng khi quái 1 sao có thể bị hạ; ăn mòn ngay, hoặc chờ trong chuỗi khi bên bị ăn mòn cầm Hấp thụ ma pháp", () => {
  const make = (atk, breaker) => {
    let s = board({ 0: ["khong-lo-mot-mat", { atk, hp: 20, maxHp: 20 }], 1: ["thuong-quan-long", { hp: 10, maxHp: 10, def: 0, mdef: 0 }] }, { 0: ["may-chem", { hp: 2, maxHp: 2, def: 0 }] });
    s = { ...s, players: s.players.map((p) => ({ ...p, hand: [], tolls: [] })) };
    s = D.testGrant(s, 1, "virus-an-mon", false);
    if (breaker) s = D.testGrant(s, 0, "hap-thu-ma-phap", false);
    s = D.endTurn(D.endTurn(s));
    s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 5, ...(i === 0 ? { monsterDeck: [], reserve: [] } : {}) })), turn: 0, round: 0 };
    const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
    assert.equal(swung.hold?.priority, 1, swung.live);
    return { s, swung, cast: D.castSpell(swung, swung.players[1].hand.indexOf("virus-an-mon"), null) };
  };
  const settle = (x) => {
    for (let i = 0; i < 6 && x.step === "respond" && !x.pending?.corrode; i++) x = D.passResponse(x);
    return x;
  };
  const weak = make(1, false);
  assert.equal(weak.cast.virusArm ?? null, null, "quái không thể bị hạ thì không dùng được");
  const now = make(9, false);
  assert.equal(now.cast.virusArm?.owner, 1, now.cast.live);
  const ate = settle(now.cast);
  assert.equal(ate.virus?.owner, 1, ate.live);
  assert.equal(at(ate, 0, 1).hp, 8, "4 sao: 2 sát thương chuẩn ngay");
  assert.match(ate.corrosions?.at(-1)?.line ?? "", /Virus ăn mòn Thương quản long/);
  const held = settle(make(9, true).cast);
  assert.equal(held.pending?.corrode?.uid, uid(held, 0, 1), held.live);
  assert.equal(held.hold?.priority, 0);
  assert.equal(at(held, 0, 1).hp, 10, "chưa ăn mòn khi còn chờ");
  const landed = D.passResponse(held);
  assert.equal(at(landed, 0, 1).hp, 8, landed.live);
  assert.equal(landed.step, "main");
  const cured = D.castSpell(held, held.players[0].hand.indexOf("hap-thu-ma-phap"), null);
  assert.equal(cured.virus ?? null, null, cured.live);
  assert.equal(at(cured, 0, 1).hp, 10);
});

test("Phản nguyền: lúc Virus ăn mòn chờ thì chuyển Virus sang người gửi; chỉ 1 đồng minh xấu thì không cần chọn", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 9, hp: 20, maxHp: 20 }], 1: ["thuong-quan-long", { hp: 10, maxHp: 10, def: 0, mdef: 0 }] }, { 0: ["may-chem", { hp: 2, maxHp: 2, def: 0 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, hand: [], tolls: [] })) };
  s = D.testGrant(s, 1, "virus-an-mon", false);
  s = D.testGrant(s, 0, "phan-nguyen", false);
  s = D.endTurn(D.endTurn(s));
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 5, ...(i === 0 ? { monsterDeck: [], reserve: [] } : {}) })), turn: 0, round: 0 };
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  let x = D.castSpell(swung, swung.players[1].hand.indexOf("virus-an-mon"), null);
  for (let i = 0; i < 6 && x.step === "respond" && !x.pending?.corrode; i++) x = D.passResponse(x);
  assert.ok(x.pending?.corrode, x.live);
  const turned = D.castSpell(x, x.players[0].hand.indexOf("phan-nguyen"), null);
  assert.equal(turned.virus?.owner, 0, turned.live);
  assert.equal(turned.step, "main");
  assert.equal(at(turned, 0, 1).hp, 10, "quái không bị ăn mòn");
  assert.match(D.castSpell(swung, 0, null).live, /./);
  const idle = D.castSpell({ ...s }, s.players[0].hand.indexOf("phan-nguyen"), null);
  assert.equal(idle.virus ?? null, null);
});

test("skill chậm vào hàng chờ: Lão hoá, Cường hoá (vòng quay sau chuỗi), Thổi bay; chỉ Hấp thụ hoá giải, không chặn", () => {
  const make = (mine, theirs) => {
    let s = board(mine, theirs);
    s = { ...s, players: s.players.map((p) => ({ ...p, hand: [], tolls: [] })) };
    s = D.endTurn(D.endTurn(s));
    return { ...s, players: s.players.map((p) => ({ ...p, orb: 6 })), turn: 0, round: 0 };
  };
  let s = make({ 0: ["phu-thuy-thoi-gian", { hp: 20, maxHp: 20 }] }, { 0: ["khong-lo-mot-mat", { atk: 9, def: 6, mdef: 6, hp: 20, maxHp: 20 }], 1: ["may-chem", { hp: 20, maxHp: 20 }] });
  const age = D.useSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0, true);
  assert.equal(age.step, "respond", age.live);
  assert.equal(age.pending?.kind, "beam");
  assert.equal(at(age, 1, 0).atk, 9, "chưa có tác dụng khi còn chờ");
  assert.match(D.assignBlock(age, uid(s, 1, 1)).live, /không chặn được/);
  const aged = D.passResponse(age);
  assert.ok(at(aged, 1, 0).atk < 9, aged.live);
  // Hấp thụ ma pháp hoá giải: nothing happens.
  const withAbsorb = D.testGrant(age, 1, "hap-thu-ma-phap", false);
  const eaten = D.castSpell(withAbsorb, withAbsorb.players[1].hand.indexOf("hap-thu-ma-phap"), null);
  assert.equal(eaten.step, "main", eaten.live);
  assert.equal(at(eaten, 1, 0).atk, 9);
  // Other answers are refused.
  const withMirror = D.testGrant(age, 1, "vong-xoay-bao-ho", false);
  assert.match(D.castSpell(withMirror, withMirror.players[1].hand.indexOf("vong-xoay-bao-ho"), null).live, /Hấp thụ ma pháp/);
  // Cường hoá: the wheel opens only once the chain is over, then lands.
  const boost = D.useSkill(s, uid(s, 0, 0), uid(s, 1, 0), 1, true);
  assert.equal(boost.step, "respond", boost.live);
  assert.equal(boost.wheel ?? null, null, "chưa quay khi còn chờ");
  const opened = D.passResponse(boost);
  assert.equal(opened.wheel?.sector, null, opened.live);
  assert.equal(at(opened, 1, 0).hp, 20);
  const pulled = D.pullWheel(opened);
  assert.notEqual(pulled.wheel?.sector, null);
  const landed = D.settleWheel(pulled);
  assert.equal(landed.wheel ?? null, null);
  const hit = pulled.wheel.sector % 3 === 0;
  if (hit) assert.ok(!at(landed, 1, 0), landed.live);
  else assert.ok(!at(landed, 0, 0), "trượt thì phù thuỷ tự huỷ");
  // Thổi bay (Mỹ điểu nhân) waits; then a spell leaves the foe's hand.
  s = make({ 0: ["my-dieu-nhan", { hp: 20, maxHp: 20, ...ALL_WIT }] }, { 0: ["khong-lo-mot-mat", { hp: 20, maxHp: 20 }] });
  s = D.testGrant(s, 1, "vong-xoay-bao-ho", false);
  const gust = D.useSkill(s, uid(s, 0, 0), null, 0);
  assert.equal(gust.step, "respond", gust.live);
  assert.equal(gust.players[1].hand.length, 1);
  assert.equal(D.passResponse(gust).players[1].hand.length, 0);
});

test("Dòng chảy thời gian (chủ game 07/12): trả 2 mana lúc xác nhận; vòng quay xong không trừ thêm; bị Hấp thụ ma pháp nuốt vẫn mất", () => {
  const make = () => {
    let s = board({ 0: ["phu-thuy-thoi-gian", { hp: 20, maxHp: 20 }] }, { 0: ["khong-lo-mot-mat", { hp: 20, maxHp: 20 }] });
    s = { ...s, players: s.players.map((p) => ({ ...p, hand: [], tolls: [] })) };
    s = D.endTurn(D.endTurn(s));
    return { ...s, players: s.players.map((p) => ({ ...p, orb: 6 })), turn: 0, round: 0 };
  };
  let s = make();
  const flow = D.useSkill(s, uid(s, 0, 0), null, 2, true);
  assert.equal(flow.step, "respond", flow.live);
  assert.equal(flow.players[0].orb, 4, "trả 2 mana lúc xác nhận");
  const opened = D.passResponse(flow);
  assert.ok(opened.wheel, opened.live);
  const landed = D.settleWheel(D.pullWheel(opened));
  assert.equal(landed.players[0].orb, 4, "không trừ thêm lúc nổ (trúng hay trượt)");
  s = make();
  const held = D.testGrant(D.useSkill(s, uid(s, 0, 0), null, 2, true), 1, "hap-thu-ma-phap", false);
  const eaten = D.castSpell(held, held.players[1].hand.indexOf("hap-thu-ma-phap"), null);
  assert.equal(eaten.step, "main", eaten.live);
  assert.equal(eaten.wheel ?? null, null);
  assert.equal(eaten.players[0].orb, 4, "vẫn mất 2 mana");
});

test("Hoa ăn thịt người chỉ hấp thụ ở vòng tấn công của mình", () => {
  let s = board({ 0: ["hoa-an-thit-nguoi", { hp: 3, maxHp: 3 }] }, { 0: ["khong-lo-mot-mat", { hp: 6, maxHp: 6 }] });
  // Round (token) belongs to the foe: the flower must not bite.
  const off = { ...s, turn: 0, round: 1 };
  const refused = D.useSkill(off, uid(off, 0, 0), uid(off, 1, 0), 0);
  assert.equal(at(refused, 1, 0).maxHp, 6, refused.live);
  assert.match(refused.live, /Chưa đến vòng/);
  // Its own round: the bite lands.
  const own = D.useSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0);
  assert.ok(at(own, 1, 0).maxHp < 6, own.live);
});

test("G8: Hoa ăn thịt người bị nguyền (lục vong tinh) chỉ cướp nửa máu tối đa", () => {
  const s = board({ 0: ["hoa-an-thit-nguoi", { hp: 3, maxHp: 3, curse: true }] }, { 0: ["khong-lo-mot-mat", { hp: 6, maxHp: 6 }] });
  let bit = D.useSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0);
  if (bit.step === "respond") bit = D.passResponse(bit);
  assert.equal(at(bit, 1, 0).maxHp, 5, bit.live);
  assert.equal(at(bit, 0, 0).maxHp, 4, bit.live);
});

test("Ong khổng lồ: Kim châm tê liệt và gây thêm 2 sát thương phép; chỉ ở vòng của mình", () => {
  const s = board({ 0: ["ong-khong-lo", { hp: 1, maxHp: 1 }] }, { 0: ["khong-lo-mot-mat", { hp: 10, maxHp: 10, mdef: 0 }] });
  const off = { ...s, round: 1 };
  const refused = D.useSkill(off, uid(off, 0, 0), uid(off, 1, 0), 0);
  assert.equal(at(refused, 1, 0).stun, 0, refused.live);
  assert.match(refused.live, /Chưa đến vòng/);
  let fired = D.useSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0);
  if (fired.step === "respond") fired = D.passResponse(fired);
  assert.equal(at(fired, 1, 0).stun, 5, fired.live);
  assert.equal(at(fired, 1, 0).hp, 8, fired.live);
});

// Hộp ma thuật (chủ game 02/11)
function boxBoard(foeStats = {}) {
  const tough = { hp: 20, maxHp: 20, def: 0, mdef: 0 };
  let s = board({ 0: ["rong-con", { ...tough }], 1: ["may-chem", { ...tough, ...foeStats }] }, { 0: ["khong-lo-mot-mat", { ...tough }] });
  s = D.testGrant(s, 1, "hop-ma-thuat", false);
  return { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
}
const roundOver = (s) => {
  for (let i = 0; i < 6 && s.box; i += 1) s = D.endTurn(s);
  return s;
};

test("Hộp ma thuật siêu tốc: đổi chỗ 2 sân ngay, kỹ năng trúng quái địch; hết vòng về chỗ", () => {
  const s = boxBoard();
  const ally = uid(s, 1, 0);
  const enemy = uid(s, 0, 1);
  const breath = D.attackMonster(s, uid(s, 0, 0), ally);
  assert.equal(breath.step, "respond", breath.live);
  const swapped = D.castSpell(breath, breath.players[1].hand.indexOf("hop-ma-thuat"), enemy);
  assert.equal(at(swapped, 1, 0).uid, enemy, "đổi ngay lúc dùng");
  assert.equal(swapped.step, "respond", "kỹ năng vẫn chờ");
  const landed = D.passResponse(swapped);
  assert.equal(at(landed, 1, 0).uid, enemy, landed.live);
  assert.equal(at(landed, 1, 0).abroad, 0);
  assert.equal(at(landed, 0, 1).uid, ally);
  assert.equal(at(landed, 0, 1).abroad, 1);
  assert.ok(at(landed, 1, 0).hp < 20, "kỹ năng trúng quái địch ở ô đó");
  assert.equal(at(landed, 0, 1).hp, 20, "đồng minh không trúng");
  const home = roundOver({ ...landed, step: "main", pending: null, hold: null });
  assert.equal(home.box, null, home.live);
  assert.equal(at(home, 1, 0).uid, ally, rows(home).join(" | "));
  assert.equal(at(home, 0, 1).uid, enemy);
  assert.equal(at(home, 1, 0).abroad, undefined);
});

test("Hộp ma thuật dùng được với đòn đánh thường (chủ game 07/12)", () => {
  const s = boxBoard();
  const hit = D.attackMonster(s, uid(s, 0, 1), uid(s, 1, 0));
  assert.equal(hit.step, "respond", hit.live);
  assert.ok(D.boxAllies(hit, 1).includes(uid(s, 1, 0)));
  assert.ok(!D.boxFoes(hit, 1).includes(uid(s, 0, 1)), "quái đang đánh không là mục tiêu");
  const done = D.castSpell(hit, hit.players[1].hand.indexOf("hop-ma-thuat"), uid(s, 0, 0));
  assert.ok(done.hold?.box || done.box, done.live);
});

test("Quái ở sân lạ không tấn công, không dùng kỹ năng, không bị hiến tế", () => {
  const s = boxBoard();
  const ally = uid(s, 1, 0);
  const enemy = uid(s, 0, 1);
  const breath = D.attackMonster(s, uid(s, 0, 0), ally);
  const landed = D.passResponse(D.castSpell(breath, breath.players[1].hand.indexOf("hop-ma-thuat"), enemy));
  const mine = { ...landed, step: "main", pending: null, hold: null, turn: 0, round: 0 };
  const swing = D.attackFace(mine, ally);
  assert.ok(!swing.pending, "quái của đối thủ đứng ở sân mình không tấn công được");
  const theirs = { ...landed, step: "main", pending: null, hold: null, turn: 1, round: 1 };
  const own = D.attackFace(theirs, enemy);
  assert.ok(!own.pending, "quái của mình ở sân bên kia không tấn công được");
  const skill = D.useSkill(mine, ally, null, 0);
  assert.equal(skill.players, mine.players, skill.live);
});

test("Một con chết: con kia về ô cũ, ô bên kia khoá tới hết vòng", () => {
  const s = boxBoard({ hp: 1, maxHp: 1 });
  const ally = uid(s, 1, 0);
  const enemy = uid(s, 0, 1);
  const breath = D.attackMonster(s, uid(s, 0, 0), ally);
  const landed = D.passResponse(D.castSpell(breath, breath.players[1].hand.indexOf("hop-ma-thuat"), enemy));
  assert.equal(at(landed, 1, 0)?.uid, ally, `${landed.live} | ${rows(landed).join(" | ")}`);
  assert.equal(at(landed, 1, 0).abroad, undefined);
  assert.equal(at(landed, 0, 1), null, "ô bên kia trống");
  assert.deepEqual(landed.box?.shut, { side: 0, slot: 1 });
  let mine = D.testGrant({ ...landed, step: "main", pending: null, hold: null, turn: 0, round: 0 }, 0, "may-chem", false);
  mine = { ...mine, players: mine.players.map((p) => ({ ...p, stars: 5, summons: 0 })) };
  const refused = D.summon(mine, mine.players[0].reserve.length - 1, 1);
  assert.equal(at(refused, 0, 1), null);
  assert.match(refused.live, /khoá tới hết vòng/);
  const after = roundOver(mine);
  assert.equal(after.box, null, "hết vòng mở ô");
});

test("Hộp ma thuật không chọn được chính quái đang tung đòn (chủ game 07/12)", () => {
  const s = boxBoard();
  const ally = uid(s, 1, 0);
  const caster = uid(s, 0, 0);
  const breath = D.attackMonster(s, caster, ally);
  assert.ok(!D.boxFoes(breath, 1).includes(caster));
  const tried = D.castSpell(breath, breath.players[1].hand.indexOf("hop-ma-thuat"), caster);
  assert.ok(!tried.box, tried.live);
});

test("Tủ ma thuật tử thần chỉ bắt đòn đánh thường, không bắt skill (chủ game 08/12)", () => {
  const s = boxBoard();
  const ally = uid(s, 1, 0);
  const breath = D.declareSkill(s, uid(s, 0, 0), ally, 0);
  assert.deepEqual(D.boxAllies(breath, 1), [], "skill không kích");
  const tried = D.castSpell(breath, breath.players[1].hand.indexOf("hop-ma-thuat"), uid(s, 0, 1));
  assert.ok(!tried.box, tried.live);
  const swing = D.attackMonster(s, uid(s, 0, 0), ally);
  assert.deepEqual(D.boxAllies(swing, 1), [ally], "đòn đánh thường kích");
});

// V3 (chủ game 04/11): Hấp thụ ma pháp nuốt phép nhanh và skill dạng phép vừa đáp; việc gốc chạy tiếp.
const withHand = (s, side, ids) => ids.reduce((acc, id) => D.testGrant(acc, side, id, false), s);
const rich = (s) => ({ ...s, players: s.players.map((p) => ({ ...p, orb: 8 })) });

test("Hấp thụ ma pháp nuốt Phục kích: kỹ năng vẫn vào, không ai đánh trả", () => {
  let s = board({ 0: ["rong-con", { hp: 20, maxHp: 20, def: 0, mdef: 0 }] }, { 0: ["khong-lo-mot-mat", { hp: 20, maxHp: 20, def: 0, mdef: 0, atk: 3 }] });
  // Tay chia sẵn ngẫu nhiên có thể đã có thêm 1 bản Hấp thụ ma pháp (bài chập chờn): dọn tay trước khi cấp lá.
  s = { ...s, players: s.players.map((p) => ({ ...p, hand: [], tolls: [] })) };
  s = rich(withHand(withHand(s, 1, ["phuc-kich"]), 0, ["hap-thu-ma-phap"]));
  const breath = D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0);
  const waiting = D.castSpell(breath, breath.players[1].hand.indexOf("phuc-kich"), uid(s, 1, 0));
  assert.equal(waiting.hold?.priority, 0);
  assert.ok(D.eatFor(waiting, 0), "bên dùng kỹ năng nuốt được Phục kích");
  const eaten = D.castSpell(waiting, waiting.players[0].hand.indexOf("hap-thu-ma-phap"));
  assert.equal(eaten.pending?.kind, "beam", eaten.live);
  assert.equal(eaten.hold?.ambush, undefined, "Phục kích mất");
  assert.equal(eaten.hold?.priority, 1, "bên bị đánh được đáp lại");
  assert.ok(!eaten.players[1].hand.includes("phuc-kich"), "lá Phục kích vẫn mất");
  assert.ok(!eaten.players[0].hand.includes("hap-thu-ma-phap"));
  const done = D.passResponse(eaten);
  assert.ok(at(done, 1, 0).hp < 20, `kỹ năng vào: ${done.live}`);
  assert.equal(at(done, 0, 0).hp, 20, "không bị đánh trả");
});

test("Hấp thụ ma pháp nuốt Gương phòng hộ (từ tay và dựng sẵn): đòn đánh vẫn vào", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 4, def: 2, mdef: 2, hp: 10, maxHp: 10 }] }, { 0: ["may-chem", { hp: 20, maxHp: 20, def: 0 }] });
  s = rich(withHand(withHand(s, 1, ["guong-phong-ho"]), 0, ["hap-thu-ma-phap"]));
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  const cast = D.castSpell(swung, swung.players[1].hand.indexOf("guong-phong-ho"));
  const eaten = D.castSpell(cast, cast.players[0].hand.indexOf("hap-thu-ma-phap"));
  assert.equal(eaten.hold?.mirror, undefined, eaten.live);
  assert.equal(eaten.players[1].mirror ?? 0, 0, "không còn gương 3 lượt");
  const done = D.passResponse(eaten);
  assert.ok(at(done, 1, 0).hp < 20, done.live);
  assert.ok(at(done, 0, 0).atk > 2, "kẻ đánh không mất nửa công");
  // Gương dựng sẵn.
  let t = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, mirror: 2 } : p)) };
  const up = D.attackMonster(t, uid(t, 0, 0), uid(t, 1, 0));
  assert.equal(up.hold?.mirror, "up");
  const gone = D.castSpell(up, up.players[0].hand.indexOf("hap-thu-ma-phap"));
  assert.equal(gone.hold?.mirror, undefined, gone.live);
  assert.equal(gone.players[1].mirror, 0);
  const hit = D.passResponse(gone);
  assert.ok(at(hit, 1, 0).hp < 20, hit.live);
});

test("Hấp thụ ma pháp nuốt Vòng nguyền rủa ác ma: đòn đánh tiếp tục, kẻ đánh không bị nguyền", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 4, def: 2, mdef: 2, hp: 10, maxHp: 10 }] }, { 0: ["may-chem", { hp: 20, maxHp: 20, def: 0 }] });
  s = rich(withHand(withHand(s, 1, ["vong-nguyen-rua-ac-ma"]), 0, ["hap-thu-ma-phap"]));
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  const cursed = D.castSpell(swung, swung.players[1].hand.indexOf("vong-nguyen-rua-ac-ma"));
  const eaten = D.castSpell(cursed, cursed.players[0].hand.indexOf("hap-thu-ma-phap"));
  assert.equal(eaten.pending?.kind, "melee", eaten.live);
  const done = D.passResponse(eaten);
  assert.ok(at(done, 1, 0).hp < 20, done.live);
  assert.ok(!at(done, 0, 0).curse, "không bị nguyền");
});

test("Hấp thụ ma pháp không dùng được khi không có gì để nuốt (đòn đánh thường)", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 4 }] }, { 0: ["may-chem", { hp: 20, maxHp: 20 }] });
  s = rich(withHand(s, 1, ["hap-thu-ma-phap"]));
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.ok(!D.eatFor(swung, 1));
  const tried = D.castSpell(swung, swung.players[1].hand.indexOf("hap-thu-ma-phap"));
  assert.ok(tried.players[1].hand.includes("hap-thu-ma-phap"), "lá còn trên tay");
});

test("keyword chặn: Siêu tốc, Bọc thép, Khổng lồ, Nanh vuốt", () => {
  const base = () => {
    let s = board({ 0: ["may-chem", { atk: 3, hp: 10 }] }, { 0: ["rong-con", { atk: 2, def: 1, mdef: 1, hp: 4 }], 1: ["rong-con", { atk: 5, def: 2, mdef: 2, hp: 6 }] });
    s = D.endTurn(D.endTurn(s));
    return { ...s, turn: 0, round: 0 };
  };
  withKeywords("may-chem", ["sieu-toc"], () => {
    const s = base();
    const swung = D.attackFace(s, uid(s, 0, 0));
    assert.match(D.assignBlock(swung, uid(s, 1, 1)).live, /Siêu tốc/);
  });
  withKeywords("may-chem", ["boc-thep"], () => {
    const s = base();
    const swung = D.attackFace(s, uid(s, 0, 0));
    assert.match(D.assignBlock(swung, uid(s, 1, 0)).live, /Bọc thép/);
    assert.equal(D.assignBlock(swung, uid(s, 1, 1)).hold?.blocker, uid(s, 1, 1));
  });
  withKeywords("may-chem", ["khong-lo"], () => {
    const s = base();
    const swung = D.attackFace(s, uid(s, 0, 0));
    assert.match(D.assignBlock(swung, uid(s, 1, 0)).live, /Khổng lồ/);
    assert.equal(D.assignBlock(swung, uid(s, 1, 1)).hold?.blocker, uid(s, 1, 1));
  });
  withKeywords("may-chem", ["nanh-vuot"], () => {
    const s = base();
    const swung = D.attackFace(s, uid(s, 0, 0));
    assert.match(D.assignBlock(swung, uid(s, 1, 0)).live, /Nanh vuốt/);
    assert.equal(D.assignBlock(swung, uid(s, 1, 1)).hold?.blocker, uid(s, 1, 1));
  });
  const s = base();
  assert.equal(D.assignBlock(D.attackFace(s, uid(s, 0, 0)), uid(s, 1, 0)).hold?.blocker, uid(s, 1, 0), "không keyword thì chặn như thường");
});

test("keyword Luồn lách 2: số quái được chặn = số quái hàng trước trừ 2", () => {
  const make = (front) => {
    const theirs = {};
    for (let i = 0; i < front; i += 1) theirs[i] = ["rong-con", { atk: 2, def: 1, hp: 6 }];
    let s = board({ 0: ["may-chem", { atk: 3, hp: 10 }] }, theirs);
    s = D.endTurn(D.endTurn(s));
    return { ...s, turn: 0, round: 0 };
  };
  withKeywords("may-chem", ["luon-lach-2"], () => {
    const two = make(2);
    assert.match(D.assignBlock(D.attackFace(two, uid(two, 0, 0)), uid(two, 1, 0)).live, /Luồn lách 2/);
    const three = make(3);
    assert.equal(D.assignBlock(D.attackFace(three, uid(three, 0, 0)), uid(three, 1, 0)).hold?.blocker, uid(three, 1, 0));
  });
});

test("keyword Đòn đánh phép: đòn đánh thường trừ thủ phép, không trừ thủ", () => {
  const make = () => {
    let s = board({ 0: ["may-chem", { atk: 4, hp: 10 }] }, { 0: ["rong-con", { atk: 0, def: 3, mdef: 0, hp: 9, maxHp: 9 }] });
    s = D.endTurn(D.endTurn(s));
    return { ...s, turn: 0, round: 0 };
  };
  const plain = make();
  const a = D.passResponse(D.attackMonster(plain, uid(plain, 0, 0), uid(plain, 1, 0)));
  assert.equal(at(a, 1, 0).hp, 8, "thường: 4 công trừ 3 thủ");
  withKeywords("may-chem", ["phep"], () => {
    const s = make();
    const b = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
    assert.equal(at(b, 1, 0).hp, 5, `phép: 4 sát thương phép, thủ phép 0 (${b.live})`);
  });
});

test("keyword Xuyên chặn: hạ quái thì sát thương thừa vào người chơi", () => {
  const make = () => {
    let s = board({ 0: ["may-chem", { atk: 9, hp: 10 }] }, { 0: ["rong-con", { atk: 0, def: 0, mdef: 0, hp: 2, maxHp: 2 }] });
    s = D.endTurn(D.endTurn(s));
    return { ...s, turn: 0, round: 0 };
  };
  const plain = make();
  const hp = plain.players[1].hp;
  const a = D.passResponse(D.attackMonster(plain, uid(plain, 0, 0), uid(plain, 1, 0)));
  assert.equal(a.players[1].hp, hp, "không keyword thì người chơi không mất máu");
  withKeywords("may-chem", ["dam-xuyen"], () => {
    const s = make();
    const b = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
    assert.equal(b.players[1].hp, hp - 7, b.live);
    assert.match(b.live, /Xuyên chặn gây 7/);
  });
});

test("Hộ vệ: chặn được kẻ có Siêu tốc; đứng hàng nào cũng đỡ được", () => {
  const base = () => {
    let s = board({ 0: ["may-chem", { atk: 3, hp: 10 }] }, { 0: ["rong-con", { atk: 2, def: 1, mdef: 1, hp: 4 }] });
    s = D.endTurn(D.endTurn(s));
    return { ...s, turn: 0, round: 0 };
  };
  withKeywords("may-chem", ["sieu-toc"], () => {
    const plain = base();
    assert.match(D.assignBlock(D.attackFace(plain, uid(plain, 0, 0)), uid(plain, 1, 0)).live, /Siêu tốc/);
    withKeywords("rong-con", ["ho-ve"], () => {
      const s = base();
      const blocked = D.assignBlock(D.attackFace(s, uid(s, 0, 0)), uid(s, 1, 0));
      assert.equal(blocked.hold?.blocker, uid(s, 1, 0), blocked.live);
    });
  });
  let s = board({}, {});
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 8, flask: 0, stars: 4 })) };
  // Hiệp sĩ hộ vệ bỏ keyword Hộ vệ (chủ game 17/12): lá còn keyword này là Lính chiến đá khổng lồ.
  s = D.testGrant(s, 0, "linh-chien-da-khong-lo", false);
  const index = s.players[0].reserve.findIndex((p) => p.id === "linh-chien-da-khong-lo");
  assert.ok(D.summon(s, index, 3).players[0].field[3], "Hộ vệ đứng được hàng sau");
  // Hộ vệ ở hàng sau đỡ cho người chơi và cho quái hàng trước.
  withKeywords("rong-con", ["ho-ve"], () => {
    let b = board({ 0: ["may-chem", { atk: 3, hp: 10 }] }, { 0: ["khong-lo-mot-mat", { hp: 9, maxHp: 9 }], 3: ["rong-con", { hp: 9, maxHp: 9 }] });
    b = { ...D.endTurn(D.endTurn(b)), turn: 0, round: 0 };
    const guard = uid(b, 1, 3);
    const face = D.assignBlock(D.attackFace(b, uid(b, 0, 0)), guard);
    assert.equal(face.hold?.blocker, guard, face.live);
    const front = D.assignBlock(D.attackMonster(b, uid(b, 0, 0), uid(b, 1, 0)), guard);
    assert.equal(front.hold?.blocker, guard, front.live);
  });
  // Hiệp sĩ hộ vệ cũng đứng được hàng sau.
  let k = board({}, {});
  k = { ...k, players: k.players.map((p) => ({ ...p, orb: 8, flask: 0, stars: 4 })) };
  k = D.testGrant(k, 0, "hiep-si-ho-ve", false);
  const ki = k.players[0].reserve.findIndex((p) => p.id === "hiep-si-ho-ve");
  assert.ok(D.summon(k, ki, 3).players[0].field[3], "hiệp sĩ hộ vệ đứng được hàng sau");
});

/** Bỏ hộp hỏi giải phóng cầu ma lực (mana đầy) để bài thử đi tiếp. */
const calm = (s) => ({ ...s, gemCap: null, gemWarn: null });

test("Tháo vát: đánh 2 lần mỗi vòng, lần 3 không được", () => {
  const make = () => {
    let s = board({ 0: ["may-chem", { atk: 1, hp: 10 }] }, { 3: ["rong-con", { hp: 9 }] });
    s = D.endTurn(D.endTurn(s));
    return { ...s, turn: 0, round: 0 };
  };
  const twice = (s) => {
    const a = D.passResponse(D.attackFace(s, uid(s, 0, 0)));
    assert.equal(a.turn, 1, a.live);
    const back = calm(D.endTurn(calm(a)));
    assert.equal(back.turn, 0, back.live);
    return back;
  };
  const plain = twice(make());
  assert.notEqual(D.attackFace(plain, uid(plain, 0, 0)).pending?.kind, "face", "không keyword: chỉ 1 lần");
  withKeywords("may-chem", ["thao-vat"], () => {
    const back = twice(make());
    const second = D.attackFace(back, uid(back, 0, 0));
    assert.equal(second.pending?.kind, "face", second.live);
    const third = calm(D.endTurn(calm(D.passResponse(second))));
    assert.equal(third.turn, 0, third.live);
    assert.notEqual(D.attackFace(third, uid(third, 0, 0)).pending?.kind, "face", "lần 3 không được");
  });
});

test("Đá tảng: đánh bằng 70% máu, bị đánh trả cùng lúc; bị đánh thì phản đòn", () => {
  withKeywords("may-chem", ["da-tang"], () => {
    let s = board({ 0: ["may-chem", { atk: 0, def: 0, mdef: 0, hp: 10, maxHp: 10 }] }, { 0: ["rong-con", { atk: 3, def: 0, mdef: 0, hp: 20, maxHp: 20 }] });
    s = D.endTurn(D.endTurn(s));
    s = { ...s, turn: 0, round: 0 };
    const hit = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
    assert.equal(at(hit, 1, 0).hp, 13, hit.live);
    assert.equal(at(hit, 0, 0).hp, 7, "mục tiêu đánh trả cùng lúc");
    assert.ok(!hit.counterAsk, "không Trả đòn riêng");
    let t = board({ 0: ["khong-lo-mot-mat", { atk: 6, def: 0, mdef: 0, hp: 20, maxHp: 20 }] }, { 0: ["may-chem", { atk: 0, def: 2, mdef: 0, hp: 8, maxHp: 8 }] });
    t = D.endTurn(D.endTurn(t));
    t = { ...t, turn: 0, round: 0 };
    const struck = D.passResponse(D.attackMonster(t, uid(t, 0, 0), uid(t, 1, 0)));
    assert.equal(at(struck, 1, 0).hp, 4, struck.live);
    assert.equal(at(struck, 0, 0).hp, 16, "phản 2 chặn + 2 (25% của 8)");
  });
});

test("Trang bị: cộng chỉ số, quái rời sân thì về tay, lần 2 thêm 1 mana rồi mất hẳn", () => {
  const card = C.spellCard("mua-ma-thuat");
  const saved = { gear: card.gear, effect: card.effect };
  card.gear = true;
  card.effect = "+2 công, +3 máu";
  try {
    let s = board({ 0: ["rong-con", { atk: 1, def: 0, mdef: 0, hp: 2, maxHp: 2 }], 1: ["rong-con", { atk: 1, def: 0, mdef: 0, hp: 2, maxHp: 2 }] }, { 0: ["khong-lo-mot-mat", { atk: 30, hp: 30, maxHp: 30 }] });
    s = D.endTurn(D.endTurn(s));
    s = rich(withHand({ ...s, turn: 0, round: 0 }, 0, ["mua-ma-thuat"]));
    const orb = s.players[0].orb;
    const worn = D.castSpell(s, s.players[0].hand.indexOf("mua-ma-thuat"), uid(s, 0, 0));
    assert.equal(at(worn, 0, 0).atk, 3, worn.live);
    assert.equal(at(worn, 0, 0).hp, 5);
    assert.equal(at(worn, 0, 0).maxHp, 5);
    assert.equal(worn.players[0].orb, orb - card.gems);
    assert.ok(!worn.players[0].hand.includes("mua-ma-thuat"));
    const kill = (state, slot) => {
      let r = state.turn === 1 ? calm(D.endTurn(state)) : state;
      r = r.turn === 0 ? calm(D.endTurn(r)) : r;
      if (r.round !== 1) r = calm(D.endTurn(calm(D.endTurn(r))));
      assert.equal(r.round, 1, r.live);
      r = { ...r, turn: 1 };
      return D.passResponse(D.attackMonster(r, uid(r, 1, 0), uid(r, 0, slot)));
    };
    const dead = kill(worn, 0);
    assert.equal(at(dead, 0, 0), null, dead.live);
    const i = dead.players[0].hand.indexOf("mua-ma-thuat");
    assert.ok(i >= 0, "về tay");
    assert.equal(dead.players[0].tolls[i], true, "lần sau thêm 1 mana");
    let again = { ...rich(dead), turn: 0, round: 0, step: "main", pending: null, hold: null, skipped: [false, false] };
    const orb2 = again.players[0].orb;
    const worn2 = D.castSpell(again, i, uid(again, 0, 1));
    assert.equal(at(worn2, 0, 1).atk, 3, worn2.live);
    assert.equal(worn2.players[0].orb, orb2 - card.gems - 1);
    const dead2 = kill(worn2, 1);
    assert.equal(at(dead2, 0, 1), null, dead2.live);
    assert.ok(!dead2.players[0].hand.includes("mua-ma-thuat"), "lần 2 rời sân thì mất hẳn");
  } finally {
    card.gear = saved.gear;
    card.effect = saved.effect;
  }
});

test("Hoán đổi: chọn lá dự bị không đủ điều kiện thì vẫn còn quái bị nhắm, không đứng yên", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 4 }] }, { 0: ["may-chem", { hp: 20, maxHp: 20 }], 1: ["may-chem", { hp: 20, maxHp: 20 }] });
  s = rich(withHand(s, 1, ["hoan-doi", "thuong-quan-long"]));
  s = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, stars: 0 } : p)) };
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  const cast = D.castSpell(swung, swung.players[1].hand.indexOf("hoan-doi"), uid(s, 1, 0));
  assert.ok(cast.swap?.locked, "Hoán đổi mở bước chọn");
  const bench = cast.players[1].reserve.findIndex((card) => card.id === "thuong-quan-long");
  assert.ok(bench >= 0, "lá dự bị 4 sao có trên tay");
  const refused = D.confirmSwap(cast, cast.swap.locked, `r:${bench}`);
  assert.equal(refused.swap?.locked, cast.swap.locked, "chọn sai vẫn giữ quái bị nhắm");
  const done = D.confirmSwap(refused, cast.swap.locked, `f:${uid(s, 1, 1)}`);
  assert.ok(!done.swap, "chọn quái hợp lệ thì xong");
});

test("Hoán đổi: swap không có quái bị nhắm bị bỏ, OK không kẹt; quái từ Hộp ma thuật không chọn được", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 4 }] }, { 0: ["may-chem", { hp: 20, maxHp: 20 }], 1: ["may-chem", { hp: 20, maxHp: 20, abroad: 0 }] });
  s = rich(withHand(s, 1, ["hoan-doi"]));
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  const dead = { ...swung, swap: { first: null, side: 1 } };
  const passed = D.passResponse(dead);
  assert.ok(!passed.swap, "swap cụt bị bỏ");
  const cast = D.castSpell(swung, swung.players[1].hand.indexOf("hoan-doi"), uid(s, 1, 0));
  assert.ok(!cast.swap || D.swapRows(cast.players[1]).every((token) => token !== `f:${uid(s, 1, 1)}`), "quái abroad không nằm trong danh sách chọn");
});

test("Máy không chọn nước Hoán đổi hỏng", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 4 }] }, { 0: ["may-chem", { hp: 20, maxHp: 20 }], 1: ["may-chem", { hp: 20, maxHp: 20 }] });
  s = rich(withHand(s, 1, ["hoan-doi", "thuong-quan-long"]));
  s = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, stars: 0 } : p)) };
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  const act = B.brainChoose(swung, 300);
  if (act) assert.ok(!B.runAct(swung, act).swap, `nước ${JSON.stringify(act)} không để swap dở`);
});

test("Đại hồng thuỷ huỷ diệt: chọn 1 quái, chỉ cả hàng của nó dính (chủ game 04/11)", () => {
  const tough = { hp: 40, maxHp: 40, mdef: 0 };
  for (const [aim, hitRow] of [[3, [3, 4, 5]], [1, [0, 1, 2]]]) {
    let s = board(
      { 0: ["trai-tim-hai-long"] },
      { 0: ["may-chem", tough], 1: ["may-chem", tough], 2: ["may-chem", tough], 3: ["may-chem", tough], 4: ["may-chem", tough], 5: ["may-chem", tough] },
    );
    s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, orb: 5, flask: 0, stars: 4 } : p)) };
    const cast = D.declareSkill(s, uid(s, 0, 0), uid(s, 1, aim), 2);
    let done = cast;
    for (let i = 0; i < 6 && (done.pending || done.hold); i += 1) done = D.passResponse(done);
    for (let slot = 0; slot < 6; slot += 1) {
      const mon = at(done, 1, slot);
      assert.ok(mon, `ô ${slot} còn quái | ${done.live}`);
      if (hitRow.includes(slot)) assert.ok(mon.hp < 40, `ô ${slot} phải dính | ${done.live}`);
      else assert.equal(mon.hp, 40, `ô ${slot} không được dính | ${done.live}`);
    }
  }
});

test("luật 12/11: đổi bài xong, cả hai bên tự rút 1 lá, tốn 1 gem, vòng 1 không rút thêm", () => {
  let s = D.createDuel(undefined, "ai");
  assert.ok(s.opener, "trận Vs Máy còn bảng đổi bài của người chơi");
  assert.equal(s.players[0].draws, 0, "chưa đổi bài thì chưa rút");
  const hand0 = s.players[0].reserve.length + s.players[0].hand.length;
  const hand1 = s.players[1].reserve.length + s.players[1].hand.length;
  const pile0 = D.pileLeft(s.players[0]);
  const orb = [s.players[0].orb, s.players[1].orb];
  s = D.openerSwap(s, 0, { reserve: [], hand: [] });
  assert.equal(s.opener, null);
  for (const side of [0, 1]) {
    const p = s.players[side];
    assert.equal(p.draws, 1, `bên ${side} đã rút`);
    assert.equal(p.orb, orb[side] - 1, `bên ${side} trả 1 gem`);
  }
  assert.equal(s.players[0].reserve.length + s.players[0].hand.length, hand0 + 1);
  assert.equal(s.players[1].reserve.length + s.players[1].hand.length, hand1 + 1);
  assert.equal(D.pileLeft(s.players[0]), pile0 - 1);
  const again = D.draw(s);
  assert.equal(again.players[0].draws, 1, "vòng 1 không rút thêm");
});

test("luật 0.2: Vãy phá giáp trừ 2 thủ TRƯỚC rồi mới tính sát thương", () => {
  let s = board({ 0: ["khung-long-vay-kiem", { atk: 4, def: 0, hp: 10, maxHp: 10 }] }, { 0: ["khong-lo-mot-mat", { atk: 0, def: 3, mdef: 0, hp: 10, maxHp: 10 }] });
  const done = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  assert.equal(at(done, 1, 0).def, 1, done.live);
  assert.equal(at(done, 1, 0).hp, 7, `4 công vào thủ 3 - 2 = 1 → 3 sát thương | ${done.live}`);
});

test("luật 0.2: Hoả cầu giảm 2 thủ phép TRƯỚC rồi mới gây sát thương phép (chủ game 07/12: 2 thủ phép, 2 sát thương)", () => {
  let s = board({ 0: ["rong-phun-hoa-cau"] }, { 0: ["khong-lo-mot-mat", { atk: 0, def: 0, mdef: 3, hp: 10, maxHp: 10 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3 })) };
  let next = D.useSkill(s, uid(s, 0, 0), uid(s, 1, 0), 1);
  for (let i = 0; i < 3 && next.step === "respond"; i++) next = D.passResponse(next);
  assert.equal(at(next, 1, 0).mdef, 1, next.live);
  assert.equal(at(next, 1, 0).hp, 9, `2 phép vào thủ phép 3 - 2 = 1 → 1 sát thương | ${next.live}`);
});

const FOG = (s, side) => ({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, env: H.FOG_ENV } : p)) });

test("Ẩn: triệu hồi Ẩn tốn thêm 1 mana, đứng úp; quái 5 sao không ẩn; hiến tế/triệu hồi thường không ẩn", () => {
  let s = board({}, {});
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0, stars: 4 })) };
  s = D.testGrant(s, 0, "rong-con", false);
  const idx = s.players[0].reserve.findIndex((p) => p.id === "rong-con");
  const gems = C.monsterCard("rong-con").gems;
  const plain = D.summon(s, idx, 0);
  const hid = D.summonHidden(s, idx, 0);
  assert.equal(at(plain, 0, 0).lurk, undefined, "thường không ẩn");
  assert.equal(at(hid, 0, 0).lurk?.left, 4, hid.live);
  assert.equal(at(hid, 0, 0).lurk?.wake, 2);
  assert.equal(s.players[0].orb - hid.players[0].orb, gems + H.HIDE_FEE, "tốn thêm 1 mana");
  const poor = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, orb: gems, flask: 0 } : p)) };
  assert.equal(at(D.summonHidden(poor, idx, 0), 0, 0), null, "thiếu mana phí Ẩn thì không được");
});

test("Ẩn hết 4 vòng: không sương mù thì lật thành quái thường; có sương mù thì về xấp, rút 1, triệu hồi phản ứng Ẩn", () => {
  for (const fog of [false, true]) {
    let s = board({}, {});
    s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0, stars: 4 })) };
    if (fog) s = FOG(s, 0);
    s = D.testGrant(s, 0, "may-chem", false);
    s = D.summonHidden(s, s.players[0].reserve.findIndex((p) => p.id === "may-chem"), 0);
    for (let n = 0; n < 3; n++) s = closeRound(s);
    assert.equal(at(s, 0, 0).lurk.left, 1);
    s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map((m, k) => (k === 0 ? { ...m, hp: 1 } : m)) } : p)) };
    s = D.testGrant(s, 0, "rong-con", false);
    const pile = s.players[0].monsterDeck.length + s.players[0].spellDeck.length;
    s = closeRound(s);
    if (!fog) {
      assert.equal(at(s, 0, 0)?.cardId, "may-chem", `ở lại sân | ${s.live}`);
      assert.equal(at(s, 0, 0).lurk, undefined, "thành quái thường");
      assert.equal(s.lurkAsk ?? null, null);
      assert.ok(!s.dodge?.uids.includes(uid(s, 0, 0)), "lật thường không loé (chủ game 30/11)");
      continue;
    }
    assert.equal(at(s, 0, 0), null, `về xấp | ${s.live}`);
    assert.equal(s.lurkAsk?.side, 0);
    assert.equal(s.players[0].monsterDeck.length + s.players[0].spellDeck.length, pile, "về xấp 1, rút 1");
    const back = [...s.players[0].monsterDeck, ...s.players[0].reserve].find((p) => p.id === "may-chem" && p.hp === 1);
    assert.ok(back, "giữ máu");
    assert.equal(back.saved, undefined, "về bộ bài thì không còn trạng thái (chủ game 22/12)");
    const pick = D.lurkChoices(s, 0).find((row) => row.id === "rong-con");
    assert.ok(pick?.ok);
    const summons = s.players[0].summons;
    const done = D.answerLurk(s, pick.index);
    assert.equal(at(done, 0, 0)?.cardId, "rong-con", done.live);
    assert.equal(at(done, 0, 0).lurk?.left, 4, "ra sân ẩn");
    assert.equal(done.players[0].summons, summons, "không tính lượt triệu hồi");
    assert.equal(D.answerLurk(s, null).lurkAsk, null);
  }
});

test("Ẩn bị đánh: giao tranh xong (kể cả Trả đòn) thì lật; không sương mù ở lại sân, có sương mù về xấp; chết thì chết thường", () => {
  for (const fog of [false, true]) {
    let s = board({ 0: ["khong-lo-mot-mat", { atk: 2, def: 0, hp: 9, maxHp: 9 }] }, { 0: ["may-chem", { atk: 1, def: 0, hp: 8, maxHp: 8, lurk: { left: 4, wake: 2 } }] });
    s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0 })) };
    if (fog) s = FOG(s, 1);
    let next = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
    assert.ok(next.counterAsk, `được hỏi Trả đòn | ${next.live}`);
    assert.ok(at(next, 1, 0)?.lurk, "chưa lật khi còn Trả đòn");
    next = D.pickCounter(next, "phys");
    if (fog) {
      assert.equal(at(next, 1, 0), null, `về xấp sau Trả đòn | ${next.live}`);
      assert.equal(next.lurkAsk?.side, 1);
    } else {
      assert.equal(at(next, 1, 0)?.cardId, "may-chem", next.live);
      assert.equal(at(next, 1, 0).lurk, undefined);
    }
  }
  let dead = FOG(board({ 0: ["khong-lo-mot-mat", { atk: 9, def: 0, hp: 9, maxHp: 9 }] }, { 0: ["may-chem", { atk: 1, def: 0, hp: 2, maxHp: 2, lurk: { left: 4 } }] }), 1);
  dead = D.passResponse(D.attackMonster(dead, uid(dead, 0, 0), uid(dead, 1, 0)));
  assert.equal(dead.lurkAsk ?? null, null, "chết thì không hỏi");
});

test("Ẩn: tự đánh ở lượt mình thì lộ diện thành quái thường", () => {
  let s = board({ 0: ["may-chem", { atk: 2, hp: 9, maxHp: 9, lurk: { left: 4 } }] }, {});
  const swung = D.attackFace(s, uid(s, 0, 0));
  assert.equal(at(swung, 0, 0).lurk, undefined, swung.live);
  assert.equal(at(D.passResponse(swung), 0, 0)?.cardId, "may-chem");
});

test("Ẩn chủ động: đủ 2 vòng (3 nếu triệu hồi ở vòng đối thủ) thì Kích hoạt, lật thường không loé", () => {
  let s = board({}, {});
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0, stars: 4 })) };
  s = D.testGrant(s, 0, "may-chem", false);
  s = D.summonHidden(s, s.players[0].reserve.findIndex((p) => p.id === "may-chem"), 0);
  assert.equal(at(s, 0, 0).lurk?.wake, 2);
  s = D.testGrant(s, 1, "may-chem", false);
  s = D.summonHidden(s, s.players[1].reserve.findIndex((p) => p.id === "may-chem"), 0);
  assert.equal(at(s, 1, 0).lurk?.wake, 3, "triệu hồi ở vòng đối thủ thì chờ 3");
  s = closeRound(s);
  assert.ok(!D.lurkReady(at(s, 0, 0)));
  s = closeRound(s);
  assert.ok(D.lurkReady(at(s, 0, 0)), "đủ 2 vòng");
  assert.ok(!D.lurkReady(at(s, 1, 0)), "bên kia chưa đủ 3");
  if (s.turn !== 0) s = D.endTurn(s);
  const woke = D.wakeLurk(s, uid(s, 0, 0));
  assert.equal(at(woke, 0, 0)?.lurk, undefined, woke.live);
  assert.ok(!woke.dodge?.uids.includes(uid(s, 0, 0)), "lật thường không loé (chủ game 30/11)");
  const fogWoke = D.wakeLurk(FOG(s, 0), uid(s, 0, 0));
  assert.equal(at(fogWoke, 0, 0), null, "có sương mù thì về xấp");
});

test("Đắm tàu: quái đánh vật lý vào Kraken bị tiêu diệt ngay, Kraken không mất máu; đòn phép thì không", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 4, def: 0, hp: 9, maxHp: 9 }] }, { 0: ["kraken", { hp: 3, maxHp: 3 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0 })) };
  const done = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  assert.equal(at(done, 0, 0), null, `kẻ đánh bị tiêu diệt | ${done.live}`);
  assert.equal(at(done, 1, 0)?.hp, 3, "Kraken không mất máu");
  assert.ok(done.dodge?.uids.includes(uid(s, 1, 0)), "loé sáng");
  withKeywords("khong-lo-mot-mat", ["phep"], () => {
    const magic = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
    assert.equal(at(magic, 0, 0)?.cardId, "khong-lo-mot-mat", `đòn phép không kích hoạt Đắm tàu | ${magic.live}`);
  });
});

test("Phản phép: quái có Đòn đánh phép đánh vào Sứa bị tiêu diệt ngay; đòn vật lý thì không; Kraken ẩn bị đánh vẫn kích hoạt và lật", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 4, def: 0, hp: 9, maxHp: 9 }] }, { 0: ["sua-hut-ma-phap", { hp: 2, maxHp: 2 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0 })) };
  withKeywords("khong-lo-mot-mat", ["phep"], () => {
    const done = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
    assert.equal(at(done, 0, 0), null, `kẻ đánh bị tiêu diệt | ${done.live}`);
    assert.equal(at(done, 1, 0)?.hp, 2, "Sứa không mất máu");
  });
  const phys = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  assert.equal(at(phys, 0, 0)?.cardId, "khong-lo-mot-mat", "đòn vật lý không kích hoạt Phản phép");
  let k = board({ 0: ["khong-lo-mot-mat", { atk: 4, def: 0, hp: 9, maxHp: 9 }] }, { 0: ["kraken", { hp: 3, maxHp: 3, lurk: { left: 4, wake: 2 } }] });
  k = { ...k, players: k.players.map((p) => ({ ...p, orb: 3, flask: 0 })) };
  const hit = D.passResponse(D.attackMonster(k, uid(k, 0, 0), uid(k, 1, 0)));
  assert.equal(at(hit, 0, 0), null, hit.live);
  assert.equal(at(hit, 1, 0)?.lurk, undefined, "lật thành quái thường");
});

test("Đập phá (21/12): 3 Khổng lồ đánh thường chủ động không tốn mana (vào quái và vào người)", () => {
  for (const id of ["khong-lo-mot-mat", "khong-lo-mac-giap", "khong-lo-thu-linh"]) {
    let s = board({ 0: [id, { hp: 9, maxHp: 9 }] }, { 0: ["may-chem", { hp: 20, maxHp: 20, atk: 0 }] });
    s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, orb: 2 } : p)) };
    const hit = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
    assert.equal(hit.players[0].orb, 2, `${id} đánh quái: mana giữ nguyên`);
    let f = board({ 0: [id, { hp: 9, maxHp: 9 }] }, {});
    f = { ...f, players: f.players.map((p, i) => (i === 0 ? { ...p, orb: 0 } : p)) };
    const face = D.passResponse(D.attackFace(f, uid(f, 0, 0)));
    assert.ok(face.players[1].hp < f.players[1].hp, `${id} hết mana vẫn đánh được người: ${face.live}`);
    assert.equal(face.players[0].orb, 0);
  }
});

test("Khổng lồ thủ lĩnh: Đập phá +1 công và hồi 3 máu (không vượt máu tối đa); mặc giáp chỉ +1 công", () => {
  for (const [id, heal] of [["khong-lo-thu-linh", 3], ["khong-lo-mac-giap", 0]]) {
    let s = board({ 0: [id, { hp: 5, maxHp: 9 }] }, { 0: ["may-chem", { hp: 20, maxHp: 20, atk: 0 }] });
    s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, orb: 2 } : p)) };
    const atk0 = at(s, 0, 0).atk;
    const done = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
    const me = at(done, 0, 0);
    assert.equal(me.atk, atk0 + 1, "+1 công");
    assert.equal(me.hp, 5 + heal, "hồi máu");
  }
});

test("Dung hợp: ra quái N sao cần người chơi từ N-1 sao (rồng ác ma 5 sao cần 4 sao)", () => {
  let s = board({ 0: ["mat-do-tan-pha", {}] }, {});
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, reserve: [{ id: "trieu-hoi-ac-ma" }] } : p)) };
  const need = C.monsterCard("rong-ac-ma").stars - 1;
  const set = (n) => ({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, stars: n } : p)) });
  const uidA = at(s, 0, 0).uid;
  const low = D.fuse(set(need - 1), 0, uidA, 1);
  assert.equal(low.players[0].reserve.length, 1, "thiếu sao: không dung hợp");
  assert.match(low.live, /Cần/);
  const ok = D.fuse(set(need), 0, uidA, 1);
  assert.equal(ok.players[0].reserve.length, 0, "đủ N-1 sao: dung hợp được");
});

test("Dung hợp Khổng lồ (18/11): 3 lá 1 mắt trên tay chọn Mặc giáp hoặc Thủ lĩnh; tính 1 lượt triệu hồi; thiếu sao thì đứng yên", () => {
  const withHand = (s, ids, extra = {}) => ({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, reserve: ids.map((id) => ({ id, hp: 3, maxHp: 3 })), stars: 4, orb: 3, summons: 0, fresh: [], ...extra } : p)) });
  const s = withHand(board({}, {}), ["khong-lo-mot-mat", "khong-lo-mot-mat", "khong-lo-mot-mat"]);
  const ways = D.setFusionsFor(s, 0, 0).map((w) => w.result).sort();
  assert.deepEqual(ways, ["khong-lo-mac-giap", "khong-lo-thu-linh"]);
  const boss = D.fuseSet(s, 0, "khong-lo-thu-linh", 0);
  assert.equal(at(boss, 0, 0)?.cardId, "khong-lo-thu-linh", boss.live);
  assert.equal(boss.players[0].reserve.length, 0, "dùng cả 3 lá trên tay");
  assert.equal(boss.players[0].summons, 1, "tính 1 lượt triệu hồi");
  assert.equal(at(boss, 0, 0).dim, true, "4 sao mà mình 3 sao: không hành động lượt này");
  const armor = D.fuseSet(s, 0, "khong-lo-mac-giap", 0);
  assert.equal(at(armor, 0, 0)?.cardId, "khong-lo-mac-giap");
  assert.equal(armor.players[0].reserve.length, 1, "Mặc giáp dùng 2 lá, còn 1");
  assert.equal(at(armor, 0, 0).dim, false, "3 sao đủ sao: hành động được");
  // Nguyên liệu ưu tiên quái trên sân: sân có 1 mắt + tay 2 lá, Mặc giáp dùng lá sân + lá kéo ra, giữ 1 lá trên tay.
  const keep = D.fuseSet(withHand(board({ 0: ["khong-lo-mot-mat", {}] }, {}), ["khong-lo-mot-mat", "khong-lo-mot-mat"]), 0, "khong-lo-mac-giap", 1);
  assert.equal(at(keep, 0, 1)?.cardId, "khong-lo-mac-giap", keep.live);
  assert.equal(keep.players[0].reserve.length, 1, "giữ lại 1 lá trên tay");
  assert.equal(at(keep, 0, 0), null, "quái trên sân được dùng làm nguyên liệu");
  // Đã triệu hồi quái khác vòng này: không dung hợp được.
  const used = D.fuseSet(withHand(board({}, {}), ["khong-lo-mot-mat", "khong-lo-mot-mat"], { summons: 1 }), 0, "khong-lo-mac-giap", 0);
  assert.equal(used.players[0].reserve.length, 2, "đã dùng lượt triệu hồi");
  // Lỡ kéo 1 lá nguyên liệu ra sân: vẫn dung hợp được (châm chước).
  let lap = withHand(board({}, {}), ["khong-lo-mot-mat", "khong-lo-mot-mat"]);
  lap = D.summon(lap, 0, 0);
  lap = { ...lap, turn: 0, step: "main", hold: null, pending: null };
  const after = D.fuseSet(lap, 0, "khong-lo-mac-giap", 0);
  assert.equal(at(after, 0, 0)?.cardId, "khong-lo-mac-giap", after.live);
  // Dung hợp cũ (Hắc ám kỵ sĩ Gaia + Lời nguyền của rồng) cũng tính lượt triệu hồi.
  let old = board({ 0: ["ky-si-bong-toi", {}] }, {});
  old = { ...old, players: old.players.map((p, i) => (i === 0 ? { ...p, stars: 4, orb: 3, summons: 1, fresh: [], reserve: [{ id: "loi-nguyen-cua-rong", hp: 4, maxHp: 4 }] } : p)) };
  const barred = D.fuse(old, 0, uid(old, 0, 0), 0);
  assert.equal(barred.players[0].reserve.length, 1, "đã triệu hồi quái khác: không dung hợp");
});

test("Phù thuỷ tập sự / bậc thầy (18/11): dung hợp từ tí hơn, Cầu sấm +1, bậc thầy giết mục tiêu thì Cầu sấm tăng 1 vĩnh viễn", () => {
  const hand = (s, ids, stars) => ({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, reserve: ids.map((id) => ({ id, hp: 3, maxHp: 3 })), stars, orb: 3, summons: 0, fresh: [] } : p)) });
  const base = hand(board({}, {}), ["phu-thuy-ti-hon", "phu-thuy-ti-hon", "phu-thuy-ti-hon"], 4);
  const ways = D.setFusionsFor(base, 0, 0).map((w) => w.result).sort();
  assert.deepEqual(ways, ["phu-thuy-bac-thay", "phu-thuy-tap-su"]);
  // Cầu sấm (thang sao mới 06/12): tí hơn 1 + sao, tập sự 2 + sao, bậc thầy 2 + sao (sao 3: 4 / 5 / 6, chủ game 21/12: bậc thầy gốc cao hơn tập sự 1).
  const hit = (id, extraMon = {}) => {
    let s = board({ 0: [id, extraMon] }, { 0: ["may-chem", { hp: 20, maxHp: 20, def: 0, mdef: 0 }] });
    s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, stars: 3, orb: 3 } : p)) };
    const done = D.passResponse(D.useSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0, false, null));
    return { s: done, dealt: 20 - (at(done, 1, 0)?.hp ?? 0) };
  };
  assert.equal(hit("phu-thuy-ti-hon").dealt, 4);
  assert.equal(hit("phu-thuy-tap-su").dealt, 5);
  assert.equal(hit("phu-thuy-bac-thay").dealt, 6);
  // Bậc thầy giết được mục tiêu: Cầu sấm của nó +1 vĩnh viễn; không giết thì không tăng.
  let kill = board({ 0: ["phu-thuy-bac-thay", {}] }, { 0: ["may-chem", { hp: 2, maxHp: 2, def: 0, mdef: 0 }] });
  kill = { ...kill, players: kill.players.map((p, i) => (i === 0 ? { ...p, stars: 3, orb: 3 } : p)) };
  const killed = D.passResponse(D.useSkill(kill, uid(kill, 0, 0), uid(kill, 1, 0), 0, false, null));
  assert.equal(at(killed, 1, 0), null, killed.live);
  assert.equal(at(killed, 0, 0).skillUp, 1, "giết được: +1 vĩnh viễn");
  const miss = hit("phu-thuy-bac-thay").s;
  assert.ok(!at(miss, 0, 0).skillUp, "không giết: không tăng");
});

test("Chiến binh kỳ nhông / cưỡi rồng (18/11): dung hợp với Rồng con, Linh hoạt né 65% đòn từ 5 sát thương, Cưỡi rồng nửa công chuẩn + hồi máu", () => {
  const real = Math.random;
  const rolled = (n, fn) => {
    Math.random = () => n;
    try {
      return fn();
    } finally {
      Math.random = real;
    }
  };
  // Chuỗi chờ gieo bằng mầm riêng (hold.seed): bỏ mầm để Math.random giả có tác dụng.
  const unseeded = (s) => (s.hold ? { ...s, hold: { ...s.hold, seed: undefined } } : s);
  // Dung hợp: Chiến binh kỳ nhông trên tay + Rồng con trên sân (hoặc trên tay).
  let f = board({ 0: ["rong-con", {}] }, {});
  f = { ...f, players: f.players.map((p, i) => (i === 0 ? { ...p, reserve: [{ id: "chien-binh-ky-nhong", hp: 4, maxHp: 4 }], stars: 2, orb: 3, summons: 0, fresh: [] } : p)) };
  assert.deepEqual(D.setFusionsFor(f, 0, 0).map((w) => w.result), ["chien-binh-cuoi-rong"]);
  // Đánh thường công 6 vào kỳ nhông: gieo trúng thì né (không mất máu, có dấu chớp sáng); gieo trượt thì trúng.
  const melee = (atk, n) => {
    const s = board({ 0: ["may-chem", { atk, hp: 9, maxHp: 9 }] }, { 0: ["chien-binh-ky-nhong", { atk: 0 }] });
    return rolled(n, () => D.passResponse(unseeded(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)))));
  };
  const dodged = melee(6, 0);
  assert.equal(at(dodged, 1, 0).hp, 4, dodged.live);
  assert.ok(dodged.dodge?.uids.includes(uid(dodged, 1, 0)), "có dấu né để chớp sáng");
  assert.ok(at(melee(6, 0.99), 1, 0) === null || at(melee(6, 0.99), 1, 0).hp < 4, "gieo trượt: trúng đòn");
  assert.ok(at(melee(4, 0), 1, 0) === null || at(melee(4, 0), 1, 0).hp < 4, "công 4 (dưới 5): không né");
  // Skill: Cầu sấm của Phù thuỷ bậc thầy (6 sát thương phép) né được; Hơi thở rồng (2 chuẩn + 1 phép = 3) thì không.
  const skill = (id, n) => {
    let s = board({ 0: [id, {}] }, { 0: ["chien-binh-ky-nhong", { atk: 0 }] });
    s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, stars: 3, orb: 3 } : p)) };
    return rolled(n, () => D.passResponse(unseeded(D.useSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0, false, null))));
  };
  const hex = skill("phu-thuy-bac-thay", 0);
  assert.equal(at(hex, 1, 0).hp, 4, hex.live);
  assert.match(hex.live, /né đòn/);
  assert.ok(hex.players[0].orb < 3, "skill vẫn tốn mana");
  const breath = skill("rong-con", 0);
  assert.ok(!at(breath, 1, 0) || at(breath, 1, 0).hp < 4, "đòn 3 sát thương: không né");
  // Cưỡi rồng (21/12): công 5, 60% = 3 chuẩn + 2 vật lý; vào quái thủ 1 mất 4 máu, nó hồi 3 máu.
  let r = board({ 0: ["chien-binh-cuoi-rong", { hp: 3, maxHp: 6 }] }, { 0: ["may-chem", { atk: 0, def: 1, mdef: 0, hp: 20, maxHp: 20 }] });
  r = D.passResponse(D.attackMonster(r, uid(r, 0, 0), uid(r, 1, 0)));
  assert.equal(at(r, 1, 0).hp, 16, r.live);
  assert.equal(at(r, 0, 0).hp, 6, r.live);
  // Vào người chơi: mất 4 máu, nó hồi 2.
  let face = board({ 0: ["chien-binh-cuoi-rong", { hp: 3, maxHp: 6 }] }, {});
  const hp = face.players[1].hp;
  face = D.passResponse(D.attackFace(face, uid(face, 0, 0)));
  assert.equal(face.players[1].hp, hp - 5, face.live);
  assert.equal(at(face, 0, 0).hp, 6, face.live);
});

test("Gió dịu đi: Nắng và gió ẩn bị đánh thì tự lật, chặn đòn; kẻ đánh đã hành động, đối thủ mất 1 mana và 1 mana trong mộ", () => {
  let s = board({ 0: ["rong-con", { atk: 3, hp: 9, maxHp: 9 }] }, { 0: ["nang-va-gio", { hp: 4, maxHp: 4, lurk: { left: 4, wake: 2 } }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0, starGems: 2 })) };
  const aimed = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(at(aimed, 1, 0)?.lurk, undefined, `tự lật lúc bị nhắm | ${aimed.live}`);
  assert.ok(aimed.hold?.breeze && aimed.hold.mirror === "up" && aimed.hold.priority === 0, "lên hàng chờ, bên đánh đáp trước");
  assert.match(D.assignBlock(D.passResponse(aimed), uid(s, 1, 0)).live, /Gió dịu đi/);
  const done = D.passResponse(D.passResponse(aimed));
  assert.equal(at(done, 1, 0)?.hp, 4, `không mất máu | ${done.live}`);
  assert.ok(at(done, 0, 0)?.dim, "kẻ đánh đã hành động");
  assert.equal(done.players[0].orb, aimed.players[0].orb - 1, "mất 1 mana");
  assert.equal(done.players[0].starGems, aimed.players[0].starGems - 1, "mất 1 mana trong mộ");
  // Không ẩn: đánh trúng như thường.
  const open = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, field: p.field.map((m) => (m ? { ...m, lurk: undefined } : m)) } : p)) };
  const plain = D.passResponse(D.attackMonster(open, uid(s, 0, 0), uid(s, 1, 0)));
  assert.ok(at(plain, 1, 0) === null || at(plain, 1, 0).hp < 4, plain.live);
});

test("Nắng ấm lên: skill chậm, trả 2 mana lúc lên hàng chờ; nổ thì 1 chuẩn lên mọi quái trừ nó và 2 người chơi, hoàn 1 mana; bị Hấp thụ nuốt thì mất mana", () => {
  let s = board({ 0: ["nang-va-gio", { hp: 4, maxHp: 4 }], 1: ["may-chem", { hp: 5, maxHp: 5, def: 5 }] }, { 0: ["rong-con", { hp: 5, maxHp: 5, def: 5 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0 })) };
  const hp = s.players.map((p) => p.hp);
  const queued = D.declareSkill(s, uid(s, 0, 0), null, 0);
  assert.equal(queued.step, "respond", queued.live);
  assert.equal(queued.players[0].orb, 1, "trả 2 mana lúc lên hàng chờ");
  assert.match(D.assignBlock(queued, uid(s, 1, 0)).live, /không chặn được/);
  const done = D.passResponse(queued);
  assert.equal(at(done, 0, 0).hp, 4, "không trúng chính nó");
  assert.equal(at(done, 0, 1).hp, 4, `đồng minh mất 1 dù thủ cao | ${done.live}`);
  assert.equal(at(done, 1, 0).hp, 4, "quái địch mất 1");
  assert.deepEqual(done.players.map((p) => p.hp), hp.map((n) => n - 1), "2 người chơi mất 1");
  assert.equal(done.players[0].orb, 2, "hoàn 1 mana");
  const withAbsorb = D.testGrant(queued, 1, "hap-thu-ma-phap", false);
  const eaten = D.castSpell({ ...withAbsorb, players: withAbsorb.players.map((p, i) => (i === 1 ? { ...p, orb: 3 } : p)) }, withAbsorb.players[1].hand.indexOf("hap-thu-ma-phap"), null);
  assert.equal(eaten.step, "main", eaten.live);
  assert.equal(at(eaten, 1, 0).hp, 5, "bị nuốt thì không nổ");
  assert.equal(eaten.players[0].orb, 1, "không hoàn mana");
  const poor = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, orb: 1 } : p)) };
  assert.match(D.declareSkill(poor, uid(s, 0, 0), null, 0).live, /Cần 2 gem/);
});

/** Đòn cuối cùng (chủ game 20/11): bên 0 đánh hạ quái của bên 1; bên 1 cầm lá. */
function riteBoard(victim, killer) {
  let s = board({ 0: killer }, { 0: victim });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 1 ? [D.RITE_CARD] : [], tolls: [] })) };
  return D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
}

test("Đòn cuối cùng (20/11): quái bị quái địch hạ, quyền về chủ thì quái chết ra đòn cuối, sát thương chuẩn, chỉ 1 mana", () => {
  const dead = riteBoard(["may-chem", { atk: 3, def: 0, hp: 2, maxHp: 2 }], ["khong-lo-mot-mat", { atk: 5, def: 4, mdef: 4, hp: 10, maxHp: 10 }]);
  assert.equal(at(dead, 1, 0), null, "quái bên 1 chết: " + dead.live);
  assert.equal(dead.turn, 1, "quyền về bên bị hạ");
  assert.equal(D.riteDeadFor(dead, 1).length, 1, "lá chớp");
  const cast = D.castSpell(dead, 0, null);
  assert.equal(cast.players[1].hand.length, 0, cast.live);
  assert.equal(cast.players[1].orb, 2, "trả 1 mana của lá");
  assert.equal(at(cast, 1, 0)?.cardId, "may-chem", "quái chết gượng dậy");
  assert.equal(cast.counterAsk?.from, uid(dead, 0, 0));
  const hit = D.pickCounter(cast, "phys");
  assert.equal(at(hit, 0, 0).hp, 7, "3 sát thương chuẩn, bỏ qua 4 thủ: " + hit.live);
  assert.equal(at(hit, 1, 0), null, "đòn xong thì quái lại biến mất");
  assert.equal(hit.players[1].orb, 2, "không trả phí Trả đòn");
  assert.equal(hit.turn, 1, "quyền vẫn ở bên dùng lá");
  assert.equal(hit.rites ?? null, null);
});

test("Đòn cuối cùng: skill Trả đòn đơn mục tiêu thành sát thương chuẩn, không tốn mana của skill", () => {
  const dead = riteBoard(["rong-con", { atk: 1, def: 0, hp: 1, maxHp: 1 }], ["khong-lo-mot-mat", { atk: 5, def: 0, mdef: 5, hp: 20, maxHp: 20 }]);
  const cast = D.castSpell(dead, 0, null);
  const ghost = at(cast, 1, 0);
  assert.equal(ghost?.cardId, "rong-con");
  const hp = at(cast, 0, 0).hp;
  const burned = D.declareSkill(cast, ghost.uid, uid(cast, 0, 0), 0);
  assert.ok(at(burned, 0, 0).hp < hp, "Hơi thở rồng xuyên 5 thủ phép: " + burned.live);
  assert.equal(burned.players[1].orb, 2, "chỉ trả 1 mana của lá");
  assert.equal(at(burned, 1, 0), null, burned.live);
});

test("Đòn cuối cùng: qua việc khác là mất cơ hội; kẻ hạ đã chết hoặc chủ động đánh rồi chết thì không chớp", () => {
  const dead = riteBoard(["may-chem", { atk: 3, def: 0, hp: 2, maxHp: 2 }], ["khong-lo-mot-mat", { atk: 5, def: 0, hp: 10, maxHp: 10 }]);
  const passed = D.endTurn(dead);
  assert.equal(D.riteDeadFor(passed, 1).length, 0, "bỏ lượt là mất");
  // Kẻ hạ không còn trên sân: lá không chớp.
  const gone = { ...dead, players: dead.players.map((p, i) => (i === 0 ? { ...p, field: Array(6).fill(null) } : p)) };
  assert.equal(D.riteDeadFor(gone, 1).length, 0, "kẻ hạ đã chết");
  // Bên 0 chủ động đánh, chết vì Trả đòn: quyền về đối thủ, không dùng được.
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 1, def: 0, hp: 2, maxHp: 2 }] }, { 0: ["khong-lo-mot-mat", { atk: 9, def: 0, hp: 20, maxHp: 20 }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, hand: i === 0 ? [D.RITE_CARD] : [], tolls: [] })) };
  const open = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  const back = D.pickCounter(open, "phys");
  assert.equal(at(back, 0, 0), null, back.live);
  assert.equal(D.riteDeadFor(back, 0).length, 0, "đánh rồi chết vì Trả đòn: không kích hoạt");
});

test("Huỷ diệt (20/11): phép chậm 2 mana, giết thẳng 1 quái địch kể cả hàng sau và 5 sao; chỉ Hấp thụ ma pháp hoá giải", () => {
  const make = (theirs) => {
    let s = board({ 0: ["may-chem", {}] }, theirs);
    return { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 0 ? ["huy-diet"] : ["hoan-doi", "hap-thu-ma-phap"], tolls: [] })) };
  };
  // Hàng sau, máu nhiều, thủ cao: vẫn chết.
  let s = make({ 0: ["khong-lo-mot-mat", {}], 3: ["chien-binh-rong", { hp: 30, maxHp: 30, def: 9, mdef: 9 }] });
  const back = uid(s, 1, 3);
  const cast = D.castSpell(s, 0, back);
  assert.equal(cast.step, "respond", "phép chậm chờ phản ứng: " + cast.live);
  assert.equal(cast.players[0].orb, 1, "2 mana");
  assert.match(D.castSpell(cast, 0, null).live, /Chỉ Hấp thụ ma pháp/, "Hoán đổi không đáp được");
  assert.equal(D.assignBlock(cast, uid(cast, 1, 0)).hold?.blocker ?? null, null, "không chặn được");
  const done = D.passResponse(cast);
  assert.equal(at(done, 1, 3), null, "chết ngay: " + done.live);
  assert.ok(at(done, 1, 0), "quái khác còn nguyên");
  assert.equal(done.rites ?? null, null, "phép không mở Đòn cuối cùng");
  // Quái 5 sao cũng chết.
  let five = make({ 0: ["rong-ac-ma", {}] });
  five = D.passResponse(D.castSpell(five, 0, uid(five, 1, 0)));
  assert.equal(at(five, 1, 0), null, five.live);
  // Hấp thụ ma pháp hoá giải: quái sống.
  let eat = make({ 0: ["khong-lo-mot-mat", {}] });
  eat = D.castSpell(eat, 0, uid(eat, 1, 0));
  eat = D.castSpell(eat, 1, null);
  eat = D.passResponse(D.passResponse(eat));
  assert.ok(at(eat, 1, 0), "Hấp thụ ma pháp cứu: " + eat.live);
});

test("Bẫy thú (20/11): quái địch máu dưới 4 vừa triệu hồi thì quyền về mình bẫy được ngay; qua việc khác là mất", () => {
  let s = board({ 0: ["khong-lo-mot-mat", {}] }, {});
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, stars: 4, hand: i === 1 ? [D.TRAP_CARD] : [], tolls: [] })) };
  s = D.testGrant(s, 0, "may-chem", false);
  const summoned = D.summon(s, s.players[0].reserve.findIndex((p) => p.id === "may-chem"), 1);
  const fresh = uid(summoned, 0, 1);
  assert.equal(summoned.turn, 1);
  assert.deepEqual(D.trapPicks(summoned, 1), [fresh], "Máy chém máu dưới 4: lá chớp");
  const cast = D.castSpell(summoned, 0, fresh);
  assert.equal(cast.step, "respond", "phép nhanh chờ đối thủ đáp: " + cast.live);
  assert.equal(cast.players[1].orb, 2, "1 mana");
  const done = D.passResponse(cast);
  assert.equal(at(done, 0, 1), null, "Máy chém chết: " + done.live);
  assert.ok(at(done, 0, 0), "quái khác còn");
  // Bỏ lượt là mất.
  assert.equal(D.trapPicks(D.endTurn(summoned), 1).length, 0);
  // Máu từ 4 trở lên: không bẫy được.
  const tough = { ...summoned, players: summoned.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map((m) => (m?.uid === fresh ? { ...m, hp: 4, maxHp: 4 } : m)) } : p)) };
  assert.equal(D.trapPicks(tough, 1).length, 0, "máu 4 không bẫy");
  // Quái ẩn chưa lật: không bẫy được.
  const hidden = { ...summoned, players: summoned.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map((m) => (m?.uid === fresh ? { ...m, lurk: { left: 4 } } : m)) } : p)) };
  assert.equal(D.trapPicks(hidden, 1).length, 0, "quái ẩn không bẫy");
});

test("Bẫy thú: quái máu dưới 4 đưa đòn đánh lên hàng chờ thì bẫy trong chuỗi, chuỗi nổ là chết, đòn huỷ; Hấp thụ ma pháp nuốt được", () => {
  const make = () => {
    let s = board({ 0: ["may-chem", { atk: 5, hp: 2, maxHp: 2 }] }, { 0: ["khong-lo-mot-mat", { hp: 10, maxHp: 10 }] });
    s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 1 ? [D.TRAP_CARD] : ["hap-thu-ma-phap"], tolls: [] })) };
    return D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  };
  const open = make();
  assert.equal(D.trapPicks(open, 1).length, 1, "kẻ đánh máu 2: lá chớp");
  const set = D.castSpell(open, 0, null);
  assert.equal(set.hold?.trap?.uid, uid(open, 0, 0), "bẫy chờ trong chuỗi: " + set.live);
  assert.equal(set.hold?.priority, 0, "đối thủ được đáp");
  const sprung = D.passResponse(D.passResponse(set));
  assert.equal(at(sprung, 0, 0), null, "kẻ đánh chết: " + sprung.live);
  assert.equal(at(sprung, 1, 0).hp, 10, "đòn huỷ");
  assert.equal(sprung.step, "main");
  // Hấp thụ ma pháp nuốt Bẫy thú: đòn vẫn vào.
  const eaten = D.castSpell(set, 0, null);
  const landed = D.passResponse(D.passResponse(eaten));
  assert.ok(at(landed, 0, 0), "kẻ đánh còn sống: " + landed.live);
  assert.ok(at(landed, 1, 0).hp < 10, "đòn vẫn vào");
});

test("Kuriboh (21/11): công 1 đánh quái thì nổ ngay, không hàng chờ, gây sát thương chuẩn bằng công, biến mất, không bị đánh trả", () => {
  const s = board({ 0: ["cuc-bong-ma-quai", {}] }, { 0: ["khong-lo-mot-mat", { atk: 5, def: 3, hp: 10, maxHp: 10 }] });
  const done = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(done.step, "main", "không vào hàng chờ: " + done.live);
  assert.equal(done.hold, null);
  assert.equal(at(done, 0, 0), null, "Kuriboh biến mất");
  assert.equal(at(done, 1, 0).hp, 9, "1 sát thương chuẩn, xuyên thủ: " + done.live);
  assert.equal(done.counterAsk ?? null, null, "không Trả đòn");
  assert.deepEqual(done.boom?.uids, [uid(s, 0, 0)], "đánh dấu nổ cho trang trận");
  assert.equal(done.turn, 1, "quyền sang đối thủ");
});

test("Kuriboh: được buff công trên 1 thì đòn vào hàng chờ như thường, lúc nổ gây đúng công", () => {
  const s = board({ 0: ["cuc-bong-ma-quai", { atk: 3 }] }, { 0: ["khong-lo-mot-mat", { atk: 5, def: 3, hp: 10, maxHp: 10 }] });
  const open = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(open.step, "respond", "vào hàng chờ: " + open.live);
  const done = D.passResponse(open);
  assert.equal(at(done, 0, 0), null);
  assert.equal(at(done, 1, 0).hp, 7, "3 sát thương chuẩn: " + done.live);
});

test("Kuriboh: bị đánh thì nổ vào kẻ đánh và biến mất, kẻ đánh không gây sát thương", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 5, def: 2, hp: 10, maxHp: 10 }] }, { 0: ["cuc-bong-ma-quai", {}], 1: ["may-chem", {}] });
  const done = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  assert.equal(at(done, 1, 0), null, "Kuriboh biến mất: " + done.live);
  assert.equal(at(done, 0, 0).hp, 9, "kẻ đánh chịu 1 sát thương chuẩn");
  assert.equal(done.counterAsk ?? null, null);
});

test("Kuriboh: đánh người chơi gây sát thương chuẩn bằng công rồi biến mất; lao ra chặn đòn vào người chơi cũng nổ", () => {
  const s = board({ 0: ["cuc-bong-ma-quai", {}] }, {});
  const hp = s.players[1].hp;
  const face = D.attackFace(s, uid(s, 0, 0));
  assert.equal(face.step, "main", face.live);
  assert.equal(face.players[1].hp, hp - 1);
  assert.equal(at(face, 0, 0), null);
  const t = board({ 0: ["khong-lo-mot-mat", { atk: 5, def: 2, hp: 10, maxHp: 10 }] }, { 0: ["cuc-bong-ma-quai", {}] });
  const open = D.attackFace(t, uid(t, 0, 0));
  const blocked = D.passResponse(D.passResponse(D.assignBlock(open, uid(t, 1, 0))));
  assert.equal(at(blocked, 1, 0), null, "Kuriboh chặn rồi nổ: " + blocked.live);
  assert.equal(at(blocked, 0, 0).hp, 9);
  assert.equal(blocked.players[1].hp, t.players[1].hp, "người chơi không mất máu");
});

test("Kuriboh Cấp số nhân: 1 mana; bị tiêu diệt (cả lúc tự nổ) thì ra 2 Kuriboh mới, hàng trước trước, con mới dùng lại được", () => {
  let s = board({ 0: ["cuc-bong-ma-quai", {}], 1: ["may-chem", {}] }, { 0: ["khong-lo-mot-mat", { atk: 5, def: 3, hp: 10, maxHp: 10 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0 })) };
  const armed = D.useSkill(s, uid(s, 0, 0), null, 0);
  assert.equal(armed.players[0].orb, 2, "1 mana: " + armed.live);
  assert.ok(at(armed, 0, 0).mult);
  assert.match(D.useSkill({ ...armed, turn: 0 }, uid(s, 0, 0), null, 0).live, /đã kích hoạt|đã hành động/);
  const ready = { ...armed, turn: 0, players: armed.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map((m) => (m ? { ...m, used: false, dim: false } : m)) } : p)) };
  const done = D.attackMonster(ready, uid(s, 0, 0), uid(s, 1, 0));
  const kids = done.players[0].field.map((m, slot) => (m?.cardId === "cuc-bong-ma-quai" ? slot : null)).filter((n) => n !== null);
  assert.deepEqual(kids, [0, 2], "2 con mới, hàng trước trước: " + rows(done));
  assert.ok(!at(done, 0, 0).mult && !at(done, 0, 2).mult, "con mới chưa kích hoạt");
  assert.equal(at(done, 1, 0).hp, 9);
  // Không kích hoạt thì không nhân đôi.
  const plain = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(plain.players[0].field.filter((m) => m?.cardId === "cuc-bong-ma-quai").length, 0);
});

test("Đồng hồ khó đoán (21/11): ra sân chọn hung bạo/mỏng manh, tự đổi sau mỗi 2 vòng, máu tối đa tăng thì máu tăng theo; úp thì hung bạo, không đổi", () => {
  let s = board({}, {});
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, stars: 2, reserve: i === 0 ? [{ id: "dong-ho-kho-doan", hp: 2, maxHp: 2 }] : p.reserve })) };
  const placed = D.summon(s, 0, 0);
  assert.ok(placed.clockAsk, "hỏi chọn trạng thái: " + placed.live);
  assert.equal(placed.turn, 0, "chưa chọn xong thì chưa nhường quyền");
  const fierce = D.chooseClock(placed, "dong-ho-hung-bao");
  const f = at(fierce, 0, 0);
  assert.equal(f.cardId, "dong-ho-hung-bao");
  assert.deepEqual([f.atk, f.def, f.mdef, f.hp, f.maxHp], [5, 0, 0, 6, 6]);
  assert.equal(fierce.turn, 1, "chọn xong thì nhường quyền như triệu hồi");
  assert.equal(fierce.clockAsk, null);
  assert.ok(D.spellAtk(f), "hung bạo có Đòn đánh phép");
  const one = closeRound(fierce);
  assert.equal(at(one, 0, 0).cardId, "dong-ho-hung-bao", "1 vòng: chưa đổi");
  assert.equal(at(one, 0, 0).clockLeft, 1);
  const two = closeRound(one);
  const t = at(two, 0, 0);
  assert.equal(t.cardId, "dong-ho-mong-manh", "2 vòng: đổi sang mỏng manh " + two.live);
  assert.deepEqual([t.atk, t.hp, t.maxHp], [0, 1, 1]);
  assert.equal(D.spellAtk(t), false, "mỏng manh không có Đòn đánh phép");
  const four = closeRound(closeRound(two));
  assert.equal(at(four, 0, 0).cardId, "dong-ho-hung-bao", "thêm 2 vòng: về hung bạo");
  assert.deepEqual([at(four, 0, 0).hp, at(four, 0, 0).maxHp], [6, 6], "máu tối đa +5 thì máu +5");
  // Chọn mỏng manh lúc ra sân.
  const frail = at(D.chooseClock(placed, "dong-ho-mong-manh"), 0, 0);
  assert.deepEqual([frail.cardId, frail.atk, frail.hp, frail.maxHp], ["dong-ho-mong-manh", 0, 1, 1]);
  // Máy (bên 1) tự chọn hung bạo.
  const mine = { ...placed, mode: "ai", clockAsk: { ...placed.clockAsk, side: 1 } };
  assert.equal(D.aiAnswerAsk(mine) === null, false);
  // Chọn dạng trước khi ra sân (chủ game 22/11): Triệu hồi mỏng manh thì không hỏi, nhường quyền ngay.
  const pre = D.summonClock(s, "dong-ho-mong-manh", (st) => D.summon(st, 0, 0));
  assert.equal(pre.clockAsk ?? null, null, "đã chọn trước thì không hỏi: " + pre.live);
  assert.equal(pre.clockPick ?? null, null, "không để sót dạng đã chọn");
  assert.deepEqual([at(pre, 0, 0).cardId, at(pre, 0, 0).hp, at(pre, 0, 0).lurk ?? null], ["dong-ho-mong-manh", 1, null]);
  assert.equal(pre.turn, 1, "triệu hồi xong nhường quyền");
  // Úp: quái ẩn, hung bạo, dù có chọn mỏng manh.
  const set = D.summonHidden({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, orb: 4 } : p)) }, 0, 0);
  assert.equal(set.clockAsk ?? null, null);
  assert.equal(at(set, 0, 0).cardId, "dong-ho-hung-bao");
  assert.ok(at(set, 0, 0).lurk, "Ẩn = quái ẩn");
  const later = closeRound(set);
  if (at(later, 0, 0)?.lurk) assert.equal(at(later, 0, 0).cardId, "dong-ho-hung-bao", "ẩn thì không đổi dạng");
  assert.equal(set.clockPick ?? null, null);
  // Triệu hồi bị từ chối (ô có quái) thì bàn giữ nguyên.
  assert.equal(D.summonClock(pre, "dong-ho-hung-bao", (st) => D.summon(st, 0, 0)).clockPick ?? null, null);
});

test("Quả trứng sinh mệnh (21/11): Sinh mệnh mới lần đầu 1 mana + mình rút 2, các lần sau 0 mana + rút 1; đối thủ bỏ 1 ngẫu nhiên và rút 1", () => {
  let s = board({ 0: ["qua-trung-sinh-menh", {}] }, {});
  s = {
    ...s,
    players: s.players.map((p, i) => ({ ...p, orb: 3, draws: 1, reserve: i === 0 ? [{ id: "rong-con", hp: 2, maxHp: 2 }] : [{ id: "may-chem", hp: 2, maxHp: 2 }], hand: i === 0 ? ["hoan-doi"] : ["phuc-kich"], tolls: [false] })),
  };
  const left = (p) => p.monsterDeck.length + p.spellDeck.length;
  const egg = uid(s, 0, 0);
  // Chưa chọn lá: từ chối, không tốn mana.
  const none = D.useSkill(s, egg, null, 0, false, null);
  assert.equal(none.players[0].orb, 3, none.live);
  const n = D.useSkill(s, egg, null, 0, false, "s:0");
  assert.equal(n.players[0].orb, 2, n.live);
  assert.equal(n.players[0].reserve.length + n.players[0].hand.length, 2 - 1 + 2, "lần đầu: bỏ 1 rút 2");
  assert.equal(n.players[1].reserve.length + n.players[1].hand.length, 2 - 1 + 1, "đối thủ bỏ 1 rút 1");
  assert.equal(left(s.players[0]) - left(n.players[0]), 2);
  assert.equal(left(s.players[1]) - left(n.players[1]), 1);
  assert.equal(n.players[0].draws, 1, "rút miễn phí, không tính lá rút của vòng");
  assert.ok(at(n, 0, 0).used, "dùng xong là đã hành động");
  assert.ok(at(n, 0, 0).reborn, "đánh dấu đã dùng lần đầu");
  assert.match(n.live, /Sinh mệnh mới/);
  // Lần sau (vòng sau, quái hết hành động): 0 mana, mình chỉ rút 1.
  const next = { ...n, turn: 0, players: n.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map((m) => (m ? { ...m, used: false, dim: false } : m)) } : p)) };
  const again = D.useSkill(next, egg, null, 0, false, "r:0");
  assert.equal(again.players[0].orb, next.players[0].orb, "lần sau không tốn mana: " + again.live);
  assert.equal(left(next.players[0]) - left(again.players[0]), 1, "lần sau mình rút 1");
  assert.equal(left(next.players[1]) - left(again.players[1]), 1, "đối thủ vẫn rút 1");
  // Đã hành động trong vòng: không dùng lại ngay.
  const same = D.useSkill({ ...n, turn: 0 }, egg, null, 0, false, "r:0");
  assert.equal(same.players[0].orb, n.players[0].orb, same.live);
});

test("Tử thần của những lá bài (22/11): Gặt hồn tốn 1 mana để tấn công; vào được người chơi thì đối thủ huỷ 1 lá ngẫu nhiên; bị chặn thì không", () => {
  let s = board({ 0: ["tu-than-cua-nhung-la-bai", {}] }, { 0: ["may-chem", {}] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: i === 0 ? 1 : 0, reserve: i === 1 ? [{ id: "rong-con", hp: 2, maxHp: 2 }] : p.reserve, hand: i === 1 ? ["hoan-doi"] : p.hand, tolls: i === 1 ? [false] : p.tolls })) };
  const broke = D.attackFace({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, orb: 0 } : p)) }, uid(s, 0, 0));
  assert.notEqual(broke.pending?.kind, "face", "thiếu mana không đánh được");
  const swung = D.attackFace(s, uid(s, 0, 0));
  assert.equal(swung.players[0].orb, 0, "tấn công tốn 1 mana");
  const hand = (p) => p.reserve.length + p.hand.length;
  const done = D.passResponse(swung);
  assert.ok(done.players[1].hp < s.players[1].hp, done.live);
  assert.equal(hand(done.players[1]), hand(s.players[1]) - 1, "đối thủ huỷ 1 lá: " + done.live);
  assert.match(done.live, /Gặt hồn/);
  assert.equal(done.discard?.drops.length, 1);
  assert.equal(done.discard.drops[0].side, 1);
  assert.ok(["rong-con", "hoan-doi"].includes(done.discard.drops[0].card));
  // Bị chặn: không vào người chơi, không mất lá.
  const blocked = D.passResponse(D.assignBlock(swung, uid(s, 1, 0)));
  const settled = blocked.step === "respond" ? D.passResponse(blocked) : blocked;
  assert.equal(hand(settled.players[1]), hand(s.players[1]), "bị chặn thì không huỷ lá: " + settled.live);
});

test("Quả trứng thiên sứ chặn đòn đánh thường, kẻ đánh mệt, quái bị đánh Trả đòn không tốn phí", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 20, maxHp: 20 }] }, { 0: ["may-chem", { atk: 4, def: 0, mdef: 0, hp: 20, maxHp: 20 }] });
  s = D.testGrant(s, 1, "qua-trung-thien-su", false);
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: i === 1 ? 0 : 5 })) };
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(swung.pending?.kind, "melee", swung.live);
  const waiting = D.castSpell(swung, swung.players[1].hand.indexOf("qua-trung-thien-su"), null);
  assert.deepEqual(waiting.hold?.egg, { ally: uid(s, 1, 0), foe: uid(s, 0, 0) }, waiting.live);
  assert.equal(waiting.hold?.priority, 0, "quyền sang bên đánh");
  const landed = D.passResponse(waiting);
  assert.equal(at(landed, 1, 0).hp, 20, "đòn bị chặn");
  assert.equal(at(landed, 0, 0).dim, true, "kẻ đánh bị mệt");
  assert.equal(landed.counterAsk?.uid, uid(s, 1, 0), landed.live);
  assert.equal(landed.counterAsk?.free, true);
  const hit = D.pickCounter(landed, "phys");
  assert.ok(at(hit, 0, 0).hp < 20, "Trả đòn dù 0 mana: " + hit.live);
});

test("Quả trứng thiên sứ: quái hàng sau bị kỹ năng nhắm vẫn được Trả đòn; không dùng khi đánh vào người chơi", () => {
  let s = board({ 0: ["rong-con", { hp: 20, maxHp: 20, def: 0, mdef: 0 }], 1: ["khong-lo-mot-mat", { atk: 3 }] }, { 3: ["may-chem", { atk: 4, def: 0, mdef: 0, hp: 20, maxHp: 20 }] });
  s = D.testGrant(s, 1, "qua-trung-thien-su", false);
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const breath = D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 3), 0);
  assert.equal(breath.step, "respond", breath.live);
  const waiting = D.castSpell(breath, breath.players[1].hand.indexOf("qua-trung-thien-su"), uid(s, 1, 3));
  assert.ok(waiting.hold?.egg, waiting.live);
  const landed = D.passResponse(waiting);
  assert.equal(at(landed, 1, 3).hp, 20, "kỹ năng bị chặn");
  assert.equal(landed.counterAsk?.uid, uid(s, 1, 3), "hàng sau được Trả đòn: " + landed.live);
  const orb = landed.players[1].orb;
  const hit = D.pickCounter(landed, "phys");
  assert.equal(hit.players[1].orb, orb, "không thu phí");
  assert.ok(at(hit, 0, 0).hp < 20);
  const face = D.attackFace(s, uid(s, 0, 1));
  const refused = D.castSpell(face, face.players[1].hand.indexOf("qua-trung-thien-su"), null);
  assert.ok(!refused.hold?.egg, "đánh vào người chơi thì không dùng được");
});

test("Hấp thụ ma pháp nuốt Quả trứng thiên sứ: đòn đánh vẫn vào", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 20, maxHp: 20 }] }, { 0: ["may-chem", { atk: 4, def: 0, mdef: 0, hp: 20, maxHp: 20 }] });
  s = D.testGrant(s, 1, "qua-trung-thien-su", false);
  s = D.testGrant(s, 0, "hap-thu-ma-phap", false);
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  const waiting = D.castSpell(swung, swung.players[1].hand.indexOf("qua-trung-thien-su"), null);
  assert.ok(waiting.hold?.egg, waiting.live);
  const eaten = D.castSpell(waiting, waiting.players[0].hand.indexOf("hap-thu-ma-phap"), null);
  assert.ok(!eaten.hold?.egg, "đã bị nuốt: " + eaten.live);
  let done = eaten;
  for (let i = 0; i < 4 && done.step === "respond"; i += 1) done = D.passResponse(done);
  assert.ok(at(done, 1, 0).hp < 20, "đòn vẫn vào: " + done.live);
});

function disarmOn(s, foeSlot) {
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  let next = D.declareSkill(s, uid(s, 0, 0), uid(s, 1, foeSlot), 0);
  for (let i = 0; i < 4 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
}

test("Giải giới: đồng hồ về Đồng hồ khó đoán, chỉ số gốc, mất buff; hết vòng trở lại như cũ", () => {
  const s = board({ 0: ["doi-mat-tran-giu", {}] }, { 0: ["dong-ho-hung-bao", { clockLeft: 1, atk: 8, hp: 6, maxHp: 6, raised: { atk: 3, def: 0, mdef: 0, hp: 0 } }] });
  const done = disarmOn(s, 0);
  const mon = at(done, 1, 0);
  assert.equal(mon.cardId, "dong-ho-kho-doan", done.live);
  assert.equal(mon.atk, 2);
  assert.equal(mon.hp, 2);
  assert.ok(mon.disarm);
  assert.equal(mon.stun, 0, "không bị khoá hành động");
  assert.ok(done.players[0].orb < 5, "tốn mana");
  const back = closeRound(done);
  const after = at(back, 1, 0);
  assert.ok(!after.disarm, "hết vòng");
  assert.ok(after.cardId === "dong-ho-hung-bao" || after.cardId === "dong-ho-mong-manh", after.cardId);
  assert.ok(after.raised, "buff trở lại");
});

test("Giải giới: không dùng skill, vẫn đánh thường; Rồng bọc trứng bỏ thế; quái ẩn vẫn ẩn; Kén ngài giữ dạng", () => {
  let s = board({ 0: ["doi-mat-tran-giu", {}] }, { 0: ["ong-khong-lo", {}], 1: ["rong-boc-trung", { stance: "guard" }], 2: ["may-chem", { lurk: { left: 4 } }], 3: ["ken-ngai", { level: 2 }] });
  const bee = disarmOn(s, 0);
  assert.ok(at(bee, 1, 0).disarm, bee.live);
  const flip = { ...bee, turn: 1, round: 1, step: "main", players: bee.players.map((p) => ({ ...p, orb: 5 })) };
  const tried = D.useSkill(flip, uid(flip, 1, 0), uid(flip, 0, 0), 0);
  assert.ok(/vô hiệu hoá/.test(tried.live), "skill bị chặn: " + tried.live);
  const swing = D.attackMonster(flip, uid(flip, 1, 0), uid(flip, 0, 0));
  assert.notEqual(swing.pending, null, "vẫn đánh thường: " + swing.live);
  const dragon = disarmOn(s, 1);
  assert.equal(at(dragon, 1, 1).stance, "attack");
  assert.equal(closeRound(dragon).players[1].field[1].stance, "guard", "thế trở lại");
  const hidden = disarmOn(s, 2);
  assert.ok(at(hidden, 1, 2).lurk, "vẫn ẩn: " + hidden.live);
  assert.ok(at(hidden, 1, 2).disarm);
  const cocoon = disarmOn(s, 3);
  assert.equal(at(cocoon, 1, 3).cardId, "ken-ngai");
});

function drain(x) {
  for (let i = 0; i < 8 && x.step === "respond"; i += 1) x = D.passResponse(x);
  return x;
}

test("Giải giới siêu tốc lúc đòn sừng đã lên chuỗi: đòn sừng vẫn là sát thương phép, tính bằng công gốc", () => {
  let s = board({ 0: ["rong-phun-hoa-cau", { horn: "plain", atk: 7, raised: { atk: 3, def: 0, mdef: 0, hp: 0 } }] }, { 0: ["may-chem", { atk: 0, def: 5, mdef: 0, hp: 20, maxHp: 20 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  // Chủ game 07/12 (1B): đòn sừng chờ trong chuỗi như skill.
  assert.equal(swung.pending?.kind, "beam", swung.live);
  const cut = D.disarmMon(swung, 0, uid(swung, 0, 0), "Giải giới");
  const mon = at(cut, 0, 0);
  assert.equal(mon.atk, 4, "công về gốc ngay");
  assert.equal(mon.horn, "plain", "đòn sừng vẫn còn");
  assert.ok(mon.disarm?.launch, "đánh dấu đã phóng");
  const done = drain(cut);
  assert.equal(at(done, 1, 0).hp, 16, "4 sát thương phép (thủ 5 không chặn): " + done.live);
  const after = at(done, 0, 0);
  assert.ok(after.disarm && !after.disarm.launch, "hết đòn thì hết dấu");
  assert.equal(after.horn, undefined, "không còn sừng tới hết vòng");
  const back = at(closeRound({ ...done, counterAsk: null }), 0, 0);
  assert.equal(back.horn, "plain");
  assert.equal(back.atk, 7, "hết vòng trả lại +3");
});

test("Giải giới lúc đòn đánh thường đã lên chuỗi: đòn vẫn đánh, bằng công hiện tại", () => {
  let s = board({ 0: ["rong-phun-hoa-cau", { atk: 7, raised: { atk: 3, def: 0, mdef: 0, hp: 0 } }] }, { 0: ["may-chem", { atk: 0, def: 0, mdef: 0, hp: 20, maxHp: 20 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  const done = drain(D.disarmMon(swung, 0, uid(swung, 0, 0), "Giải giới"));
  assert.equal(at(done, 1, 0).hp, 16, done.live);
});

test("Giải giới lúc skill đã lên chuỗi: skill vẫn nổ", () => {
  let s = board({ 0: ["rong-phun-hoa-cau", {}] }, { 0: ["may-chem", { atk: 0, def: 0, mdef: 1, hp: 20, maxHp: 20 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const cast = D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 1);
  assert.equal(cast.pending?.kind, "beam", cast.live);
  const cut = D.disarmMon(cast, 0, uid(cast, 0, 0), "Giải giới");
  const done = drain(cut);
  assert.ok(at(done, 1, 0).hp < 20, "Hoả cầu vẫn trúng: " + done.live);
  assert.ok(!at(done, 0, 0).disarm?.launch);
  const fresh = { ...done, turn: 0, round: 0, step: "main", counterAsk: null, players: done.players.map((p, i) => ({ ...p, orb: 5, field: i === 0 ? p.field.map((m) => (m ? { ...m, dim: false, used: false } : m)) : p.field })) };
  const again = D.useSkill(fresh, uid(done, 0, 0), uid(done, 1, 0), 1);
  assert.ok(/vô hiệu hoá/.test(again.live), "skill mới vẫn bị chặn: " + again.live);
});

test("Giải giới lúc Cò quay đã lên chuỗi: máy quay vẫn chạy hết, xong thì hết dấu", () => {
  let s = board({ 0: ["thuong-quan-long", {}] }, { 0: ["may-chem", { atk: 0, def: 0, mdef: 0, hp: 20, maxHp: 20 }], 1: ["kizuran", { hp: 20, maxHp: 20 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const cast = D.declareSkill(s, uid(s, 0, 0), null, 0);
  assert.equal(cast.pending?.kind, "beam", cast.live);
  let x = drain(D.disarmMon(cast, 0, uid(cast, 0, 0), "Giải giới"));
  assert.ok(x.reel, "máy quay mở: " + x.live);
  assert.ok(at(x, 0, 0).disarm?.launch, "còn dấu khi máy quay chạy");
  x = D.pullReel(x);
  x = D.settleReel(x);
  x = drain(x);
  assert.ok(!x.reel, "máy quay đóng");
  assert.ok(at(x, 0, 0).disarm && !at(x, 0, 0).disarm.launch, "hết dấu");
});

test("Giải giới tắt skill bị động: Chiến binh rồng nhận đủ sát thương, Khổng lồ 1 mắt đánh không tốn mana, không tăng công", () => {
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 4, def: 0, hp: 20, maxHp: 20 }] }, { 0: ["chien-binh-rong", { atk: 0, def: 0, mdef: 0, hp: 20, maxHp: 20 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const plain = drain(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  const disarmedBoth = D.disarmMon(D.disarmMon(s, 0, uid(s, 0, 0), "Giải giới"), 1, uid(s, 1, 0), "Giải giới");
  const giant = at(disarmedBoth, 0, 0);
  const swung = drain(D.attackMonster(disarmedBoth, uid(s, 0, 0), uid(s, 1, 0)));
  assert.equal(swung.players[0].orb, 5, "không tốn mana: " + swung.live);
  assert.equal(at(swung, 0, 0).atk, giant.atk, "không tăng công");
  const lost = at(disarmedBoth, 1, 0).hp - at(swung, 1, 0).hp;
  const dragon = at(disarmedBoth, 1, 0);
  assert.equal(lost, Math.min(Math.max(0, giant.atk - dragon.def), dragon.hp), "nhận đủ sát thương ngay (trừ thủ gốc): " + swung.live);
  assert.ok(20 - at(plain, 1, 0).hp < lost, "không bị giải giới thì Vảy rồng chia nhỏ");
});

test("Giải giới: mọi lá có skill bị động/phản ứng đều có dòng trong disarm-passives.ts", () => {
  const need = Object.entries(SB.SKILL_BOOK)
    .filter(([, list]) => list.some((e) => e.kind === "passive" || e.kind === "spell"))
    .map(([id]) => id);
  const missing = need.filter((id) => !SP.DISARM_PASSIVES[id]);
  assert.deepEqual(missing, [], "lá mới có skill bị động, thêm vào disarm-passives.ts và chặn khi bị giải giới: " + missing.join(", "));
  const stale = Object.keys(SP.DISARM_PASSIVES).filter((id) => !need.includes(id));
  assert.deepEqual(stale, [], "dòng thừa trong disarm-passives.ts: " + stale.join(", "));
  const open = Object.entries(SP.DISARM_PASSIVES).filter(([, v]) => v.status === "chua").length;
  console.log(`     (giải giới: ${open} lá skill bị động chưa rà)`);
});

test("Giải giới Lính đá: thủ đã mòn giữ như máu, không ép đánh, không mòn thêm", () => {
  const s = board({ 0: ["khong-lo-mot-mat", {}] }, { 0: ["linh-chien-da-khong-lo", { def: 1, mdef: 2 }] });
  const cut = D.disarmMon(s, 1, uid(s, 1, 0), "Giải giới");
  assert.equal(at(cut, 1, 0).def, 1);
  assert.equal(at(cut, 1, 0).mdef, 2);
  assert.equal(D.tauntWalls(cut, uid(cut, 0, 0)).length, 0, "không còn ép đánh");
  const hit = drain(D.attackMonster({ ...cut, players: cut.players.map((p) => ({ ...p, orb: 5 })) }, uid(cut, 0, 0), uid(cut, 1, 0)));
  const mon = at(hit, 1, 0);
  if (mon) {
    assert.equal(mon.def, 1, "không mòn thêm: " + hit.live);
    assert.equal(mon.mdef, 2);
  }
});

let failed = 0;
test("Lính chiến đá khổng lồ (21/11): quái địch chỉ được chọn nó làm mục tiêu (đánh thường, đánh người chơi, kỹ năng); quái 5 sao không bị ép", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 5, def: 2, hp: 10, maxHp: 10 }], 1: ["rong-con", {}] }, { 0: ["linh-chien-da-khong-lo", {}], 1: ["may-chem", {}] });
  const other = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 1));
  assert.equal(other.step, "main", "không đánh Máy chém được: " + other.live);
  assert.match(other.live, /Lính chiến đá khổng lồ/);
  const face = D.attackFace(s, uid(s, 0, 0));
  assert.equal(face.step, "main", "không đánh người chơi được: " + face.live);
  const ok = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(ok.step, "respond", "đánh Lính đá được: " + ok.live);
  const rich = { ...s, players: s.players.map((p) => ({ ...p, orb: 5 })) };
  const skill = D.useSkill(rich, uid(s, 0, 1), uid(s, 1, 1), 0);
  assert.equal(skill.players[1].field[1].hp, at(s, 1, 1).hp, "kỹ năng không nhắm Máy chém được: " + skill.live);
  assert.equal(skill.pending ?? null, null);
  const five = board({ 0: ["rong-ac-ma", {}] }, { 0: ["linh-chien-da-khong-lo", {}], 1: ["may-chem", {}] });
  const free = D.attackMonster(five, uid(five, 0, 0), uid(five, 1, 1));
  assert.notEqual(free.live, D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 1)).live, "quái 5 sao chọn tự do: " + free.live);
});

test("Lính chiến đá khổng lồ: mỗi đợt công kích trúng nó thì thủ và thủ phép giảm 1, vĩnh viễn; không còn đỡ đòn cho đồng minh", () => {
  const s = board({ 0: ["khong-lo-mot-mat", { atk: 2, def: 2, hp: 10, maxHp: 10 }] }, { 0: ["linh-chien-da-khong-lo", {}], 1: ["may-chem", {}] });
  const card = C.monsterCard("linh-chien-da-khong-lo");
  assert.deepEqual([card.atk, card.def, card.mdef, card.hp], [2, 3, 3, 6]);
  const done = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  const stone = at(done, 1, 0);
  assert.equal(stone.hp, 6, "2 công không xuyên 3 thủ: " + done.live);
  assert.deepEqual([stone.def, stone.mdef], [2, 2], "giảm 1 cả hai sau đợt đó");
  assert.equal(D.canWall(s, uid(s, 1, 0)), false);
});

test("Tinh linh đàn hạc: triệu hồi chính nó +2 mana vào mộ mana (dư lên sao); đầu lượt +1 mana mỗi con; quái khác triệu hồi không kích", () => {
  const spent = (p) => D.STAR_COST.slice(0, p.stars).reduce((a, b) => a + b, 0) + p.starGems;
  let s = board({}, {});
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0, stars: 2, starGems: 0 })) };
  s = D.testGrant(s, 0, "tinh-linh-dan-hac", false);
  const harp = D.summon(s, s.players[0].reserve.findIndex((p) => p.id === "tinh-linh-dan-hac"), 0);
  assert.equal(harp.players[0].field[0]?.cardId, "tinh-linh-dan-hac", harp.live);
  assert.equal(spent(harp.players[0]) - spent(s.players[0]), 4, "2 mana trả + 2 mana trao");
  assert.match(harp.live, /Tiếng nhạc du dương/);
  let other = D.testGrant(s, 0, "may-chem", false);
  other = { ...other, players: other.players.map((p, i) => (i === 0 ? { ...p, field: [harp.players[0].field[0], null, null, null, null, null] } : p)) };
  const plain = D.summon(other, other.players[0].reserve.findIndex((p) => p.id === "may-chem"), 1);
  const fee = C.MONSTERS.find((m) => m.id === "may-chem").gems;
  assert.equal(spent(plain.players[0]) - spent(other.players[0]), fee, "chỉ mana trả cho Máy chém: đàn hạc trên sân không kích");
  let t = board({}, { 0: ["tinh-linh-dan-hac"], 1: ["tinh-linh-dan-hac"] });
  t = { ...t, players: t.players.map((p) => ({ ...p, orb: 0, flask: 0 })) };
  const closed = D.endTurn(D.endTurn(t));
  assert.equal(closed.players[1].orb, 3, "1 + 2 con đàn hạc");
  assert.match(closed.live + (closed.log ?? []).join(" "), /Tiếng nhạc du dương cho thêm 2 gem/);
});

test("Khoá 1: quái bị khoá không chặn, không Trả đòn; hết đòn thì gỡ khoá. Mũi tên thiên sứ trúng người chơi thì rút 1 lá", () => {
  const settle = (x) => { for (let i = 0; i < 6 && x.step === "respond"; i += 1) x = D.passResponse(x); return x; };
  let s = board({ 0: ["thien-su-vo-hinh"] }, { 0: ["rong-con", { atk: 2, def: 0, hp: 9, maxHp: 9 }], 1: ["may-chem", { atk: 2, def: 0, hp: 9, maxHp: 9 }] });
  const angel = uid(s, 0, 0);
  assert.deepEqual(D.blockLockChoices(s, angel).sort(), [uid(s, 1, 0), uid(s, 1, 1)].sort());
  const locked = D.blockLockStrike(s, angel, uid(s, 1, 0), (x) => D.attackFace(x, angel));
  assert.equal(locked.hold?.blockLock?.uid, uid(s, 1, 0), locked.live);
  assert.equal(at(locked, 1, 0).blockLock, angel);
  assert.equal(D.assignBlock(locked, uid(s, 1, 0)).hold?.blocker ?? null, null, "quái bị khoá không chặn được");
  const pile = D.pileLeft(s.players[0]);
  const done = settle(locked);
  assert.ok(done.players[1].hp < s.players[1].hp);
  assert.equal(D.pileLeft(done.players[0]), pile - 1, "Mũi tên thiên sứ rút 1 lá");
  assert.equal(done.players[0].draws, s.players[0].draws, "không tính lượt rút");
  assert.equal(at(done, 1, 0).blockLock, undefined, "hết đòn thì gỡ khoá");
  const blocked = settle(D.assignBlock(D.attackFace(s, angel), uid(s, 1, 1)));
  assert.equal(blocked.players[1].hp, s.players[1].hp);
  assert.equal(D.pileLeft(blocked.players[0]), pile, "bị chặn hết thì không rút");
  const free = settle(D.attackMonster(s, angel, uid(s, 1, 0)));
  assert.ok(free.counterAsk, "không khoá thì mục tiêu được Trả đòn");
  const blockLocked = settle(D.blockLockStrike(s, angel, uid(s, 1, 0), (x) => D.attackMonster(x, angel, uid(s, 1, 0))));
  assert.ok(!blockLocked.counterAsk, "mục tiêu bị khoá thì không Trả đòn");
  assert.equal(at(blockLocked, 1, 0).blockLock, undefined);
});

test("Song sát (25/11): 2 quái lần lượt ra đòn, thủ mất đúng phần đã chặn tới hết giao tranh; không chặn, không Trả đòn", () => {
  const make = (mine, theirs, hand1 = []) => {
    const s = board(mine, theirs);
    return { ...s, players: s.players.map((p, i) => ({ ...p, orb: 4, flask: 0, hand: i === 0 ? ["song-sat"] : hand1, tolls: [] })) };
  };
  let s = make({ 0: ["may-chem", { atk: 5 }], 1: ["may-chem", { atk: 5 }] }, { 0: ["khong-lo-mot-mat", { hp: 20, maxHp: 20, def: 4, mdef: 0 }] });
  const [a, b, foe] = [uid(s, 0, 0), uid(s, 0, 1), uid(s, 1, 0)];
  const code = D.duoCode([{ uid: a, act: "atk" }, { uid: b, act: "atk" }]);
  const cast = D.castSpell(s, 0, foe, false, code);
  assert.equal(cast.step, "respond", "tự mở chuỗi: " + cast.live);
  assert.equal(cast.players[0].orb, 3, "1 mana (1/12: giảm từ 2)");
  const done = D.passResponse(cast);
  // Đòn 1: thủ 4 chặn 4, vào 1; thủ mất 4. Đòn 2: vào nguyên 5.
  assert.equal(at(done, 1, 0).hp, 14, done.live);
  assert.equal(at(done, 1, 0).def, 4, "hết giao tranh trả lại thủ");
  assert.equal(at(done, 1, 0).shred, undefined);
  assert.ok(!at(done, 0, 0).used && !at(done, 0, 1).used, "không tính hành động của vòng");
  assert.ok(!done.counterAsk, "không Trả đòn");
  assert.equal(done.step, "main");
  // Thiếu quái: không dùng được; lựa chọn sai bị từ chối.
  const one = make({ 0: ["may-chem", {}] }, { 0: ["khong-lo-mot-mat", {}] });
  assert.match(D.castSpell(one, 0, uid(one, 1, 0), false, "").live, /2 quái/);
  // Kỹ năng khi đang bị khống chế: vẫn ra đòn, khống chế còn nguyên sau đó.
  let k = make({ 0: ["rong-con", { stun: 2 }], 1: ["may-chem", { atk: 3 }] }, { 0: ["khong-lo-mot-mat", { hp: 30, maxHp: 30, def: 0, mdef: 0 }] });
  const kc = D.castSpell(k, 0, uid(k, 1, 0), false, D.duoCode([{ uid: uid(k, 0, 0), act: 0 }, { uid: uid(k, 0, 1), act: "atk" }]));
  assert.equal(kc.step, "respond", kc.live);
  const kd = D.passResponse(kc);
  assert.ok(at(kd, 1, 0).hp < 27, "Hơi thở rồng + đánh thường đều vào: " + kd.live);
  assert.equal(at(kd, 0, 0).stun, 2, "khống chế trả lại");
});

test("Song sát (25/11): chỉ skill Trả đòn được và gây sát thương (skill chậm, đa mục tiêu bị từ chối)", () => {
  let s = board({ 0: ["loi-nguyen-cua-rong", {}], 1: ["may-chem", { atk: 3 }] }, { 0: ["khong-lo-mot-mat", { hp: 30, maxHp: 30 }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 5, flask: 0, hand: i === 0 ? ["song-sat"] : [], tolls: [] })) };
  const slow = D.castSpell(s, 0, uid(s, 1, 0), false, D.duoCode([{ uid: uid(s, 0, 0), act: 0 }, { uid: uid(s, 0, 1), act: "atk" }]));
  assert.notEqual(slow.step, "respond", "Địa ngục lửa (skill chậm) không được chọn: " + slow.live);
  assert.equal(slow.players[0].orb, 5, "không mất mana");
});

test("Song sát (25/11): đáp lại trong chuỗi, nổ trước đòn đang chờ; Hấp thụ ma pháp nuốt được", () => {
  const make = (hand1) => {
    let s = board({ 0: ["may-chem", { atk: 4 }], 1: ["may-chem", { atk: 4 }] }, { 0: ["khong-lo-mot-mat", { hp: 20, maxHp: 20, atk: 1, def: 0, mdef: 0 }] }, { turn: 1, round: 1 });
    s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 4, flask: 0, hand: i === 0 ? ["song-sat"] : hand1, tolls: [] })) };
    return D.attackMonster(s, uid(s, 1, 0), uid(s, 0, 0));
  };
  const s = make([]);
  assert.equal(s.step, "respond", s.live);
  assert.equal(s.hold.priority, 0);
  const code = D.duoCode([{ uid: uid(s, 0, 0), act: "atk" }, { uid: uid(s, 0, 1), act: "atk" }]);
  const cast = D.castSpell(s, 0, uid(s, 1, 0), false, code);
  assert.ok(cast.hold?.duo, "chờ trong chuỗi: " + cast.live);
  assert.equal(cast.hold.priority, 1);
  const done = D.passResponse(cast);
  assert.equal(at(done, 1, 0)?.hp ?? 0, 12, "8 sát thương trước khi đòn đánh giải quyết: " + done.live);
  // Hấp thụ ma pháp nuốt Song sát: không ai mất máu vì nó.
  const e = make(["hap-thu-ma-phap"]);
  let eat = D.castSpell(e, 0, uid(e, 1, 0), false, D.duoCode([{ uid: uid(e, 0, 0), act: "atk" }, { uid: uid(e, 0, 1), act: "atk" }]));
  eat = D.castSpell(eat, 0, null);
  assert.equal(eat.hold?.duo, undefined, "bị nuốt: " + eat.live);
  for (let n = 0; n < 4 && eat.step === "respond"; n += 1) eat = D.passResponse(eat);
  assert.equal(at(eat, 1, 0).hp, 20, eat.live);
});

test("Pháo kích (23/11): skill chậm; nổ thì quái làm đạn mất, 65% máu hiện tại + sao chuẩn lên quái/người chơi, phá lá tường thành; 0 mana (chủ game 07/12), đạn mất trước thì huỷ, bị Hấp thụ ma pháp nuốt thì không nổ", () => {
  const make = () => {
    let s = board({ 0: ["rua-may-ban-da", { hp: 3, maxHp: 3 }], 1: ["rong-con", { hp: 5, maxHp: 5 }], 3: ["may-chem", { hp: 2, maxHp: 2 }] }, { 0: ["khong-lo-mot-mat", { hp: 10, maxHp: 10, def: 5 }] });
    return { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0 })) };
  };
  // Bắn quái: đạn Rồng con máu 5 (1 sao) → làm tròn(3,25) + 1 = 4 chuẩn, bỏ qua thủ.
  let s = make();
  const shell = uid(s, 0, 1);
  const queued = D.useSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0, true, shell);
  assert.equal(queued.step, "respond", queued.live);
  assert.equal(queued.players[0].orb, 3, "Pháo kích 0 mana");
  assert.match(D.assignBlock(queued, uid(s, 1, 0)).live, /không chặn được/);
  const done = D.passResponse(queued);
  const blow = Math.round(5 * 0.65) + 1;
  assert.equal(D.catapultDamage(at(s, 0, 1)), blow, "65% máu hiện tại (5) làm tròn + 1 sao");
  assert.equal(at(done, 1, 0).hp, 10 - blow, `Khổng lồ mất ${blow} dù thủ 5 | ${done.live}`);
  assert.equal(at(done, 0, 1), null, "đạn mất");
  assert.equal(done.players[0].orb, 3, "nổ không trừ mana");
  assert.ok(done.boom?.from?.[shell], "hiệu ứng biết con rùa");
  // Bắn người chơi: đạn Máy chém máu 2 (1 sao) → làm tròn(1,3) + 1 = 2 chuẩn.
  s = make();
  const hp = s.players[1].hp;
  const face = D.passResponse(D.useSkill(s, uid(s, 0, 0), null, 0, true, uid(s, 0, 3)));
  assert.equal(face.players[1].hp, hp - 2, face.live);
  // Bắn lá tường thành: Gương phòng hộ của đối thủ bị phá.
  s = make();
  s = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, mirror: 3 } : p)) };
  const wall = D.passResponse(D.useSkill(s, uid(s, 0, 0), null, 0, true, `${uid(s, 0, 3)}|wall`));
  assert.equal(wall.players[1].mirror, 0, wall.live);
  assert.equal(wall.players[1].hp, s.players[1].hp, "không trúng người chơi");
  // Đạn mất trước lúc nổ: skill bị huỷ, mana đã trả vẫn mất.
  s = make();
  const waiting = D.useSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0, true, shell);
  const gone = { ...waiting, players: waiting.players.map((p, i) => (i === 0 ? { ...p, field: p.field.map((m) => (m?.uid === shell ? null : m)) } : p)) };
  const cancelled = D.passResponse(gone);
  assert.equal(at(cancelled, 1, 0).hp, 10, cancelled.live);
  assert.equal(cancelled.players[0].orb, 3, "không tốn mana");
  assert.match(cancelled.live, /Pháo kích bị huỷ/);
  // Bị Hấp thụ ma pháp nuốt: không nổ; đạn đã hy sinh lúc xác nhận nên vẫn mất (chủ game 08/12).
  s = make();
  const held = D.testGrant(D.useSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0, true, shell), 1, "hap-thu-ma-phap", false);
  const eaten = D.castSpell(held, held.players[1].hand.indexOf("hap-thu-ma-phap"), null);
  assert.equal(eaten.step, "main", eaten.live);
  assert.equal(at(eaten, 1, 0).hp, 10);
  assert.equal(at(eaten, 0, 1), null, "đạn vẫn mất");
  assert.equal(eaten.players[0].orb, 3, "không tốn mana");
  // Không có đạn thì không lên hàng chờ.
  assert.notEqual(D.useSkill(make(), uid(s, 0, 0), uid(s, 1, 0), 0, true, null).step, "respond");
});

test("Hiệp sĩ của vua/hậu (25/11): Kiếm hỏi lúc tấn công chủ động, 1 mana +2 công cho đòn đó; thiếu mana thì không hỏi", () => {
  const make = (orb) => {
    const s = board({ 0: ["hiep-si-cua-vua", { atk: 3, def: 0, mdef: 0, hp: 3, maxHp: 3 }] }, { 0: ["may-chem", { atk: 0, def: 0, mdef: 0, hp: 20, maxHp: 20 }] });
    return { ...s, players: s.players.map((p, i) => ({ ...p, orb: i === 0 ? orb : 0 })) };
  };
  let s = make(2);
  const asked = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(asked.swordAsk?.kind, "melee", asked.live);
  assert.equal(asked.pending, null, "chưa lên hàng chờ khi đang hỏi");
  const yes = D.answerSword(asked, true);
  assert.equal(yes.pending?.kind, "melee", yes.live);
  assert.equal(yes.players[0].orb, 1, "Kiếm tốn 1 mana");
  const hit = D.passResponse(yes);
  assert.equal(at(hit, 1, 0).hp, 15, "3 công + 2 Kiếm: " + hit.live);
  assert.equal(at(hit, 0, 0).blessAtk ?? 0, 0, "hết đòn thì mất +2");
  const no = D.passResponse(D.answerSword(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)), false));
  assert.equal(at(no, 1, 0).hp, 17, "không dùng Kiếm: " + no.live);
  assert.equal(no.players[0].orb, 2);
  s = make(0);
  const broke = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(broke.swordAsk ?? null, null, "0 mana thì không hỏi");
  assert.equal(broke.pending?.kind, "melee");
  // Đánh người chơi cũng hỏi.
  s = make(1);
  const face = D.attackFace(s, uid(s, 0, 0));
  assert.equal(face.swordAsk?.kind, "face", face.live);
  const landed = D.passResponse(D.answerSword(face, true));
  assert.equal(landed.players[1].hp, s.players[1].hp - 5, landed.live);
});

test("Hiệp sĩ của vua/hậu (25/11): Khiên +4 thủ trước đòn vật lý đầu tiên trong lượt, +4 thủ phép trước đòn phép (đòn đánh của hậu là phép); hết lượt thì mất", () => {
  const make = (foe) => {
    const s = board({ 0: ["hiep-si-cua-vua", { atk: 0, def: 0, mdef: 0, hp: 10, maxHp: 10 }] }, { 0: [foe, { atk: 5, def: 0, mdef: 0, hp: 20, maxHp: 20 }], 1: ["may-chem", { atk: 5, def: 0, mdef: 0, hp: 20, maxHp: 20 }] }, { turn: 1, round: 1 });
    return { ...s, players: s.players.map((p) => ({ ...p, orb: 0 })) };
  };
  let s = make("may-chem");
  let hit = D.passResponse(D.attackMonster(s, uid(s, 1, 0), uid(s, 0, 0)));
  assert.equal(at(hit, 0, 0).hp, 9, "5 công - 4 thủ của Khiên: " + hit.live);
  assert.deepEqual(at(hit, 0, 0).kGuard, { def: 4, mdef: 0 });
  assert.ok(hit.log.some((line) => /giương Khiên, \+4 thủ/.test(line)), hit.log.slice(-3).join(" | "));
  // Lần thứ hai trong cùng lượt: không bật lại, thủ +4 vẫn còn.
  hit = { ...hit, counterAsk: null, turn: 1, step: "main", pending: null, hold: null };
  const again = D.passResponse(D.attackMonster(hit, uid(s, 1, 1), uid(s, 0, 0)));
  assert.equal(at(again, 0, 0).hp, 8, again.live);
  // Hết lượt: Khiên mất, lượt sau bật lại được.
  const next = closeRound(again);
  assert.equal(at(next, 0, 0)?.kGuard, undefined);
  // Đòn đánh của Hiệp sĩ của hậu là sát thương phép: Khiên vào thủ phép.
  s = make("hiep-si-cua-hau");
  const magic = D.passResponse(D.attackMonster(s, uid(s, 1, 0), uid(s, 0, 0)));
  assert.equal(at(magic, 0, 0).hp, 9, magic.live);
  assert.deepEqual(at(magic, 0, 0).kGuard, { def: 0, mdef: 4 });
});

// Suối nguồn sinh mệnh (chủ game 25/11)
test("Suối nguồn sinh mệnh lần 1: hồi 1 + 2 máu tối đa tới hết lượt, về bộ bài thành bản đã dùng, xáo, rút 1 lá miễn phí", () => {
  let s = board({ 0: ["rong-con", { hp: 3, maxHp: 5 }] }, { 0: ["khong-lo-mot-mat"] });
  s = D.testGrant(s, 0, C.SPRING, false);
  const me = s.players[0];
  const deckBefore = me.spellDeck.length + me.monsterDeck.length;
  const done = D.castSpell(s, me.hand.indexOf(C.SPRING), uid(s, 0, 0));
  assert.equal(at(done, 0, 0).hp, 6, done.live);
  assert.equal(at(done, 0, 0).maxHp, 7);
  assert.ok(!done.players[0].hand.includes(C.SPRING), "lá rời tay");
  const pile = [...done.players[0].spellDeck, ...done.players[0].hand];
  assert.ok(pile.includes(C.SPRING_WORN), "lá về bộ bài thành bản đã dùng");
  assert.equal(done.players[0].spellDeck.length + done.players[0].monsterDeck.length, deckBefore, "về 1 lá, rút 1 lá");
  assert.equal(done.players[0].hand.length + done.players[0].reserve.length, me.hand.length + me.reserve.length, "rút bù 1 lá");
  assert.equal(done.players[0].draws, me.draws, "rút miễn phí, không tính lá rút của vòng");
  assert.ok(!(done.players[0].spent ?? []).includes(C.SPRING), "không vào mộ");
  assert.equal(done.turn, D.OUT_COMBAT_YIELDS ? 1 : 0, "siêu tốc dùng ở lượt mình không nhường lượt (chủ game 03/12)");
  const over = closeRound(done);
  assert.equal(at(over, 0, 0).maxHp, 5, "hết lượt máu tối đa về lại");
  assert.equal(at(over, 0, 0).hp, 5, "máu hiện tại kẹp xuống");
});

test("Suối nguồn sinh mệnh lần 2: vào mộ, không rút", () => {
  let s = board({ 0: ["rong-con", { hp: 5, maxHp: 5 }] }, { 0: ["khong-lo-mot-mat"] });
  s = D.testGrant(s, 0, C.SPRING_WORN, false);
  const me = s.players[0];
  const done = D.castSpell(s, me.hand.indexOf(C.SPRING_WORN), uid(s, 0, 0));
  assert.equal(at(done, 0, 0).hp, 7, done.live);
  assert.ok((done.players[0].spent ?? []).includes(C.SPRING), "vào mộ");
  assert.equal(done.players[0].hand.length, me.hand.length - 1, "không rút");
  assert.equal(done.players[0].spellDeck.length, me.spellDeck.length);
  assert.ok(!done.players[0].spellDeck.includes(C.SPRING_WORN));
});

test("Suối nguồn sinh mệnh siêu tốc trong chuỗi: nổ ngay, quyền đáp vẫn ở người dùng; nhắm được quái Ẩn của mình; không nhắm quái địch", () => {
  let s = board({ 0: ["rong-con", { hp: 20, maxHp: 20 }] }, { 0: ["khong-lo-mot-mat", { hp: 4, maxHp: 6, lurk: { left: 4 } }] });
  s = D.testGrant(s, 1, C.SPRING, false);
  const hit = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(hit.step, "respond", hit.live);
  const wrong = D.castSpell(hit, hit.players[1].hand.indexOf(C.SPRING), uid(s, 0, 0));
  assert.equal(wrong.players[1].hand.length, hit.players[1].hand.length, "quái địch không nhắm được");
  const done = D.castSpell(hit, hit.players[1].hand.indexOf(C.SPRING), uid(s, 1, 0));
  assert.equal(at(done, 1, 0).hp, 7, done.live);
  assert.equal(done.step, "respond", "đòn vẫn chờ");
  assert.equal(done.hold.priority, 1, "quyền đáp vẫn ở người dùng");
  assert.deepEqual(D.springAllies(hit, 1), [uid(s, 1, 0)]);
});

/** Chị em Harpie (chủ game 26/11): dung hợp 2 Harpie Lady (1 trên sân nếu `onField`) ra 3 lá chung chỉ số. */
function sisters(onField = true) {
  let s = D.createDuel(DECK, "test");
  s = { ...s, players: s.players.map((p) => ({ ...p, field: Array(6).fill(null), hand: [] })) };
  s = D.testGrant(s, 0, "my-dieu-nhan", onField);
  s = D.testGrant(s, 0, "my-dieu-nhan", false);
  s = D.testGrant(s, 1, "khong-lo-mot-mat", true);
  const wit = { wit: { born: 1, last: 1, picked: ["charm"], deeds: [] }, shed: ["armor", "gust", "lash"] };
  s = { ...s, turn: 0, round: 0, step: "main", pending: null, hold: null, wileAsk: null, opening: false };
  s = { ...s, players: s.players.map((p) => ({ ...p, stars: 3, orb: 3, summons: 0, field: p.field.map((m) => m && { ...m, dim: false, ...(m.cardId === "my-dieu-nhan" ? wit : {}) }) })) };
  return D.fuseSet(s, s.players[0].reserve.findIndex((r) => r.id === "my-dieu-nhan"), "chi-em-harpie", 0);
}
const sis = (s, id) => s.players[0].field.find((m) => m?.cardId === id);
const settle = (s) => {
  let g = 0;
  while (s.step === "respond" && g++ < 30) s = D.passResponse(s);
  return s;
};

test("Chị em Harpie: 2 Harpie Lady dung hợp, giữ chỉ số Harpie trên sân +1/1/1/3, tự vào 1 ô trước + 2 ô sau, giữ Giảo hoạt", () => {
  const s = sisters();
  assert.equal(at(s, 0, 0)?.cardId, "harpie-chi-thu", s.live);
  assert.deepEqual([at(s, 0, 3)?.cardId, at(s, 0, 4)?.cardId], ["harpie-chi-ca", "harpie-em-ut"]);
  for (const slot of [0, 3, 4]) assert.deepEqual([at(s, 0, slot).atk, at(s, 0, slot).def, at(s, 0, slot).mdef, at(s, 0, slot).hp, at(s, 0, slot).maxHp], [4, 1, 1, 6, 6]);
  assert.deepEqual(at(s, 0, 3).wit.picked, ["charm"], "Giảo hoạt giữ lại sau dung hợp");
  assert.equal(s.wileAsk ?? null, null);
  const both = sisters(false);
  assert.equal(both.wileAsk?.length, 1, "2 lá trên tay: mời Giảo hoạt 1 lần cho cả nhóm");
});

test("Chị em Harpie: thiếu ô (1 trước + 2 sau) thì không dung hợp được", () => {
  let s = D.createDuel(DECK, "test");
  s = { ...s, players: s.players.map((p) => ({ ...p, field: Array(6).fill(null) })) };
  for (let i = 0; i < 3; i += 1) s = D.testGrant(s, 0, "khong-lo-mot-mat", true);
  s = D.testGrant(D.testGrant(s, 0, "my-dieu-nhan", false), 0, "my-dieu-nhan", false);
  s = { ...s, turn: 0, step: "main", players: s.players.map((p) => ({ ...p, stars: 3, summons: 0 })) };
  const out = D.fuseSet(s, s.players[0].reserve.findIndex((r) => r.id === "my-dieu-nhan"), "chi-em-harpie", 0);
  assert.equal(out.players, s.players, out.live);
});

test("Chị em Harpie: chung bể máu; đòn vào 1 lá trừ 1 lần, đòn lan vào cả 3 cộng dồn (5×3 hạ cả nhóm)", () => {
  // Nhóm dung hợp ở 3 sao nên đang khoá và có lá chắn (chủ game 25/12): bỏ lá chắn để đo bể máu.
  const bare = (d) => ({ ...d, players: d.players.map((p) => ({ ...p, field: p.field.map((m) => m && { ...m, aegis: undefined }) })) });
  let s = bare(sisters());
  const foe = s.players[1].field.find(Boolean).uid;
  s = { ...s, turn: 1, round: 1, players: s.players.map((p, i) => (i === 1 ? { ...p, field: p.field.map((m) => m && { ...m, dim: false, used: false }) } : p)) };
  s = settle(D.attackMonster(s, foe, sis(s, "harpie-chi-thu").uid));
  const hp = [0, 3, 4].map((slot) => at(s, 0, slot).hp);
  assert.ok(hp[0] < 6 && hp.every((n) => n === hp[0]), `cả 3 cùng máu: ${hp}`);
  let aoe = bare(sisters());
  aoe = { ...aoe, turn: 1, round: 1, players: aoe.players.map((p, i) => (i === 1 ? { ...p, orb: 5, stars: 3, hand: ["sam-set-tan-the"], tolls: [false] } : p)) };
  aoe = settle(D.castSpell(aoe, 0, null));
  assert.ok(aoe.players[0].field.every((m) => !m), aoe.live);
});

test("Chị em Harpie: 1 lá tấn công thì cả 3 mất lượt tấn công vòng này; skill vẫn riêng", () => {
  let s = sisters();
  s = { ...s, turn: 0, players: s.players.map((p) => ({ ...p, field: p.field.map((m) => m && { ...m, dim: false }) })) };
  const foe = s.players[1].field.find(Boolean).uid;
  let a = settle(D.attackMonster(s, sis(s, "harpie-chi-ca").uid, foe));
  a = { ...a, turn: 0 };
  const again = D.attackMonster(a, sis(a, "harpie-em-ut").uid, foe);
  assert.match(again.live, /đã tấn công/);
  const skill = settle(D.useSkill(a, sis(a, "harpie-chi-thu").uid, sis(a, "harpie-chi-thu").uid, D.SISTER_SKILL));
  assert.ok(sis(skill, "harpie-chi-thu").fury, skill.live);
});

test("Chị em Harpie: Động viên hồi 2 + 1 công, Máu chiến ban Xuyên chặn, Hoá đá khoá và bỏ thủ; hết lượt thì mất", () => {
  let s = sisters();
  s = { ...s, turn: 0, players: s.players.map((p) => ({ ...p, field: p.field.map((m) => m && { ...m, dim: false, ...(m.kin ? { hp: 3, kin: { ...m.kin, base: { ...m.kin.base, hp: 3 } } } : {}) }) })) };
  const foe = s.players[1].field.find(Boolean).uid;
  let k = D.useSkill(s, sis(s, "harpie-chi-ca").uid, sis(s, "harpie-chi-thu").uid, D.SISTER_SKILL);
  assert.deepEqual([0, 3, 4].map((slot) => at(k, 0, slot).hp), [4, 4, 4], k.live);
  assert.equal(D.liveAtk(at(k, 0, 4)), 5);
  k = settle(D.useSkill({ ...k, turn: 0 }, sis(k, "harpie-chi-thu").uid, sis(k, "harpie-em-ut").uid, D.SISTER_SKILL));
  assert.ok(at(k, 0, 4).fury, k.live);
  k = settle(D.useSkill({ ...k, turn: 0 }, sis(k, "harpie-em-ut").uid, foe, D.SISTER_SKILL));
  const stoned = k.players[1].field.find(Boolean);
  assert.deepEqual([stoned.def, stoned.mdef, D.cannotAct(stoned)], [0, 0, true], k.live);
  k = { ...k, turn: 0, players: k.players.map((p) => ({ ...p, orb: 1, flask: 0 })) };
  k = D.endTurn(D.endTurn(k));
  const back = k.players[1].field.find(Boolean);
  assert.deepEqual([back.def, Boolean(back.stone), D.liveAtk(at(k, 0, 4)), Boolean(at(k, 0, 4).fury)], [1, false, 4, false]);
});

test("Chị em Harpie (27/11): Máu chiến và Hoá đá chờ trong chuỗi, nổ khi hai bên bỏ qua; Động viên nổ ngay", () => {
  let s = sisters();
  s = { ...s, turn: 0, players: s.players.map((p) => ({ ...p, field: p.field.map((m) => m && { ...m, dim: false }) })) };
  const foe = s.players[1].field.find(Boolean).uid;
  const stone = D.useSkill(s, sis(s, "harpie-em-ut").uid, foe, D.SISTER_SKILL);
  assert.equal(stone.step, "respond", stone.live);
  assert.ok(!stone.players[1].field.find(Boolean).stone, "chưa nổ");
  const done = settle(stone);
  assert.ok(done.players[1].field.find(Boolean).stone, done.live);
  const fury = D.useSkill(s, sis(s, "harpie-chi-thu").uid, sis(s, "harpie-chi-ca").uid, D.SISTER_SKILL);
  assert.equal(fury.step, "respond");
  assert.ok(sis(settle(fury), "harpie-chi-ca").fury);
  const cheer = D.useSkill(s, sis(s, "harpie-chi-ca").uid, sis(s, "harpie-chi-thu").uid, D.SISTER_SKILL);
  assert.equal(cheer.step, "main");
});

test("Chị em Harpie (27/11): hồi lan cộng dồn (Mưa ma thuật +3 cho cả 3 là +9 vào bể chung, kẹp theo máu tối đa 9)", () => {
  let s = sisters();
  s = { ...s, turn: 0, players: s.players.map((p, i) => ({ ...p, ...(i === 0 ? { hand: ["mua-ma-thuat"], tolls: [false], orb: 5 } : {}), field: p.field.map((m) => m && { ...m, dim: false, ...(m.kin ? { hp: 1, maxHp: 9, kin: { ...m.kin, base: { ...m.kin.base, hp: 1, maxHp: 9 } } } : {}) }) })) };
  const healed = settle(D.castSpell(s, 0, null));
  assert.deepEqual([0, 3, 4].map((slot) => at(healed, 0, slot).hp), [9, 9, 9], healed.live);
});

test("Mưa ma thuật (07/12): hồi 3 máu + giải trừ đồng minh, gây Ẩm 2 lượt lên mọi quái địch kể cả ẩn mình", () => {
  let s = sisters();
  const foes = s.players[1].field.map((m, i) => (i < 2 ? { cardId: "khong-lo-mot-mat", uid: `rain-foe-${i}`, hp: 3, maxHp: 3, atk: 1, def: 0, mdef: 0, stun: 0, ...(i === 1 ? { hidden: true } : {}) } : m));
  s = { ...s, turn: 0, players: s.players.map((p, i) => ({ ...p, ...(i === 0 ? { hand: ["mua-ma-thuat"], tolls: [false], orb: 5 } : { field: foes }), ...(i === 0 ? { field: p.field.map((m) => m && { ...m, dim: false, stun: 2 }) } : {}) })) };
  const after = settle(D.castSpell(s, 0, null));
  const wet = after.players[1].field.filter(Boolean).map((m) => m.wet ?? 0);
  assert.ok(wet.length >= 2 && wet.every((n) => n >= 2), JSON.stringify(wet) + after.live);
  assert.ok(after.players[0].field.filter(Boolean).every((m) => !m.stun), "đồng minh hết choáng");
  assert.ok(after.players[0].field.filter(Boolean).every((m) => !m.wet), "đồng minh không bị ẩm");
});

test("Chị em Harpie (27/11): thu 1 lá về thì cả 3 rời sân (không bị hạ), về tay thành lá Chị em Harpie; triệu hồi lại tách 3 lá giữ chỉ số", () => {
  let s = sisters();
  s = { ...s, turn: 0, players: s.players.map((p, i) => ({ ...p, ...(i === 0 ? { hand: ["thu-hoi-quai-thu"], tolls: [false], orb: 5, summons: 0 } : {}), field: p.field.map((m) => m && { ...m, dim: false, ...(m.kin ? { hp: 4, kin: { ...m.kin, base: { ...m.kin.base, hp: 4 } } } : {}) }) })) };
  const back = settle(D.castSpell(s, 0, sis(s, "harpie-em-ut").uid));
  assert.ok(back.players[0].field.every((m) => !m), back.live);
  // Thu hồi quái thú thu cả 3 về bộ quái thành đúng 1 lá Chị em Harpie, xáo rồi rút lại (có thể còn trong xấp).
  const me = back.players[0];
  const piles = [...me.reserve, ...me.monsterDeck].filter((r) => r.id === "chi-em-harpie");
  assert.equal(piles.length, 1, "1 lá Chị em Harpie");
  assert.equal(piles[0].hp, 4);
  const reserve = [...me.reserve.filter((r) => r.id !== "chi-em-harpie"), piles[0]];
  const idx = reserve.length - 1;
  let again = { ...back, turn: 0, step: "main", pending: null, hold: null, players: back.players.map((p, i) => ({ ...p, summons: 0, stars: 4, ...(i === 0 ? { reserve } : {}) })) };
  again = D.summon(again, idx, 0);
  assert.deepEqual([at(again, 0, 0)?.cardId, at(again, 0, 3)?.cardId, at(again, 0, 4)?.cardId], ["harpie-chi-thu", "harpie-chi-ca", "harpie-em-ut"], again.live);
  assert.equal(at(again, 0, 3).hp, 4);
});

test("Chị em Harpie theo Harpie Lady bản mới: Giảo hoạt chung tạo 1 lá phép lên tay; lá phép chọn 1 chị em phát động, Càng xinh đẹp vào cả nhóm", () => {
  let s = sisters(false);
  assert.equal(s.wileAsk?.length, 1, s.live);
  const pick = s.wileAsk[0].picks[0];
  s = D.answerWile(s, pick);
  assert.ok(s.players[0].hand.includes(D.WILE_CARDS[pick]), "lá phép lên tay: " + s.players[0].hand.join(","));
  s = { ...s, turn: 0, step: "main", pending: null, hold: null, players: s.players.map((p) => ({ ...p, field: p.field.map((m) => m && { ...m, dim: false }) })) };
  assert.deepEqual(D.wileBirds(s, 0).length, 3, "cả 3 chị em chọn được");
  let g = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, hand: i === 0 ? [D.WILE_CARDS.gust] : ["phuc-kich"], tolls: [] })) };
  g = settle(D.castSpell(g, 0, null, false, sis(g, "harpie-em-ut").uid));
  assert.deepEqual([0, 3, 4].map((slot) => at(g, 0, slot).atk), [5, 5, 5], "Càng xinh đẹp chung: " + g.live);
  assert.ok(at(g, 0, 4).dim && !at(g, 0, 3).dim, "chỉ chị em phát động bị khoá");
});

test("Chị em Harpie: Giải giới 1 lá thì cả 3 lá bị vô hiệu hoá (trạng thái chung)", () => {
  let s = sisters();
  s = D.testGrant(s, 1, "doi-mat-tran-giu", true);
  const eye = s.players[1].field.find((m) => m?.cardId === "doi-mat-tran-giu");
  s = { ...s, turn: 1, round: 1, step: "main", pending: null, hold: null, players: s.players.map((p, i) => ({ ...p, ...(i === 1 ? { orb: 3 } : {}), field: p.field.map((m) => m && { ...m, dim: false, used: false }) })) };
  const hit = settle(D.useSkill(s, eye.uid, sis(s, "harpie-em-ut").uid, 0));
  assert.deepEqual([0, 3, 4].map((slot) => Boolean(at(hit, 0, slot)?.disarm)), [true, true, true], hit.live);
});

test("Chị em Harpie: Giáp cơ khí lên 1 chị em thì Càng xinh đẹp vào cả nhóm ngay; Hấp thụ ma pháp nuốt Giáp cơ khí chỉ mất +2 công/+2 thủ phép, không cộng thêm Càng xinh đẹp (30/11)", () => {
  let s = sisters(true);
  s = D.testGrant(s, 0, "giap-co-khi", false);
  s = D.testGrant(s, 1, "hap-thu-ma-phap", false);
  s = { ...s, turn: 1, step: "main", players: s.players.map((p, i) => ({ ...p, orb: 5, stars: 3, field: i === 1 ? p.field.map((m) => m && { ...m, dim: false }) : p.field })) };
  const foe = s.players[1].field.find(Boolean).uid;
  const aim = sis(s, "harpie-chi-ca").uid;
  const beam = D.declareSkill(s, foe, aim, 0);
  const armed = D.castSpell(beam, beam.players[0].hand.indexOf("giap-co-khi"), aim);
  const look = (x) => ["harpie-chi-thu", "harpie-chi-ca", "harpie-em-ut"].map((id) => { const m = sis(x, id); return `${m.atk}/${m.mdef}/${m.hp}/${m.maxHp}/${(m.beauty ?? []).length}`; });
  assert.deepEqual(look(armed), ["7/3/7/7/1", "7/3/7/7/1", "7/3/7/7/1"], armed.live);
  const eaten = D.castSpell(armed, armed.players[1].hand.indexOf("hap-thu-ma-phap"), null);
  assert.deepEqual(look(eaten), ["5/1/7/7/1", "5/1/7/7/1", "5/1/7/7/1"], eaten.live);
});

test("Máu chiến (27/11): quái mang Máu chiến đánh thường thì quái bị đánh tắt skill bị động trong đòn đó (Vảy rồng không chia sát thương); không có thì vẫn chia", () => {
  const run = (fury) => {
    let s = board({ 0: ["may-chem", { atk: 7, fury }] }, { 0: ["chien-binh-rong", { hp: 20, maxHp: 20, def: 1 }] });
    s = settle(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
    return at(s, 1, 0)?.hp ?? 0;
  };
  const plain = run(undefined);
  const raged = run(true);
  assert.ok(raged < plain, `Máu chiến nhận đủ ngay: ${raged} < ${plain}`);
  assert.equal(raged, 14);
});

test("Lá phép kiểu Harpie cho mọi quái (27/11): Giáp và Vuốt 0 mana cho quái thường bị đánh, khoá hành động, không Càng xinh đẹp; chuỗi nổ thì huỷ đòn, +1 thủ, trả đòn", () => {
  let s = board({ 0: ["may-chem", { atk: 4, hp: 20, maxHp: 20, def: 0, mdef: 0 }] }, { 0: ["khong-lo-mot-mat", { atk: 3, hp: 20, maxHp: 20, def: 0, mdef: 0 }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 1 ? [D.FREE_WILE_CARDS.armor] : [], tolls: [] })) };
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(D.wileReady(swung, 1, D.FREE_WILE_CARDS.armor), true, swung.live);
  const cast = D.castSpell(swung, 0, null);
  assert.ok(cast.hold?.wile?.free, cast.live);
  assert.equal(cast.players[1].orb, 3, "0 mana");
  assert.ok(at(cast, 1, 0).dim, "khoá hành động");
  assert.ok(!at(cast, 1, 0).beauty, "không Càng xinh đẹp");
  const done = settle(cast);
  assert.equal(at(done, 1, 0).hp, 20, "đòn bị huỷ: " + done.live);
  assert.equal(at(done, 1, 0).def, 1);
  assert.ok(at(done, 0, 0).hp < 20, "trả đòn");
});

test("Thổi bay (27/11): bản cho mọi quái và bản của Harpie đều huỷ 2 lá phép; ít hơn thì huỷ bằng ấy", () => {
  for (const id of [D.FREE_WILE_CARDS.gust, D.WILE_CARDS.gust]) {
    const girl = id === D.WILE_CARDS.gust;
    let s = board({ 0: [girl ? "my-dieu-nhan" : "may-chem", { hp: 20, maxHp: 20 }] }, { 0: ["khong-lo-mot-mat", {}] });
    s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 0 ? [id] : ["vong-xoay-bao-ho", "hap-thu-ma-phap", "bay-thu"], tolls: [] })) };
    const done = settle(D.castSpell(s, 0, null, false, uid(s, 0, 0)));
    assert.equal(done.players[1].hand.length, 1, id + ": " + done.live);
    let one = { ...s, players: s.players.map((p, i) => (i === 1 ? { ...p, hand: ["bay-thu"] } : p)) };
    one = settle(D.castSpell(one, 0, null, false, uid(one, 0, 0)));
    assert.equal(one.players[1].hand.length, 0);
  }
});

test("Càng xinh đẹp (27/11): tối đa 3 lớp; lớp thứ 4 chỉ hồi 1 máu và làm mới lớp cũ nhất", () => {
  let s = board({ 0: ["my-dieu-nhan", { atk: 3, hp: 1, maxHp: 3, beauty: [1, 2, 3], raised: { atk: 3, def: 0, mdef: 0, hp: 3 } }] }, {});
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 0 ? [C.SPRING] : [], tolls: [] })) };
  const done = D.castSpell(s, 0, uid(s, 0, 0));
  const girl = at(done, 0, 0);
  assert.equal(girl.atk, 3, "không thêm công: " + done.live);
  assert.deepEqual(girl.beauty, [2, 3, 3], "lớp cũ nhất làm mới");
});

test("Máu chiến (28/11): đòn đánh thường của quái mang Máu chiến là đòn cường hoá, khiên phép chặn; không Máu chiến thì khiên phép không chặn", () => {
  const run = (fury) => {
    let s = board({ 0: ["may-chem", { atk: 7, fury }] }, { 0: ["chien-binh-rong", { hp: 20, maxHp: 20, def: 1, spellWard: 99 }] });
    s = settle(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
    return at(s, 1, 0);
  };
  const raged = run(true);
  assert.equal(raged.hp, 20, "khiên phép chặn đòn Máu chiến");
  assert.ok(!raged.spellWard, "khiên phép mất sau khi chặn");
  const plain = run(undefined);
  assert.ok(plain.spellWard, "đòn thường không làm mất khiên phép");
});

test("Đòn đánh đặc biệt (29/11): Vãy phá giáp và Cộng dồn dung nham bị khiên phép chặn; Kiếm của Hiệp sĩ của vua thì không", () => {
  const hit = (attacker, extra = {}) => {
    let s = board({ 0: [attacker, { atk: 6, ...extra }] }, { 0: ["chien-binh-rong", { hp: 20, maxHp: 20, def: 1, mdef: 1, spellWard: 99 }] });
    s = settle(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
    return at(s, 1, 0);
  };
  const stego = hit("khung-long-vay-kiem");
  assert.equal(stego.hp, 20, "Vãy phá giáp bị chặn");
  assert.ok(!stego.spellWard);
  const lava = hit("rong-con", { lava: 2 });
  assert.equal(lava.hp, 20, "Cộng dồn dung nham bị chặn");
  assert.ok(!lava.spellWard);
  const plain = hit("rong-con");
  assert.ok(plain.spellWard, "quái lửa không có cộng dồn: đòn thường, khiên phép còn");
  const king = hit("may-chem", { blessAtk: 3 });
  assert.ok(king.spellWard, "+công cho chính quái đánh: đòn thường");
});

test("Điều động (28/11): chị em Harpie bị nhắm thì đổi chỗ với hiệp sĩ như bình thường; cả 3 vẫn trên sân, chung máu", () => {
  let s = sisters();
  s = D.testGrant(s, 0, "hiep-si-ho-ve", true);
  const knight = s.players[0].field.find((m) => m?.cardId === "hiep-si-ho-ve");
  const foe = s.players[1].field.find(Boolean).uid;
  s = { ...s, turn: 1, round: 1, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, field: p.field.map((m) => m && { ...m, dim: false, used: false }) })) };
  const thu = sis(s, "harpie-chi-thu");
  const hit = D.attackMonster(s, foe, thu.uid);
  assert.equal(D.canDispatch(hit, knight.uid), true, hit.live);
  const swapped = D.confirmSwap(D.dispatchKnight(hit, knight.uid), `f:${thu.uid}`, `f:${knight.uid}`);
  const kin = swapped.players[0].field.filter((m) => m?.kin);
  assert.equal(kin.length, 3, "cả 3 chị em còn trên sân: " + swapped.live);
  assert.ok(swapped.players[0].field.findIndex((m) => m?.uid === thu.uid) !== s.players[0].field.findIndex((m) => m?.uid === thu.uid), "chị thứ đã đổi ô");
  const done = settle(swapped);
  const hp = done.players[0].field.filter((m) => m?.kin).map((m) => m.hp);
  assert.ok(hp.every((n) => n === hp[0]), "vẫn chung máu: " + hp);
});

test("Hồi sinh quái thú (26/11): phản ứng đòn đánh quái, quái trong mộ địch lên sân mình, lao ra chặn, 2 lượt chung rồi về mộ", () => {
  let s = board({ 0: ["may-chem", { atk: 1 }] }, { 0: ["khong-lo-mot-mat", { hp: 10, maxHp: 10 }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 1 ? [D.REVIVE_CARD] : [], tolls: [], spent: i === 0 ? ["rong-con"] : [] })) };
  assert.equal(D.reviveReady(s, 0), true, "lượt chính của mình: dùng chậm được");
  assert.equal(D.reviveReady(s, 1), false, "không phải lượt mình, không có đòn: không dùng được");
  const hit = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(hit.step, "respond", hit.live);
  assert.equal(D.reviveReady(hit, 1), true, "bị đánh: lá chớp");
  assert.deepEqual(D.reviveChoices(hit, true), [{ from: 0, cardId: "rong-con" }]);
  const cast = D.castSpell(hit, 0, null, false, D.reviveCode({ from: 0, cardId: "rong-con", slot: null }));
  assert.ok(cast.hold?.revive, "chờ trong chuỗi: " + cast.live);
  assert.equal(cast.players[1].orb, 2, "1 mana");
  let done = cast;
  for (let n = 0; n < 4 && done.step === "respond"; n += 1) done = D.passResponse(done);
  const risen = at(done, 1, 1);
  assert.equal(risen?.cardId, "rong-con", "lên ô trống hàng trước của phe mình: " + rows(done));
  assert.equal(at(done, 1, 0).hp, 10, "quái bị nhắm không trúng đòn: " + done.live);
  assert.equal(risen.revive, 2, "tồn tại 2 lượt chung");
  assert.ok(!done.players[0].spent.includes("rong-con"), "lấy khỏi mộ địch");
  // Đứng đủ 2 lượt chung (tính cả lượt đang diễn ra) rồi về mộ.
  let t = board({}, { 1: ["rong-con", { hp: 3, maxHp: 3, revive: 2 }] });
  t = closeRound(t);
  assert.equal(at(t, 1, 1)?.revive, 1, "hết 1 lượt chung: còn 1");
  t = closeRound(t);
  assert.equal(at(t, 1, 1), null, "hết 2 lượt chung: về mộ: " + t.live);
  assert.ok(t.players[1].spent.includes("rong-con"), "nằm trong mộ phe giữ nó");
});

test("Hồi sinh quái thú: phản ứng đòn đánh vào người chơi thì quái hồi sinh chặn; hàng trước kín thì không dùng được", () => {
  let s = board({ 0: ["may-chem", { atk: 2 }] }, {});
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 1 ? [D.REVIVE_CARD] : [], tolls: [], spent: i === 1 ? ["khong-lo-mot-mat"] : [] })) };
  const hp = s.players[1].hp;
  const hit = D.attackFace(s, uid(s, 0, 0));
  assert.equal(D.reviveReady(hit, 1), true, hit.live);
  let done = D.castSpell(hit, 0, null, false, D.reviveCode({ from: 1, cardId: "khong-lo-mot-mat", slot: null }));
  for (let n = 0; n < 4 && done.step === "respond"; n += 1) done = D.passResponse(done);
  assert.equal(done.players[1].hp, hp, "người chơi không mất máu: " + done.live);
  assert.equal(at(done, 1, 0)?.cardId, "khong-lo-mot-mat", rows(done));
  const full = board({ 0: ["may-chem", { atk: 5 }] }, { 0: ["rong-con", {}], 1: ["rong-con", {}], 2: ["rong-con", {}] });
  const fullS = { ...full, players: full.players.map((p, i) => ({ ...p, hand: i === 1 ? [D.REVIVE_CARD] : [], spent: ["khong-lo-mot-mat"] })) };
  assert.equal(D.reviveReady(D.attackFace(fullS, uid(fullS, 0, 0)), 1), false, "hàng trước kín: không lao ra được");
});

test("Hồi sinh quái thú: phép chậm ở lượt chính mở chuỗi, chuỗi nổ thì quái lên ô đã chọn, tồn tại 3 lượt chung", () => {
  let s = board({}, {});
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 0 ? [D.REVIVE_CARD] : [], tolls: [], spent: i === 1 ? ["rong-ac-ma"] : [] })) };
  const cast = D.castSpell(s, 0, null, false, D.reviveCode({ from: 1, cardId: "rong-ac-ma", slot: 4 }));
  assert.equal(cast.step, "respond", "phép chậm mở chuỗi: " + cast.live);
  let done = cast;
  for (let n = 0; n < 4 && done.step === "respond"; n += 1) done = D.passResponse(done);
  assert.equal(at(done, 0, 4)?.cardId, "rong-ac-ma", "quái 5 sao lên đúng ô: " + rows(done) + " " + done.live);
  assert.equal(at(done, 0, 4).revive, 3);
  assert.ok(!done.players[1].spent.includes("rong-ac-ma"), "lấy khỏi mộ");
  assert.equal(D.reviveReady(board({}, {}), 0), false, "mộ trống: không dùng được");
});

test("Hồi sinh quái thú: Hấp thụ ma pháp nuốt thì không ai lên sân, đòn vào mục tiêu cũ; quái hồi sinh chạy Khi triệu hồi của chính nó", () => {
  let s = board({ 0: ["may-chem", { atk: 1 }] }, { 0: ["khong-lo-mot-mat", { hp: 10, maxHp: 10, def: 0 }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 1 ? [D.REVIVE_CARD] : ["hap-thu-ma-phap"], tolls: [], spent: i === 0 ? ["tinh-linh-dan-hac"] : [] })) };
  const hit = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  const cast = D.castSpell(hit, 0, null, false, D.reviveCode({ from: 0, cardId: "tinh-linh-dan-hac", slot: null }));
  let eaten = D.castSpell(cast, 0, null);
  for (let n = 0; n < 4 && eaten.step === "respond"; n += 1) eaten = D.passResponse(eaten);
  assert.equal(at(eaten, 1, 1), null, "bị nuốt: không ai lên sân: " + eaten.live);
  assert.ok(at(eaten, 1, 0).hp < 10, "đòn vào mục tiêu cũ");
  let done = cast;
  for (let n = 0; n < 4 && done.step === "respond"; n += 1) done = D.passResponse(done);
  assert.equal(at(done, 1, 1)?.cardId, "tinh-linh-dan-hac", rows(done));
  assert.ok(done.players[1].starGems > cast.players[1].starGems || done.players[1].stars > cast.players[1].stars, "Tiếng nhạc du dương chạy: " + done.live);
});

const GIRL_WIT = { wit: { born: 1, last: 1, picked: [], deeds: [] }, shed: ["armor", "gust", "charm", "lash"] };
const girlBoard = (mine, theirs) => board(mine, theirs);

test("Long thần hoàn (28/11, 18/12): ra sân loé sáng, Biến hoá mời 3 lá biến hình; luôn chỉ 1 lá trên tay; lượt mình giữ tấn công thì mời lại", () => {
  let s = board({}, { 0: ["may-chem", {}] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5, flask: 0, stars: 3, hand: [], tolls: [] })) };
  s = D.testGrant(s, 0, "long-than-hoan", false);
  const summoned = D.summon(s, s.players[0].reserve.findIndex((p) => p.id === "long-than-hoan"), 0);
  const ask = summoned.dragonAsk?.[0];
  assert.ok(ask, summoned.live);
  assert.equal(ask.picks.length, 3);
  assert.ok(ask.picks.every((id) => D.isDragonCard(id)));
  assert.ok(summoned.dodge?.uids.includes(ask.uid), "loé sáng");
  assert.equal(summoned.turn, 0, "chưa nhường khi chưa chọn");
  const picked = D.answerDragon(summoned, ask.picks[1]);
  assert.equal(picked.dragonAsk, null);
  assert.equal(picked.turn, 1, "chọn xong thì nhường");
  assert.deepEqual(picked.players[0].hand, [ask.picks[1]]);
  // Lượt chung sau: đối thủ giữ tấn công thì không mời; lượt kế của mình thì mời, lá mới thay lá cũ.
  let t = picked;
  let asked = 0;
  for (let n = 0; n < 4; n += 1) {
    t = closeRound(t);
    if (t.dragonAsk?.length) {
      asked += 1;
      assert.equal(D.attackRound(t), 0, "chỉ mời ở lượt mình giữ tấn công");
      t = D.answerDragon(t, null);
      assert.equal(t.players[0].hand.filter((id) => D.isDragonCard(id)).length, 1, "luôn chỉ 1 lá biến hình");
    }
  }
  assert.equal(asked, 2, "4 lượt chung thì mời 2 lần");
});

test("Cuồng quyền long thần hoàn (28/11): hồi 2 + Linh hoạt hồi 1, +1 công, +1 thủ +1 thủ phép; giữ qua hết lượt, mất khi ra đòn xong", () => {
  let s = board({ 0: ["long-than-hoan", { atk: 2, hp: 1, maxHp: 9, def: 1, mdef: 1, dragon: { last: 1 } }] }, { 0: ["may-chem", { hp: 30, maxHp: 30, atk: 0, def: 0 }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, stars: 3, hand: i === 0 ? [D.DRAGON_CARDS.fist] : [], tolls: [] })) };
  const cast = D.castSpell(s, 0, null);
  const mon = at(cast, 0, 0);
  assert.equal(mon.hp, 4, cast.live);
  assert.equal(mon.atk, 3, "Linh hoạt +1 công");
  assert.equal(mon.def, 2);
  assert.equal(mon.mdef, 2);
  assert.equal(mon.guise?.id, D.DRAGON_CARDS.fist);
  assert.equal(cast.players[0].orb, 2, "trả 1 mana");
  let t = closeRound(cast);
  assert.equal(at(t, 0, 0).guise?.id, D.DRAGON_CARDS.fist, "hết lượt vẫn giữ dạng");
  t = { ...t, turn: 0, round: 0, skipped: [false, false], players: t.players.map((p) => ({ ...p, field: p.field.map((m) => (m ? { ...m, dim: false, used: false } : m)) })) };
  const foeHp = at(t, 1, 0).hp;
  t = D.attackMonster(t, uid(t, 0, 0), uid(t, 1, 0));
  for (let n = 0; n < 4 && t.step === "respond"; n += 1) t = D.passResponse(t);
  assert.equal(foeHp - at(t, 1, 0).hp, 3, "đòn mang +1 công: " + t.live);
  const back = at(t, 0, 0);
  assert.equal(back.guise, undefined, "ra đòn xong: về dạng gốc");
  assert.equal(back.atk, 3, "về cơ bản = đổi dạng: Linh hoạt +1 công (30/11)");
  assert.equal(back.def, 1);
  assert.equal(back.mdef, 1);
  assert.equal(back.hp, 5, "về cơ bản = đổi dạng: Linh hoạt hồi 1 (30/11)");
});

test("Bạch hổ long thần hoàn: ra đòn (cả đánh trả) thì quái bị ra đòn bị đóng băng 1 lượt (chủ game 13/12); ra đòn xong về dạng gốc", () => {
  let s = board({ 0: ["long-than-hoan", { atk: 1, hp: 9, maxHp: 9, dragon: { last: 1 } }] }, { 0: ["may-chem", { hp: 20, maxHp: 20, atk: 0 }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, stars: 3, hand: i === 0 ? [D.DRAGON_CARDS.tiger] : [], tolls: [] })) };
  let t = D.castSpell(s, 0, null);
  assert.equal(at(t, 0, 0).guise?.id, D.DRAGON_CARDS.tiger, t.live);
  t = { ...t, turn: 0, round: 0, skipped: [false, false] };
  t = D.attackMonster(t, uid(t, 0, 0), uid(t, 1, 0));
  for (let n = 0; n < 4 && t.step === "respond"; n += 1) t = D.passResponse(t);
  assert.equal(at(t, 1, 0).stun, 1, "đóng băng: " + t.live);
  assert.equal(at(t, 0, 0).guise, undefined, "về dạng gốc");
  // Đánh trả: Long thần hoàn bị đánh, đánh lại thì kẻ đánh bị đóng băng.
  let u = board({ 0: ["long-than-hoan", { atk: 1, hp: 9, maxHp: 9, dragon: { last: 1 }, guise: { id: D.DRAGON_CARDS.tiger } }] }, { 0: ["may-chem", { hp: 20, maxHp: 20, atk: 1 }] });
  u = { ...u, turn: 1, round: 1, players: u.players.map((p) => ({ ...p, orb: 3, flask: 0, stars: 3, hand: [], tolls: [] })) };
  u = D.attackMonster(u, uid(u, 1, 0), uid(u, 0, 0));
  for (let n = 0; n < 4 && u.step === "respond"; n += 1) u = D.passResponse(u);
  assert.equal(at(u, 0, 0).guise?.id, D.DRAGON_CARDS.tiger, "bị đánh chưa đánh lại: còn dạng");
  if (u.counterAsk) u = D.pickCounter(u, "phys");
  for (let n = 0; n < 4 && u.step === "respond"; n += 1) u = D.passResponse(u);
  assert.equal(at(u, 1, 0).stun, 1, "đánh trả cũng đóng băng: " + u.live);
  assert.equal(at(u, 0, 0).guise, undefined, "đánh trả xong về dạng gốc");
});

test("Long thần hoàn 4 sao (chủ game 18/12): bỏ nâng cấp +1 công +2 máu; bảng chọn 3 dạng", () => {
  let s = board({ 0: ["long-than-hoan", { atk: 2, hp: 4, maxHp: 4, dragon: { last: 1 } }] }, { 0: ["may-chem", {}] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5, flask: 0, stars: 4, hand: [], tolls: [] })) };
  const drawn = D.draw(s, "spell");
  const mon = at(drawn, 0, 0);
  assert.equal(mon.atk, 2, drawn.live);
  assert.equal(mon.maxHp, 4);
  assert.equal(mon.hp, 4);
  let t = D.testGrant({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, field: [null, ...p.field.slice(1)] } : p)) }, 0, "long-than-hoan", false);
  t = D.summon(t, t.players[0].reserve.findIndex((p) => p.id === "long-than-hoan"), 0);
  assert.equal(t.dragonAsk?.[0]?.picks.length, 3, "đủ 3 sao: 3 dạng");
});

test("Biến hoá (chủ game 01/12, 10/12): 2 sao chỉ mời Bạch hổ, Cuồng quyền, Huy sư; Phượng hoàng chỉ có từ 4 sao", () => {
  const low = new Set(["long-than-bach-ho", "long-than-cuong-quyen", "long-than-huy-su"]);
  const all = new Set([...low, "long-than-nguyet-quang", "long-than-kiem-vuong", "long-than-phuong-hoang"]);
  const seen = new Set();
  for (const stars of [3, 4]) {
    for (let i = 0; i < 40; i += 1) {
      let s = board({}, { 0: ["may-chem", {}] });
      s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5, flask: 0, stars, hand: [], tolls: [] })) };
      s = D.testGrant(s, 0, "long-than-hoan", false);
      const t = D.summon(s, s.players[0].reserve.findIndex((p) => p.id === "long-than-hoan"), 0);
      const picks = t.dragonAsk?.[0]?.picks ?? [];
      assert.equal(picks.length, 3, t.live);
      for (const id of picks) {
        assert.ok((stars >= 4 ? all : low).has(id), `${stars} sao mời ${id}`);
        if (stars >= 4) seen.add(id);
      }
    }
  }
  assert.ok(seen.has("long-than-phuong-hoang"), "4 sao có lúc mời Phượng hoàng");
});

test("Huy sư long thần hoàn (Phượng hoàng cũ 30/11, đổi tên 10/12): đòn đánh phép, +4 thủ (+1 công Linh hoạt), không lá chắn, tới khi ra đòn xong", () => {
  let s = board({ 0: ["long-than-hoan", { atk: 2, hp: 6, maxHp: 6, dragon: { last: 1, up: true } }] }, { 0: ["may-chem", { hp: 30, maxHp: 30, atk: 0, def: 9, mdef: 0 }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, stars: 4, hand: i === 0 ? [D.DRAGON_CARDS.lion] : [], tolls: [] })) };
  let t = D.castSpell(s, 0, null);
  const mon = at(t, 0, 0);
  assert.equal(mon.atk, 3, "chỉ +1 Linh hoạt: " + t.live);
  assert.ok(!(mon.aegis > 0), "không còn lá chắn");
  assert.equal(mon.def - at(s, 0, 0).def, 4, "+4 thủ");
  assert.equal(mon.mdef, at(s, 0, 0).mdef, "thủ phép không đổi");
  assert.equal(D.spellAtk(mon), true, "đòn đánh phép");
  t = { ...t, turn: 0, round: 0, skipped: [false, false] };
  const before = at(t, 1, 0).hp;
  t = D.attackMonster(t, uid(t, 0, 0), uid(t, 1, 0));
  for (let n = 0; n < 4 && t.step === "respond"; n += 1) t = D.passResponse(t);
  assert.equal(before - at(t, 1, 0).hp, 3, "sát thương phép bỏ qua thủ 9: " + t.live);
  const back = at(t, 0, 0);
  assert.equal(back.atk, 3, "về cơ bản: Linh hoạt +1 công (30/11)");
  assert.equal(back.def, at(s, 0, 0).def, "ra đòn xong mất +4 thủ");
  assert.equal(D.spellAtk(back), false, "ra đòn xong mất đòn đánh phép");
});

test("Nguyệt quang long thần hiệu (A1): khiên phép 2 lượt cho Long thần, hồi 1 máu cho đồng minh khác", () => {
  let s = board({ 0: ["long-than-hoan", { hp: 6, maxHp: 6, dragon: { last: 1, up: true } }], 1: ["rong-con", { hp: 1, maxHp: 5 }] }, { 0: ["may-chem", {}] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, stars: 3, hand: i === 0 ? [D.DRAGON_HIGH_CARDS.moon] : [], tolls: [] })) };
  const t = D.castSpell(s, 0, null);
  assert.equal(at(t, 0, 0).spellWard, 2, t.live);
  assert.equal(at(t, 0, 1).hp, 2, "đồng minh khác hồi 1");
});

test("Kiếm vương long thần hiệu (A1, đổi 13/12): đòn của Long thần xoá thủ của quái bị đánh (không còn chặn skill bị động); ra đòn xong về dạng gốc", () => {
  let s = board({ 0: ["long-than-hoan", { atk: 2, hp: 9, maxHp: 9, dragon: { last: 1, up: true } }] }, { 0: ["may-chem", { hp: 30, maxHp: 30, atk: 0, def: 9, mdef: 9 }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, stars: 3, hand: i === 0 ? [D.DRAGON_HIGH_CARDS.blade] : [], tolls: [] })) };
  let t = D.castSpell(s, 0, null);
  assert.equal(at(t, 0, 0).atk, 4, "+1 Kiếm vương +1 Linh hoạt: " + t.live);
  t = { ...t, turn: 0, round: 0, skipped: [false, false] };
  const before = at(t, 1, 0).hp;
  t = D.attackMonster(t, uid(t, 0, 0), uid(t, 1, 0));
  for (let n = 0; n < 4 && t.step === "respond"; n += 1) t = D.passResponse(t);
  assert.equal(before - at(t, 1, 0).hp, 4, "thủ 9 bị xoá: " + t.live);
  assert.equal(at(t, 0, 0).guise, undefined);
});

test("Nội tại áp theo flow (30/11): đòn Kiếm vương / Máu chiến đang chờ trong chuỗi thì mục tiêu đã tắt nội tại (Kiếm vương xoá cả thủ); xong đòn thì hết", () => {
  let s = board({ 0: ["long-than-hoan", { atk: 3, hp: 9, maxHp: 9, dragon: { last: 1, up: true }, guise: { id: D.DRAGON_HIGH_CARDS.blade } }] }, { 0: ["tho-den-tinh-nghich", { hp: 30, maxHp: 30, atk: 0, def: 9, mdef: 9 }] });
  s = { ...s, turn: 0, round: 0, skipped: [false, false], players: s.players.map((p) => ({ ...p, orb: 3, flask: 0, stars: 3, hand: [], tolls: [] })) };
  let t = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(t.step, "respond", t.live);
  assert.deepEqual(at(t, 1, 0).foil, { by: uid(s, 0, 0), blade: true, mute: false }, "flow tới là có hiệu lực (Kiếm vương không tắt nội tại, 13/12)");
  const shown = D.visibleStats(at(t, 1, 0), t.players[1].field);
  assert.equal(shown.def, 0, "thủ về 0 ngay lúc chờ");
  assert.equal(shown.mdef, 0, "thủ phép về 0 ngay lúc chờ");
  for (let n = 0; n < 4 && t.step === "respond"; n += 1) t = D.passResponse(t);
  assert.equal(at(t, 1, 0).foil, undefined, "đánh xong thì hết");
  assert.equal(D.visibleStats(at(t, 1, 0), t.players[1].field).def, 9);
  let f = board({ 0: ["may-chem", { atk: 2, fury: true }] }, { 0: ["chien-binh-rong", { hp: 20, maxHp: 20, def: 1 }] });
  f = D.attackMonster(f, uid(f, 0, 0), uid(f, 1, 0));
  assert.deepEqual(at(f, 1, 0).foil, { by: uid(f, 0, 0), blade: false, mute: true }, "Máu chiến: tắt nội tại, không xoá thủ");
  assert.equal(D.visibleStats(at(f, 1, 0), f.players[1].field).def, 1);
  f = settle(f);
  assert.equal(at(f, 1, 0)?.foil, undefined, "Máu chiến đánh xong thì hết");
});

test("Kiếm vương long thần hiệu: Trả đòn cũng xoá thủ của kẻ bị trả", () => {
  let u = board({ 0: ["long-than-hoan", { atk: 3, hp: 9, maxHp: 9, dragon: { last: 1, up: true }, guise: { id: D.DRAGON_HIGH_CARDS.blade } }] }, { 0: ["may-chem", { hp: 20, maxHp: 20, atk: 1, def: 9 }] });
  u = { ...u, turn: 1, round: 1, players: u.players.map((p) => ({ ...p, orb: 3, flask: 0, stars: 3, hand: [], tolls: [] })) };
  u = D.attackMonster(u, uid(u, 1, 0), uid(u, 0, 0));
  for (let n = 0; n < 4 && u.step === "respond"; n += 1) u = D.passResponse(u);
  const before = at(u, 1, 0).hp;
  if (u.counterAsk) u = D.pickCounter(u, "phys");
  for (let n = 0; n < 4 && u.step === "respond"; n += 1) u = D.passResponse(u);
  assert.equal(before - at(u, 1, 0).hp, 3, "thủ 9 bị xoá: " + u.live);
  assert.equal(at(u, 0, 0).guise, undefined, "trả đòn xong về dạng gốc");
});

test("Transform (chủ game 01/12): chọn được cả 6 dạng dù 2 sao; lá tạo ra tốn 0 mana; lá Biến hoá cùng tên vẫn tốn mana", () => {
  let s = board({ 0: ["long-than-hoan", { hp: 4, maxHp: 4, dragon: { last: 1 } }] }, { 0: ["may-chem", {}] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 1, flask: 0, stars: 2, hand: i === 0 ? [D.DRAGON_TRANSFORM, D.DRAGON_CARDS.tiger] : [], tolls: [], dragonPick: i === 0 ? D.DRAGON_CARDS.tiger : undefined })) };
  s = { ...s, turn: 0, step: "main", hold: null, pending: null };
  const dragonUid = uid(s, 0, 0);
  // Kiếm vương là dạng 3 sao: 2 sao vẫn chọn được qua Transform.
  let t = D.castSpell(s, 0, D.transformCode(dragonUid, "long-than-kiem-vuong"));
  assert.ok(t.players[0].hand.includes("long-than-kiem-vuong"), t.live);
  assert.ok(D.dragonFreeCard(t.players[0], "long-than-kiem-vuong"));
  assert.equal(t.players[0].orb, 1, "Transform 0 mana");
  t = { ...t, turn: 0, step: "main", hold: null, pending: null };
  const at2 = t.players[0].hand.indexOf("long-than-kiem-vuong");
  const used = D.castSpell(t, at2, dragonUid);
  assert.equal(used.players[0].orb, 1, "lá Transform tạo: 0 mana: " + used.live);
  assert.ok(!used.players[0].hand.includes("long-than-kiem-vuong"));
  // Bạch hổ chọn qua Transform khi tay đã có Bạch hổ của Biến hoá: chỉ 1 lá miễn phí.
  let u = D.castSpell(s, 0, D.transformCode(dragonUid, D.DRAGON_CARDS.tiger));
  assert.equal(u.players[0].hand.filter((id) => id === D.DRAGON_CARDS.tiger).length, 2);
  u = { ...u, turn: 0, step: "main", hold: null, pending: null, players: u.players.map((p, i) => (i === 0 ? { ...p, orb: 0 } : p)) };
  const first = D.castSpell(u, u.players[0].hand.indexOf(D.DRAGON_CARDS.tiger), dragonUid);
  assert.equal(first.players[0].hand.filter((id) => id === D.DRAGON_CARDS.tiger).length, 1, "lá miễn phí dùng được khi 0 mana: " + first.live);
  assert.ok(!D.dragonFreeCard(first.players[0], D.DRAGON_CARDS.tiger), "lá còn lại là lá Biến hoá, tốn mana");
});

test("Transform (A1): lá Long thần hoàn trên tay thành Transform khi trên sân có Long thần; tạo 1 dạng lên tay không thay lá Biến hoá; Long thần rời sân thì trở lại", () => {
  let s = board({ 0: ["long-than-hoan", { hp: 1, maxHp: 4, def: 0, mdef: 0, dragon: { last: 1 } }] }, { 0: ["may-chem", { atk: 5 }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, stars: 2, hand: i === 0 ? [D.DRAGON_CARDS.tiger] : [], tolls: [], dragonPick: i === 0 ? D.DRAGON_CARDS.tiger : undefined, draws: 0 })) };
  s = D.testGrant(s, 0, "long-than-hoan", false);
  let t = D.draw(s, "spell");
  assert.ok(t.players[0].hand.includes(D.DRAGON_TRANSFORM), "thành Transform: " + t.players[0].hand.join(","));
  assert.ok(!t.players[0].reserve.some((p) => p.id === "long-than-hoan"));
  t = { ...t, turn: 0, step: "main", hold: null, pending: null };
  const idx = t.players[0].hand.indexOf(D.DRAGON_TRANSFORM);
  const cast = D.castSpell(t, idx, null);
  const forms = cast.players[0].hand.filter((id) => D.isDragonCard(id) && id !== D.DRAGON_TRANSFORM);
  assert.equal(forms.length, 2, "lá Biến hoá giữ, thêm 1 dạng: " + cast.live);
  // Long thần rời sân: lá biến hình mất, Transform (nếu còn) trở lại Long thần hoàn.
  let u = { ...t, turn: 1, round: 1 };
  u = D.attackMonster(u, uid(u, 1, 0), uid(u, 0, 0));
  for (let n = 0; n < 4 && u.step === "respond"; n += 1) u = D.passResponse(u);
  assert.equal(at(u, 0, 0), null, u.live);
  assert.ok(!u.players[0].hand.some((id) => D.isDragonCard(id)), "lá biến hình và Transform mất");
  assert.ok(u.players[0].reserve.some((p) => p.id === "long-than-hoan"), "Transform trở lại Long thần hoàn");
});

test("Long thần hoàn bị Giải giới: không mời Biến hoá, đổi dạng không có Linh hoạt", () => {
  // Công gốc của Long thần hoàn là 2 (chủ game 02/12): Giải giới đưa về chỉ số gốc, nên kiểm công vẫn 2, không +1 Linh hoạt.
  let s = board({ 0: ["long-than-hoan", { atk: 2, hp: 3, maxHp: 4, dragon: { last: 1 } }] }, { 0: ["may-chem", {}] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, stars: 2, hand: i === 0 ? [D.DRAGON_CARDS.tiger] : [], tolls: [] })) };
  s = D.disarmMon(s, 0, uid(s, 0, 0), "Giải giới");
  const cast = D.castSpell(s, 0, null);
  assert.equal(at(cast, 0, 0).atk, 2, "không +1 công: " + cast.live);
  // Máu gốc 2 (chủ game 18/12): Giải giới đưa máu tối đa về gốc, máu hiện tại không vượt.
  assert.equal(at(cast, 0, 0).hp, Math.min(3, at(cast, 0, 0).maxHp), "không hồi");
  const next = closeRound(closeRound(cast));
  assert.ok(true, next.live);
});

test("Phượng hoàng long thần hiệu (10/12): +1 công cho đòn kế, đòn đó lan toàn sân địch sát thương chuẩn 35% công, không vào người chơi", () => {
  let s = board({ 0: ["long-than-hoan", { atk: 6, hp: 9, maxHp: 9, dragon: { last: 1, up: true } }] }, { 0: ["may-chem", { hp: 20, maxHp: 20, atk: 0, def: 9, mdef: 9 }], 1: ["may-chem", { hp: 20, maxHp: 20, atk: 0, def: 9, mdef: 9 }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, stars: 4, hand: i === 0 ? [D.DRAGON_HIGH_CARDS.phoenix] : [], tolls: [] })) };
  let t = D.castSpell(s, 0, null);
  assert.equal(at(t, 0, 0).atk, 8, "Linh hoạt +1, Phượng hoàng +1: " + t.live);
  t = { ...t, turn: 0, round: 0, skipped: [false, false] };
  const face = t.players[1].hp;
  t = D.attackMonster(t, uid(t, 0, 0), uid(t, 1, 0));
  for (let n = 0; n < 4 && t.step === "respond"; n += 1) t = D.passResponse(t);
  assert.equal(at(t, 1, 0).hp, 17, "quái bị chọn chỉ nhận 35% của 8 = 3 chuẩn: " + t.live);
  assert.equal(at(t, 1, 1).hp, 17, "quái khác cũng nhận 3 chuẩn");
  assert.equal(t.players[1].hp, face, "không đánh người chơi");
  const back = at(t, 0, 0);
  assert.equal(back.guise, undefined, "về dạng gốc");
  assert.equal(back.atk, 7, "mất +2 tạm, nhận Linh hoạt +1 mới");
});

test("Cuồng quyền (10/12): chặn không trả đòn thì chặn được 2 lần, vẫn giữ dạng, lượt sau đếm lại; trả đòn thì về dạng gốc ngay, không chặn thêm", () => {
  const fist = { guise: { id: D.DRAGON_CARDS.fist }, dragonBoost: { atk: 0, def: 0, mdef: 0 }, atk: 1, def: 0, mdef: 0, hp: 30, maxHp: 30, dragon: { last: 1 } };
  let s = board({ 0: ["khong-lo-mot-mat", { atk: 1, def: 0, hp: 20, maxHp: 20 }], 1: ["khong-lo-mot-mat", { atk: 1, def: 0, hp: 20, maxHp: 20 }], 2: ["khong-lo-mot-mat", { atk: 1, def: 0, hp: 20, maxHp: 20 }] }, { 0: ["long-than-hoan", fist], 3: ["may-chem", { hp: 9 }] });
  s = { ...s, turn: 0, round: 0, players: s.players.map((p) => ({ ...p, orb: 9, flask: 0 })) };
  const strike = (t, k, answer) => {
    t = D.attackMonster(t, uid(t, 0, k), uid(t, 1, 3));
    t = D.assignBlock(t, uid(t, 1, 0));
    assert.equal(t.hold?.blocker, uid(t, 1, 0), `lần chặn ${k + 1}: ` + t.live);
    for (let n = 0; n < 6 && (t.step === "respond" || t.counterAsk); n += 1) t = t.counterAsk ? (answer ? D.pickCounter(t, "phys") : D.skipCounter(t)) : D.passResponse(t);
    return { ...t, turn: 0 };
  };
  let t = strike(s, 0, false);
  assert.equal(at(t, 1, 0).guise?.id, D.DRAGON_CARDS.fist, "chặn lần 1 không trả đòn: giữ dạng");
  assert.ok(!at(t, 1, 0).dim, "chặn lần 1 chưa xám");
  t = strike(t, 1, false);
  assert.equal(at(t, 1, 0).guise?.id, D.DRAGON_CARDS.fist, "chặn lần 2 không ra đòn: vẫn giữ dạng");
  assert.ok(at(t, 1, 0).dim, "chặn lần 2 thì xám");
  const third = D.assignBlock(D.attackMonster(t, uid(t, 0, 2), uid(t, 1, 3)), uid(t, 1, 0));
  assert.notEqual(third.hold?.blocker, uid(t, 1, 0), "không chặn lần 3");
  const clock = t.clock ?? 1;
  let nx = { ...t, step: "main", pending: null, hold: null, counterAsk: null, skipped: [false, false] };
  for (let n = 0; n < 4 && (nx.clock ?? 1) === clock; n += 1) nx = D.endTurn({ ...nx, dragonAsk: null });
  assert.equal(at(nx, 1, 0).guise?.id, D.DRAGON_CARDS.fist, "lượt sau vẫn giữ dạng: " + nx.live);
  assert.ok(!at(nx, 1, 0).fistBlocks, "lượt sau đếm lại từ 0");
  const r = strike(s, 0, true);
  assert.equal(at(r, 1, 0).guise, undefined, "trả đòn: về dạng gốc ngay");
  assert.ok(at(r, 1, 0).dim, "trả đòn: không chặn thêm");
});

test("Cuồng quyền (10/12): lúc dùng hồi 2 máu, +1 phòng ngự nếu đang bị thương; bị địch gây sát thương mà còn bị thương thì chạy lại, cộng dồn", () => {
  const make = (hp) => {
    let s = board({ 0: ["long-than-hoan", { atk: 1, def: 0, mdef: 0, hp, maxHp: 20, dragon: { last: 1 } }] }, { 0: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 20, maxHp: 20 }], 1: ["khong-lo-mot-mat", { atk: 3, def: 0, hp: 20, maxHp: 20 }] });
    return { ...s, players: s.players.map((p, i) => ({ ...p, orb: 9, flask: 0, stars: 3, hand: i === 0 ? [D.DRAGON_CARDS.fist] : [], tolls: [] })) };
  };
  const full = D.castSpell(make(20), 0, null);
  assert.equal(at(full, 0, 0).def, 0, "đầy máu: không +phòng ngự: " + full.live);
  let t = D.castSpell(make(10), 0, null);
  const cast = at(t, 0, 0);
  assert.equal(cast.hp, 13, "hồi 2 + Linh hoạt 1");
  assert.equal(cast.def, 1, "đang bị thương: +1 thủ");
  assert.equal(cast.mdef, 1, "+1 thủ phép");
  t = { ...t, turn: 1, round: 1, skipped: [false, false] };
  for (const k of [0, 1]) {
    t = D.attackMonster(t, uid(t, 1, k), uid(t, 0, 0));
    for (let n = 0; n < 6 && (t.step === "respond" || t.counterAsk); n += 1) t = t.counterAsk ? D.skipCounter(t) : D.passResponse(t);
    t = { ...t, turn: 1 };
  }
  const mon = at(t, 0, 0);
  assert.equal(mon.guise?.id, D.DRAGON_CARDS.fist, "không trả đòn: còn dạng: " + t.live);
  assert.equal(mon.def, 3, "cộng dồn 2 lần: thủ 1 + 2");
  assert.equal(mon.mdef, 3, "thủ phép 1 + 2");
});

test("Long thần hoàn (30/11): đánh xong về dạng cơ bản cũng là đổi dạng, nhận Linh hoạt; bị Giải giới thì không", () => {
  const run = (disarm) => {
    let s = board({ 0: ["long-than-hoan", { atk: 2, hp: 5, maxHp: 9, dragon: { last: 1, up: true }, dragonBoost: { atk: 1, def: 0, mdef: 0 }, ...(disarm ? { disarm: {} } : {}) }] }, { 0: ["may-chem", { hp: 30, maxHp: 30, atk: 0, def: 0 }] });
    s = { ...s, turn: 0, round: 0, skipped: [false, false], players: s.players.map((p) => ({ ...p, orb: 3, flask: 0, stars: 3, hand: [], tolls: [] })) };
    let t = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
    for (let n = 0; n < 4 && t.step === "respond"; n += 1) t = D.passResponse(t);
    return at(t, 0, 0);
  };
  const back = run(false);
  assert.equal(back.atk, 2, "mất +1 cũ, nhận +1 Linh hoạt mới");
  assert.equal(back.hp, 6, "hồi 1");
  assert.equal(back.dragonBoost?.atk, 1, "+1 công tạm cho đòn kế");
  const numb = run(true);
  assert.equal(numb.hp, 5, "Giải giới: không Linh hoạt");
});

test("Long thần hoàn bị tấn công: lá biến hình (siêu tốc) dùng được ngay trong chuỗi phản ứng (01/12)", () => {
  let s = board({ 0: ["long-than-hoan", { atk: 2, hp: 9, maxHp: 9, dragon: { last: 1 } }] }, { 0: ["may-chem", { hp: 20, maxHp: 20, atk: 1 }] });
  s = { ...s, turn: 1, round: 1, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, stars: 2, hand: i === 0 ? [D.DRAGON_CARDS.tiger] : [], tolls: [] })) };
  const hit = D.attackMonster(s, uid(s, 1, 0), uid(s, 0, 0));
  assert.equal(hit.step, "respond", hit.live);
  assert.equal(hit.hold?.priority, 0, "bên bị đánh giữ quyền đáp");
  assert.equal(D.dragonReady(hit, 0, D.DRAGON_CARDS.tiger), true);
  const cast = D.castSpell(hit, 0, uid(hit, 0, 0));
  assert.equal(at(cast, 0, 0).guise?.id, D.DRAGON_CARDS.tiger, "đổi dạng trong chuỗi: " + cast.live);
});

test("Long thần hoàn rời sân thì lá biến hình trên tay biến mất", () => {
  let s = board({ 0: ["long-than-hoan", { hp: 1, maxHp: 4, def: 0, mdef: 0, dragon: { last: 1 } }] }, { 0: ["may-chem", { atk: 5 }] });
  s = { ...s, turn: 1, round: 1, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 0 ? [D.DRAGON_CARDS.tiger] : [], tolls: [] })) };
  let t = D.attackMonster(s, uid(s, 1, 0), uid(s, 0, 0));
  for (let n = 0; n < 4 && t.step === "respond"; n += 1) t = D.passResponse(t);
  assert.equal(at(t, 0, 0), null, t.live);
  assert.equal(t.players[0].hand.filter((id) => D.isDragonCard(id)).length, 0);
});

test("Harpie Lady (26/11): Giảo hoạt lúc triệu hồi mời 2 lá phép, chọn 1 lên tay; không còn nút kỹ năng trên sân; trả lời xong mới nhường quyền", () => {
  let s = board({}, {});
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5, flask: 0, stars: 4, hand: [], tolls: [] })) };
  s = D.testGrant(s, 0, "my-dieu-nhan", false);
  const summoned = D.summon(s, s.players[0].reserve.findIndex((p) => p.id === "my-dieu-nhan"), 0);
  const ask = summoned.wileAsk?.[0];
  assert.ok(ask, summoned.live);
  assert.equal(ask.picks.length, 2);
  assert.notEqual(ask.picks[0], ask.picks[1]);
  assert.equal(summoned.turn, 0, "chưa nhường khi chưa chọn");
  const picked = D.answerWile(summoned, ask.picks[1]);
  assert.equal(picked.wileAsk, null);
  assert.equal(picked.turn, 1, "chọn xong thì nhường");
  assert.deepEqual(picked.players[0].hand, [D.WILE_CARDS[ask.picks[1]]], "lá lên tay: " + picked.live);
  assert.deepEqual([...at(picked, 0, 0).shed].sort(), ["armor", "charm", "gust", "lash"], "không có nút kỹ năng trên sân");
  assert.equal(D.harpyOffer(picked, 0), null);
  const timeout = D.answerWile(summoned, null);
  assert.ok(ask.picks.some((key) => timeout.players[0].hand.includes(D.WILE_CARDS[key])), "hết giờ lấy ngẫu nhiên 1 trong 2");
});

test("Harpie Lady: Giảo hoạt mời lại ở lượt chung thứ 3; không mời lá đã tạo trong vòng hoặc đang trên tay", () => {
  let s = board({ 0: ["my-dieu-nhan", {}] }, { 0: ["may-chem", {}] });
  s = D.draw({ ...s, players: s.players.map((p) => ({ ...p, orb: 3, hand: [], tolls: [] })) }, "spell");
  const first = s.wileAsk[0].picks[0];
  s = D.answerWile(s, first);
  const born = at(s, 0, 0).wit.born;
  for (let n = 1; n <= 3; n += 1) {
    s = closeRound(s);
    assert.equal(Boolean(s.wileAsk?.length), s.clock - born === 3, `lượt +${s.clock - born}`);
  }
  assert.ok(!s.wileAsk[0].picks.includes(first), "không mời lại lá đã tạo");
});

test("Giáp và Vuốt (lá phép, 26/11): 1 mana, Harpie Lady bị đánh thường; chuỗi nổ: đòn huỷ, +1 thủ, Càng xinh đẹp, trả đòn phép bằng công; không Trả đòn; cô bị khoá", () => {
  let s = board({ 0: ["may-chem", { atk: 4, hp: 20, maxHp: 20, def: 0, mdef: 0 }] }, { 0: ["my-dieu-nhan", { atk: 3, hp: 20, maxHp: 20, def: 0, mdef: 0, ...GIRL_WIT }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 1 ? [D.WILE_CARDS.armor] : ["hap-thu-ma-phap"], tolls: [] })) };
  assert.equal(D.wileReady(s, 1, D.WILE_CARDS.armor), false, "chưa bị đánh: không dùng được");
  const swung = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(D.wileReady(swung, 1, D.WILE_CARDS.armor), true, swung.live);
  const cast = D.castSpell(swung, 0, null);
  assert.ok(cast.hold?.wile, "chờ trong chuỗi: " + cast.live);
  assert.equal(cast.players[1].orb, 3, "0 mana (chủ game 27/11)");
  let done = cast;
  for (let n = 0; n < 4 && done.step === "respond"; n += 1) done = D.passResponse(done);
  const bird = at(done, 1, 0);
  assert.equal(bird.def, 1, "+1 thủ: " + done.live);
  assert.equal(bird.atk, 4, "Càng xinh đẹp +1 công");
  assert.equal(bird.maxHp, 21);
  assert.equal(bird.hp, 21, "đòn bị huỷ, hồi 1");
  assert.equal(at(done, 0, 0).hp, 16, "trả đòn phép bằng công 4");
  assert.equal(done.counterAsk ?? null, null, "không Trả đòn");
  assert.equal(bird.dim, true, "bị khoá tới hết lượt");
  assert.equal(bird.wit.deeds.length, 1, "tính 1 hành động");
  // Hấp thụ ma pháp nuốt: đòn vào.
  let eaten = D.castSpell(cast, 0, null);
  for (let n = 0; n < 4 && eaten.step === "respond"; n += 1) eaten = D.passResponse(eaten);
  assert.ok(at(eaten, 1, 0).hp < at(eaten, 1, 0).maxHp, "bị nuốt thì đòn vào: " + eaten.live);
  assert.equal(at(eaten, 1, 0).atk, 4, "bị nuốt vẫn giữ Càng xinh đẹp (có lúc chọn)");
  assert.equal(at(eaten, 1, 0).dim, true, "bị nuốt vẫn khoá");
  assert.equal(at(cast, 1, 0).atk, 4, "Càng xinh đẹp ngay lúc chọn, trước khi chuỗi nổ");
  // Harpie Lady đã hành động: không dùng được.
  const tired = { ...swung, players: swung.players.map((p, i) => (i === 1 ? { ...p, field: p.field.map((m) => (m ? { ...m, dim: true } : m)) } : p)) };
  assert.equal(D.wileReady(tired, 1, D.WILE_CARDS.armor), false, "đã hành động thì không chọn được");
});

test("Roi điện (lá phép, 26/11): 1 mana, kỹ năng của quái nhắm Harpie Lady; chuỗi nổ: huỷ kỹ năng, +1 công, trả đòn vật lý lên kẻ ra đòn", () => {
  let s = board({ 0: ["rong-con", { hp: 20, maxHp: 20, def: 0, mdef: 0 }] }, { 0: ["my-dieu-nhan", { atk: 3, hp: 20, maxHp: 20, def: 0, mdef: 0, ...GIRL_WIT }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 1 ? [D.WILE_CARDS.lash] : [], tolls: [] })) };
  const breath = D.declareSkill(s, uid(s, 0, 0), uid(s, 1, 0), 0);
  assert.equal(D.wileReady(breath, 1, D.WILE_CARDS.lash), true, breath.live);
  let done = D.castSpell(breath, 0, null);
  for (let n = 0; n < 4 && done.step === "respond"; n += 1) done = D.passResponse(done);
  assert.equal(at(done, 1, 0).atk, 5, "+1 công vĩnh viễn, +1 Càng xinh đẹp: " + done.live);
  assert.ok(at(done, 1, 0).hp >= 20, "kỹ năng bị huỷ");
  assert.equal(at(done, 0, 0).hp, 15, "trả đòn vật lý bằng công 5");
  assert.equal(done.counterAsk ?? null, null);
});

test("Thổi bay (lá phép, 26/11): chậm 1 mana, chọn Harpie Lady; chuỗi nổ huỷ 1 phép trên tay đối thủ; Càng xinh đẹp hết sau 3 lượt chung; khoá hết lượt", () => {
  let s = board({ 0: ["my-dieu-nhan", { atk: 3, hp: 3, maxHp: 3, ...GIRL_WIT }] }, { 0: ["may-chem", {}] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 0 ? [D.WILE_CARDS.gust] : ["phuc-kich"], tolls: [] })) };
  const bird = uid(s, 0, 0);
  const cast = D.castSpell(s, 0, null, false, bird);
  assert.equal(cast.step, "respond", "phép chậm mở chuỗi: " + cast.live);
  let done = cast;
  for (let n = 0; n < 4 && done.step === "respond"; n += 1) done = D.passResponse(done);
  assert.equal(done.players[1].hand.includes("phuc-kich"), false, "huỷ phép đối thủ: " + done.live);
  assert.equal(at(done, 0, 0).atk, 4);
  assert.equal(at(done, 0, 0).hp, 4, "+1 máu tối đa và hồi 1 (máu đầy)");
  assert.equal(at(done, 0, 0).dim, true);
  let later = closeRound(done);
  assert.equal(at(later, 0, 0).dim, false, "lượt chung sau hành động lại được");
  later = closeRound(closeRound(later));
  assert.equal(at(later, 0, 0).atk, 3, "hết 3 lượt chung: mất Càng xinh đẹp");
  assert.equal(at(later, 0, 0).maxHp, 3);
});

test("Mê hoặc (lá phép, 26/11): chậm 0 mana, chọn Harpie Lady phát động, quái địch đánh thường vào đồng minh (được là chính cô)", () => {
  let s = board({ 0: ["my-dieu-nhan", { atk: 3, hp: 20, maxHp: 20, def: 0, mdef: 0, ...GIRL_WIT }] }, { 0: ["may-chem", { atk: 4, hp: 20, maxHp: 20, def: 0, mdef: 0 }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 0, flask: 0, hand: i === 0 ? [D.WILE_CARDS.charm] : [], tolls: [] })) };
  const bird = uid(s, 0, 0);
  const cast = D.castSpell(s, 0, uid(s, 1, 0), false, D.charmCode(bird, bird));
  assert.equal(cast.step, "respond", cast.live);
  let done = cast;
  for (let n = 0; n < 4 && done.step === "respond"; n += 1) done = D.passResponse(done);
  assert.equal(at(done, 0, 0).hp, 17, "21 sau Càng xinh đẹp, chịu 4: " + done.live);
  // Chủ game 02/12: không đánh lại cùng lúc nữa; cô được Trả đòn 0 mana (mana đang 0 vẫn trả được).
  assert.equal(at(done, 1, 0).hp, 20, "chưa đánh lại cùng lúc");
  assert.equal(done.counterAsk?.uid, bird, "được Trả đòn: " + done.live);
  const back = D.pickCounter(done, "phys");
  assert.equal(at(back, 1, 0).hp, 16, "Trả đòn bằng công 4: " + back.live);
  assert.equal(back.players[0].orb, 0, "không tốn phí Trả đòn");
  assert.equal(at(back, 0, 0).dim, true);
});

test("Mê hoặc (02/12): đồng minh Trả đòn bằng kỹ năng 0 mana, mana không đổi; địch không đánh lại", () => {
  let s = board({ 0: ["may-chem", { hp: 20, maxHp: 20 }], 1: ["rong-con", { hp: 20, maxHp: 20, def: 0 }] }, { 0: ["khong-lo-mot-mat", { atk: 2, def: 0, mdef: 0, hp: 20, maxHp: 20 }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 0, flask: 0, hand: i === 0 ? ["me-hoac"] : [], tolls: [] })) };
  const cast = D.castSpell(s, 0, uid(s, 1, 0), false, D.charmCode(uid(s, 0, 0), uid(s, 0, 1)));
  assert.equal(cast.step, "respond", cast.live);
  let done = cast;
  for (let n = 0; n < 4 && done.step === "respond"; n += 1) done = D.passResponse(done);
  assert.equal(done.counterAsk?.uid, uid(s, 0, 1), "Rồng con được Trả đòn: " + done.live);
  const shot = D.declareSkill(done, uid(s, 0, 1), uid(s, 1, 0), 0);
  assert.ok(at(shot, 1, 0).hp < 20, "Hơi thở rồng trúng dù 0 mana: " + shot.live);
  assert.equal(shot.players[0].orb, 0, "mana vẫn 0");
  assert.equal(shot.counterAsk ?? null, null, "địch không Trả đòn ngược lại");
});

test("Harpie Lady: hết Harpie Lady trên sân thì lá phép của cô trên tay biến mất; 4 hành động bất kỳ thì tiến hoá; lá phép khác chọn cô cũng Càng xinh đẹp", () => {
  let s = board({ 0: ["may-chem", {}] }, {});
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, hand: i === 0 ? [D.WILE_CARDS.armor, "phuc-kich", D.WILE_CARDS.gust] : [], tolls: [] })) };
  const gone = D.draw(s, "spell");
  assert.ok(!gone.players[0].hand.some((id) => D.isWileCard(id)), "lá của cô biến mất: " + gone.players[0].hand.join(","));
  assert.ok(gone.players[0].hand.includes("phuc-kich"), "lá khác còn");
  let e = board({ 0: ["my-dieu-nhan", { atk: 3, hp: 3, maxHp: 3, wit: { born: 1, last: 1, picked: [], deeds: ["attack", "attack", "block"] }, shed: ["armor", "gust", "charm", "lash"] }] }, { 0: ["may-chem", {}] });
  e = { ...e, players: e.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 0 ? [D.WILE_CARDS.gust] : ["phuc-kich"], tolls: [] })) };
  let evo = D.castSpell(e, 0, null, false, uid(e, 0, 0));
  for (let n = 0; n < 4 && evo.step === "respond"; n += 1) evo = D.passResponse(evo);
  // Chủ game 26/11: Tiến hoá tạm ẩn (BIRD_HIDDEN), đủ 4 hành động cũng không hỏi tiến hoá.
  if (D.BIRD_HIDDEN) assert.equal(evo.birdAsk ?? null, null, "Tiến hoá đang ẩn");
  else assert.ok(evo.birdAsk, "4 hành động: hỏi tiến hoá: " + evo.live);
  let f = board({ 0: ["my-dieu-nhan", { atk: 3, hp: 2, maxHp: 3, ...GIRL_WIT }] }, {});
  f = { ...f, players: f.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 0 ? [C.SPRING] : [], tolls: [] })) };
  const spring = D.castSpell(f, 0, uid(f, 0, 0));
  assert.equal(at(spring, 0, 0).atk, 4, "Càng xinh đẹp từ lá phép khác: " + spring.live);
  assert.ok(!at(spring, 0, 0).dim, "lá khác không khoá");
});

test("Hiệp sĩ hộ vệ (13/12): lá 3 sao; đủ 4 sao thì nâng lên 4 sao, +1 thủ, +1 thủ phép, +3 máu", () => {
  const make = (stars, mine) => {
    let s = board(mine, {});
    s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5, flask: 0, stars })) };
    s = D.testGrant(s, 0, "hiep-si-ho-ve", false);
    return D.summon(s, s.players[0].reserve.findIndex((p) => p.id === "hiep-si-ho-ve"), 1);
  };
  assert.match(make(2, { 0: ["hiep-si-cua-vua", {}] }).live, /Cần 3 sao/, "2 sao thì không, kể cả có hiệp sĩ khác");
  const three = at(make(3, {}), 0, 1);
  assert.equal(three?.cardId, "hiep-si-ho-ve", "3 sao là đủ");
  assert.equal(three.atk, 4);
  assert.equal(three.hp, 4);
  assert.equal(three.def, 0, "3 sao: không thêm phòng ngự");
  const full = at(make(4, {}), 0, 1);
  assert.equal(full.def, 1, "đủ 4 sao: +1 thủ");
  assert.equal(full.mdef, 1, "+1 thủ phép");
  assert.equal(full.hp, 7, "+3 máu");
  assert.equal(full.maxHp, 7);
  assert.equal(full.level, 2, "nâng lên 4 sao");
});

test("Hiệp sĩ hộ vệ: Khiên +4 thủ trước lần nhận sát thương đầu; không còn Kiếm phòng ngự", () => {
  const s = board({ 0: ["may-chem", { atk: 5 }] }, { 0: ["hiep-si-ho-ve", { hp: 10, maxHp: 10, def: 0, mdef: 0, level: 2 }], 1: ["rong-con", { hp: 9, maxHp: 9 }] });
  const done = D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  assert.equal(at(done, 1, 0).hp, 9, "5 công - 4 thủ của Khiên = 1: " + done.live);
  const hit = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 1));
  assert.equal(D.canGuardCover(hit, uid(s, 1, 0)), false, "không còn Kiếm phòng ngự");
});

test("Hiệp sĩ hộ vệ: Điều động siêu tốc 1 mana, con bị nhắm đổi chỗ với 1 quái khác, một trong hai phải là hiệp sĩ; đòn rơi vào con đứng ở đó", () => {
  let s = board({ 0: ["may-chem", { atk: 8 }] }, { 0: ["rong-con", { hp: 9, maxHp: 9 }], 1: ["hiep-si-ho-ve", { hp: 20, maxHp: 20, def: 0, mdef: 0, level: 2 }], 2: ["khong-lo-mot-mat", { hp: 20, maxHp: 20 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0 })) };
  const target = uid(s, 1, 0);
  const knight = uid(s, 1, 1);
  const hit = D.attackMonster(s, uid(s, 0, 0), target);
  assert.equal(D.canDispatch(hit, knight), true, hit.live);
  const asked = D.dispatchKnight(hit, knight);
  assert.ok(asked.swap?.knight, asked.live);
  assert.equal(asked.players[1].orb, 2, "1 mana");
  const wrong = D.confirmSwap(asked, `f:${target}`, `f:${uid(s, 1, 2)}`);
  assert.match(wrong.live, /hiệp sĩ/, "không có hiệp sĩ trong cặp thì không đổi");
  assert.equal(at(wrong, 1, 0).uid, target);
  const swapped = D.confirmSwap(asked, `f:${target}`, `f:${knight}`);
  assert.equal(at(swapped, 1, 0).uid, knight, "đổi chỗ: " + swapped.live);
  let done = swapped;
  for (let n = 0; n < 4 && done.step === "respond"; n += 1) done = D.passResponse(done);
  const knightNow = done.players[1].field.find((m) => m?.uid === knight);
  const dragon = done.players[1].field.find((m) => m?.uid === target);
  assert.equal(knightNow.hp, 16, "đòn rơi vào hiệp sĩ (8 công - 4 thủ Khiên): " + done.live);
  assert.equal(dragon.hp, 9, "con bị nhắm ban đầu không trúng");
  // Không có quái nào bị nhắm: không dùng được.
  assert.equal(D.canDispatch(s, knight), false);
});

test("Tay tối đa 7 lá (27/11): hết vòng tay dư thì hỏi bỏ lá, cả hai bên lần lượt; bỏ đúng lá chọn, lá biến mất; máy tự bỏ; Test không áp", () => {
  let s = board({}, {});
  const fill = (p, n) => ({ ...p, reserve: Array.from({ length: n }, () => ({ id: "may-chem", hp: 2, maxHp: 2 })), hand: ["hap-thu-ma-phap", "vong-xoay-bao-ho"], tolls: [false, false] });
  s = { ...s, handCap: true, players: [fill(s.players[0], 7), fill(s.players[1], 6)] };
  const closed = closeRound(s);
  assert.deepEqual(closed.trimAsk, [{ side: 0, n: 2 }, { side: 1, n: 1 }], "hỏi cả hai bên: " + JSON.stringify(closed.trimAsk));
  const one = D.answerTrim(closed, ["r:0", "s:1"]);
  assert.equal(D.handCount(one.players[0]), 7, "còn 7 lá");
  assert.deepEqual(one.players[0].hand, ["hap-thu-ma-phap"], "bỏ đúng phép chọn");
  assert.equal(one.players[0].spent?.includes("vong-xoay-bao-ho") ?? false, false, "không vào mộ");
  assert.equal(one.discard.drops.length, 2, "hiệu ứng bỏ 2 lá");
  assert.equal(one.trimAsk[0].side, 1, "tới bên kia");
  const two = D.answerTrim(one, null);
  assert.equal(D.handCount(two.players[1]), 7);
  assert.equal(two.trimAsk, null);
  const ai = D.aiTrimPick({ ...one, players: [one.players[0], { ...one.players[1], reserve: [...one.players[1].reserve, { id: "rong-ac-ma", hp: 9, maxHp: 9 }] }] }, 1);
  assert.equal(ai.length, 2, "máy chọn đủ lá dư: " + ai.join(","));
  const plain = closeRound({ ...s, handCap: false });
  assert.ok(!plain.trimAsk, "Test không áp");
});

test("Kính vạn hoa (26/11, 29/11): siêu tốc 0 mana; bản sao lá gốc 1 máu hiện tại, máu tối đa như lá gốc, lên tay, triệu hồi như lá thường; hoặc rút Harpie Lady; dạng ngoài bộ không sao chép", () => {
  let s = board({ 0: ["rong-con", { hp: 1 }] }, { 0: ["may-chem", {}] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 0 ? ["kinh-van-hoa", "kinh-van-hoa"] : [], tolls: [false, false], monsterDeck: i === 0 ? [{ id: "kizuran", hp: 3, maxHp: 3 }, { id: "my-dieu-nhan", hp: 3, maxHp: 3 }] : p.monsterDeck })) };
  const before = s.players[0].reserve.length;
  const copied = D.castSpell(s, 0, uid(s, 0, 0));
  assert.equal(copied.players[0].reserve.length, before + 1, "bản sao lên tay: " + copied.live);
  const held = copied.players[0].reserve.at(-1);
  assert.deepEqual([held.id, held.hp, held.maxHp], ["rong-con", 1, C.monsterCard("rong-con").hp]);
  assert.equal(copied.players[0].orb, 3, "0 mana");
  assert.ok(!copied.hold, "siêu tốc: không mở chuỗi");
  assert.equal(copied.turn, D.OUT_COMBAT_YIELDS ? 1 : 0, "siêu tốc không nhường lượt (chủ game 03/12)");
  const drew = D.castSpell({ ...copied, turn: 0 }, 0, D.PRISM_DRAW);
  assert.equal(drew.players[0].reserve.at(-1).id, "my-dieu-nhan", "rút Harpie Lady: " + drew.live);
  assert.equal(drew.players[0].monsterDeck.length, 1);
  const form = board({ 0: ["khong-lo-mac-giap", {}] }, {});
  assert.equal(D.prismBase(at(form, 0, 0)), null, "dạng ngoài bộ không sao chép");
});

test("Dấu ấn phượng hoàng (29/11): ngoài giao tranh 0 mana; rút quái mạnh nhất (bằng điểm: sao, rồi công) dạng Tan rã; hết lượt chung chưa dùng thì bỏ; bộ hết quái thì không dùng được", () => {
  let s = board({}, {});
  const deck = [{ id: "sau-non", hp: 2, maxHp: 2 }, { id: "mo-voi-ma-mut", hp: 2, maxHp: 2 }, { id: "rong-phun-hoa-cau", hp: 5, maxHp: 5 }];
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 1, flask: 0, stars: 4, hand: i === 0 ? [D.PHOENIX_CARD] : [], tolls: [false], reserve: [], monsterDeck: i === 0 ? deck : p.monsterDeck, order: undefined })) };
  const cast = D.castSpell(s, 0, null);
  const held = cast.players[0].reserve.at(-1);
  assert.deepEqual([held?.id, held?.fade, held?.phoenix], ["rong-phun-hoa-cau", true, true], "rút đúng quái mạnh nhất: " + cast.live);
  assert.equal(cast.players[0].monsterDeck.length, 2);
  assert.equal(cast.players[0].orb, 1, "0 mana");
  assert.ok(!cast.hold && cast.step === "main", "nổ ngay, không mở chuỗi");
  assert.equal(cast.turn, D.OUT_COMBAT_YIELDS ? 1 : 0, "phép ngoài giao tranh không nhường lượt (chủ game 03/12)");
  const faded = closeRound({ ...cast, turn: 0 });
  assert.ok(!faded.players[0].reserve.some((p) => p.fade), "hết lượt chung: lá Tan rã bị bỏ");
  assert.ok(faded.discard?.drops.some((d) => d.card === "rong-phun-hoa-cau"), "hiệu ứng bỏ lá");
  const empty = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, monsterDeck: [], order: undefined } : p)) };
  const none = D.castSpell(empty, 0, null);
  assert.equal(none.players[0].hand.length, 1, "bộ hết quái: lá còn trên tay");
});

test("Dấu ấn phượng hoàng (29/11): triệu hồi ở vòng của đối thủ trước lần tấn công đầu của họ thì +4 máu tối đa 3 lượt chung; đã tấn công hoặc vòng của mình thì không", () => {
  const base = board({}, { 0: ["may-chem", {}] });
  const pile = { id: "rong-phun-hoa-cau", hp: 5, maxHp: 5, fade: true, phoenix: true };
  const ready = (extra) => ({ ...base, ...extra, players: base.players.map((p, i) => ({ ...p, orb: 3, flask: 0, stars: 4, summons: 0, reserve: i === 0 ? [pile] : p.reserve })) });
  const foeRound = D.summon(ready({ round: 1, turn: 0 }), 0, 0);
  const mon = at(foeRound, 0, 0);
  assert.deepEqual([mon?.cardId, mon?.maxHp, mon?.hp, mon?.phoenix], ["rong-phun-hoa-cau", 9, 9, 3], foeRound.live);
  const struck = D.summon(ready({ round: 1, turn: 0, struck: true }), 0, 0);
  assert.equal(at(struck, 0, 0)?.maxHp, 5, "đối thủ đã tấn công: không +4");
  const own = D.summon(ready({ round: 0, turn: 0 }), 0, 0);
  assert.equal(at(own, 0, 0)?.maxHp, 5, "vòng của mình: không +4");
  let t = { ...foeRound, turn: 0 };
  t = closeRound(t);
  assert.equal(at(t, 0, 0)?.maxHp, 9, "còn sau lượt 1");
  t = closeRound({ ...t, turn: t.round ?? 0 });
  assert.equal(at(t, 0, 0)?.maxHp, 9, "còn sau lượt 2");
  t = closeRound({ ...t, turn: t.round ?? 0 });
  assert.deepEqual([at(t, 0, 0)?.maxHp, at(t, 0, 0)?.phoenix], [5, undefined], "hết 3 lượt chung: trừ lại 4");
});

test("Dấu ấn phượng hoàng (29/11): đánh thường của bên giữ token đánh dấu đã tấn công", () => {
  let s = board({ 0: ["may-chem", {}] }, { 0: ["rong-con", { hp: 20, maxHp: 20 }] });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0 })) };
  const hit = D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0));
  assert.equal(hit.struck, true, hit.live);
});

test("Tấn công thần tốc (29/11): 0 mana, tự mở chuỗi ở lượt chính, quái ra đòn khi chuỗi nổ; không chặn, không Trả đòn, không tính hành động, không phá phòng ngự", () => {
  let s = board({ 0: ["may-chem", { atk: 5 }] }, { 0: ["khong-lo-mot-mat", { hp: 20, maxHp: 20, def: 2, mdef: 0 }], 1: ["may-chem", {}] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 2, flask: 0, hand: i === 0 ? [D.RUSH_CARD] : [], tolls: [] })) };
  const foe = uid(s, 1, 0);
  const cast = D.castSpell(s, 0, foe, false, D.duoCode([{ uid: uid(s, 0, 0), act: "atk" }]));
  assert.equal(cast.step, "respond", "tự mở chuỗi: " + cast.live);
  assert.ok(cast.hold?.rush, "chờ trong chuỗi");
  assert.equal(cast.players[0].orb, 2, "0 mana");
  const done = D.passResponse(cast);
  assert.equal(at(done, 1, 0).hp, 17, "5 công trừ 2 thủ: " + done.live);
  assert.equal(at(done, 1, 0).def, 2, "không phá phòng ngự");
  assert.ok(!at(done, 0, 0).used, "không tính hành động");
  assert.ok(!done.counterAsk, "không Trả đòn");
  assert.equal(done.step, "main");
  const none = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, field: Array(6).fill(null) } : p)) };
  assert.match(D.castSpell(none, 0, foe, false, "").live, /1 quái đồng minh/);
});

test("Tấn công thần tốc (29/11): đáp lại bất kỳ chuỗi nào, nổ trước việc đang chờ; quái bị choáng vẫn đánh; skill tự trả mana, thiếu mana thì không có skill", () => {
  let s = board({ 0: ["may-chem", { atk: 4, stun: 2 }], 1: ["rong-con", {}] }, { 0: ["khong-lo-mot-mat", { hp: 20, maxHp: 20, atk: 1, def: 0, mdef: 0 }] }, { turn: 1, round: 1 });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: i === 0 ? 0 : 3, flask: 0, hand: i === 0 ? [D.RUSH_CARD] : [], tolls: [] })) };
  const hit = D.attackMonster(s, uid(s, 1, 0), uid(s, 0, 0));
  assert.equal(hit.step, "respond", hit.live);
  assert.equal(hit.hold.priority, 0);
  const cast = D.castSpell(hit, 0, uid(hit, 1, 0), false, D.duoCode([{ uid: uid(hit, 0, 0), act: "atk" }]));
  assert.ok(cast.hold?.rush, "chờ trong chuỗi: " + cast.live);
  const done = D.passResponse(cast);
  assert.equal(at(done, 1, 0)?.hp ?? 0, 16, "đánh trước khi đòn đang chờ giải quyết: " + done.live);
  assert.equal(at(done, 0, 0)?.stun, 2, "choáng giữ nguyên");
  assert.deepEqual(D.rushSkills(hit, 0, uid(hit, 0, 1), uid(hit, 1, 0)), [], "0 mana: không có skill tốn mana");
  const rich = { ...hit, players: hit.players.map((p, i) => (i === 0 ? { ...p, orb: 3 } : p)) };
  assert.ok(D.rushSkills(rich, 0, uid(rich, 0, 1), uid(rich, 1, 0)).length > 0, "đủ mana: có Hơi thở rồng");
});

test("Song sát / Tấn công thần tốc (01/12): chọn đồng minh trước, đòn thiếu mana (kể cả sau đòn trước) thì ẩn", () => {
  let s = board({ 0: ["rong-con", { atk: 3 }], 1: ["rong-con", { atk: 3 }] }, { 0: ["khong-lo-mot-mat", { hp: 30, maxHp: 30, def: 0, mdef: 0 }] });
  const mk = (orb, card) => ({ ...s, players: s.players.map((p, i) => ({ ...p, orb, flask: 0, hand: i === 0 ? [card] : [], tolls: [] })) });
  const a = uid(s, 0, 0);
  const b = uid(s, 0, 1);
  const foe = uid(s, 1, 0);
  // Tấn công thần tốc 0 mana: đánh thường luôn có; skill chỉ khi đủ mana.
  assert.deepEqual(D.duoSkills(mk(0, D.RUSH_CARD), 0, 0, a, []), ["atk"], "0 mana: chỉ đánh thường");
  assert.ok(D.duoSkills(mk(3, D.RUSH_CARD), 0, 0, a, []).length > 1, "đủ mana: có skill");
  // Song sát tốn 1 (giảm từ 2 ngày 1/12): mana trừ trước khi tính skill.
  assert.deepEqual(D.duoSkills(mk(1, D.DUO_CARD), 0, 0, a, []), ["atk"], "1 mana trả lá, hết mana cho skill");
  assert.ok(D.duoSkills(mk(5, D.DUO_CARD), 0, 0, a, []).length > 1, "dư mana: có skill");
  // Đã chọn đánh thường cho quái 1 thì quái 2 giữ nguyên; đã chọn skill tốn mana thì quái 2 mất skill khi không đủ cho cả hai.
  let seen = false;
  for (let orb = 1; orb <= 9; orb += 1) {
    const st = mk(orb, D.DUO_CARD);
    const first = D.duoSkills(st, 0, 0, a, []).filter((act) => act !== "atk");
    const afterAtk = D.duoSkills(st, 0, 0, b, [{ uid: a, act: "atk" }]);
    for (const act of first) {
      const afterSkill = D.duoSkills(st, 0, 0, b, [{ uid: a, act }]);
      assert.ok(afterSkill.every((x) => afterAtk.includes(x)), "sau skill chỉ còn bằng hoặc ít hơn sau đánh thường, orb " + orb);
      if (afterSkill.length < afterAtk.length) seen = true;
    }
  }
  assert.ok(seen, "có mức mana mà quái 1 dùng skill thì skill quái 2 bị ẩn");
  // Quái địch chọn được: đủ mọi đòn đã chọn.
  assert.deepEqual(D.duoFoes(mk(5, D.DUO_CARD), 0, 0, [{ uid: a, act: "atk" }, { uid: b, act: "atk" }]), [foe]);
});

test("Skill nhắm người chơi (30/11): Cầu sấm, Ma đạn bắn vào người thì quái hàng trước chặn được, quái chặn nhận thay; skill lan thì chặn từng nhánh", () => {
  for (const foe of ["phu-thuy-ti-hon", "ma-dao-si"]) {
    let s = board({ 0: ["may-chem", { hp: 20, maxHp: 20 }] }, { 0: [foe, {}] }, { turn: 1, round: 1 });
    s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0, stars: 4, hand: [], tolls: [] })) };
    const shot = D.declareSkill(s, uid(s, 1, 0), null, 0);
    assert.equal(shot.step, "respond", foe + ": " + shot.live);
    assert.equal(shot.pending.kind, "beam");
    const guard = uid(shot, 0, 0);
    const blocked = D.assignBlock(shot, guard, false);
    assert.equal(blocked.hold?.blocker, guard, foe + " chặn được: " + blocked.live);
    const done = D.passResponse(blocked);
    assert.equal(done.players[0].hp, shot.players[0].hp, foe + ": người chơi không mất máu");
    assert.ok(done.log.some((line) => /sát thương phép/.test(line)) && !done.log.some((line) => /lên người chơi/.test(line)), foe + ": quái chặn nhận skill: " + done.log.join(" | "));
  }
  // 5 quả bom, mỗi quả 50% rơi vào quái hay vào người: ~3% số lần cả 5 rơi cùng một phía (chỉ 1 nhánh, chặn trọn được là
  // đúng luật). Bài chỉ kiểm khi skill thật sự lan từ 2 nhánh trở lên: thử lại tới khi có (bài chập chờn 15/12).
  let spread = null;
  for (let tries = 0; tries < 40 && !(spread && (D.spreadHits(spread)?.length ?? 0) > 1); tries += 1) {
    let b = board({ 0: ["may-chem", { hp: 20, maxHp: 20 }] }, { 0: ["may-nem-bom-hinh-nhen", {}] }, { turn: 1, round: 1 });
    b = { ...b, players: b.players.map((p) => ({ ...p, orb: 3, flask: 0, stars: 4, hand: [], tolls: [] })) };
    spread = D.declareSkill(b, uid(b, 1, 0), null, 0);
  }
  assert.ok((D.spreadHits(spread)?.length ?? 0) > 1, "dựng được skill lan từ 2 nhánh");
  assert.notEqual(D.assignBlock(spread, uid(spread, 0, 0), false).hold?.blocker, uid(spread, 0, 0), "skill lan không chặn trọn được");
});

test("Cầu sấm vào người (30/11, kiểm lại): mọi Phù thuỷ bắn vào người, Long thần hoàn và quái khác đứng hàng trước đều chặn được", () => {
  for (const foe of ["phu-thuy-ti-hon", "phu-thuy-tap-su", "phu-thuy-bac-thay"]) {
    for (const guardId of ["long-than-hoan", "may-chem"]) {
      let s = board({ 0: [guardId, { hp: 20, maxHp: 20, ...(guardId === "long-than-hoan" ? { dragon: { last: 1, up: true } } : {}) }] }, { 0: [foe, {}] }, { turn: 1, round: 1 });
      s = { ...s, players: s.players.map((p) => ({ ...p, orb: 5, flask: 0, stars: 4, hand: [], tolls: [] })) };
      const shot = D.declareSkill(s, uid(s, 1, 0), null, 0);
      assert.equal(shot.step, "respond", `${foe}/${guardId}: ${shot.live}`);
      const guard = uid(shot, 0, 0);
      const blocked = D.assignBlock(shot, guard, false);
      assert.equal(blocked.hold?.blocker, guard, `${foe} bị ${guardId} chặn: ${blocked.live}`);
    }
  }
});

test("Dung hợp thiếu sao (25/12): khoá đúng 2 lượt dù ai giữ token, có lá chắn trong lúc khoá; không phải khống chế", () => {
  const withHand = (s) => ({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, reserve: [1, 2, 3].map(() => ({ id: "khong-lo-mot-mat", hp: 3, maxHp: 3 })), stars: 4, orb: 3, summons: 0, fresh: [] } : p)) });
  // Hết vòng: cả hai bỏ lượt liên tiếp.
  const nextRound = (s) => {
    const r0 = s.round ?? s.turn;
    for (let k = 0; k < 6 && (s.round ?? s.turn) === r0; k += 1) s = D.endTurn({ ...s, gemCap: null, gemWarn: null, upkeep: null, players: s.players.map((p) => ({ ...p, orb: 0, flask: 0 })) });
    assert.notEqual(s.round ?? s.turn, r0, `sang vòng mới: ${s.live}`);
    return s;
  };
  const boss = (s) => s.players[0].field.find((m) => m?.cardId === "khong-lo-thu-linh");
  // Dung hợp ở vòng mình giữ token: khoá vòng 1, 2; mở vòng 3.
  let s = D.fuseSet(withHand(board({}, {}, { turn: 0, round: 0 })), 0, "khong-lo-thu-linh", 0);
  assert.equal(boss(s).fuseRest, 2, s.live);
  assert.equal(boss(s).dim, true);
  assert.ok(boss(s).aegis, "khoá thì có lá chắn");
  s = nextRound(s);
  assert.equal(s.round, 1);
  assert.ok(boss(s).aegis, "vòng 2 lá chắn còn");
  assert.equal(boss(s).dim, true, "vòng 2 (token đối thủ) vẫn khoá");
  assert.equal(D.cannotAct(boss(s)), false, "không phải khống chế");
  s = nextRound(s);
  assert.equal(s.round, 0);
  assert.equal(boss(s).fuseRest, undefined, "vòng 3 token của mình: mở");
  assert.equal(boss(s).dim, false);
  assert.equal(boss(s).aegis, undefined, "hành động được thì mất lá chắn");
  // Dung hợp ở vòng đối thủ giữ token: vòng 3 vẫn token đối thủ, cũng mở (không đợi token của mình).
  let t = D.fuseSet(withHand(board({}, {}, { turn: 0, round: 1 })), 0, "khong-lo-thu-linh", 0);
  assert.equal(boss(t).fuseRest, 2, t.live);
  t = nextRound(t);
  assert.equal(boss(t).dim, true, "vòng 2 khoá");
  t = nextRound(t);
  assert.equal(t.round, 1);
  assert.equal(boss(t).fuseRest, undefined, "vòng 3 token đối thủ: mở");
  assert.equal(boss(t).dim, false);
  assert.equal(boss(t).aegis, undefined);
  // Đủ sao: không khoá.
  const full = D.fuseSet({ ...withHand(board({}, {})), players: withHand(board({}, {})).players.map((p, i) => (i === 0 ? { ...p, stars: 5 } : p)) }, 0, "khong-lo-thu-linh", 0);
  assert.equal(boss(full).fuseRest, undefined);
  assert.equal(boss(full).dim, false);
  assert.equal(boss(full).aegis, undefined, "không khoá thì không có lá chắn");
});

test("Dung hợp thiếu sao (20/12): sao người chơi lên bằng sao quái thì mở khoá ngay, mọi quái dung hợp", () => {
  const withHand = (s) => ({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, reserve: [1, 2, 3].map(() => ({ id: "khong-lo-mot-mat", hp: 3, maxHp: 3 })), stars: 4, orb: 3, summons: 0, fresh: [] } : p)) });
  const boss = (s) => s.players[0].field.find((m) => m?.cardId === "khong-lo-thu-linh");
  let s = D.fuseSet(withHand(board({}, {}, { turn: 0, round: 0 })), 0, "khong-lo-thu-linh", 0);
  assert.equal(boss(s).fuseRest, 2, s.live);
  s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, stars: 5 } : p)) };
  s = D.draw(s);
  assert.equal(boss(s).fuseRest, undefined, "đủ sao: mở khoá ngay");
  assert.equal(boss(s).dim, false);
  assert.equal(boss(s).aegis, undefined, "mở sớm cũng mất lá chắn");
});

test("Bỏ Trả đòn (02/12): chỉ đóng lượt hỏi, không thu phí, lượt như sau khi Trả đòn; máy bỏ khi tiếc mana", () => {
  const make = (mode, defHp = { def: 0, hp: 20 }) => {
    let s = board({ 0: ["khong-lo-mot-mat", { atk: 3, def: defHp.def, hp: defHp.hp, maxHp: defHp.hp }] }, { 0: ["khong-lo-mot-mat", { atk: 4, def: 0, hp: 20, maxHp: 20 }] }, mode ? { mode } : {});
    s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3 })) };
    return D.passResponse(D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)));
  };
  const open = make(null);
  assert.equal(open.counterAsk?.uid, uid(open, 1, 0));
  const skip = D.skipCounter(open);
  const hit = D.pickCounter(open, "phys");
  assert.equal(skip.counterAsk ?? null, null, "đóng lượt hỏi");
  assert.equal(skip.players[1].orb, open.players[1].orb, "không thu phí");
  assert.equal(at(skip, 0, 0).hp, at(open, 0, 0).hp, "không gây sát thương");
  assert.equal(skip.turn, hit.turn, "lượt như khi Trả đòn xong");
  assert.equal(skip.step, "main");
  // Máy: kẻ đánh 20 thủ, Trả đòn không gây sát thương mà mất 1 mana: bỏ.
  const ai = make("ai", { def: 20, hp: 20 });
  assert.equal(ai.counterAsk ?? null, null, ai.live);
  assert.equal(ai.players[1].orb, 3, "máy không trả phí");
  // Máy: Trả đòn gây được sát thương thì vẫn trả.
  const aiHit = make("ai");
  assert.ok(at(aiHit, 0, 0).hp < 20, aiHit.live);
});

test("Mũi tên phá phép (03/12): siêu tốc 0 mana, đổi điểm cuối phép đơn mục tiêu nhắm vào mình sang phe người tung", () => {
  const settle = (st) => {
    for (let n = 0; n < 8 && st.step === "respond"; n += 1) st = D.passResponse(st);
    return st;
  };
  // Huỷ diệt nhắm quái của mình: đổi sang quái của người tung, quái đó chết, quái mình sống.
  let s = board({ 0: ["may-chem", {}], 1: ["khong-lo-mot-mat", {}] }, { 0: ["chien-binh-rong", { hp: 30, maxHp: 30 }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 0 ? ["huy-diet"] : [D.ARROW_CARD], tolls: [] })) };
  const cast = D.castSpell(s, 0, uid(s, 1, 0));
  assert.equal(cast.hold?.priority, 1, "mình giữ quyền đáp: " + cast.live);
  assert.deepEqual([...D.arrowPicks(cast, 1)].sort(), [uid(s, 0, 0), uid(s, 0, 1)].sort(), "điểm cuối mới: mọi quái phe người tung");
  assert.match(D.castSpell(cast, 0, uid(s, 1, 0)).live, /Chọn điểm cuối mới/, "không chọn lại quái mình");
  const turned = D.castSpell(cast, 0, uid(s, 0, 0));
  assert.equal(turned.players[1].orb, 3, "0 mana: " + turned.live);
  assert.equal(turned.players[1].hand.length, 0, "lá rời tay");
  assert.equal(turned.hold?.priority, 0, "đối thủ được đáp lại");
  assert.equal(D.arrowPicks(turned, 0).length, 0, "đã đổi thì người tung không đổi tiếp");
  const doom = settle(turned);
  assert.equal(at(doom, 0, 0), null, "Huỷ diệt giết quái người tung: " + doom.live);
  assert.ok(at(doom, 1, 0), "quái mình sống");
  assert.ok(doom.players[0].spent.includes("huy-diet"), "phép về mộ người tung");

  // Sợi xích địa ngục đổi sang quái người tung.
  let x = board({ 0: ["may-chem", { def: 2, mdef: 1 }] }, { 0: ["khong-lo-mot-mat", {}] });
  x = { ...x, players: x.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 0 ? ["soi-xich-dia-nguc"] : [D.ARROW_CARD], tolls: [] })) };
  const chain = D.castSpell(x, 0, uid(x, 1, 0));
  assert.equal(chain.step, "respond", chain.live);
  const chained = settle(D.castSpell(chain, 0, uid(x, 0, 0)));
  assert.equal(at(chained, 0, 0).chain, 2, "người tung bị xiềng: " + chained.live);
  assert.equal(at(chained, 0, 0).def, 0, "phòng ngự về 0");
  assert.ok(!at(chained, 1, 0).chain, "quái mình không bị xiềng");

  // Tấn công thần tốc (đánh thường): quái ra đòn đánh chính đồng minh của nó.
  let r = board({ 0: ["may-chem", { atk: 5 }], 1: ["khong-lo-mot-mat", { hp: 20, maxHp: 20, def: 1 }] }, { 0: ["khong-lo-mot-mat", { hp: 20, maxHp: 20 }] });
  r = { ...r, players: r.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 0 ? [D.RUSH_CARD] : [D.ARROW_CARD], tolls: [] })) };
  const rush = D.castSpell(r, 0, uid(r, 1, 0), false, D.duoCode([{ uid: uid(r, 0, 0), act: "atk" }]));
  assert.ok(rush.hold?.rush, rush.live);
  assert.deepEqual(D.arrowPicks(rush, 1), [uid(r, 0, 1)], "không chọn chính quái ra đòn");
  const hit = settle(D.castSpell(rush, 0, uid(r, 0, 1)));
  assert.equal(at(hit, 0, 1).hp, 16, "đồng minh của nó trúng 5 trừ 1 thủ: " + hit.live);
  assert.equal(at(hit, 1, 0).hp, 20, "quái mình nguyên");

  // Không có điểm cuối hợp lệ (người tung chỉ có quái ra đòn): không dùng được.
  let lone = board({ 0: ["may-chem", { atk: 5 }] }, { 0: ["khong-lo-mot-mat", { hp: 20, maxHp: 20 }] });
  lone = { ...lone, players: lone.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 0 ? [D.RUSH_CARD] : [D.ARROW_CARD], tolls: [] })) };
  const solo = D.castSpell(lone, 0, uid(lone, 1, 0), false, D.duoCode([{ uid: uid(lone, 0, 0), act: "atk" }]));
  assert.equal(D.arrowPicks(solo, 1).length, 0);
  assert.match(D.castSpell(solo, 0, uid(lone, 0, 0)).live, /chỉ dùng khi/);

  // Bẫy thú nhắm quái mình đang đánh: đổi sang quái người đặt bẫy máu dưới 4; đòn của mình vẫn đi tiếp.
  let t = board({ 0: ["may-chem", { atk: 5, hp: 2, maxHp: 2 }] }, { 0: ["khong-lo-mot-mat", { hp: 10, maxHp: 10 }], 1: ["may-chem", { hp: 2, maxHp: 2 }] });
  t = { ...t, players: t.players.map((p, i) => ({ ...p, orb: 3, flask: 0, hand: i === 1 ? [D.TRAP_CARD] : [D.ARROW_CARD], tolls: [] })) };
  const swing = D.attackMonster(t, uid(t, 0, 0), uid(t, 1, 0));
  const set = D.castSpell(swing, 0, null);
  assert.equal(set.hold?.trap?.uid, uid(t, 0, 0), set.live);
  assert.deepEqual(D.arrowPicks(set, 0), [uid(t, 1, 1)], "chỉ quái hợp điều kiện bẫy (máu dưới 4)");
  const sprung = settle(D.castSpell(set, 0, uid(t, 1, 1)));
  assert.equal(at(sprung, 1, 1), null, "bẫy giết quái người đặt bẫy: " + sprung.live);
  assert.ok(at(sprung, 0, 0), "kẻ đánh của mình sống");
  assert.ok(at(sprung, 1, 0).hp < 10, "đòn của mình vẫn vào");
});

test("Hung hăng (Tiểu quỷ có sừng): ra đòn lần 1 nhận lớp tạm, lần 2 trong 3 lượt thành vĩnh viễn + 1 mana", () => {
  let s = board({ 0: [D.HORN_IMP] }, {}, { opening: true });
  s = { ...s, players: s.players.map((p) => ({ ...p, orb: 3, flask: 0 })) };
  const one = D.passResponse(D.attackFace(s, uid(s, 0, 0)));
  const a = at(one, 0, 0);
  assert.deepEqual([a.atk, a.maxHp, a.hp, a.rage], [4, 3, 3, 3], one.live);
  let again = { ...one, turn: 0, step: "main", players: one.players.map((p, i) => (i === 0 ? { ...p, orb: 3, flask: 0, field: p.field.map((m) => (m ? { ...m, dim: false, used: false } : m)) } : p)) };
  const two = D.passResponse(D.attackFace(again, uid(again, 0, 0)));
  const b = at(two, 0, 0);
  assert.deepEqual([b.atk, b.maxHp, b.hp, b.rage ?? null, b.rageGem ?? null], [4, 3, 3, null, null], two.live);
  assert.equal(two.players[0].orb, 3);
  assert.equal(two.players[0].flask, 1, "cầu đầy thì mana vào bình");
  assert.match(two.live, /Hung hăng/);
  // Lần 3: lại là lớp tạm mới trên nền đã vĩnh viễn.
  const base = board({ 0: [D.HORN_IMP, { atk: 3, maxHp: 3, hp: 3 }] }, {}, { opening: true });
  const three = at(D.passResponse(D.attackFace(base, uid(base, 0, 0))), 0, 0);
  assert.deepEqual([three.atk, three.maxHp, three.rage], [4, 4, 3]);
});

test("Hung hăng: lớp tạm hết 3 lượt thì mất (máu tối đa -1, máu hiện tại không vượt); bị đánh mà đánh trả cũng tính", () => {
  let s = board({ 0: [D.HORN_IMP, { rage: 1, atk: 4, maxHp: 3, hp: 3 }] }, {});
  const after = closeRound(closeRound(closeRound(s)));
  const m = at(after, 0, 0);
  assert.deepEqual([m.atk, m.maxHp, m.hp, m.rage ?? null], [3, 2, 2, null]);
  let hurt = board({ 0: [D.HORN_IMP, { rage: 3, atk: 3, maxHp: 3, hp: 1 }] }, {});
  const h = at(closeRound(closeRound(closeRound(hurt))), 0, 0);
  assert.deepEqual([h.maxHp, h.hp], [2, 1], "máu hiện tại không liên quan");
  let d = board({ 0: ["khong-lo-mot-mat", { atk: 1, def: 0, hp: 20, maxHp: 20 }] }, { 0: [D.HORN_IMP, { def: 5 }] });
  d = { ...d, players: d.players.map((p) => ({ ...p, orb: 3, flask: 0 })) };
  const asked = D.passResponse(D.attackMonster(d, uid(d, 0, 0), uid(d, 1, 0)));
  assert.equal(asked.counterAsk?.uid, uid(d, 1, 0), asked.live);
  const hit = D.pickCounter(asked, "phys");
  const imp = at(hit, 1, 0);
  assert.deepEqual([imp.atk, imp.maxHp, imp.rage], [4, 3, 3], hit.live);
});

test("Bí kíp ma thuật (03/12): ngoài giao tranh 0 mana, +3 sát thương phép vào skill gây sát thương kế tiếp, hạ mục tiêu thì rút 1 lá, độ bền 2 lần", () => {
  const mine = (st) => ({ ...st, turn: 0, step: "main", hold: null, pending: null });
  let s = board({ 0: ["phu-thuy-ti-hon", {}], 1: ["may-chem", {}] }, { 0: ["may-chem", { hp: 20, maxHp: 20, def: 0, mdef: 0 }] });
  s = { ...s, players: s.players.map((p, i) => ({ ...p, stars: 3, orb: 3, flask: 0, hand: i === 0 ? [C.TOME] : [], tolls: [], spellDeck: ["sam-set-tan-the"], spellTax: [false], monsterDeck: ["may-chem"] })) };
  assert.deepEqual(D.tomePicks(s, 0), [uid(s, 0, 0)], "chỉ quái có skill gây sát thương");
  assert.match(D.castSpell(s, 0, uid(s, 0, 1)).live, /kỹ năng gây sát thương/, "quái không có skill gây sát thương: không chọn được");
  const cast = D.castSpell(s, 0, uid(s, 0, 0));
  assert.equal(cast.players[0].orb, 3, "0 mana: " + cast.live);
  assert.equal(at(cast, 0, 0).tome, 3);
  assert.ok(cast.players[0].spellDeck.includes(C.TOME_WORN), "lần 1: về bộ bài thành bản đã dùng");
  assert.ok(!cast.players[0].hand.includes(C.TOME), "lá rời tay");
  // Giữa giao tranh không dùng được.
  const mid = { ...s, step: "respond", hold: { priority: 0, passed: [false, false] }, pending: { kind: "melee", attacker: uid(s, 1, 0), defender: uid(s, 0, 1) } };
  assert.match(D.castSpell(mid, 0, uid(s, 0, 0)).live, /ngoài giao tranh/);
  // Đánh thường không mất: chờ tới skill.
  const swung = D.attackMonster(mine(cast), uid(s, 0, 0), uid(s, 1, 0));
  const afterSwing = swung.step === "respond" ? (() => { let x = swung; for (let n = 0; n < 8 && x.step === "respond"; n += 1) x = D.passResponse(x); return x; })() : swung;
  assert.equal(at(afterSwing, 0, 0)?.tome, 3, "đánh thường không gỡ Bí kíp: " + afterSwing.live);
  // Skill gây sát thương: Cầu sấm (1 + 3 sao) 4 + 3 = 7 (thang sao mới), xong thì gỡ.
  const shot = D.passResponse(D.useSkill(mine(cast), uid(s, 0, 0), uid(s, 1, 0), 0, false, null));
  assert.equal(at(shot, 1, 0).hp, 13, "Cầu sấm 4 + 3: " + shot.live);
  assert.ok(!at(shot, 0, 0).tome && !at(shot, 0, 0).skillUp, "dùng xong gỡ +3");
  const held = (st) => st.players[0].hand.length + st.players[0].reserve.length;
  assert.equal(held(shot), held(cast), "không hạ: không rút");
  // Hạ được mục tiêu: rút 1 lá.
  let k = { ...cast, players: cast.players.map((p, i) => (i === 1 ? { ...p, field: p.field.map((m, j) => (j === 0 && m ? { ...m, hp: 7, maxHp: 7 } : m)) } : p)) };
  const kill = D.passResponse(D.useSkill(mine(k), uid(s, 0, 0), uid(s, 1, 0), 0, false, null));
  assert.equal(at(kill, 1, 0), null, "7 sát thương hạ 7 máu: " + kill.live);
  assert.equal(held(kill), held(cast) + 1, "hạ được: rút 1 lá (quái vào reserve, phép vào hand)");
  // Lần 2 (bản đã dùng): vào mộ, không về bộ bài.
  const worn = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, hand: [C.TOME_WORN], spellDeck: [], spellTax: [] } : p)) };
  const last = D.castSpell(worn, 0, uid(s, 0, 0));
  assert.equal(at(last, 0, 0).tome, 3, last.live);
  assert.ok(last.players[0].spent.includes(C.TOME) && !last.players[0].spellDeck.includes(C.TOME_WORN), "lần 2 vào mộ");
});

for (const [name, fn] of tests) {
  try {
    fn();
    console.log(`ok   ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`FAIL ${name}\n     ${error.message.split("\n").join("\n     ")}`);
  }
}
console.log(`${tests.length - failed}/${tests.length} đạt`);
await server.close();
process.exit(failed ? 1 : 0);
