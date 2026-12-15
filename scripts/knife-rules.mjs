// Luật Ngàn đao (chủ game 07/12): lá ngoài bộ, phép chậm 1 mana, gây đúng 6 sát thương chuẩn lên 1 quái địch, không chặn
// được (như Huỷ diệt). Chỉ dùng khi Nhà ảo thuật bóng tối của chủ lá còn sống trên sân (choáng, Giải giới, ẩn mình vẫn
// tính). Nhà ảo thuật rời sân thì mọi Ngàn đao trên tay bị xé ngay (bỏ vào mộ, hiệu ứng bỏ bài như Sangan).
// Chạy từ thư mục repo: node scripts/knife-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const K = "ngan-dao";
const MAGE = "nha-ao-thuat-bong-toi";
const ONE = "khong-lo-mot-mat";

const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, ...(slot >= 3 ? { row: "back" } : {}), dim: false, used: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, copy: false, ...extra };
};
const field = (list) => Array.from({ length: 6 }, (_, i) => list[i] ?? null);

function board({ myField = [], foeField = [], myHand = [K], foeHand = [], orb = 3 } = {}) {
  const s = D.createDuel({ monsters: [ONE, ONE, ONE], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  const players = s.players.map((p, i) =>
    i === 0
      ? { ...p, hand: myHand, tolls: myHand.map(() => false), reserve: [], order: undefined, spent: [], field: field(myField), orb, flask: 0, stars: 3, summons: 0 }
      : { ...p, hand: foeHand, tolls: foeHand.map(() => false), reserve: [], order: undefined, spent: [], field: field(foeField), orb: 3, flask: 0, stars: 3 },
  );
  return { ...s, players, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null };
}

function resolve(s) {
  let next = s;
  for (let i = 0; i < 6 && next.step === "respond"; i += 1) next = D.passResponse(next);
  return next;
}

const hpOf = (s, uid) => {
  for (const side of [0, 1]) {
    const m = s.players[side].field.find((x) => x?.uid === uid);
    if (m) return m.hp;
  }
  return null;
};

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

const big = () => mon("f1", ONE, 0, { hp: 9, maxHp: 9, def: 5, mdef: 5 });

test("Không có Nhà ảo thuật bóng tối: không dùng được, không mất mana", () => {
  const s = board({ myField: [mon("a1", ONE, 0)], foeField: [big()] });
  assert.equal(D.knifeReady(s, 0), false);
  const cast = D.castSpell(s, 0, "f1");
  assert.equal(cast.players[0].orb, 3);
  assert.equal(cast.step, "main");
});

test("Có Nhà ảo thuật (kể cả choáng, Giải giới, ẩn mình): dùng được", () => {
  for (const extra of [{}, { stun: 2 }, { disarm: 2 }, { lurk: { left: 2 } }]) {
    const s = board({ myField: [mon("m1", MAGE, 3, extra)], foeField: [big()] });
    assert.equal(D.knifeReady(s, 0), true, JSON.stringify(extra));
  }
});

test("Phép chậm 1 mana: chờ trong chuỗi, nổ gây đúng 6 sát thương chuẩn (bỏ qua thủ, thủ phép)", () => {
  const s = board({ myField: [mon("m1", MAGE, 3)], foeField: [big()] });
  const cast = D.castSpell(s, 0, "f1");
  assert.equal(cast.step, "respond");
  assert.equal(cast.players[0].orb, 2);
  assert.equal(hpOf(cast, "f1"), 9, "chưa nổ thì chưa trúng");
  const done = resolve(cast);
  assert.equal(hpOf(done, "f1"), 3);
  assert.ok(done.players[0].spent.includes(K), "dùng xong vào mộ");
  assert.ok(done.log.some((row) => /Ngàn lưỡi dao gây 6 sát thương chuẩn/.test(row.text ?? row)), "thông báo");
});

test("Đúng 6, không cộng sao: quái 4 máu chết", () => {
  const s = board({ myField: [mon("m1", MAGE, 3)], foeField: [mon("f1", ONE, 0, { hp: 4, maxHp: 4 })] });
  const done = resolve(D.castSpell(s, 0, "f1"));
  assert.equal(hpOf(done, "f1"), null);
});

test("Không chặn được: quái địch lao ra chặn bị từ chối", () => {
  const s = board({ myField: [mon("m1", MAGE, 3)], foeField: [mon("f2", ONE, 1, { hp: 9, maxHp: 9 }), mon("f1", ONE, 4, { hp: 9, maxHp: 9, row: "back" })] });
  const cast = D.castSpell(s, 0, "f1");
  const tried = D.assignBlock(cast, "f2");
  assert.equal(tried.hold?.blocker ?? null, null);
  const done = resolve(tried);
  assert.equal(hpOf(done, "f1"), 3);
  assert.equal(hpOf(done, "f2"), 9);
});

test("Nhà ảo thuật bị Huỷ diệt: mọi Ngàn đao trên tay bị xé ngay, vào mộ, có hiệu ứng bỏ bài", () => {
  const s0 = board({ myField: [mon("m1", MAGE, 3)], myHand: [K, "vong-xoay-bao-ho", K], foeField: [big()], foeHand: ["huy-diet"] });
  const s = { ...s0, turn: 1 };
  const done = resolve(D.castSpell(s, 0, "m1"));
  assert.equal(hpOf(done, "m1"), null, "Nhà ảo thuật chết");
  // Hắc pháp sư (main) có thể cho thêm lá ngẫu nhiên (cả Ngàn đao) lúc có Nhà ảo thuật; chỉ xét Ngàn đao.
  assert.equal(done.players[0].hand.includes(K), false);
  assert.ok(done.players[0].hand.includes("vong-xoay-bao-ho"));
  assert.ok(done.players[0].spent.filter((id) => id === K).length >= 2);
  // Lá Hắc pháp sư tạo ngẫu nhiên (Hắc thuật công kích) cũng bị xé cùng lúc: chỉ xét phần Ngàn đao.
  const knives = done.discard?.drops.filter((d) => d.card === K) ?? [];
  assert.ok(knives.length >= 2 && knives.every((d) => d.side === 0));
});

test("Nhà ảo thuật bị Tẩy não sang sân đối thủ: Ngàn đao bị xé", () => {
  const s0 = board({ myField: [mon("m1", MAGE, 3)], foeField: [big()], foeHand: ["tay-nao"] });
  const s = { ...s0, turn: 1, players: [s0.players[0], { ...s0.players[1], orb: 9 }] };
  const done = resolve(D.castSpell(s, 0, "m1"));
  assert.ok(done.players[1].field.some((m) => m?.uid === "m1"), "đã sang sân đối thủ");
  assert.equal(done.players[0].hand.includes(K), false);
});

test("Còn Nhà ảo thuật thì Ngàn đao trên tay giữ nguyên qua các thao tác khác", () => {
  const s = board({ myField: [mon("m1", MAGE, 3)], myHand: [K, K], foeField: [big()] });
  const done = resolve(D.castSpell(s, 0, "f1"));
  assert.ok(done.players[0].hand.includes(K), "còn Ngàn đao");
  assert.equal(done.players[0].spent.filter((id) => id === K).length, 1, "chỉ lá vừa dùng vào mộ");
});

test("Mũi tên phá phép không đổi hướng được Ngàn đao", () => {
  const s = board({ myField: [mon("m1", MAGE, 3)], foeField: [big(), mon("f3", ONE, 1)], foeHand: ["mui-ten-pha-phep"] });
  const cast = D.castSpell(s, 0, "f1");
  assert.deepEqual(D.arrowPicks(cast, 1), []);
});

await server.close();
if (failed) {
  console.log(`${failed} bài lỗi`);
  process.exit(1);
}
console.log("Ngàn đao: tất cả đạt");
