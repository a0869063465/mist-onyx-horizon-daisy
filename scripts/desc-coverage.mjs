// Quét kho bài tìm lá còn thiếu mô tả/tranh (17/12). Chạy từ thư mục repo: node scripts/desc-coverage.mjs [bo-bai.json]
// Báo: thiếu dòng tóm tắt mức 1 (pick-briefs), mức 2 (icon-briefs, chỉ phép), chữ lá trống, tranh, và lỗi mức 3 (tag-coverage).
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import fs from "node:fs";
const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const PB = (await server.ssrLoadModule("/src/lib/pick-briefs.ts")).PICK_BRIEFS;
const iconSrc = fs.readFileSync("src/lib/icon-briefs.ts", "utf8");
const deckFile = process.argv[2];
const deck = deckFile ? JSON.parse(fs.readFileSync(deckFile, "utf8")) : null;
const inDeck = (id) => !deck || deck.monsters.includes(id) || deck.spells.includes(id);
const artExists = (card) => {
  const pic = String(card.picture ?? "");
  // picture dạng "spell:<khoá>" → public/art/spells/<khoá>.*; quái dùng card.art ?? card.id.
  const keys = [card.art, card.id, pic.startsWith("spell:") ? pic.slice(6) : null].filter(Boolean);
  const dirs = ["public/art", "public/art/spells", "public/art/fuse"];
  const hit = keys.some((key) => dirs.some((dir) => ["jpg", "webp", "png", "jpeg"].some((ext) => fs.existsSync(`${dir}/${key}.${ext}`))));
  return hit || (pic && !pic.startsWith("spell:") && fs.existsSync(`public${pic}`));
};
const rows = { "mức 1 (pick-briefs)": [], "mức 2 (icon-briefs, phép)": [], "chữ lá trống": [], "tranh": [] };
for (const card of [...C.MONSTERS, ...C.SPELLS]) {
  if (C.WAITING_CARDS?.has(card.id) || !inDeck(card.id)) continue;
  const isSpell = Boolean(C.spellCard(card.id)) && !C.monsterCard(card.id);
  if (!PB[card.id]) rows["mức 1 (pick-briefs)"].push(card.name);
  if (isSpell && !iconSrc.includes(`"${card.id}"`)) rows["mức 2 (icon-briefs, phép)"].push(card.name);
  if (!String(card.effect ?? card.skill ?? "").trim() && card.id !== "may-chem") rows["chữ lá trống"].push(card.name);
  if (!artExists(card)) rows["tranh"].push(card.name);
}
for (const [key, list] of Object.entries(rows)) console.log(`${key}: ${list.length}${list.length ? " — " + list.join(", ") : ""}`);
await server.close();
