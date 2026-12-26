// Kho (Neon) tự đóng kết nối đang rảnh: máy chủ không được sập. Dùng kho giả trên máy này. node scripts/kho-ngat-rules.mjs
import { createRequire } from "node:module";
import { createServer as tcp } from "node:net";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

/** Kho giả: nhận mọi câu hỏi, trả về rỗng (giao thức Postgres tối thiểu). */
const socks = new Set();
const msg = (type, body = Buffer.alloc(0)) => {
  const head = Buffer.alloc(5);
  head.write(type);
  head.writeInt32BE(body.length + 4, 1);
  return Buffer.concat([head, body]);
};
const ready = msg("Z", Buffer.from("I"));
const kho = tcp((sock) => {
  socks.add(sock);
  sock.on("error", () => {});
  sock.on("close", () => socks.delete(sock));
  sock.once("data", () => {
    sock.write(Buffer.concat([msg("R", Buffer.alloc(4)), ready]));
    sock.on("data", (data) => data.includes("S\0\0\0\x04") && sock.write(Buffer.concat([msg("1"), msg("2"), msg("n"), msg("C", Buffer.from("SELECT 0\0")), ready])));
  });
});
await new Promise((done) => kho.listen(0, "127.0.0.1", done));
for (const key of Object.keys(process.env)) if (/DATABASE|STORAGE|POSTGRES/.test(key)) delete process.env[key]; // không bao giờ chạy trên kho thật
process.env.DATABASE_URL = `postgres://thu:thu@127.0.0.1:${kho.address().port}/thu`;

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "silent", optimizeDeps: { noDiscovery: true } });
const crashed = [];
process.on("uncaughtException", (error) => crashed.push(error.message));

const sql = await (await server.ssrLoadModule("/src/lib/db.ts")).getSql();
assert.deepEqual(await sql`select ${1}`, []);
assert.equal(socks.size, 1);
for (const sock of socks) sock.destroy();
await new Promise((done) => setTimeout(done, 300));
if (crashed.length) {
  console.log("FAIL mất kết nối rảnh làm sập máy chủ:", crashed[0]);
  process.exit(1);
}
assert.deepEqual(await sql`select ${2}`, []);
console.log("ok   kho đóng kết nối rảnh: máy chủ không sập, câu hỏi sau nối lại được");
await server.close();
process.exit(0);
