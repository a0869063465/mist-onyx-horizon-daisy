// Truy cùng diệt tận / Đòn cuối của Kiếm sĩ lửa thiêng (04/12): hỏi đánh thêm trước khi nhường lượt, mục tiêu là quái đối thủ. node scripts/echo-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const mon = (uid, cardId, slot) => { const c = C.monsterCard(cardId); return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, row: slot < 3 ? "front" : "back", dim: false, used: false, level: 1, copy: false }; };
const f = (l) => Array.from({ length: 6 }, (_, i) => l[i] ?? null);
let s0 = D.createDuel({ monsters: ["khong-lo-mot-mat"], spells: [] }, "test");
s0 = { ...s0, players: s0.players.map((p, i) => ({ ...p, hand: [], field: f(i === 0 ? [mon("k", "kiem-si-lua-thieng", 0)] : [mon("w", "phu-thuy-ti-hon", 0), mon("d", "rong-con", 4)]), orb: 3 })), turn: 0, round: 0, opening: false, skipped: [false, false], step: "main", pending: null, hold: null };
const pass = (s) => { for (let i = 0; i < 8 && s.step === "respond"; i++) s = D.passResponse(s); return s; };
let failed = 0;
const t = (name, fn) => { try { fn(); console.log("ok  ", name); } catch (e) { failed++; console.log("FAIL", name, e.message); } };
const a = pass(D.useSkill(s0, "k", "d", 0));
t("Vệt Lửa hạ quái: lượt chưa nhường, đang hỏi Truy cùng diệt tận", () => { assert.equal(a.turn, 0); assert.equal(a.echo, "k"); });
const b = pass(D.swordFollow(a, "w"));
t("Truy cùng diệt tận đánh quái đối thủ, rồi hỏi Đòn cuối, lượt vẫn giữ", () => { assert.equal(b.players[1].field[0].hp, 1); assert.equal(b.last, "k"); assert.equal(b.turn, 0); });
t("Bỏ Đòn cuối thì nhường lượt", () => { const c = pass(D.swordLast(b, null)); assert.equal(c.turn, 1); assert.equal(c.last, null); });
t("Đòn cuối xong thì nhường lượt", () => { const c = pass(D.swordLast(b, "w")); assert.equal(c.turn, 1); assert.equal(c.players[1].field[0], null); });
t("Bỏ Truy cùng diệt tận thì nhường lượt", () => { const c = pass(D.swordFollow(a, null)); assert.equal(c.turn, 1); assert.equal(c.echo, null); });
t("Máy (phe 1) không bị hỏi, lượt nhường bình thường", () => {
  const flip = { ...s0, mode: "ai", turn: 1, live: 1, round: 1, players: [s0.players[1], s0.players[0]] };
  const c = pass(D.useSkill(flip, "k", "d", 0)); assert.equal(c.echo, null); assert.equal(c.turn, 0);
});
t("Có Lính chiến đá khổng lồ: Truy cùng diệt tận và Đòn cuối chỉ nhắm được nó", () => {
  const g = { ...a, players: a.players.map((p, i) => (i === 1 ? { ...p, field: f([mon("w", "phu-thuy-ti-hon", 0), mon("s", "linh-chien-da-khong-lo", 1)]) } : p)) };
  const no = D.swordFollow(g, "w"); assert.equal(no.echo, "k"); assert.equal(no.players[1].field[0].hp, g.players[1].field[0].hp);
  const yes = pass(D.swordFollow(g, "s")); assert.equal(yes.echo, null); assert.equal(yes.last, "k");
  const g2 = { ...yes, players: yes.players.map((p, i) => (i === 1 ? { ...p, field: f([mon("w", "phu-thuy-ti-hon", 0), mon("s", "linh-chien-da-khong-lo", 1)]) } : p)) };
  assert.equal(D.swordLast(g2, "w").last, "k");
});
await server.close();
console.log(failed ? `${failed} lỗi` : "OK");
process.exit(failed ? 1 : 0);
