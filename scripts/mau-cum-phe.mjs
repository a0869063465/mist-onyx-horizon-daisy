// Chốt chặn màu (chủ game 26/12): cụm đối tượng có phe ("1 quái địch", "1 quái thú đồng minh khác") phải MỘT màu trọn cụm.
// Quét chữ trên lá, mức 1, 2, 3 theo đúng đường tô trong game. Thấy cụm bị cắt màu thì in ra và thoát mã 1.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "silent", optimizeDeps: { noDiscovery: true, include: [] } });
const load = (p) => server.ssrLoadModule(p);
const P = await load("/src/components/game/painted.tsx");
const S = await load("/src/components/game/sheet-ink.ts");
const R = await load("/src/components/game/role-ink.ts");
const T = await load("/src/lib/card-tags.ts");
const B = await load("/src/lib/pick-briefs.ts");
const C = await load("/src/lib/catalog.ts");

const auto = (line) => R.addRoleInk(S.addSheetInk(P.noticeParts(line, false, true)));
const items = [];
for (const [id, rows] of Object.entries(B.PICK_BRIEFS)) for (const row of rows) items.push([`mức 1 ${id}`, row, auto]);
for (const m of readFileSync("src/lib/icon-briefs.ts", "utf8").matchAll(/(["`])((?:\\.|(?!\1)[^\\\n])*?)\1/g)) {
  const row = m[2].replace(/\$\{[^}]*\}/g, "3");
  if (row.length >= 12 && /\s/.test(row) && /[À-ỹ]/u.test(row)) items.push(["mức 2 icon-briefs", `${row[0].toUpperCase()}${row.slice(1)}`, auto]);
}
const tagged = (where, skill) => {
  for (const line of [...skill.lines, ...(skill.notes ?? [])]) items.push([where, line, T.taggedParts]);
};
for (const [card, skills] of Object.entries(T.TAGGED_SKILLS)) for (const [name, skill] of Object.entries(skills)) tagged(`mức 3 ${card} / ${name}`, skill);
for (const spell of C.SPELLS) {
  const skill = T.taggedSpell(spell.name);
  if (skill) tagged(`mức 3 ${spell.name}`, skill);
}
for (const card of [...C.MONSTERS, ...C.SPELLS]) {
  for (const value of [card.skill, card.effect]) {
    if (typeof value === "string") for (const line of value.split("\n")) items.push([`chữ lá ${card.name}`, line, auto]);
  }
}

const PHRASE = new RegExp(`(?<![\\p{L}\\d])${P.SIDED_PHRASE.source.slice(1)}(?![\\p{L}])`, "gu");
const bad = new Set();
for (const [where, line, paint] of items) {
  const parts = paint(line);
  const inks = parts.flatMap((part) => Array.from({ length: part.text.length }, () => part.ink ?? "trơn"));
  const text = parts.map((part) => part.text).join("");
  for (const m of text.matchAll(PHRASE)) {
    const used = new Set();
    for (let i = m.index; i < m.index + m[0].length; i++) if (/[\p{L}\d]/u.test(text[i])) used.add(inks[i]);
    if (used.size > 1) bad.add(`${where}: "${m[0]}" bị cắt màu (${[...used].join(" + ")})`);
  }
}
await server.close();
// Cụm cắt màu đã có từ trước khi đặt chốt nằm trong sổ cũ: chỉ báo đỏ cụm MỚI. Sửa xong cụm cũ thì chạy lại với --ghi.
const OLD = "scripts/mau-cum-phe-cu.json";
if (process.argv.includes("--ghi")) writeFileSync(OLD, `${JSON.stringify([...bad].sort(), null, 2)}\n`);
const old = new Set(existsSync(OLD) ? JSON.parse(readFileSync(OLD, "utf8")) : []);
const fresh = [...bad].filter((line) => !old.has(line));
if (fresh.length) console.log(fresh.join("\n"));
console.log(`${items.length} dòng đã quét, ${fresh.length} cụm cắt màu mới, ${bad.size - fresh.length} cụm cũ còn lại`);
process.exit(fresh.length ? 1 : 0);
