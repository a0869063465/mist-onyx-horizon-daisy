// Nhóm liên kết (chủ game 17/12): quái dung hợp chung nhóm với nguyên liệu; Kiếm sĩ diệt rồng không chung nhóm Hắc pháp sư.
// Chạy từ thư mục repo: node scripts/related-link-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const R = await server.ssrLoadModule("/src/lib/related.ts");
const g = (id) => R.relatedCards(id);
const has = (id, ...others) => others.forEach((o) => assert.ok(g(id).includes(o), `${id} thiếu ${o}: ${g(id)}`));
const not = (id, o) => assert.ok(!g(id).includes(o), `${id} không được có ${o}`);
const A = "chien-binh-nam-cham-alpha", B = "chien-binh-nam-cham-beta", G = "chien-binh-nam-cham-gramma", V = "chien-binh-nam-cham-valkyrion";
for (const id of [A, B, G, V]) has(id, A, B, G, V);
has("sieu-ma-dao-kiem-si", "nha-ao-thuat-bong-toi", "kiem-si-diet-rong", "nu-phu-thuy-bong-dem");
has("kiem-si-diet-rong", "nha-ao-thuat-bong-toi", "sieu-ma-dao-kiem-si");
not("kiem-si-diet-rong", "nu-phu-thuy-bong-dem");
has("nu-phu-thuy-bong-dem", "nha-ao-thuat-bong-toi", "sieu-ma-dao-kiem-si");
not("nu-phu-thuy-bong-dem", "kiem-si-diet-rong");
has("nha-ao-thuat-bong-toi", "kiem-si-diet-rong", "nu-phu-thuy-bong-dem", "sieu-ma-dao-kiem-si", "ngan-dao");
has("chimera", "vua-huyen-thu-gazelle", "berfomet");
has("vua-huyen-thu-gazelle", "chimera", "berfomet");
has("hiep-si-huyen-bi", "hiep-si-cua-vua", "hiep-si-cua-hau", "hiep-si-ho-ve");
has("phu-thuy-ti-hon", "phu-thuy-tap-su", "phu-thuy-bac-thay");
has("phu-thuy-bac-thay", "phu-thuy-ti-hon", "phu-thuy-tap-su");
console.log("related-link-rules: đạt");
await server.close();
