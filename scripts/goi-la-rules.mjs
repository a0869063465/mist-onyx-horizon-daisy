// Gói lạ gửi thẳng vào cửa máy chủ của web: node scripts/goi-la-rules.mjs
// Thư viện đọc gói (seroval, TanStack Start dùng) trước 1.6.11 tin độ dài do người gửi ghi: một yêu cầu vài chục byte làm
// máy chủ cấp phát hàng trăm MB. Bài này chỉ dùng số nhỏ, đủ biết có tin hay không.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const start = createRequire(`${process.cwd()}/node_modules/@tanstack/start-server-core/package.json`);
const { fromJSON, toJSON } = await import(pathToFileURL(start.resolve("seroval")).href);

const wrap = (t) => ({ t, f: 127, m: [] });
assert.throws(() => fromJSON(wrap({ t: 9, i: 0, a: { length: 100_000 }, o: 0 })), "mảng khai khống độ dài phải bị từ chối");
console.log("ok   mảng khai khống độ dài bị từ chối");

const real = { data: { code: "ABCD", seat: "host", duel: "{}", list: [1, null, { x: "ơ" }], since: 3 }, context: {} };
assert.deepEqual(fromJSON(JSON.parse(JSON.stringify(toJSON(real)))), real);
console.log("ok   gói bình thường đọc đúng");
