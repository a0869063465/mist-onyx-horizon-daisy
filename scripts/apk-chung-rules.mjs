// Trận APK + tài khoản chung chạy cùng nhau (sau khi gộp hai nhánh): node scripts/apk-chung-rules.mjs
// Hai người chơi xen kẽ, bấm nước nào cũng gửi hai lần cùng lúc, mở được bảng hỏi; dữ liệu tài khoản hỏng đủ kiểu.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";

for (const key of Object.keys(process.env)) if (/DATABASE|STORAGE|POSTGRES/.test(key)) delete process.env[key]; // không bao giờ chạy trên kho thật
process.env.BRAIN_MS ??= "10";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const load = (p) => server.ssrLoadModule(p);
const { apkRequest } = await load("/src/lib/apk/http.server.ts");
const { getSql } = await load("/src/lib/db.ts");
const { registerCore } = await load("/src/lib/account-core.ts");
const { pushState, readState } = await load("/src/lib/account-state.ts");
const { TRACKED } = await load("/src/lib/sync-merge.ts");
const sql = await getSql();
const J = JSON.stringify;

let failed = 0;
async function test(name, fn) {
  try {
    await fn();
    console.log("ok  ", name);
  } catch (error) {
    failed += 1;
    console.log("FAIL", name, "\n    ", String(error.message).split("\n").slice(0, 22).join("\n     "));
  }
}
let ip = 0;
async function call(method, path, body) {
  const req = new Request(`http://x/api/apk/${path}`, { method, headers: { "x-real-ip": `10.2.${(ip += 1) >> 8}.${ip & 255}` }, body: body && J(body) });
  const res = await apkRequest(req, path);
  return { status: res.status, body: await res.json() };
}
let n = 0;
async function user() {
  const name = `chung${(n += 1)}xx`;
  const made = await registerCore(sql, { username: name, password: "matkhau1", confirm: "matkhau1", email: `${name}@x.co`, playerId: "" });
  assert.ok(made.ok, made.error);
  return { name, phien: made.account.token };
}
const frozen = async (id) => JSON.parse(gunzipSync(Buffer.from((await sql`select data from clash_apk_matches where id = ${id}`)[0].data, "base64")).toString());

await test("hai người chơi xen kẽ, mỗi lệnh gửi hai lần cùng lúc: ván vào đúng tài khoản, đúng một lần", async () => {
  const all = [await user(), await user()];
  for (const one of all) {
    one.r = await call("POST", "tran", { phien: one.phien });
    assert.equal(one.r.status, 200);
    one.id = one.r.body.tran;
    assert.ok(!J(one.r.body).includes(one.name) && !J(one.r.body).includes(one.phien), "gói trận lộ tài khoản");
    const kept = await frozen(one.id);
    assert.equal(kept.acc, one.name);
    assert.ok(kept.start && kept.machine && kept.decks?.you.monsters.length && kept.decks.foe.monsters.length && kept.soTam, "thiếu thông tin ghi lịch sử hoặc sổ tạm");
    one.opening = kept.decks;
  }
  let boards = 0;
  for (let i = 0; i < 700 && all.some((one) => one.r.body.hienTai.duel.winner === null); i += 1) {
    for (const one of all) {
      const now = one.r.body;
      if (now.hienTai.duel.winner !== null) continue;
      let path = "nuoc", body;
      now.nuocDi = now.nuocDi.filter((move) => move.act[0] !== "concede"); // chơi hết trận
      const hoi = now.hoi;
      const open = now.mo ?? [];
      if (hoi && (one.mine || !now.nuocDi.length)) {
        // Bảng tự mở thì đóng lại, bảng trận bắt trả lời thì để hết giờ.
        [path, body] = ["tra-loi", { buoc: now.buoc, hoi: hoi.id, ...(one.mine ? { huy: true } : { hetGio: true, chon: [] }) }];
        one.mine = false;
      } else if (open.length && Math.random() < 0.2) {
        [path, body] = ["mo", { buoc: now.buoc, ...open[Math.floor(Math.random() * open.length)] }];
        one.mine = true;
      } else {
        one.mine = false;
        const move = now.nuocDi[Math.floor(Math.random() * now.nuocDi.length)];
        assert.ok(move, `kẹt: không có nước, bảng ${hoi?.kieu}`);
        body = { buoc: now.buoc, ma: move.ma };
      }
      const pair = await Promise.all([call("POST", `tran/${one.id}/${path}`, body), call("POST", `tran/${one.id}/${path}`, body)]);
      assert.ok(pair.every((r) => [200, 400, 409].includes(r.status)), pair.map((r) => r.status).join());
      one.r = await call("GET", `tran/${one.id}`);
      assert.equal(one.r.status, 200);
      if (one.r.body.buoc === now.buoc && one.r.body.hoi) boards += 1;
      else one.mine = false;
    }
  }
  assert.ok(boards > 0, "chưa gặp bảng hỏi lần nào");
  for (const one of all) {
    assert.notEqual(one.r.body.hienTai.duel.winner, null, "trận chưa xong");
    const { ho_so } = (await call("POST", "tk/ho-so", { phien: one.phien })).body;
    assert.deepEqual(ho_so.lich_su.map((m) => m.id), [one.id]);
    assert.equal(ho_so.lich_su[0].result, one.r.body.hienTai.duel.winner === 0 ? "win" : "loss");
    assert.deepEqual(ho_so.lich_su[0].decks, one.opening);
    assert.deepEqual(ho_so.ho_so_choi.recent.map((g) => g.mid), [one.id]);
  }
});

await test("phiên sai hoặc đã đóng: vẫn chơi được như khách, không ghi vào ai", async () => {
  const one = await user();
  await call("POST", "tk/dang-xuat", { phien: one.phien });
  for (const phien of [one.phien, "0".repeat(64), 5, null, { a: 1 }]) {
    const r = await call("POST", "tran", { phien });
    assert.equal(r.status, 200);
    assert.equal((await frozen(r.body.tran)).acc, undefined);
  }
});

const JUNK = ["", "null", "1", '"x"', "[]", "{}", "[null,1,{}]", '{"a":null}', '{"version":1,"matches":[null,{"id":"t"}]}', '{"decks":[null,{"n":1}],"active":"x"}', '{"recent":[null,{"mid":1}],"games":1,"modes":5}', '{"start":"x","done":[1],"claims":null}', "{", "-5", "1e999", '["__proto__","constructor"]', '[{"id":"rong-con","until":"x"}]'];
const KEYS = [...new Set([...TRACKED, "clash-mail", "clash-match-history", "clash-app-mode", "clash-beasts-deck", "clash-deck-raised", "clash-trial-week", "clash-missions-v3", "clash-missions-w1", "clash-missions-mids", "clash-pack-odds"])];
await test("tài khoản có dữ liệu hỏng ở bất kỳ khoá nào: đăng nhập, thư, bộ bài của APK không 500", async () => {
  const one = await user();
  const bad = [];
  const quiet = console.error;
  console.error = () => {};
  for (const key of KEYS)
    for (const value of JUNK) {
      await sql`delete from clash_apk_hits`;
      await sql`delete from clash_account_state where name_key = ${one.name}`;
      const { rev } = await readState(sql, one.name);
      await pushState(sql, one.name, { rev, set: { [key]: value }, del: [], id: "a.b" });
      const works = [["ho-so", {}], ["nhan-het", {}], ["bo-bai", { bo: { n: 2, ten: "A", monsters: ["rong-con"], spells: [] } }]];
      for (const [verb, more] of works) {
        const r = await call("POST", `tk/${verb}`, { phien: one.phien, ...more });
        if (r.status !== 200) bad.push(`${verb} ${key}=${value}: ${r.status}`);
      }
    }
  console.error = quiet;
  assert.deepEqual(bad, []);
});

await server.close();
console.log(failed ? `${failed} bài hỏng` : "đạt hết");
process.exit(failed ? 1 : 0);
