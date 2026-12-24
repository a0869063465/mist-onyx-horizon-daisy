// Nạp bản chép ván (JSON chủ game dán) vào máy luật: in thế cờ, nhật ký hiệu ứng/thông báo lúc ghi chú, và lý do luật từ chối.
// Chạy từ thư mục repo: node scripts/nap-van.mjs <file.json> [số thứ tự ghi chú lỗi, từ 0]
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";

const [file, pick] = process.argv.slice(2);
if (!file) {
  console.error("Thiếu file: node scripts/nap-van.mjs <file.json> [ghi chú]");
  process.exit(1);
}
const report = JSON.parse(readFileSync(file, "utf8"));
const notes = report.ghiChuLoi ?? [];

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const G = await server.ssrLoadModule("/src/lib/glow.ts");
const name = (id) => C.monsterCard(id)?.name ?? C.spellCard(id)?.name ?? id;

for (const [at, note] of notes.entries()) {
  if (pick !== undefined && Number(pick) !== at) continue;
  console.log(`\n===== Ghi chú ${at} [${note.where}] lượt ${note.turn}, bước ${note.step}\n${note.text}`);
  for (const row of note.journal ?? []) console.log(`  ${String(row.t).padStart(7)}s ${row.kind}: ${row.what}`);
  const state = note.state;
  if (!state) {
    console.log("  (bản ghi cũ, không kèm trạng thái trận)");
    continue;
  }
  state.events ??= [];
  state.log ??= [];
  for (const [side, player] of state.players.entries()) {
    console.log(`  Bên ${side}: máu ${player.hp}, mana ${player.orb}+${player.flask}, sao ${player.stars}`);
    console.log(`    phép: ${player.hand.map(name).join(", ")}`);
    console.log(`    quái trên tay: ${player.reserve.map((held) => name(held.id)).join(", ")}`);
    player.field.forEach((mon, slot) => {
      if (mon) console.log(`    ô ${slot} ${mon.uid} ${name(mon.cardId)} ${mon.atk}/${mon.def}/${mon.mdef} máu ${mon.hp}${mon.dim ? " (xám)" : ""}`);
    });
  }
  if (state.pending) console.log("  đang chờ:", JSON.stringify(state.pending), "quyền:", state.hold?.priority);
  const side = state.step === "respond" ? (state.hold?.priority ?? 0) : state.turn;
  for (const mon of state.players[side].field) {
    if (!mon) continue;
    if (state.step === "respond") {
      const tried = D.assignBlock(state, mon.uid, false);
      console.log(`  chặn ${mon.uid}: ${G.blockGlow(state, side, mon.uid) ? "được" : `KHÔNG, luật báo "${tried.live}"`}`);
    } else {
      console.log(`  ${mon.uid} làm được: ${[...G.unitLive(state, side, mon.uid)].join(", ") || "không gì"}`);
    }
  }
}
await server.close();
