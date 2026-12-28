// Khoá hiệu ứng vào luật (chủ game 28/12: "Nếu code không xảy ra mà hiệu ứng vẫn có nên xem lại, chúng nên khóa vào nhau").
// Luật ghi việc ĐÃ NỔ THẬT vào sổ `Duel.acts`, màn trận chỉ phát hình, âm theo sổ (`src/lib/fx-acts.ts`). Bài này dựng một đòn đánh, một
// kỹ năng, một đòn vào người chơi rồi cho đối thủ đáp bằng MỌI lá phép: đòn bị ngắt thì không có dòng, không bị ngắt thì đúng 1 dòng.
// Lá mới làm bài này hỏng: xem lá đó có ngắt đòn không. Có thì thêm vào `NGAT`; không thì luật đang quên ghi sổ.
// Chạy từ thư mục repo: node scripts/hieu-ung-khoa-luat-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const Q = await server.ssrLoadModule("/src/lib/fx-queue.ts");
const X = await server.ssrLoadModule("/src/lib/fx-acts.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const DECK = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con", "khong-lo-mot-mat", "may-chem"], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho", "huy-diet"] };
const weak = { atk: 2, def: 0, mdef: 0, hp: 1, maxHp: 1 };
const tough = { atk: 3, def: 0, mdef: 0, hp: 30, maxHp: 30 };

function board(mine, theirs, hands = [[], []]) {
  let s = D.createDuel(DECK, "test");
  for (const [side, spots] of [[0, mine], [1, theirs]]) {
    const field = Array(6).fill(null);
    for (const [slot, [id, stats]] of Object.entries(spots)) {
      s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, field: Array(6).fill(null) } : p)) }, side, id, true);
      field[Number(slot)] = { ...s.players[side].field[0], dim: false, ...stats };
    }
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field } : p)) };
  }
  return { ...s, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, players: s.players.map((p, i) => ({ ...p, hp: 20, orb: 9, flask: 5, stars: 7, reserve: [], hand: [...hands[i]], tolls: hands[i].map(() => false) })) };
}
const uid = (s, side, slot) => s.players[side].field[slot]?.uid;
const alive = (s, id) => s.players.some((p) => p.field.some((mon) => mon?.uid === id));

let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log("ok  ", name);
  } catch (error) {
    failed += 1;
    console.log("HỎNG", name, "\n     ", error.message);
  }
}

/** Đòn của quái ô 0 (đánh tay) hay ô 1 (kỹ năng) bên 0, đối thủ cầm `hand`. */
const STRIKES = {
  "đánh quái": { slot: 0, kind: "blow", go: (s) => D.attackMonster(s, uid(s, 0, 0), uid(s, 1, 0)) },
  "đánh người": { slot: 0, kind: "blow", go: (s) => D.attackFace(s, uid(s, 0, 0)) },
  "kỹ năng": { slot: 1, kind: "skill", go: (s) => D.declareSkill(s, uid(s, 0, 1), uid(s, 1, 0), 0) },
};
function strike(name, hand = [], casterStats = weak) {
  let s = board(
    { 0: ["khong-lo-mot-mat", casterStats], 1: ["phu-thuy-ti-hon", casterStats] },
    { 0: ["may-chem", tough], 1: ["phu-thuy-ti-hon", tough], 3: [D.DARK_MAGE, tough], 4: [D.GAIA, tough] },
    [[], hand],
  );
  s = STRIKES[name].go(s);
  if (s.hold?.stage) s = D.confirmStage(s, 7);
  assert.equal(s.step, "respond", s.live);
  return s;
}

/** Chạy hết chuỗi; trả về các việc đã nổ theo thứ tự và trận cuối. */
function drain(first, s) {
  const acts = [];
  let cur = s;
  const take = (before, after) => acts.push(...X.freshActs(before, after));
  take(first, s);
  for (let i = 0; i < 8 && cur.step === "respond"; i += 1) {
    const next = D.passResponse(cur);
    if (next === cur) break;
    take(cur, next);
    // Tách nhịp rồi vẫn đủ việc, không mất, không trùng.
    let was = cur;
    const parts = [];
    for (const beat of [...Q.chainBeats(cur, next), next]) {
      parts.push(...X.freshActs(was, beat));
      was = beat;
    }
    assert.deepEqual(parts.map((act) => act.id), X.freshActs(cur, next).map((act) => act.id), "tách nhịp mất hoặc trùng việc");
    cur = next;
  }
  return { acts, end: cur };
}

/** Lá ngắt đòn: chặn, nuốt, nguyền, hạ kẻ ra đòn. Ghi `lá: các kiểu đòn bị ngắt`. */
const NGAT = {
  "guong-phong-ho": ["đánh quái", "đánh người"],
  "vong-nguyen-rua-ac-ma": ["đánh quái", "đánh người", "kỹ năng"],
  "vong-xoay-bao-ho": ["đánh quái", "đánh người", "kỹ năng"],
  "bay-thu": ["đánh quái", "đánh người", "kỹ năng"],
  "phuc-kich": ["kỹ năng"],
  "qua-trung-thien-su": ["đánh quái", "kỹ năng"],
  "giap-va-vuot": ["đánh quái"],
  "roi-dien": ["kỹ năng"],
};
const HANDS = [...new Set([...C.SPELLS.map((card) => card.id), D.HOOF_CARD, D.HOOF_FAST, "hac-thuat-cong-kich", "man-che-phu-thuy"])];

for (const [name, spec] of Object.entries(STRIKES)) {
  let ngat = 0;
  let trot = 0;
  test(`${name}: đáp bằng mọi lá, bị ngắt thì không có việc nào trong sổ, không bị ngắt thì đúng 1`, () => {
    const met = new Set();
    for (const card of HANDS) {
      const s = strike(name, [card]);
      const striker = uid(s, 0, spec.slot);
      const goal = uid(s, 1, 0);
      for (const move of B.answerMoves(s)) {
        let cast;
        try {
          cast = B.runAct(s, move.act ?? move);
        } catch {
          continue;
        }
        if (cast === s || cast.players[1].hand.includes(card)) continue;
        const dead = !alive(cast, striker);
        const { acts, end } = drain(s, cast);
        const mine = acts.filter((act) => act.src === "pending" && act.by === striker);
        const where = `${card} ${JSON.stringify(move.act ?? move)}: ${end.log.slice(s.log.length).join(" / ")}`;
        // Phản ứng nổ trước và hạ kẻ ra đòn thì đòn của nó cũng mất.
        const first = acts.findIndex((act) => act.src !== "pending" && act.target === striker);
        const slain = first >= 0 && !alive(end, striker) && !mine.length;
        // Hy sinh chính quái bị nhắm (Giao kèo, Linh thể): kỹ năng hết mục tiêu nên không nổ; đòn đánh tay vẫn lao vào khoảng không (L3).
        const goalGone = name === "kỹ năng" && !alive(cast, goal) && !cast.swap && cast.pending?.kind === "beam" && cast.pending.target === goal;
        const cut = dead || slain || goalGone || (NGAT[card] ?? []).includes(name);
        assert.equal(mine.length, cut ? 0 : 1, `${cut ? "bị ngắt mà vẫn có" : "nổ thật mà thiếu"} việc: ${where}`);
        if (!cut) assert.equal(mine[0].kind, spec.kind, where);
        if (cut) ngat += 1;
        else trot += 1;
        met.add(card);
        assert.deepEqual(JSON.parse(JSON.stringify(end)).acts ?? [], end.acts ?? [], "qua JSON còn nguyên");
      }
    }
    for (const [card, kinds] of Object.entries(NGAT)) if (kinds.includes(name)) assert.ok(met.has(card), `chưa thử được ${card}`);
    assert.ok(ngat >= 4 && trot >= 10, `ngắt ${ngat}, không ngắt ${trot}`);
  });
}

test("Không ai đáp: đòn, kỹ năng nổ có đúng 1 việc, đọc đúng dòng của nó dù dòng cuối là 'được Trả đòn'", () => {
  for (const [name, spec] of Object.entries(STRIKES)) {
    const s = strike(name);
    const next = D.passResponse(s);
    const acts = X.freshActs(s, next);
    const mine = X.pendingAct(s, acts);
    assert.ok(mine, name);
    assert.equal(mine.kind, spec.kind);
    assert.equal(acts.length, 1);
    if (name === "kỹ năng") {
      assert.match(next.log.join(" "), /được Trả đòn/);
      const told = X.toldBy(s, next, acts);
      assert.match(told.said, /sát thương phép/, "âm nổ của kỹ năng đọc đúng dòng gây sát thương");
      assert.equal(told.tone, "spell");
      assert.equal(X.skillShown(next, acts).id, "phu-thuy-ti-hon");
    }
  }
});

test("Hấp thụ ma pháp nuốt phép đang chờ: phép không có việc", () => {
  let s = board({ 0: ["may-chem", tough] }, { 0: ["may-chem", tough] }, [["sam-set-tan-the"], ["hap-thu-ma-phap"]]);
  s = D.castSpell(s, 0);
  if (s.hold?.stage) s = D.confirmStage(s, 7);
  assert.equal(s.pending?.cardId, "sam-set-tan-the", s.live);
  const landed = D.passResponse(s);
  assert.equal(X.pendingAct(s, X.freshActs(s, landed))?.kind, "spell", "không bị nuốt thì có");
  const eaten = D.castSpell({ ...s }, 0);
  assert.match(eaten.live, /nuốt/);
  assert.deepEqual(drain(s, eaten).acts, []);
});

/** Bên 0 đánh, bên 1 đáp Tấn công thần tốc. */
function rushed(act, casterStats) {
  const s = strike("kỹ năng", [D.RUSH_CARD], casterStats);
  const next = D.castSpell(s, 0, uid(s, 0, 1), false, D.duoCode([{ uid: uid(s, 1, act === "atk" ? 0 : 1), act }]));
  assert.ok(next.hold?.rush && next.pending, next.live);
  return { s, next };
}
test("Tấn công thần tốc (đánh tay, kỹ năng): nổ đúng 1 việc của nó; hạ kẻ ra đòn thì đòn sau mất, không hạ thì đòn sau vẫn có", () => {
  for (const act of ["atk", 0]) {
    const kill = rushed(act, weak);
    const cut = drain(kill.s, kill.next).acts;
    assert.deepEqual(cut.map((row) => [row.src, row.kind]), [["rush", act === "atk" ? "blow" : "skill"]]);
    const live = rushed(act, tough);
    const both = drain(live.s, live.next).acts;
    assert.deepEqual(both.map((row) => row.src), ["rush", "pending"], "đúng thứ tự: phản ứng trước, đòn đang chờ sau");
    if (act === 0) assert.ok(X.sideSkill(both), "kỹ năng của Tấn công thần tốc có dòng riêng để chiếu");
  }
});

test("Trả đòn (đánh tay, kỹ năng): đúng 1 việc của kẻ Trả đòn; bỏ Trả đòn thì không có", () => {
  const go = (from, next) => (next.fast ? D.releaseFast(next) : next);
  const base = D.passResponse(strike("đánh quái", [], tough));
  assert.ok(base.counterAsk, base.live);
  const me = base.counterAsk.uid;
  const blow = X.freshActs(base, go(base, D.pickCounter(base, "phys")));
  assert.deepEqual(blow.map((act) => [act.src, act.kind, act.by]), [["counter", "blow", me]]);
  const swap = board({ 0: ["khong-lo-mot-mat", tough] }, { 0: ["phu-thuy-ti-hon", tough] });
  const asked = D.passResponse(D.confirmStage(D.attackMonster(swap, uid(swap, 0, 0), uid(swap, 1, 0)), 7));
  assert.ok(asked.counterAsk, asked.live);
  const cast = go(asked, D.declareSkill(asked, uid(asked, 1, 0), uid(asked, 0, 0), 0));
  const acts = X.freshActs(asked, cast);
  assert.deepEqual(acts.map((act) => [act.src, act.kind, act.by]), [["counter", "skill", uid(asked, 1, 0)]], cast.live);
  assert.ok(X.sideSkill(acts));
  assert.deepEqual(X.freshActs(base, D.skipCounter(base)), []);
});

test("Đòn thêm của Kiếm sĩ lửa thiêng: nổ thì có 1 việc, mục tiêu mất giữa chuỗi thì không", () => {
  const make = (hand) => {
    const s = board({ 0: ["kiem-si-lua-thieng", tough] }, { 0: ["may-chem", tough], 1: ["may-chem", tough] }, [[], hand]);
    return D.confirmStage(D.swordFollow({ ...s, echo: uid(s, 0, 0) }, uid(s, 1, 0)), 7);
  };
  const s = make([]);
  assert.equal(s.pending?.index, 8, s.live);
  assert.deepEqual(drain(s, s).acts.map((act) => [act.kind, act.src, act.index]), [["skill", "pending", 8]]);
  const gone = make(["giao-keo-voi-ac-quy"]);
  const move = B.answerMoves(gone).map((row) => row.act ?? row).find((act) => !alive(B.runAct(gone, act), uid(gone, 1, 0)));
  assert.ok(move);
  assert.deepEqual(drain(gone, B.runAct(gone, move)).acts, []);
});

test("Kỹ năng bị luật từ chối (thiếu gem, mana, mục tiêu): không có việc, kể cả khi còn dấu tạm của việc trước", () => {
  for (const card of ["phu-thuy-tap-su", "phu-thuy-ti-hon", "vua-suong-mu", "ga-he-dang-so", "loi-nguyen-cua-rong", "sat-nhan-bat-giu"]) {
    const s = board({ 0: [card, tough] }, { 0: ["may-chem", tough] });
    const poor = { ...s, players: s.players.map((p) => ({ ...p, mana: 0, gem: 0 })) };
    for (const marks of [{}, { mends: [{ uid: uid(s, 0, 0), n: 1 }], rites: { side: 0, dead: [] }, trap: { side: 1, uids: [uid(s, 0, 0)] } }]) {
      const from = { ...poor, ...marks };
      const next = D.useSkill(from, uid(s, 0, 0), null, 0);
      if (next.players !== from.players || next.pending) continue;
      assert.deepEqual(next.acts ?? [], from.acts ?? [], `${card}: ${next.live}`);
    }
  }
});

test("Mục tiêu rời ô giữa chuỗi: đòn đánh tay vẫn lao vào khoảng không (L3), có dấu `void`", () => {
  const s = strike("đánh quái", ["giao-keo-voi-ac-quy"]);
  const move = B.answerMoves(s).map((row) => row.act ?? row).find((act) => !alive(B.runAct(s, act), uid(s, 1, 0)));
  assert.ok(move, "hy sinh quái bị nhắm");
  const { acts } = drain(s, B.runAct(s, move));
  assert.deepEqual(acts.map((act) => [act.kind, act.void]), [["blow", true]]);
});

test("Khác trận hoặc lùi lại: không coi việc cũ là mới", () => {
  const s = strike("đánh quái");
  const next = D.passResponse(s);
  assert.deepEqual(X.freshActs({ ...s, mid: "khac" }, next), []);
  assert.deepEqual(X.freshActs(next, next), []);
  assert.deepEqual(X.freshActs(next, s), []);
});

await server.close();
console.log(failed ? `${failed} bài hỏng` : "đạt hết");
process.exit(failed ? 1 : 0);
