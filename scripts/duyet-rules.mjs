/**
 * Khu Duyệt (chủ game 27/12): mỗi mục trong review-cases.ts dựng được thế cờ, đối thủ đi đúng kịch bản, chữ đủ;
 * danh sách chỉ giữ 5 mục đạt mới nhất, mục chưa đạt và chưa thử không bao giờ bị đẩy ra.
 * Chạy: node scripts/duyet-rules.mjs
 */
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "silent", configFile: false, resolve: { alias: { "@": `${process.cwd()}/src` } } });
const { buildReview, reviewFoe } = await server.ssrLoadModule("/src/lib/review.ts");
const { REVIEW_CASES } = await server.ssrLoadModule("/src/lib/review-cases.ts");
const { markOf, PASSED_KEPT, reviewText, shownCases } = await server.ssrLoadModule("/src/lib/review-store.ts");

let bad = 0;
const check = (name, ok) => {
  if (!ok) bad += 1;
  console.log(`${ok ? "ĐẠT " : "HỎNG"} ${name}`);
};

check("mã các mục không trùng", new Set(REVIEW_CASES.map((row) => row.id)).size === REVIEW_CASES.length);
for (const row of REVIEW_CASES) {
  check(`${row.id}: đủ chữ`, row.taps.length > 0 && [row.title, row.said, row.changed, row.pass, row.fail, ...row.taps].every((text) => text.trim()));
  const start = buildReview(row);
  check(`${row.id}: đúng bên đi trước, chưa kết thúc`, start.turn === row.turn && start.step === "main" && start.winner === null);
  const first = row.foeMoves?.[0];
  // Đối thủ đi trước thì nước đầu của kịch bản phải đi được ngay từ thế cờ.
  if (row.turn === 1 && first) check(`${row.id}: đối thủ đi được nước đầu`, reviewFoe(start, first).used);
}

const rows = Array.from({ length: 12 }, (_, i) => ({ ...REVIEW_CASES[0], id: `m${i}`, title: `Mục ${i}` }));
const marks = {};
for (let i = 0; i < 8; i += 1) marks[`m${i}`] = { st: "pass", at: 100 + i, rev: 1 };
marks.m8 = { st: "fail", at: 1, rev: 1, note: "vẫn lao" };
const ids = shownCases(marks, rows).map((row) => row.id);
check("giữ đúng 5 mục đạt mới nhất", PASSED_KEPT === 5 && ids.filter((id) => marks[id]?.st === "pass").join() === "m7,m6,m5,m4,m3");
check("mục chưa đạt và chưa thử còn đủ, đứng trước", ids.slice(0, 4).join() === "m8,m9,m10,m11");
const again = { ...rows[0], rev: 2 };
check("sửa lại (tăng rev) thì mục thành chưa thử", markOf(again, marks) === null && shownCases(marks, [again, ...rows.slice(1)])[0].id === "m0");
check("chữ chép có ghi chú và trạng thái", /CHƯA ĐẠT: Mục 8 \(m8/.test(reviewText(marks, rows)) && reviewText(marks, rows).includes("Ghi chú: vẫn lao"));

await server.close();
console.log(bad ? `${bad} chỗ hỏng` : "Đạt hết");
process.exit(bad ? 1 : 0);
