// Chạy gói máy chủ ĐÃ BUILD (`npm run build`) trên máy: node scripts/apk/serve-build.mjs  (PORT=8787). Kho là PGLite.
import { copyFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

for (const key of Object.keys(process.env)) if (/DATABASE|STORAGE|POSTGRES/.test(key)) delete process.env[key]; // không bao giờ chạm kho thật
// Gói build không kèm file của PGLite (máy chủ thật dùng Neon): chép vào cạnh mã để chạy thử.
const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const from = at("../../node_modules/@electric-sql/pglite/dist/");
for (const file of readdirSync(from)) if (/\.(data|wasm)$/.test(file)) copyFileSync(from + file, at(`../../.vercel/output/functions/__server.func/_libs/${file}`));
const { default: app } = await import(new URL("../../.vercel/output/functions/__server.func/index.mjs", import.meta.url));

createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const answer = await app.fetch(
    new Request(`http://localhost${req.url}`, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }),
    { waitUntil() {} },
  );
  const headers = Object.fromEntries(answer.headers);
  const body = Buffer.from(await answer.arrayBuffer());
  res.writeHead(answer.status, { ...headers, "content-length": body.length });
  res.end(body);
}).listen(Number(process.env.PORT ?? 8787), "127.0.0.1", () => console.log("ready"));
