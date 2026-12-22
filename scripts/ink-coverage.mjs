// Đo tỉ lệ chữ có màu của mức 1 (pick-briefs.ts) và mức 2 (icon-briefs.ts) sau khi tô tự động.
// Đường tô giống trong game: noticeParts -> addSheetInk -> addRoleInk (painted.tsx `Painted roles`).
// Chạy từ thư mục repo: node scripts/ink-coverage.mjs [--lines] [--sample N] [--grep chữ]
//   --lines   in từng dòng kèm tỉ lệ
//   --low     chỉ in dòng có dưới 40% chữ có màu
//   --sample N in N câu mẫu dạng [màu|chữ] để đọc bằng mắt
//   --say "câu 1" "câu 2"  tô thử các câu tự gõ (đặt cuối dòng lệnh)
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const P = await server.ssrLoadModule("/src/components/game/painted.tsx");
const S = await server.ssrLoadModule("/src/components/game/sheet-ink.ts");
const R = await server.ssrLoadModule("/src/components/game/role-ink.ts");
const B = await server.ssrLoadModule("/src/lib/pick-briefs.ts");

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const val = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);

const paint = (line) => R.addRoleInk(S.addSheetInk(P.noticeParts(line, false, true)));
const letters = (s) => (s.match(/[\p{L}\d]/gu) ?? []).length;
const stat = (line) => {
  const parts = paint(line);
  let all = 0;
  let inked = 0;
  for (const part of parts) {
    const n = letters(part.text);
    all += n;
    if (part.ink) inked += n;
  }
  return { parts, all, inked, ratio: all ? inked / all : 1 };
};
const show = (parts) => parts.map((part) => (part.ink ? `[${part.ink}|${part.text}]` : part.text)).join("");

// Mức 1: mọi dòng của PICK_BRIEFS.
const level1 = Object.entries(B.PICK_BRIEFS).flatMap(([id, rows]) => rows.map((row) => ({ id, row })));

// Mức 2: chữ trong icon-briefs.ts (mảng dòng trả về), thay ${...} bằng số 3.
const src = readFileSync("src/lib/icon-briefs.ts", "utf8");
const level2 = [];
for (const m of src.matchAll(/(["`])((?:\\.|(?!\1)[^\\\n])*?)\1/g)) {
  let text = m[2].replace(/\$\{[^}]*\}/g, "3");
  if (!/\s/.test(text) || !/[À-ỹ]/u.test(text) || text.length < 12) continue;
  if (/^(?:\/|@|[a-z-]+$)/.test(text)) continue;
  level2.push({ id: "icon", row: `${text.charAt(0).toUpperCase()}${text.slice(1)}` }); // `sentence()` của icon-briefs viết hoa chữ đầu dòng
}

function report(name, items) {
  let all = 0;
  let inked = 0;
  const low = [];
  for (const item of items) {
    const s = stat(item.row);
    all += s.all;
    inked += s.inked;
    item.s = s;
    if (s.ratio < 0.4) low.push(item);
  }
  console.log(`${name}: ${items.length} dòng, ${((inked / all) * 100).toFixed(1)}% chữ có màu, ${low.length} dòng dưới 40%`);
  return low;
}

const low1 = report("Mức 1 (pick-briefs)", level1);
const low2 = report("Mức 2 (icon-briefs)", level2);
const grep = val("--grep");
if (flag("--lines") || flag("--low")) {
  for (const [name, items, low] of [["MỨC 1", level1, low1], ["MỨC 2", level2, low2]]) {
    console.log(`\n== ${name}`);
    for (const item of flag("--low") ? low : items) {
      if (grep && !item.row.includes(grep)) continue;
      console.log(`${(item.s.ratio * 100).toFixed(0).padStart(3)}% ${item.id}: ${show(item.s.parts)}`);
    }
  }
}
const sample = Number(val("--sample") ?? 0);
if (sample) {
  const pool = [...level1, ...level2].filter((item) => !grep || item.row.includes(grep));
  const step = Math.max(1, Math.floor(pool.length / sample));
  console.log("\n== MẪU");
  for (let i = 0; i < pool.length && i / step < sample; i += step) console.log(`${(stat(pool[i].row).ratio * 100).toFixed(0).padStart(3)}% ${show(stat(pool[i].row).parts)}`);
}
const say = args.indexOf("--say");
if (say >= 0) for (const line of args.slice(say + 1)) console.log(show(paint(line)));
await server.close();
