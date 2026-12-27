// Các lỗi tìm được bằng máy tự đấu (scripts/soat-tran.mjs, 26/12): mỗi lỗi một bài. node scripts/soat-loi-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const mon = (uid, cardId, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, bleed: 0, vulnerable: 0, charge: 0, level: 1, blocksLeft: 1, dim: false, used: false, stance: "attack", ...extra };
};
/** Sân dựng tay: `mine` / `theirs` xếp từ ô 0; `more` ghi đè từng bên. Bên 0 đang giữ lượt và quyền tấn công. */
function board(mine, theirs, more = [{}, {}]) {
  const s = D.createDuel({ monsters: ["soi-con", "soi-con", "soi-con"], spells: ["hap-thu-ma-phap"] }, "hotseat");
  const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);
  const players = s.players.map((p, i) => ({ ...p, field: field(i === 0 ? mine : theirs), orb: 3, flask: 0, stars: 7, draws: 0, hand: [], tolls: [], reserve: [], ...more[i] }));
  return { ...s, players, turn: 0, round: 0, clock: 4, opener: null, opening: false };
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
const settle = (n) => {
  for (let i = 0; i < 8 && n.step === "respond" && n.hold; i += 1) n = D.passResponse(n);
  return n;
};
const lastOf = (s, kind) => (s.events ?? []).filter((row) => row.kind === kind).at(-1);

test("Đòn đánh của quái mang Sừng lôi phá được ghi là đã ra đòn (người, quái)", () => {
  const s = board([mon("a", "soi-con", { horn: "plain" })], [mon("b", "soi-con")]);
  const face = D.attackFace(s, "a");
  assert.equal(face.pending?.kind, "beam", face.live);
  assert.equal(lastOf(face, "attack-face")?.ok, true, "đánh người");
  assert.equal(face.struck, true, "vòng này đã phát động tấn công (Dấu ấn phượng hoàng)");
  const hit = D.attackMonster(s, "a", "b");
  assert.equal(lastOf(hit, "attack-monster")?.ok, true, "đánh quái");
  assert.equal(lastOf(hit, "attack-monster")?.target?.uid, "b");
});

const pushAsk = (uid, from = "chien-binh-nam-cham-gramma") => ({ magnetAsk: [{ side: 0, from, kind: "push", uid }] });
const pushField = (s, uid) => {
  const row = D.magnetChoices(s).find((choice) => choice.code === `push|f|${uid}`);
  assert.ok(row, `có lựa chọn Đẩy ${uid}: ${D.magnetChoices(s).map((choice) => choice.code)}`);
  return D.answerMagnet(s, row.code, null);
};

test("Trả lời Đẩy xong: Gương của các linh hồn trừ máu ngay, hết máu thì xong trận ngay", () => {
  const s = { ...board([mon("g", "chien-binh-nam-cham-gramma"), mon("a", "chien-binh-nam-cham-alpha")], [], [{ soulMirror: true }, { hp: 1 }]), ...pushAsk("g") };
  const n = pushField(s, "a");
  assert.equal(n.players[1].hp, 0, n.log.slice(-2).join(" / "));
  assert.equal(n.winner, 0);
});

test("Trả lời Đẩy xong: quái gốc bị đẩy xuống mộ thì linh hồn bị đánh cắp mất ngay", () => {
  const soul = mon("w", "chien-binh-nam-cham-alpha", { wraith: { of: "a" }, hollow: true, hp: 1, maxHp: 1 });
  const s = { ...board([mon("g", "chien-binh-nam-cham-gramma"), mon("a", "chien-binh-nam-cham-alpha", { reft: "w" })], [soul]), ...pushAsk("g") };
  const n = pushField(s, "a");
  assert.ok(!n.players[1].field.some((unit) => unit?.uid === "w"), n.log.slice(-2).join(" / "));
});

test("Đẩy lên tay Long thần hoàn địch bằng Hoán vị từ trường: Robot mini lắp vào nó về tay ngay", () => {
  const s = { ...board([], [mon("d", "long-than-hoan"), mon("r", "robot-mini", { dock: "d" })]), magnetAsk: [{ side: 0, from: "chien-binh-nam-cham-gramma", kind: "swap" }] };
  const row = D.magnetChoices(s).find((choice) => choice.verb === "hand" && choice.code.endsWith("|d"));
  assert.ok(row, D.magnetChoices(s).map((choice) => choice.code).join());
  const n = D.answerMagnet(s, row.code, null);
  assert.ok(!n.players[1].field.some(Boolean), n.log.slice(-2).join(" / "));
  assert.deepEqual(n.players[1].reserve.map((card) => card.id).sort(), ["long-than-hoan", "robot-mini"]);
});

test("Rình rập chạy sau khi bấm OK hạ Robot mini: Long thần hoàn mất ngay phần cộng của Robot", () => {
  const plain = C.monsterCard("long-than-hoan");
  const s = board([mon("i", "tieu-quy-tinh-nghich", { atk: 9 })], [mon("d", "long-than-hoan", { atk: plain.atk + 2, hp: plain.hp + 2, maxHp: plain.hp + 2, dockBuff: 1 }), mon("r", "robot-mini", { dock: "d" })]);
  const n = D.releaseFast({ ...s, fast: { id: "imp:i", kind: "imp", by: 0, side: 0, uid: "i", target: "r", skill: null, cardId: null } });
  assert.ok(!n.players[1].field.some((unit) => unit?.uid === "r"), n.log.slice(-2).join(" / "));
  const dragon = n.players[1].field.find((unit) => unit?.uid === "d");
  assert.equal(dragon.dockBuff, undefined);
});

test("Từ trường Hút nam châm từ mộ: Valkyrion được cộng công ngay trong việc đó", () => {
  let s = board([mon("v", "chien-binh-nam-cham-valkyrion")], [], [{ spent: ["chien-binh-nam-cham-alpha"], magnet: { shown: true } }, {}]);
  s = D.attackFace(s, "-"); // một việc bị từ chối để Valkyrion ghi vị trí nam châm lúc đầu
  assert.ok(D.magnetFieldReady(s, 0), "Từ trường dùng được");
  const n = D.useMagnetField(s, 0, 0);
  const later = D.attackFace(n, "-");
  const of = (d) => d.players[0].field[0].valk?.atk ?? 0;
  assert.ok(of(later) > of(s), "có cộng");
  assert.equal(of(n), of(later), "cộng ngay, không đợi việc kế");
});

test("Cuồng nộ của Berfomet hạ Long thần hoàn: Robot mini lắp vào nó về tay ngay", () => {
  const s = board([mon("d", "long-than-hoan", { atk: 20, hp: 1, dockBuff: 1 }), mon("r", "robot-mini", { dock: "d" })], [mon("b", "berfomet", { hp: 1 })]);
  let n = D.attackMonster(s, "d", "b");
  for (let i = 0; i < 8 && n.step === "respond" && n.hold; i += 1) n = D.passResponse(n);
  assert.ok(!n.players[0].field.some((unit) => unit?.uid === "d"), `Long thần hoàn phải chết: ${n.log.slice(-3).join(" / ")}`);
  assert.ok(!n.players[0].field.some((unit) => unit?.uid === "r"), "Robot mini rời sân");
  assert.equal(n.players[0].reserve.filter((card) => card.id === "robot-mini").length, 1);
});

test("Cuồng nộ: Transform trên tay chủ Long thần hoàn đổi lại ngay; Lính chiến đá khổng lồ bị trúng giảm thủ ngay", () => {
  let s = board([mon("d", "long-than-hoan", { atk: 20, hp: 1 })], [mon("b", "berfomet", { hp: 1 })], [{ hand: ["long-than-transform"], tolls: [false], dragonHeld: [{ id: "long-than-hoan", hp: 2, maxHp: 2 }] }, {}]);
  let n = settle(D.attackMonster(s, "d", "b"));
  assert.deepEqual(n.players[0].hand, [], n.log.slice(-3).join(" / "));
  assert.ok(n.players[0].reserve.some((card) => card.id === "long-than-hoan"));
  s = board([mon("a", "tieu-quy-tinh-nghich", { atk: 20, hp: 9, maxHp: 9 })], [mon("b", "berfomet", { hp: 1 })]);
  s.players[0].field[0].cardId = "linh-chien-da-khong-lo";
  n = settle(D.attackMonster(s, "a", "b"));
  assert.equal(D.attackFace(n, "-").players[0].field[0].def, n.players[0].field[0].def, "thủ không đổi thêm ở việc kế");
});

test("Bỏ Trả đòn: quái ẩn vừa bị nhắm lật mặt ngay", () => {
  const s = { ...board([mon("a", "phu-thuy-tap-su"), mon("h", "berfomet", { lurk: { left: 3, wake: 1, hit: true } })], [mon("r", "robot-mini")]), counterAsk: { uid: "a", from: "r" } };
  const n = D.skipCounter(s);
  assert.equal(n.players[0].field[1].lurk, undefined, n.log.at(-1));
});

test("Thu hồi quái thú đưa Kỵ sĩ bóng tối ra sân: Vó ngựa huỷ diệt lên tay ngay", () => {
  const s = { ...board([], [], [{ reserve: [{ id: "ky-si-bong-toi", hp: 7, maxHp: 7 }] }, {}]), recall: { side: 0, caps: [8] } };
  const n = D.confirmRecall(s, [0]);
  assert.ok(n.players[0].field.some((unit) => unit?.cardId === "ky-si-bong-toi"), n.log.at(-1));
  assert.deepEqual(n.players[0].hand, D.attackFace(n, "-").players[0].hand);
  assert.ok(n.players[0].hand.includes("vo-ngua-huy-diet"));
});

test("Liên kết sức mạnh không nhường lượt, cũng không để nợ: Cứu bồ của việc sau không làm mất lượt oan", () => {
  const s = board([mon("g", "vua-huyen-thu-gazelle")], [mon("r", "robot-mini")], [{ hand: ["lien-ket-suc-manh"], tolls: [false], monsterDeck: [{ id: "berfomet", hp: 3, maxHp: 3 }, { id: "sangan", hp: 2, maxHp: 2 }] }, {}]);
  const n = D.answerLink(D.castSpell(s, 0, "g"), "berfomet");
  assert.ok(n.players[0].reserve.some((card) => card.id === "berfomet"), n.live);
  assert.equal(n.turn, 0, "không nhường lượt");
  const later = D.answerRescue({ ...n, rescueAsk: [{ side: 0, uid: "x", picks: ["sangan"] }] }, "sangan");
  assert.equal(later.turn, 0, "vẫn còn lượt");
});

test("Bấm một việc bị luật từ chối không làm mất lá Vó ngựa huỷ diệt phản ứng", () => {
  const s = board([mon("k", D.GAIA)], [mon("r", "robot-mini")], [{ hand: ["vo-ngua-huy-diet-phan-ung"], tolls: [true], hoofNext: { uid: "k" }, hoofClock: 4, summons: 1, reserve: [{ id: "soi-con", hp: 1, maxHp: 1 }] }, {}]);
  const n = D.summon(s, 0, 1);
  assert.equal(lastOf(n, "summon")?.ok, false, n.live);
  assert.ok(n.players[0].hand.includes("vo-ngua-huy-diet-phan-ung"), "lá còn trên tay");
  assert.ok(n.players[0].hoofNext, "vẫn được dùng ngay sau đó");
});

test("Trả lời bảng chọn lá: Osiris đổi chỉ số theo số lá trên tay ngay", () => {
  let s = board([mon("o", "than-rong-bau-troi-osiris")], [], [{ hand: ["bao-ho"], tolls: [false], spellDeck: ["huy-diet"] }, {}]);
  s = D.attackFace(s, "-");
  const n = D.answerHex({ ...s, hexAsk: { side: 0, picks: ["huy-diet"] } }, "huy-diet");
  assert.equal(n.players[0].hand.length, 2);
  assert.equal(n.players[0].field[0].atk, D.attackFace(n, "-").players[0].field[0].atk);
  assert.ok(n.players[0].field[0].atk > s.players[0].field[0].atk);
});

test("Điều động đổi chỗ xong: Hiệp sĩ hộ vệ đủ 4 sao nâng ngay", () => {
  let s = board([mon("a", "soi-con"), mon("h", "hiep-si-ho-ve")], [mon("r", "tieu-quy-tinh-nghich")], [{ stars: 4 }, {}]);
  s = D.attackMonster({ ...s, turn: 1, round: 1 }, "r", "a");
  assert.equal(s.step, "respond", s.live);
  // Mana của Điều động làm bên này vừa đủ 4 sao: hộ vệ còn dạng 3 sao lúc mở bảng chọn.
  s = { ...s, players: [{ ...s.players[0], field: s.players[0].field.map((unit) => (unit?.uid === "h" ? { ...unit, level: 1 } : unit)) }, s.players[1]], swap: { first: "f:a", side: 0, locked: "f:a", knight: true } };
  const n = D.confirmSwap(s, "f:a", "f:h");
  assert.equal(n.swap ?? null, null, n.live);
  assert.equal(n.players[0].field.find((unit) => unit?.uid === "h")?.level, 2, n.live);
});

test("Nợ nhường lượt (câu hỏi còn mở) hết khi chuyển lượt, khi mở Trả đòn, khi giữ quyền vì Vó ngựa; không ai mất lượt oan", () => {
  // Robot mini ra sân (nợ nhường vì Cứu bồ đang hỏi), chủ nó đánh luôn, trả lời trong hàng chờ, bên kia bỏ Trả đòn.
  const pile = { monsterDeck: [{ id: "sangan", hp: 2, maxHp: 2 }] };
  const owing = { rescueAsk: [{ side: 0, uid: "r", picks: ["sangan"] }], owedYield: true };
  let s = { ...board([mon("r", "robot-mini")], [mon("b", "linh-chien-da-khong-lo")], [pile, {}]), ...owing };
  s = D.answerRescue(D.attackMonster(s, "r", "b"), "sangan");
  s = settle(s);
  assert.ok(s.counterAsk, s.log.at(-1));
  s = D.skipCounter(s);
  assert.equal(s.turn, 1);
  assert.ok(!s.owedYield, "bỏ Trả đòn xong không còn nợ");
  const later = D.answerRescue({ ...s, rescueAsk: [{ side: 1, uid: "x", picks: [] }] }, null);
  assert.equal(later.turn, 1, "bên kia vẫn còn lượt");
  // Chuyển lượt khi câu hỏi còn mở.
  const passed = D.endTurn({ ...board([mon("r", "robot-mini")], [], [pile, {}]), ...owing });
  assert.equal(passed.turn, 1, passed.live);
  assert.ok(!passed.owedYield, "chuyển lượt xong không còn nợ");
});

test("Skill phép tự do nổ xong mà việc trước còn nợ nhường lượt (câu hỏi đã trả lời trong hàng chờ): nhường ngay", () => {
  const s = { ...board([mon("v", D.VALK, { valk: { atk: 9, guard: 9 } })], [mon("b", "linh-chien-da-khong-lo")]), owedYield: true };
  const n = D.declareSkill(s, "v", "b", 1);
  assert.equal(n.step, "respond", n.live);
  const done = settle(n);
  assert.ok(!done.owedYield && done.turn === 1, done.live);
});

test("Tê giác tiến hoá lên hàng trước: Valkyrion tính lại chỉ số ngay", () => {
  const s = { ...board([null, null, null, mon("t", "te-giac-be-con", { row: "back", rush: 99 }), mon("v", D.VALK, { row: "back" })], []), rhinoAsk: { uid: "t", side: 0, level: 2, slot: 0 } };
  const calm = { ...D.attackFace({ ...s, rhinoAsk: null }, "-"), rhinoAsk: s.rhinoAsk };
  const n = D.answerRhino(calm);
  assert.ok(n.players[0].field[0], n.live);
  const strong = (duel) => duel.players[0].field.find((unit) => unit?.uid === "v").valk;
  assert.ok(strong(n)?.atk > 0, "Điện lưu đếm cú đổi ô ngay");
  assert.deepEqual(strong(n), strong(D.attackFace(n, "-")));
});

test("Thu hồi quái thú xong: dọn trận ngay (Valkyrion tính lại, quái ẩn vừa bị nhắm lật), không chạy Khi triệu hồi", () => {
  const s = { ...board([mon("v", D.VALK)], [mon("h", "hoa-an-thit-nguoi", { lurk: { left: 4, wake: 2, hit: true } })], [{ reserve: [{ id: "chien-binh-nam-cham-alpha", hp: 4, maxHp: 4 }] }, {}]) };
  s.valkSeen = D.attackFace(s, "-").valkSeen;
  const n = D.confirmRecall({ ...s, recall: { side: 0, caps: [2] } }, [0]);
  assert.equal(n.players[0].field.filter(Boolean).length, 2, n.live);
  assert.ok(!n.magnetAsk?.length, "không hỏi Hút/Đẩy");
  assert.equal(n.players[1].field[0].lurk, undefined, "quái ẩn đã lật");
  const next = D.attackFace(n, "-");
  assert.equal(n.players[0].field[0].atk, next.players[0].field[0].atk, "công của Valkyrion");
  assert.deepEqual(n.players[0].field[0].valk, next.players[0].field[0].valk);
});

test("Phép dùng trong hàng chờ rút lại đúng bản thứ hai của chính nó (Giao kèo với ác quỷ) vẫn được ghi là đã dùng", () => {
  const s = D.attackFace(board([mon("a", "te-giac-be-con")], [mon("e", "soi-con")], [{}, { hand: ["giao-keo-voi-ac-quy"], tolls: [false], monsterDeck: [], spellDeck: ["giao-keo-voi-ac-quy", "huy-diet"], order: ["spell", "spell"] }]), "a");
  assert.equal(s.step, "respond", s.live);
  const n = D.castSpell(s, 0, "e");
  assert.deepEqual([...n.players[1].hand].sort(), ["giao-keo-voi-ac-quy", "huy-diet"], n.live);
  assert.equal(lastOf(n, "spell")?.ok, true, "tính là đã dùng");
});

test("Bấm một phép bị từ chối lên quái ẩn địch không làm nó lật", () => {
  const s = board([mon("a", "soi-con")], [mon("h", "berfomet", { lurk: { left: 3, wake: 2 } })], [{ orb: 0, hand: ["huy-diet"], tolls: [false] }, {}]);
  const n = D.castSpell(s, 0, "h");
  assert.equal(lastOf(n, "spell")?.ok, false, n.live);
  assert.ok(n.players[1].field[0].lurk, "vẫn ẩn");
});

test("Hoán đổi đưa Tê giáp phi thú vào chỗ bị nhắm: Giáp thép kích ngay, trước khi đòn nổ", () => {
  let s = board([mon("a", "rong-con")], [mon("x", "soi-con"), mon("p", "te-giap-phi-thu")]);
  s = D.attackMonster(s, "a", "x");
  assert.equal(s.step, "respond", s.live);
  const n = D.confirmSwap({ ...s, swap: { first: "f:x", side: 1, locked: "f:x" } }, "f:x", "f:p");
  const plate = n.players[1].field.find((unit) => unit?.uid === "p");
  assert.equal(plate.def, s.players[1].field[1].def + 2, n.live);
  assert.equal(n.players[1].orb, 2, "tiêu hao 1 mana");
});

test("Hỏi Tiến hóa của Long thần hoàn còn mở mà đã khai báo đòn khác: trả lời sau không hiến tế, không cộng công", () => {
  let s = board([mon("d", "long-than-hoan"), mon("m", "soi-con"), mon("r", "te-giac-be-con")], []);
  s = D.attackFace({ ...s, swordAsk: { uid: "d", kind: "face", dragon: true } }, "r");
  assert.equal(s.pending?.kind, "face", s.log.join(" / "));
  const n = D.answerSword(s, true);
  assert.equal(n.swordAsk, null);
  assert.deepEqual(n.players[0].field.map((unit) => unit && [unit.uid, unit.atk, unit.blessAtk ?? 0]), s.players[0].field.map((unit) => unit && [unit.uid, unit.atk, unit.blessAtk ?? 0]));
});

test("Giải quyết đòn giáp lá cà không ghi vào trận cũ (lửa của Kỵ sĩ cưỡi rồng, Sừng lôi phá lan): xem trước xong, đòn thật vẫn y như vậy", () => {
  const horned = board([mon("a", "ky-si-bong-toi", { horn: "splash", atk: 4 })], [mon("b", "linh-chien-da-khong-lo"), mon("c", "sangan")]);
  const s = { ...horned, step: "respond", pending: { kind: "melee", attacker: "a", defender: "b" }, hold: { priority: 1, passed: [false, false] } };
  const t = D.attackMonster(board([mon("a", "ky-si-cuoi-rong")], [mon("b", "linh-chien-da-khong-lo"), mon("c", "sangan")]), "a", "b");
  for (const [name, start] of [["lan", s], ["lửa", t]]) {
    assert.equal(start.step, "respond", start.live);
    const was = JSON.stringify(start.players);
    const once = settle(start);
    assert.ok(!once.players[1].field[1] || once.players[1].field[1].hp < start.players[1].field[1].hp || JSON.stringify(start.players) !== was, `${name}: con đứng cạnh bị trúng: ${once.live}`);
    assert.equal(JSON.stringify(start.players), was, `${name}: trận cũ còn nguyên`);
  }
});

test("Hiến tế của Long thần hoàn: đòn bị huỷ thì hết lượt mất cả xuyên chặn, không để dành cho đòn sau", () => {
  let s = board([mon("d", "long-than-hoan", { dragonPierce: true, blessAtk: 4, dim: true })], []);
  s = D.endTurn(D.endTurn(s));
  assert.equal(s.clock, 5, s.live);
  assert.ok(!s.players[0].field[0].dragonPierce);
});

test("Hắc thuật sư tập sự: việc khác làm lúc bảng chọn còn mở vẫn nhường lượt khi chọn xong", () => {
  const s = { ...board([mon("n", "nu-phu-thuy-bong-dem")], [mon("e", "soi-con")]), tutorAsk: { side: 0, uid: "n", picks: ["mu-ma-phap"] } };
  assert.equal(D.answerNightTutor(s, "mu-ma-phap").turn, 0, "tự nó không nhường lượt");
  assert.equal(D.answerNightTutor({ ...s, owedYield: true }, "mu-ma-phap").turn, 1, "có nợ thì trả");
});

test("Hiến tế của Gaia đưa quái gốc về tay: linh hồn bị đánh cắp của nó mất ngay", () => {
  const s = board([mon("g", D.GAIA), mon("b", "rong-con", { reft: "w" })], [mon("w", "rong-con", { wraith: { of: "b" }, hollow: true, hp: 1, maxHp: 1 })]);
  const n = D.offerVow(s, "g");
  assert.ok(!n.players[0].field.some((unit) => unit?.uid === "b"), n.live);
  assert.ok(!n.players[1].field.some((unit) => unit?.uid === "w"), n.log.at(-1));
});

test("Valkyrion nhảy ra khỏi mũ sang hàng khác: Điện lưu đếm ngay", () => {
  let s = board([null, null, null, mon("v", D.VALK, { row: "back", capped: true })], [], [{}, {}]);
  s = { ...s, valkSeen: JSON.stringify({ f: { v: "0:3" }, z: {} }) };
  const n = D.uncapHat(s, 0, "v", "front");
  assert.notEqual(n, s);
  const strong = (duel) => duel.players[0].field.find((unit) => unit?.uid === "v").valk ?? null;
  assert.ok(strong(n)?.atk > 0, n.live);
  assert.deepEqual(strong(n), strong(D.attackFace(n, "-")));
});

test("Alpha chặn Lính chiến đá khổng lồ: Điện lưu trúng nó thì thủ giảm ngay trong đòn đó", () => {
  let s = { ...board([mon("a", "chien-binh-nam-cham-alpha", { flux: ["x"] })], [mon("k", "linh-chien-da-khong-lo")], [{ orb: 0 }, {}]), turn: 1, round: 1 };
  s = settle(D.assignBlock(D.attackFace(s, "k"), "a", false));
  assert.equal(s.step, "main", s.live);
  const stone = (duel) => duel.players[1].field[0];
  assert.ok(!stone(s).stoneHit, s.log.at(-1));
  assert.equal(stone(s).def, stone(D.attackFace(s, "-")).def);
});

test("Valkyrion phản phòng ngự hạ kẻ ra đòn, nó về bộ (Cổng dung hợp): không đếm thêm 1 lần đổi vị trí ở việc kế", () => {
  let s = { ...board([mon("v", D.VALK, { valk: { atk: 9, guard: 9 } })], [mon("k", "berfomet")], [{}, { fuseGate: {} }]), turn: 1, round: 1 };
  s = { ...s, valkSeen: D.attackFace(s, "-").valkSeen };
  s = settle(D.assignBlock(D.attackFace(s, "k"), "v", false));
  assert.ok(!s.players[1].field[0], s.log.at(-1));
  assert.deepEqual(s.players[0].field[0].valk, D.attackFace(s, "-").players[0].field[0].valk);
});

test("Đo giá máu của Đền thờ của quỷ chỉ là thử: Kiếm tiên của Kiếm sĩ tiên tộc không hồi máu ở việc kế tiếp", () => {
  let s = board([], [mon("k", "ke-giam-ho-linh-hon"), mon("b", "berfomet", { hp: 1 })], [{ hp: 1, hand: ["den-tho-cua-quy"], tolls: [false] }, {}]);
  s = D.attackFace({ ...s, turn: 1, round: 1 }, "k");
  assert.equal(s.step, "respond", s.live);
  const n = D.castSpell(s, 0, null, false, null);
  assert.match(n.log.at(-1), /Cần hơn .* máu/);
  assert.equal(n.players[1].field[1].hp, 1, n.log.at(-1));
});

test("Đánh cắp linh hồn Chiến binh nam châm Valkyrion: linh hồn tách ra ngay (Safe mode) thì quái gốc lấy lại linh hồn trong cùng việc đó", () => {
  let s = board([], [mon("v", D.VALK)]);
  s = { ...s, players: s.players.map((player, side) => (side === 0 ? { ...player, hand: ["danh-cap-linh-hon"], tolls: [false], orb: 3 } : player)) };
  s = settle(D.castSpell(s, 0, "v", false, "v"));
  assert.ok(s.players[0].field.filter(Boolean).length === 3, s.log.slice(-2).join(" / "));
  assert.ok(!s.players[1].field.find((unit) => unit?.uid === "v").reft, s.log.at(-1));
});

test("Giải phóng ma lực đủ 4 sao: Lời thề của Hiệp sĩ hộ vệ chạy ngay", () => {
  const s = { ...board([mon("h", "hiep-si-ho-ve")], [], [{ orb: 3, flask: 2, stars: 3, starGems: 3 }, {}]), gemCap: 0 };
  const n = D.answerGemCap(s, true);
  assert.equal(n.players[0].stars, 4, n.live);
  assert.equal(n.players[0].field[0].level, 2, n.log.at(-1));
});

test("Long thần hoàn ra đòn dạng Phượng hoàng: +4 công và xuyên chặn của Hiến tế chỉ cho đòn đó", () => {
  let s = board([mon("d", D.DRAGON, { blessAtk: 4, dragonPierce: true, forms: ["long-than-phuong-hoang"] })], [mon("b", "linh-chien-da-khong-lo")]);
  s = settle(D.attackMonster(s, "d", "b"));
  assert.match(s.log.join(), /lan toàn sân địch/);
  const unit = s.players[0].field[0];
  assert.ok(!unit.blessAtk && !unit.dragonPierce, JSON.stringify([unit.blessAtk, unit.dragonPierce]));
  // Đòn lan của Obelisk: phần công chỉ cho đòn kế (Ban phước) cũng hết theo đòn.
  s = settle(D.attackMonster(board([mon("o", D.OBELISK, { blessAtk: 2, godWave: true })], [mon("b", "linh-chien-da-khong-lo")]), "o", "b"));
  assert.ok(!s.players[0].field[0].godWave && !s.players[0].field[0].blessAtk, s.log.at(-1));
});

test("Tủ ma thuật tử thần đổi mũ trống sang sân địch: mũ không tự biến mất khi sân địch có thay đổi khác", () => {
  const hat = (uid, more) => ({ ...mon(uid, "rong-con"), cardId: "mu", atk: 0, def: 0, mdef: 0, hp: 1, maxHp: 1, dim: true, ...more });
  const foe = [hat("m", { abroad: 1 }), mon("e", "berfomet")];
  const own = [mon("c", "ac-quy-gilfer", { capped: true }), hat("h"), mon("g", "rong-con", { abroad: 0 })];
  let s = board(foe, own, [{}, { hats: true }]);
  s = { ...s, box: { pair: [{ uid: "m", side: 1, slot: 2 }, { uid: "g", side: 0, slot: 0 }], shut: null, seq: 1 } };
  s = D.attackFace(s, "e");
  assert.ok(s.players[0].field.some((unit) => unit?.uid === "m"), s.log.join(" / "));
  assert.ok(s.players[1].field.some((unit) => unit?.uid === "g"), "cặp vẫn đổi chỗ");
  // Hết quái trong mũ thì mũ ở nhà tan, mũ ở sân địch về nhà rồi mới tan.
  const n = D.endTurn(D.endTurn(settle(s)));
  assert.ok(!n.players[0].field.some((unit) => unit?.uid === "m"), "hết vòng thì về");
});

test("Thân rồng bầu trời Osiris nhận Bất khả xâm phạm (Linh hồn bất diệt): công và máu vẫn đúng theo số lá trên tay, không dư ra", () => {
  let s = board([mon("k", "berfomet")], [mon("o", D.OSIRIS)], [{}, { hand: ["linh-hon-bat-diet", "hoi-sinh-quai-thu", "hoan-doi"], tolls: [false, false, false] }]);
  const x = (duel) => 2 * (duel.players[1].hand.length + duel.players[1].reserve.length + 1);
  const osi = (duel) => duel.players[1].field.find((unit) => unit?.uid === "o");
  s = D.attackMonster(s, "k", "o");
  const more = osi(s).atk - x(s);
  assert.equal(s.hold?.priority, 1, s.live);
  s = D.castSpell(s, 0, "o", false, "o");
  assert.ok(osi(s).holy, s.live);
  s = settle(s);
  assert.equal(osi(s).atk - x(s), more, s.log.at(-1));
  assert.equal(osi(s).maxHp - x(s), more);
  assert.ok(!osi(s).holy);
});

test("Trái tim của thiên sứ, Linh hồn bất diệt lên quái đang bị Nguyền rủa: giải trừ rồi hồi đầy máu ngay", () => {
  for (const id of ["trai-tim-thien-su", "linh-hon-bat-diet"]) {
    const s = board([mon("a", "berfomet", { hp: 1, erode: { from: 1, left: 2, layers: [2] } })], [], [{ hand: [id], tolls: [false] }, {}]);
    const n = D.castSpell(s, 0, "a", false, "a");
    assert.ok(!n.players[0].field[0].erode, n.live);
    assert.equal(n.players[0].field[0].hp, n.players[0].field[0].maxHp, n.live);
  }
});

test("Huỷ mũ trống: Tủ ma thuật tử thần trả con kia về chỗ ngay", () => {
  const hat = { ...mon("h", "rong-con"), cardId: "mu", hp: 1, maxHp: 1, dim: true, abroad: 1 };
  let s = board([hat], [mon("g", "rong-con", { abroad: 0 })]);
  s = { ...s, box: { pair: [{ uid: "h", side: 1, slot: 2 }, { uid: "g", side: 0, slot: 0 }], shut: null, seq: 1 } };
  const n = D.uncapHat(s, 0, "h", "front");
  assert.ok(n.players[0].field.some((unit) => unit?.uid === "g"), n.log.at(-1));
});

test("Mũ ảo thuật đổi đòn sang Tê giáp phi thú: Giáp thép kích ngay khi úp mũ xong", () => {
  const steels = [];
  for (let n = 0; n < 24; n += 1) {
    let s = board([mon("a", "soi-con")], [mon("t", "te-giap-phi-thu"), mon("b", "rong-con")], [{}, { hand: ["mu-ma-phap"], tolls: [false], orb: 3 }]);
    s = D.castSpell(D.attackMonster(s, "a", "b"), 0, "b", false, "b");
    assert.ok(s.hatAsk, s.live);
    s = D.confirmHats(s, ["t"]);
    if (s.pending?.defender !== "t") continue;
    steels.push(s.players[1].field.find((unit) => unit?.uid === "t").def);
    assert.equal(s.players[1].orb, D.assignBlock(s, "-", false).players[1].orb, s.log.at(-1));
  }
  assert.ok(steels.length > 0, "có lần đòn đổi sang Tê giáp phi thú");
});

test("Rình rập nổ ngay (Vs Máy) hạ Robot mini: Long thần hoàn mất phần cộng của Robot trong cùng việc", () => {
  const plain = C.monsterCard("long-than-hoan");
  let s = board([mon("i", "tieu-quy-tinh-nghich", { atk: 9 })], [mon("d", "long-than-hoan", { atk: plain.atk + 2, hp: plain.hp + 2, maxHp: plain.hp + 2, dockBuff: 1, dragon: { last: 9, tier: 1 } }), mon("r", "robot-mini", { dock: "d", hp: 1 })]);
  s = { ...s, mode: "ai", turn: 1, round: 1, impDue: [{ uid: "i", at: -1 }] };
  const n = D.draw(s);
  assert.match(n.log.join(" / "), /Rình rập/);
  assert.ok(!n.players[1].field.some((unit) => unit?.uid === "r"), n.log.join(" / "));
  assert.equal(n.players[1].field.find((unit) => unit?.uid === "d").dockBuff, undefined);
});

test("Thu hồi quái thú: việc khác làm lúc bảng gọi lại còn mở vẫn nhường lượt khi chọn xong", () => {
  const s = { ...board([mon("a", "soi-con")], [mon("e", "soi-con")]), recall: { side: 0, caps: [] } };
  assert.equal(D.confirmRecall({ ...s, owedYield: true }, []).turn, 1, "có nợ thì trả");
});

test("Linh hồn của Long thần hoàn tan biến: lá biến hình trên tay mất ngay", () => {
  const soul = mon("w", D.DRAGON, { wraith: { of: "d" }, hollow: true, hp: 1, maxHp: 1, atk: 9, dragon: { last: 9, tier: 1 } });
  let s = board([soul], [mon("d", D.DRAGON, { reft: "w", hp: 1, dragon: { last: 9, tier: 1 } })], [{ hand: ["long-than-phuong-hoang"], tolls: [false] }, {}]);
  s = settle(D.attackMonster(s, "w", "d"));
  assert.ok(!s.players[0].field.some((unit) => unit?.uid === "w"), s.log.join(" / "));
  assert.deepEqual(s.players[0].hand, []);
});

test("Hoán đổi mục tiêu của Bạch hổ long thần hoàn: flow sang con mới ngay, con cũ hết bị tắt nội tại", () => {
  let s = board([mon("d", D.DRAGON, { forms: ["long-than-bach-ho"], dragon: { last: 9, tier: 1 } })], [mon("x", "berfomet"), mon("t", "te-giap-phi-thu")], [{}, { hand: ["hoan-doi"], tolls: [false], orb: 3 }]);
  s = D.attackMonster(s, "d", "x");
  const of = (duel, uid) => duel.players[1].field.find((unit) => unit?.uid === uid);
  assert.ok(of(s, "x").foil, "flow lên con bị nhắm");
  s = D.castSpell(s, 0, "x", false, "x");
  assert.ok(s.swap?.locked, s.live);
  s = D.confirmSwap(s, s.swap.locked, "f:t");
  assert.equal(s.pending?.defender, "t", s.live);
  assert.ok(!of(s, "x").foil && of(s, "t").foil, s.log.at(-1));
  assert.equal(of(s, "t").def, D.assignBlock(s, "-", false).players[1].field.find((unit) => unit?.uid === "t").def);
});

test("Hoán đổi đưa quái gốc về tay: linh hồn bị đánh cắp của nó tan ngay", () => {
  let s = board([mon("w", "rong-con", { wraith: { of: "x" }, hollow: true, hp: 1, maxHp: 1 }), mon("a", "soi-con")], [mon("x", "rong-con", { reft: "w" })], [{}, { reserve: [{ id: "berfomet", hp: 3, maxHp: 3 }] }]);
  s = D.attackMonster(s, "a", "x");
  s = D.confirmSwap({ ...s, swap: { first: "f:x", side: 1, locked: "f:x" } }, "f:x", "r:0");
  assert.equal(s.players[1].field[0]?.cardId, "berfomet", s.live);
  assert.ok(!s.players[0].field.some((unit) => unit?.uid === "w"), s.log.at(-1));
});

test("Quái trong mũ ở hàng sau rời sân: mũ trống thay chỗ vẫn là hàng sau", () => {
  // Phép xoá quái khỏi sân qua Giải thoát linh hồn (huỷ lá cùng tên): dựng đúng thế của lỗi, quái g cùng tên với lá trong mộ địch.
  const foe = [mon("c", "soi-con", { capped: true }), null, null, mon("g", "berfomet", { capped: true, row: "back" })];
  let s = board([mon("a", "soi-con")], foe, [{ hand: ["giai-thoat-linh-hon"], tolls: [false], orb: 3, spent: ["berfomet"] }, { hats: true, spent: ["berfomet"] }]);
  s = settle(D.castSpell(s, 0, null, false, null));
  const hat = s.players[1].field[3];
  assert.equal(hat?.cardId, "mu", s.log.join(" / "));
  assert.equal(hat.row, "back");
});

/* Bài mới thêm ở trên dòng này. */
console.log(failed ? `HỎNG ${failed} bài` : "ĐẠT hết");
await server.close();
process.exit(failed ? 1 : 0);
