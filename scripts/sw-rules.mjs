// Chạy public/sw.js trong một "máy" giả. node scripts/sw-rules.mjs
import assert from "node:assert";
import { readFileSync } from "node:fs";
import vm from "node:vm";

function worker(fetcher) {
  const stores = new Map();
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const map = stores.get(name);
    const key = (request) => (typeof request === "string" ? request : new URL(request.url).pathname);
    return {
      match: async (request) => map.get(key(request)),
      put: async (request, response) => void map.set(key(request), response),
      keys: async () => [...map.keys()].map((path) => ({ url: `https://game.test${path}` })),
      delete: async (request) => map.delete(key(request)),
    };
  };
  const on = {};
  const context = vm.createContext({
    self: { addEventListener: (type, fn) => (on[type] = fn), skipWaiting() {}, clients: { claim() {} }, location: { origin: "https://game.test" } },
    caches: { open },
    fetch: fetcher,
    Response,
    URL,
    setTimeout,
  });
  vm.runInContext(readFileSync(new URL("../public/sw.js", import.meta.url), "utf8"), context);
  return { context, on, open };
}

// Đồng bộ file: chỉ hỏi lại máy chủ, không tải đè bản trình duyệt đã có.
{
  const modes = {};
  const sw = worker(async (path, init) => {
    modes[path] = init?.cache;
    return path === "/offline-files.json" ? new Response(JSON.stringify({ version: "1", files: { "/a.png": "x" } })) : new Response("ok");
  });
  await sw.context.sync();
  assert.equal(modes["/a.png"], "no-cache");
}
// Mạng chậm hơn hạn chờ và chưa lưu trang nào: vẫn trả trang từ mạng, không báo lỗi.
{
  const sw = worker(() => new Promise((resolve) => setTimeout(() => resolve(new Response("trang")), 4300)));
  const res = await sw.context.page({ url: "https://game.test/play" });
  assert.equal(res.type === "error", false);
  assert.equal(await res.text(), "trang");
}
console.log("sw-rules: đạt");
