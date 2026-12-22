// Thỏ đen tinh nghịch, Nhảy qua lại (chủ game 21/12): né 60% đòn vật lý với mọi đối thủ (bỏ mức riêng cho quái từ 4 sao);
// không né được đòn đánh phép và sát thương hỗn hợp (một đòn có cả vật lý lẫn phép). Sát thương chuẩn vẫn né được.
// Chạy từ thư mục repo: node scripts/tho-den-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { bamOk } from "./bam-ok.mjs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = bamOk(await server.ssrLoadModule("/src/lib/duel.ts"));
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const THO = "tho-den-tinh-nghich";
const card = (id) => C.monsterCard(id);
const mon = (uid, cardId, extra = {}) => {
  const c = card(cardId);
  assert.ok(c, cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, bleed: 0, vulnerable: 0, curse: false, noBlock: Boolean(c.still), charge: 0, held: false, copy: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, dim: false, used: false, ...extra };
};
function board(mine, theirs) {
  const s = D.createDuel({ monsters: [THO, THO, THO], spells: ["phuc-kich", "phuc-kich"] }, "test");
  const row = (m) => [m, null, null, null, null, null];
  const base = { hand: [], tolls: [], reserve: [], monsterDeck: [], spellDeck: [], order: undefined, spent: [], orb: 3, flask: 0, stars: 7, draws: 1, mirror: 0, summons: 0, fresh: [], env: undefined, sea: false };
  const players = s.players.map((p, i) => ({ ...p, ...base, field: row(i === 0 ? mine : theirs) }));
  return { ...s, mode: "test", players, turn: 0, round: 0, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, gemCap: null, gemWarn: null, turns: 3, clock: 3 };
}
const said = (s) => s.log.join("\n");
const find = (s, uid) => s.players.flatMap((p) => p.field).find((m) => m?.uid === uid) ?? null;
const HP = 60;
const rabbit = (uid) => mon(uid, THO, { hp: HP, maxHp: HP });
/** Quái địch `cardId` đánh tay vào thỏ (đánh trực tiếp hoặc đánh người chơi rồi thỏ chặn). */
function blow(cardId, extra, viaFace = false) {
  let s = board(mon("a", cardId, { hp: HP, maxHp: HP, ...extra }), rabbit("t"));
  if (viaFace) {
    s = D.attackFace(s, "a");
    assert.equal(s.step, "respond", s.live);
    return D.resolveFace(s, "t");
  }
  s = D.attackMonster(s, "a", "t");
  for (let i = 0; i < 6 && s.step === "respond"; i += 1) s = D.passResponse(s);
  return s;
}
const N = 500;
/** Tỉ lệ thỏ không mất máu; `check` soi từng ván. */
function rate(run, uid, check) {
  let clean = 0;
  for (let i = 0; i < N; i += 1) {
    const s = run();
    const hp = find(s, uid)?.hp ?? 0;
    if (hp === HP) clean += 1;
    check?.(s, hp === HP);
  }
  return clean / N;
}
const near = (x, what) => assert.ok(x > 0.5 && x < 0.7, `${what}: né ${Math.round(x * 100)}%`);
const never = (x, what) => assert.equal(x, 0, `${what}: né ${Math.round(x * 100)}%`);

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.stack.split("\n").slice(0, 4).join("\n  ")); }
}

test("Chỉ số giữ nguyên, chữ lá đúng chữ chủ game", () => {
  const c = card(THO);
  assert.deepEqual([c.stars, c.gems, c.atk, c.def, c.mdef, c.hp], [1, 1, 4, 0, 0, 2]);
  assert.ok(c.skill.includes("Có khả năng né 60% đối với các đòn đánh vật lý.\nLưu ý:\nCác đòn đánh phép và sát thương hỗn hợp sẽ không né được."));
  assert.ok(!/75%|4 sao/.test(c.skill));
});

test("Đòn vật lý: né 60%, quái ít sao và quái từ 4 sao như nhau, đánh thẳng hay thỏ chặn cũng vậy", () => {
  assert.ok(card("may-chem").stars < 4);
  near(rate(() => blow("may-chem", { atk: 4 }), "t", (s, clean) => assert.equal(/né đòn/.test(said(s)), clean, said(s))), "Máy chém");
  const big = C.MONSTERS.filter((c) => c.stars >= 4 && c.atk > 0 && ["nguoi-khong-lo-da", "chien-binh-rong", "khung-long-vay-kiem", "kiem-si-diet-rong"].includes(c.id))[0];
  assert.ok(big, "cần 1 quái từ 4 sao đánh vật lý");
  near(rate(() => blow(big.id, { atk: 4 }), "t"), big.name);
  near(rate(() => blow("may-chem", { atk: 4 }, true), "t"), "thỏ chặn");
});

test("Không né đòn phép: Sừng lôi phá, keyword Đòn đánh phép, Kẻ săn mồi hệ phép", () => {
  for (const horn of ["plain", "plus", "splash"]) never(rate(() => blow("may-chem", { atk: 4, horn }), "t"), `Sừng ${horn}`);
  never(rate(() => blow("sua-hut-ma-phap", { atk: 4 }), "t"), "Sứa hút ma pháp");
  never(rate(() => blow("chien-binh-nam-cham-gramma", { atk: 4 }), "t"), "Gramma");
  never(rate(() => blow("ke-san-moi-tu-than", { atk: 4, preyKind: "spell" }), "t"), "Kẻ săn mồi hệ phép");
});

test("Không né đòn hỗn hợp: Kiếm (Hiệp sĩ át chủ bài), Hỗn thú (Chimera), cộng dồn dung nham", () => {
  never(rate(() => blow(D.ACE_KNIGHT, { atk: 4 }), "t"), "Hiệp sĩ át chủ bài");
  never(rate(() => blow(D.ACE_KNIGHT, { atk: 4 }, true), "t"), "chặn Hiệp sĩ át chủ bài");
  never(rate(() => blow(D.CHIMERA, { atk: 4, def: 4, mdef: 4 }), "t"), "Chimera");
  never(rate(() => blow("may-chem", { atk: 4, lava: 2 }), "t"), "dung nham");
  never(rate(() => blow("may-chem", { atk: 4, lava: 2 }, true), "t"), "chặn dung nham");
});

test("Sát thương chuẩn và vật lý kèm chuẩn vẫn né 60%; số báo khớp với đòn (một đòn gieo một lần)", () => {
  near(rate(() => blow("may-chem", { atk: 4, gaze: true }), "t", (s, clean) => assert.equal(/gây 0 sát thương chuẩn/.test(said(s)), clean, said(s))), "tia sáng");
  near(rate(() => blow("ke-san-moi-tu-than", { atk: 4, preyKind: "tru" }), "t"), "Kẻ săn mồi hệ chuẩn");
  near(rate(() => blow(D.DRAGOON, { atk: 6 }), "t"), "Cưỡi rồng");
  near(rate(() => blow("ky-si-cuoi-rong", { atk: 6 }), "t", (s, clean) => assert.equal(!/Mũi thương/.test(said(s)), clean, said(s))), "Mũi thương bị nguyền rủa");
});

test("Phần đánh trả phép (Giật điện) không né", () => {
  // Trả đòn riêng (`pickCounter`) không đi qua né của thỏ, giữ như cũ.
  never(rate(() => {
    let s = board(rabbit("t"), mon("d", D.GIAP, { hp: HP, maxHp: HP, atk: 4 }));
    s = D.attackMonster(s, "t", "d");
    for (let i = 0; i < 6 && s.step === "respond"; i += 1) s = D.passResponse(s);
    return s;
  }, "t"), "Giật điện");
});

test("Bị Giải giới thì không né; né thì chớp sáng, bị trúng thì không chớp", () => {
  never(rate(() => {
    let s = board(mon("a", "may-chem", { atk: 4 }), { ...rabbit("t"), disarm: 2 });
    s = D.attackMonster(s, "a", "t");
    for (let i = 0; i < 6 && s.step === "respond"; i += 1) s = D.passResponse(s);
    return s;
  }, "t"), "bị Giải giới");
  rate(() => blow("may-chem", { atk: 4, gaze: true }), "t", (s, clean) => assert.equal(Boolean(s.dodge?.uids?.includes("t")), clean, said(s)));
});

console.log(failed ? `${failed} FAIL` : "OK");
await server.close();
process.exit(failed ? 1 : 0);
