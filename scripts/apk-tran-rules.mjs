// Cửa /api/apk của APK Godot, chạy qua Vite SSR + kho PGLite: node scripts/apk-tran-rules.mjs  (GAMES=5)
// Mỗi nước đều đọc trận từ kho ra rồi ghi lại, như trên máy chủ thật.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";

delete process.env.DATABASE_URL; // không bao giờ chạy thử trên kho thật
for (const key of Object.keys(process.env)) if (key.endsWith("_URL") && /DATABASE|STORAGE|POSTGRES/.test(key)) delete process.env[key];

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const { apkRequest } = await server.ssrLoadModule("/src/lib/apk/http.server.ts");
const { getSql } = await server.ssrLoadModule("/src/lib/db.ts");

async function call(method, path, body) {
  const headers = { "accept-encoding": "gzip, deflate" };
  const res = await apkRequest(new Request(`http://x/api/apk/${path}`, { method, headers, body: typeof body === "string" ? body : body && JSON.stringify(body) }), path);
  assert.equal(res.headers.get("content-encoding"), "gzip");
  const zipped = Buffer.from(await res.arrayBuffer());
  return { status: res.status, body: JSON.parse(gunzipSync(zipped).toString()), size: zipped.length };
}

/** Giá trị JSON làm mất hoặc đổi nghĩa (kho lưu trận dạng JSON). */
function notJson(value, path = "duel") {
  if (typeof value === "number") return Number.isFinite(value) ? null : path;
  if (typeof value === "function" || value instanceof Map || value instanceof Set) return path;
  if (value && typeof value === "object") for (const [key, inner] of Object.entries(value)) { const bad = notJson(inner, `${path}.${key}`); if (bad) return bad; }
  return null;
}

assert.equal((await call("POST", "tran", { boBai: { monsters: ["khong-co"], spells: [] } })).status, 400);
assert.equal((await call("POST", "tran", "{hong")).status, 400);
assert.equal((await call("POST", "tran", "x".repeat(30_000))).status, 400);
assert.equal((await call("GET", "tran/khong-co")).status, 404);
assert.equal((await call("GET", "khac")).status, 404);

const GAMES = Number(process.env.GAMES ?? 5);
let done = 0, moves = 0, slowest = 0, largest = 0, stored = 0;
for (let game = 0; game < GAMES; game += 1) {
  let { status, body } = await call("POST", "tran", {});
  assert.equal(status, 200);
  const id = body.tran;
  const again = await call("GET", `tran/${id}`);
  assert.deepEqual(again.body.hienTai, body.hienTai, "đọc lại khác trận vừa mở");
  assert.deepEqual(again.body.nuocDi, body.nuocDi);
  for (let step = 0; step < 250; step += 1) {
    const view = body.hienTai;
    const foe = view.duel.players[1];
    assert.ok([...foe.hand, ...foe.reserve.map((c) => c.id), ...foe.spellDeck].every((c) => c === "?"), "lộ bài đối thủ");
    if (view.duel.winner !== null) { done += 1; break; }
    assert.ok(body.nuocDi.length > 0, `kẹt: trận ${game}, bước ${step}`);
    const busy = body.nuocDi.filter((m) => ["hit", "face", "summon", "draw", "ok", "keep"].includes(m.act[0]));
    const pool = busy.length && Math.random() < 0.8 ? busy : body.nuocDi;
    const at = performance.now();
    const res = await call("POST", `tran/${id}/nuoc`, { buoc: body.buoc, ma: pool[Math.floor(Math.random() * pool.length)].ma });
    slowest = Math.max(slowest, performance.now() - at);
    largest = Math.max(largest, res.size);
    assert.equal(res.status, 200, JSON.stringify(res.body).slice(0, 300));
    assert.equal(res.body.buoc, body.buoc + 1);
    if (step === 0) {
      assert.equal((await call("POST", `tran/${id}/nuoc`, { buoc: body.buoc, ma: 0 })).status, 409);
      assert.equal((await call("POST", `tran/${id}/nuoc`, { buoc: res.body.buoc, ma: 99999 })).status, 400);
      // Hai lệnh cùng bước đến một lúc: đúng một lệnh được ghi.
      const fresh = await call("POST", "tran", {});
      const twice = await Promise.all([1, 2].map(() => call("POST", `tran/${fresh.body.tran}/nuoc`, { buoc: fresh.body.buoc, ma: 0 })));
      assert.deepEqual(twice.map((r) => r.status).sort(), [200, 409]);
    }
    body = res.body;
    moves += 1;
  }
  const sql = await getSql();
  const [row] = await sql`select data from clash_apk_matches where id = ${id}`;
  stored = Math.max(stored, row.data.length);
  assert.equal(notJson(JSON.parse(gunzipSync(Buffer.from(row.data, "base64")).toString()).state), null);
}
console.log(`ĐẠT: ${GAMES} trận, ${done} trận xong, ${moves} nước; chậm nhất ${Math.round(slowest)} ms, trả về lớn nhất ${Math.round(largest / 1024)} KB, một trận trong kho ${Math.round(stored / 1024)} KB`);
await server.close();
process.exit(0);
