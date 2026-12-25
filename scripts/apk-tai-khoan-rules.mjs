// Tài khoản của APK + kho dùng chung với web, chạy qua Vite SSR + PGLite: node scripts/apk-tai-khoan-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";

for (const key of Object.keys(process.env)) if (/DATABASE|STORAGE|POSTGRES/.test(key)) delete process.env[key]; // không bao giờ chạy trên kho thật

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const load = (p) => server.ssrLoadModule(p);
const { apkRequest } = await load("/src/lib/apk/http.server.ts");
const { getSql } = await load("/src/lib/db.ts");
const { registerCore, loginCore } = await load("/src/lib/account-core.ts");
const { pushState, readState } = await load("/src/lib/account-state.ts");
const sql = await getSql();
let ip = 0;

async function call(path, body) {
  const res = await apkRequest(new Request(`http://x/api/apk/${path}`, { method: "POST", headers: { "accept-encoding": "gzip", "x-real-ip": `10.0.${(ip += 1) >> 8}.${ip & 255}` }, body: JSON.stringify(body) }), path);
  return { status: res.status, body: JSON.parse(gunzipSync(Buffer.from(await res.arrayBuffer())).toString()) };
}
const ok = (name) => console.log("ok  ", name);

await registerCore(sql, { username: "thunghiem", password: "matkhau1", confirm: "matkhau1", email: "a@b.co", playerId: "ABCDEFGH" });
assert.equal((await call("tk/dang-nhap", { ten: "thunghiem", matKhau: "sai-roi" })).status, 401);
const login = await call("tk/dang-nhap", { ten: "ThuNghiem", matKhau: "matkhau1" });
assert.equal(login.status, 200);
const phien = login.body.phien;
assert.ok(login.body.ho_so.thu.length > 0 && login.body.ho_so.bo_bai.decks.length > 0);
assert.equal((await call("tk/ho-so", { phien: "0".repeat(64) })).status, 401);
assert.ok(Object.keys(login.body.ho_so.dung_duoc).length > 10);
ok("đăng nhập, sai mật khẩu, phiên lạ");

const gift = login.body.ho_so.thu.find((m) => m.no && m.qua.length);
assert.ok(gift, "cần ít nhất một thư quà để thử");
const before = login.body.ho_so;
const first = await call("tk/nhan", { phien, id: gift.id });
assert.ok(first.body.nhan);
const second = await call("tk/nhan", { phien, id: gift.id });
assert.equal(second.body.nhan, null);
assert.equal(second.body.ho_so.sao, first.body.ho_so.sao);
assert.deepEqual(second.body.ho_so.so_huu, first.body.ho_so.so_huu);
ok(`nhận quà "${gift.ten}" đúng một lần (sao ${before.sao} -> ${first.body.ho_so.sao})`);

// Hai lệnh nhận cùng lúc: chỉ một lệnh được quà.
const gift2 = second.body.ho_so.thu.find((m) => m.no && m.qua.length);
if (gift2) {
  const both = await Promise.all([call("tk/nhan", { phien, id: gift2.id }), call("tk/nhan", { phien, id: gift2.id })]);
  assert.equal(both.filter((r) => r.body.nhan).length, 1);
  ok("bấm nhận hai lần cùng lúc chỉ được một");
}

const deck = { ten: "Bộ APK", monsters: before.bo_bai.decks[0].monsters.slice(1), spells: before.bo_bai.decks[0].spells };
const saved = await call("tk/bo-bai", { phien, bo: deck });
assert.equal(saved.body.ho_so.bo_bai.decks.find((d) => d.n === saved.body.ho_so.bo_bai.active).name, "Bộ APK");
assert.equal((await call("tk/bo-bai", { phien, bo: { monsters: 1 } })).status, 400);
ok("lưu bộ bài");

// Web đang chọn bộ khác, APK gửi bộ của mình: ghi đúng bộ theo số `n`, không đè bộ web, không đổi bộ đang chọn.
{
  const { name_key } = (await sql`select name_key from clash_accounts where username = 'thunghiem'`)[0];
  const { monsters, spells } = before.bo_bai.decks[0];
  const row = (n, name) => ({ n, name, monsters, spells, at: 1 });
  const reset = async () => {
    const { rev } = await readState(sql, name_key);
    const set = { "clash-deck-book": JSON.stringify({ active: 9, decks: [{ ...row(1, "Goc"), fav: true }, row(9, "Bo web moi")] }), "clash-beasts-deck": JSON.stringify({ monsters, spells }) };
    assert.ok((await pushState(sql, name_key, { rev, set, del: [] })).ok);
  };
  const send = async (bo) => {
    const r = await call("tk/bo-bai", { phien, bo });
    assert.equal(r.status, 200);
    return r.body.ho_so.bo_bai;
  };
  const brief = (book) => [book.active, ...book.decks.map((d) => `${d.n}:${d.name}:${d.monsters.length}`)];
  const full = monsters.length;
  const less = monsters.slice(1);

  await reset();
  const one = await send({ n: 1, ten: "Goc", monsters: less, spells });
  assert.deepEqual(brief(one), [9, `1:Goc:${full - 1}`, `9:Bo web moi:${full}`]);
  assert.equal(one.decks[0].fav, true, "giữ dấu yêu thích");
  assert.equal(JSON.parse((await readState(sql, name_key)).data["clash-beasts-deck"]).monsters.length, full, "bộ vào trận là bộ đang chọn, không đổi");
  assert.deepEqual(brief(await send({ n: 9, ten: "Doi ten", monsters: less, spells })), [9, `1:Goc:${full - 1}`, `9:Doi ten:${full - 1}`]);
  assert.equal(JSON.parse((await readState(sql, name_key)).data["clash-beasts-deck"]).monsters.length, full - 1);

  // Bộ APK sửa đã bị web xoá: thêm lại, không đè; gửi lại lần nữa cũng không sinh thêm.
  await reset();
  for (let i = 0; i < 2; i += 1) assert.deepEqual(brief(await send({ n: 4, ten: "Da xoa", monsters: less, spells })), [9, `1:Goc:${full}`, `4:Da xoa:${full - 1}`, `9:Bo web moi:${full}`]);

  // Không có số bộ (hoặc số hỏng): theo tên; tên lạ thì thành bộ mới. Không bao giờ đè bộ khác tên.
  for (const n of [undefined, null, 0, -1, 1.5, "9", 1e15]) {
    await reset();
    assert.deepEqual(brief(await send({ n, ten: "Goc", monsters: less, spells })), [1, `1:Goc:${full - 1}`, `9:Bo web moi:${full}`]);
  }
  for (let i = 0; i < 2; i += 1) assert.deepEqual(brief(await send({ ten: "Ten la", monsters: less, spells })), [10, `1:Goc:${full - 1}`, `9:Bo web moi:${full}`, `10:Ten la:${full - 1}`]);
}
ok("bộ bài APK ghi đúng số bộ, không đè bộ web");

// Web dùng rev cũ thì bị từ chối và nhận lại cả kho; web đăng nhập thấy quà APK đã nhận.
const stale = await pushState(sql, "thunghiem", { rev: 1, set: { "clash-stars": "0" }, del: [] });
assert.equal(stale.ok, false);
assert.equal(JSON.parse(stale.data["clash-mail"])[gift.id].claimed, true);
const fresh = await pushState(sql, "thunghiem", { rev: stale.rev, set: { "clash-hints": "x" }, del: [] });
assert.equal(fresh.ok, true);
const web = await loginCore(sql, { username: "thunghiem", password: "matkhau1" });
assert.equal(JSON.parse(web.account.data)["clash-hints"], "x");
assert.equal((await readState(sql, "thunghiem")).rev, fresh.rev);
ok("web và APK không đè nhau");

// Chơi hết một trận, đi nước bất kỳ.
let r = await call("tran", { phien, boBai: { monsters: before.bo_bai.decks[0].monsters, spells: before.bo_bai.decks[0].spells } });
assert.equal(r.status, 200);
for (let i = 0; i < 900 && r.body.nuocDi.length; i += 1) {
  if (i % 100 === 0) await sql`delete from clash_apk_hits`;
  const moves = r.body.nuocDi.filter((move) => move.act[0] !== "concede"); // chơi hết trận
  r = await call(`tran/${r.body.tran}/nuoc`, { buoc: r.body.buoc, ma: moves[Math.floor(Math.random() * moves.length)].ma });
  assert.equal(r.status, 200);
}
assert.equal(r.body.nuocDi.length, 0, "trận chưa xong");
const after = await call("tk/ho-so", { phien });
assert.equal(after.body.ho_so.lich_su.length, 1);
assert.ok(after.body.ho_so.lich_su[0].decks);
assert.equal(after.body.ho_so.ho_so_choi.recent.length, 1);
ok(`trận xong vào lịch sử (${after.body.ho_so.lich_su[0].result})`);

await call("tk/dang-xuat", { phien });
assert.equal((await call("tk/ho-so", { phien })).status, 401);
ok("đăng xuất");
await server.close();
process.exit(0);
