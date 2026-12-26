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

/* Bài mới thêm ở trên dòng này. */
console.log(failed ? `HỎNG ${failed} bài` : "ĐẠT hết");
await server.close();
process.exit(failed ? 1 : 0);
