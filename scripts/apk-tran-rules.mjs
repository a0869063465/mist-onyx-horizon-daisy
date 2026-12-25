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
const { apkRequest, LIMITS, PER_CALLER, MAX_MATCHES } = await server.ssrLoadModule("/src/lib/apk/http.server.ts");
const { getSql } = await server.ssrLoadModule("/src/lib/db.ts");

async function call(method, path, body, ip = "10.0.0.1") {
  const headers = { "accept-encoding": "gzip, deflate", "x-real-ip": ip };
  const res = await apkRequest(new Request(`http://x/api/apk/${path}`, { method, headers, body: typeof body === "string" ? body : body && JSON.stringify(body) }), path);
  assert.equal(res.headers.get("content-encoding"), "gzip");
  const zipped = Buffer.from(await res.arrayBuffer());
  return { status: res.status, body: JSON.parse(gunzipSync(zipped).toString()), size: zipped.length };
}

const sql = await getSql();
const clearHits = () => sql`delete from clash_apk_hits`;
const clearAll = async () => { await clearHits(); await sql`delete from clash_apk_matches`; };
const age = (ms, id) => (id ? sql`update clash_apk_matches set updated_at = updated_at - ${ms} where id = ${id}` : sql`update clash_apk_matches set updated_at = updated_at - ${ms}`);
const alive = async (id) => (await sql`select 1 from clash_apk_matches where id = ${id}`).length === 1;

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

// Chặn gọi dồn: mở trận quá mức trong một khung giờ thì 429, người khác không bị ảnh hưởng.
{
  await clearAll();
  const codes = [];
  for (let i = 0; i < LIMITS.open.max + 1; i += 1) {
    codes.push((await call("POST", "tran", {}, "1.1.1.1")).status);
    await sql`update clash_apk_matches set done = true`; // trận xong không tính vào mức giữ, chỉ còn mức gọi
  }
  assert.deepEqual(codes, [...Array(LIMITS.open.max).fill(200), 429]);
  assert.equal((await call("POST", "tran", {}, "2.2.2.2")).status, 200);
  await clearHits();
  let last = 0;
  for (let i = 0; i < LIMITS.play.max + 1; i += 1) last = (await call("GET", "tran/khong-co", undefined, "1.1.1.1")).status;
  assert.equal(last, 429);
  assert.equal((await call("GET", "tran/khong-co", undefined, "2.2.2.2")).status, 404);
}
// IPv6 cùng /64 tính là một người gọi.
{
  await clearAll();
  for (let i = 0; i < PER_CALLER; i += 1) assert.equal((await call("POST", "tran", {}, `2001:db8:1:2::${i + 1}`)).status, 200);
  assert.equal((await call("POST", "tran", {}, "2001:db8:1:2:ffff::9")).body.loi, "nhieu-tran");
  assert.equal((await call("POST", "tran", {}, "2001:db8:1:3::1")).status, 200);
}
// Một người giữ tối đa PER_CALLER trận; chỉ trận của chính mình đã xong hoặc bỏ lâu mới bị thay.
{
  await clearAll();
  const other = (await call("POST", "tran", {}, "9.9.9.9")).body.tran;
  await age(60 * 60 * 1000);
  const mine = [];
  for (let i = 0; i < PER_CALLER; i += 1) mine.push((await call("POST", "tran", {}, "3.3.3.3")).body.tran);
  assert.equal((await call("POST", "tran", {}, "3.3.3.3")).status, 429);
  await sql`update clash_apk_matches set done = true where id = ${mine[2]}`;
  assert.equal((await call("POST", "tran", {}, "3.3.3.3")).status, 200);
  assert.equal(await alive(mine[2]), false);
  await age(11 * 60 * 1000, mine[0]);
  assert.equal((await call("POST", "tran", {}, "3.3.3.3")).status, 200);
  assert.equal(await alive(mine[0]), false);
  assert.ok((await alive(mine[1])) && (await alive(other)), "xoá nhầm trận");
}
// Kho đầy: trận mới bị từ chối (503), không đẩy trận đang chơi; có trận bỏ lâu thì nhường chỗ.
{
  await clearAll();
  const playing = (await call("POST", "tran", {}, "4.4.4.4")).body.tran;
  await sql`insert into clash_apk_matches (id, caller, buoc, data, updated_at)
    select 'gia-' || g, 'gia-' || g, 5, '', ${Date.now() - 30 * 60 * 1000} from generate_series(1, ${MAX_MATCHES - 1}) g`;
  assert.equal((await call("POST", "tran", {}, "5.5.5.5")).status, 503);
  assert.ok(await alive(playing));
  await age(3 * 60 * 60 * 1000, "gia-1");
  assert.equal((await call("POST", "tran", {}, "5.5.5.5")).status, 200);
  assert.ok((await alive(playing)) && !(await alive("gia-1")));
  await clearAll();
}

const GAMES = Number(process.env.GAMES ?? 5);
let done = 0, moves = 0, asked = 0, slowest = 0, largest = 0, stored = 0;
for (let game = 0; game < GAMES; game += 1) {
  await clearAll();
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
    assert.equal(body.nuocDi.at(-1)?.act[0], "concede", "thiếu Đầu hàng");
    body.nuocDi.pop(); // chơi hết trận, không đầu hàng
    assert.ok(body.nuocDi.length > 0, `kẹt: trận ${game}, bước ${step}`);
    const busy = body.nuocDi.filter((m) => ["hit", "face", "summon", "draw", "ok", "keep"].includes(m.act[0]));
    const pool = busy.length && Math.random() < 0.8 ? busy : body.nuocDi;
    await clearHits(); // người thật bấm chậm hơn bài thử
    const at = performance.now();
    const res = await call("POST", `tran/${id}/nuoc`, { buoc: body.buoc, ma: pool[Math.floor(Math.random() * pool.length)].ma });
    slowest = Math.max(slowest, performance.now() - at);
    largest = Math.max(largest, res.size);
    assert.equal(res.status, 200, JSON.stringify(res.body).slice(0, 300));
    if (res.body.buoc === body.buoc) {
      // "Dùng lá phép i" còn thiếu mục tiêu: máy chủ hỏi tiếp, bước chưa tăng. Bài hỏi đáp ở `apk-hoi-rules.mjs`; ở đây huỷ.
      assert.ok(res.body.hoi?.cuaMinh, "bước không tăng mà không có bảng");
      const back = await call("POST", `tran/${id}/tra-loi`, { buoc: body.buoc, hoi: res.body.hoi.id, huy: true });
      assert.equal(back.status, 200);
      asked += 1;
      body = back.body;
      continue;
    }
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
  const [row] = await sql`select data from clash_apk_matches where id = ${id}`;
  stored = Math.max(stored, row.data.length);
  assert.equal(notJson(JSON.parse(gunzipSync(Buffer.from(row.data, "base64")).toString()).state), null);
}
console.log(`ĐẠT: ${GAMES} trận, ${done} trận xong, ${moves} nước, ${asked} lần phép hỏi tiếp; chậm nhất ${Math.round(slowest)} ms, trả về lớn nhất ${Math.round(largest / 1024)} KB, một trận trong kho ${Math.round(stored / 1024)} KB`);
await server.close();
process.exit(0);
