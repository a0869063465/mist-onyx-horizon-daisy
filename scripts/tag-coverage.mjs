// Kiểm bản chụp chữ chi tiết (card-tags-data.ts) so với catalog: lá nào chưa có, skill nào của bảng không khớp khoá.
// Chạy: node scripts/tag-coverage.mjs (chạy lại sau mỗi lần nhập lá mới). Chỉ đọc, không sửa gì.
import { createServer } from "vite";
const s = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "silent" });
const cat = await s.ssrLoadModule("/src/lib/catalog.ts");
const tags = await s.ssrLoadModule("/src/lib/card-tags-data.ts");
const own = await s.ssrLoadModule("/src/lib/card-tags.ts");
const book = await s.ssrLoadModule("/src/lib/skill-book.ts");
const missMon = [];
const lech = [];
for (const m of cat.MONSTERS) {
  if (!tags.TAGGED_MONSTERS[m.name] && !own.TAGGED_SKILLS[m.name]) {
    missMon.push(m.name);
    continue;
  }
  const rows = book.skillsOf(m.id, m.skill ?? "").map((r) => r.name).filter((n) => n !== "Lưu ý" && !own.taggedFor(m.name, n));
  if (rows.length) lech.push(`${m.name}: ${rows.join(", ")}`);
}
const missSpell = [...cat.SPELLS, ...(cat.SPELL_FORMS ?? [])].filter((c) => !tags.TAGGED_SPELLS[c.name]).map((c) => c.name);
console.log(`Quái chưa có chữ chi tiết (${missMon.length}): ${missMon.join(" | ")}`);
console.log(`Phép chưa có (${missSpell.length}): ${missSpell.join(" | ")}`);
console.log(`Skill của bảng không khớp khoá (${lech.length} lá):\n${lech.join("\n")}`);
await s.close();
