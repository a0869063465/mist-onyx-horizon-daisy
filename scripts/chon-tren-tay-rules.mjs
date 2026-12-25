// Chủ game 24/12: Kính vạn hoa và Liên kết sức mạnh chọn được đồng minh trên sân lẫn trên tay ("hand:N").
// Chạy từ thư mục repo: node scripts/chon-tren-tay-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");

function board(spell) {
  let s = D.createDuel({ monsters: ["khong-lo-mot-mat", "may-chem", "rong-con", "khong-lo-mot-mat", "may-chem"], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] }, "test");
  s = { ...s, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, players: s.players.map((p, i) => (i ? p : { ...p, field: Array(6).fill(null), hand: [spell], reserve: [{ id: "khong-lo-mot-mat", hp: 3 }], gems: 4, orb: 4 })) };
  return s;
}
let bad = 0;
const test = (name, run) => {
  try { run(); console.log("PASS", name); } catch (error) { bad += 1; console.log("FAIL", name, "\n", error.message); }
};

test("Kính vạn hoa: chép quái đang trên tay, bản sao 1 máu, lá gốc còn nguyên", () => {
  const s = board(D.PRISM_CARD);
  assert.ok(D.prismPicks(s, 0).includes("hand:0"), D.prismPicks(s, 0).join());
  const after = D.castSpell(s, 0, "hand:0");
  const run = after.step === "respond" ? D.releaseFast(after) : after;
  const mine = run.players[0].reserve.filter((pile) => pile.id === "khong-lo-mot-mat");
  assert.equal(mine.length, 2, run.log.slice(-4).join(" | "));
  assert.ok(mine.some((pile) => pile.copied && pile.hp === 1));
});

test("Liên kết sức mạnh: chọn đồng minh trên tay, lấy lá cùng nhóm từ bộ bài", () => {
  const s = board(D.LINK_CARD);
  const me = s.players[0];
  const id = ["hiep-si-cua-vua", "hiep-si-cua-hau", "hiep-si-at-chu-bai", "gazelle", "berfomet", "chimera"].find((name) => {
    me.reserve = [{ id: name, hp: 1 }];
    return D.linkPicks(me, name).length > 0;
  }) ?? me.monsterDeck.map((pile) => pile.id).find((name) => D.linkPicks(me, name).length);
  if (!id) {
    me.monsterDeck.push({ id: "hiep-si-cua-hau", hp: 3 });
    me.reserve = [{ id: "hiep-si-cua-vua", hp: 3 }];
  } else me.reserve = [{ id, hp: 3 }];
  assert.ok(D.linkAllies(s, 0).includes("hand:0"), `${me.reserve[0].id}: ${D.linkAllies(s, 0).join()}`);
  let run = D.castSpell(s, 0, "hand:0");
  if (run.step === "respond") run = D.releaseFast(run);
  assert.equal(run.linkAsk?.uid, "hand:0", run.log.slice(-4).join(" | "));
});

await server.close();
console.log(bad ? `${bad} bài lỗi` : "Tất cả đạt");
process.exit(bad ? 1 : 0);
