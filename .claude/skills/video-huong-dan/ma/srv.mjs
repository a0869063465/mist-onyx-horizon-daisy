import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const W = "/tmp/claude-0/s/916570603297/scratchpad/vid/w2", R = "/home/user/mist-onyx-horizon-daisy/public";
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".jpg": "image/jpeg", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2" };
http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split("?")[0]);
  if (q.method === "POST") { const o = []; q.on("data", (d) => o.push(d)); q.on("end", () => { fs.writeFileSync(path.join(W, "out", path.basename(u)), Buffer.concat(o)); s.end("ok"); }); return; }
  const f = u.startsWith("/pub/") ? path.join(R, u.slice(5)) : path.join(W, u);
  fs.readFile(f, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("content-type", T[path.extname(f)] ?? "application/octet-stream"); s.end(d); });
}).listen(9920, "127.0.0.1");
