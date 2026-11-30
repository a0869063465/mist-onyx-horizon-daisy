// Tài khoản (chủ game 30/11): chạy account-core.ts thật trên PGLite (migrations/*.sql) qua Vite SSR.
// Chạy từ thư mục repo: node scripts/account-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
delete process.env.DATABASE_URL;
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const { getSql } = await server.ssrLoadModule("/src/lib/db.ts");
const A = await server.ssrLoadModule("/src/lib/account-core.ts");
const sql = await getSql();

let pass = 0;
let failCount = 0;
async function test(name, fn) {
  try {
    await fn();
    pass += 1;
    console.log(`ok   ${name}`);
  } catch (err) {
    failCount += 1;
    console.log(`FAIL ${name}\n     ${err.message}`);
  }
}

const base = { username: "Daisuke_01", password: "matkhau1", confirm: "matkhau1", email: "Dai@Mail.com", playerId: "ABCDEFGH" };

await test("đăng ký đúng: gắn ID máy, mật khẩu chỉ lưu bản băm", async () => {
  const res = await A.registerCore(sql, base);
  assert.equal(res.ok, true, res.error);
  assert.equal(res.account.playerId, "ABCDEFGH");
  assert.equal(res.account.token.length, 64);
  const rows = await sql`select pass_hash, email_key from clash_accounts where name_key = 'daisuke_01'`;
  assert.ok(rows[0].pass_hash.startsWith("s1$") && !rows[0].pass_hash.includes("matkhau1"));
  assert.equal(rows[0].email_key, "dai@mail.com");
});

await test("quy tắc: tên/mật khẩu dưới 6 ký tự, tên có dấu, xác nhận sai, email sai", async () => {
  const cases = [
    [{ username: "abc" }, "username"],
    [{ username: "Đại_sư_1" }, "username"],
    [{ password: "12345", confirm: "12345" }, "password"],
    [{ confirm: "khac123" }, "confirm"],
    [{ email: "khong-phai-email" }, "email"],
    [{ email: "" }, "email"],
  ];
  for (const [patch, field] of cases) {
    const res = await A.registerCore(sql, { ...base, username: "nguoimoi1", email: "moi@mail.com", ...patch });
    assert.equal(res.ok, false, JSON.stringify(patch));
    assert.equal(res.field, field, JSON.stringify(patch));
  }
});

await test("trùng tên đăng nhập (khác hoa thường) và trùng email thì báo", async () => {
  const name = await A.registerCore(sql, { ...base, username: "DAISUKE_01", email: "khac@mail.com", playerId: "ZZZZZZZZ" });
  assert.equal(name.ok, false);
  assert.equal(name.error, "Tên đăng nhập đã được dùng.");
  const mail = await A.registerCore(sql, { ...base, username: "khac_ten", email: "DAI@mail.com", playerId: "ZZZZZZZZ" });
  assert.equal(mail.ok, false);
  assert.equal(mail.error, "Email đã được dùng.");
});

await test("ID máy đã thuộc tài khoản khác thì cấp ID mới", async () => {
  const res = await A.registerCore(sql, { ...base, username: "nguoi_thu2", email: "hai@mail.com", playerId: "ABCDEFGH" });
  assert.equal(res.ok, true, res.error);
  assert.notEqual(res.account.playerId, "ABCDEFGH");
  assert.equal(res.account.playerId.length, 8);
});

await test("đăng nhập: đúng thì vào (không phân biệt hoa thường tên), sai thì báo chung", async () => {
  const good = await A.loginCore(sql, { username: "daisuke_01", password: "matkhau1" });
  assert.equal(good.ok, true, good.error);
  assert.equal(good.account.playerId, "ABCDEFGH");
  const bad = await A.loginCore(sql, { username: "daisuke_01", password: "sai12345" });
  assert.equal(bad.ok, false);
  assert.equal(bad.error, "Sai tên đăng nhập hoặc mật khẩu.");
  const none = await A.loginCore(sql, { username: "khong_ai_ca", password: "matkhau1" });
  assert.equal(none.error, "Sai tên đăng nhập hoặc mật khẩu.");
});

await test("sai 5 lần liền thì khoá 5 phút, kể cả nhập đúng; hết 5 phút thì vào được", async () => {
  const now = 1_000_000;
  await A.registerCore(sql, { ...base, username: "khoa_thu", email: "khoa@mail.com", playerId: "KKKKKKKK" }, now);
  for (let i = 0; i < 5; i += 1) await A.loginCore(sql, { username: "khoa_thu", password: "sai_sai" }, now + i);
  const locked = await A.loginCore(sql, { username: "khoa_thu", password: "matkhau1" }, now + 10);
  assert.equal(locked.ok, false);
  assert.match(locked.error, /quá nhiều lần/);
  const later = await A.loginCore(sql, { username: "khoa_thu", password: "matkhau1" }, now + 6 * 60_000);
  assert.equal(later.ok, true, later.error);
});

await test("tạo nhân vật: tên hiển thị không trùng (khác hoa thường), phiên sai thì báo", async () => {
  const one = await A.loginCore(sql, { username: "daisuke_01", password: "matkhau1" });
  const two = await A.loginCore(sql, { username: "nguoi_thu2", password: "matkhau1" });
  const ok = await A.characterCore(sql, { token: one.account.token, displayName: "  Haruto  ", avatar: "haru" });
  assert.equal(ok.ok, true, ok.error);
  assert.equal(ok.displayName, "Haruto");
  const dup = await A.characterCore(sql, { token: two.account.token, displayName: "haruto", avatar: null });
  assert.equal(dup.ok, false);
  assert.equal(dup.error, "Tên hiển thị đã có người dùng.");
  assert.equal(await A.displayTakenCore(sql, "HARUTO"), true);
  assert.equal(await A.displayTakenCore(sql, "Sota"), false);
  const again = await A.characterCore(sql, { token: one.account.token, displayName: "Haruto", avatar: "sora" });
  assert.equal(again.ok, true, "đổi avatar, giữ tên của chính mình");
  const lost = await A.characterCore(sql, { token: "x".repeat(64), displayName: "Ren", avatar: null });
  assert.equal(lost.ok, false);
});

await test("đăng xuất cất gói, đăng nhập lại (máy khác) nhận gói + tên + avatar; phiên cũ hết hiệu lực", async () => {
  const login = await A.loginCore(sql, { username: "daisuke_01", password: "matkhau1" });
  const pack = JSON.stringify({ "clash-owned": "[\"rong-con\"]", "clash-player-id": "ABCDEFGH" });
  const out = await A.logoutCore(sql, { token: login.account.token, data: pack });
  assert.equal(out.ok, true, out.error);
  const reuse = await A.logoutCore(sql, { token: login.account.token, data: pack });
  assert.equal(reuse.ok, false);
  const back = await A.loginCore(sql, { username: "Daisuke_01", password: "matkhau1" });
  assert.equal(back.account.data, pack);
  assert.equal(back.account.displayName, "Haruto");
  assert.equal(back.account.avatar, "sora");
});

await test("gói hỏng hoặc quá lớn thì không đăng xuất (máy giữ nguyên)", async () => {
  const login = await A.loginCore(sql, { username: "daisuke_01", password: "matkhau1" });
  const broken = await A.logoutCore(sql, { token: login.account.token, data: "{hong" });
  assert.equal(broken.ok, false);
  const big = await A.logoutCore(sql, { token: login.account.token, data: JSON.stringify({ x: "a".repeat(A.DATA_MAX) }) });
  assert.equal(big.ok, false);
  const still = await A.logoutCore(sql, { token: login.account.token, data: "{}" });
  assert.equal(still.ok, true, "phiên vẫn còn sau 2 lần cất hỏng");
});

console.log(`${pass}/${pass + failCount} đạt`);
await server.close();
process.exit(failCount ? 1 : 0);
