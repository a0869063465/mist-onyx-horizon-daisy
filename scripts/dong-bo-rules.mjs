// Bài thử chống mất dữ liệu khi đồng bộ: hai máy giả + máy chủ thật trên PGLite. node scripts/dong-bo-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

for (const key of Object.keys(process.env)) if (/DATABASE|STORAGE|POSTGRES/.test(key)) delete process.env[key]; // không bao giờ chạy trên kho thật

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const load = (p) => server.ssrLoadModule(p);
const { getSql } = await load("/src/lib/db.ts");
const { pushState, readState, change } = await load("/src/lib/account-state.ts");
const { registerCore, loginCore, logoutCore } = await load("/src/lib/account-core.ts");
const { syncRun } = await load("/src/lib/sync-engine.ts");
const { slimHistory } = await load("/src/lib/sync-merge.ts");
const sql = await getSql();
let users = 0;

async function account(bundle) {
  const name = `dongbo${(users += 1)}`;
  await sql`insert into clash_accounts (name_key, username, email_key, pass_hash, player_id, data, created_at)
    values (${name}, ${name}, ${`${name}@x.co`}, 'x', ${`ID${name}`}, ${JSON.stringify(bundle)}, 0)`;
  return name;
}

/** Một máy: dữ liệu + sổ. `net`: "ok", "off" (không gửi được), "lost" (kho nhận nhưng mất câu trả lời). */
function device(name, data = {}, meta = null) {
  const d = { data: { ...data }, meta: meta ?? { user: name, rev: 0, base: {} }, net: "ok", during: null };
  d.sync = () =>
    syncRun({
      read: () => ({ ...d.data }),
      write: (k, v) => {
        if (k === d.full) throw new Error("QuotaExceededError");
        return v === undefined ? delete d.data[k] : (d.data[k] = v);
      },
      loadMeta: () => structuredClone(d.meta),
      saveMeta: (m) => (d.meta = structuredClone(m)),
      send: async (push) => {
        if (d.net === "off") return null;
        const res = await pushState(sql, name, structuredClone(push));
        d.during?.();
        d.during = null;
        if (d.net === "lost") return (d.net = "ok"), null;
        return res;
      },
    });
  return d;
}
const server_ = async (name) => (await readState(sql, name)).data;
const test = async (title, fn) => {
  await fn();
  console.log("ok  ", title);
};
const J = JSON.stringify;
const history = (...ids) => J({ version: 1, matches: ids.map((id, i) => ({ id, endedAt: Number(id.slice(1)) || i, log: [] })) });
const ids = (text) => JSON.parse(text).matches.map((m) => m.id).sort();

await test("máy đăng nhập sẵn: gói đăng xuất cũ không đè máy đang chơi", async () => {
  const n = await account({ "clash-stars": "5", "clash-hints": "cu" });
  const d = device(n, { "clash-stars": "50", "clash-hints": "moi" });
  assert.ok(await d.sync());
  assert.deepEqual([d.data["clash-stars"], d.data["clash-hints"]], ["50", "moi"]);
  assert.equal((await server_(n))["clash-stars"], "50");
});

await test("lần đầu mà APK đã ghi trước: không bên nào mất lá, sao, thư đã nhận, lịch sử", async () => {
  const n = await account({ "clash-stars": "5", "clash-owned": J(["a"]) });
  await change(sql, n, () => {
    localStorage.setItem("clash-stars", "205");
    localStorage.setItem("clash-owned", J(["a", "qua"]));
    localStorage.setItem("clash-mail", J({ m1: { got: 1, read: true, claimed: true, gone: false } }));
    localStorage.setItem("clash-match-history", history("t9"));
  });
  const d = device(n, { "clash-stars": "40", "clash-owned": J(["a", "web"]), "clash-mail": J({ m1: { got: 2, read: false, claimed: false, gone: false } }), "clash-match-history": history("t3") });
  assert.ok(await d.sync());
  assert.equal(d.data["clash-stars"], "205");
  assert.deepEqual(JSON.parse(d.data["clash-owned"]).sort(), ["a", "qua", "web"]);
  assert.equal(JSON.parse(d.data["clash-mail"]).m1.claimed, true);
  assert.deepEqual(ids(d.data["clash-match-history"]), ["t3", "t9"]);
  assert.deepEqual(await server_(n), d.data);
});

async function pair(bundle) {
  const n = await account(bundle);
  const a = device(n, bundle);
  await a.sync();
  const b = device(n, bundle);
  await b.sync();
  return [n, a, b];
}

await test("hai máy cùng đổi sao và lá: cộng trừ đúng phần mỗi bên", async () => {
  const [n, a, b] = await pair({ "clash-stars": "100", "clash-owned": J(["x"]) });
  a.data["clash-stars"] = "90";
  a.data["clash-owned"] = J(["x", "goi-a"]);
  b.data["clash-stars"] = "130";
  b.data["clash-owned"] = J(["x", "goi-b", "x"]);
  await a.sync();
  await b.sync();
  await a.sync();
  assert.equal(a.data["clash-stars"], "120");
  assert.deepEqual(JSON.parse(a.data["clash-owned"]).sort(), ["goi-a", "goi-b", "x", "x"]);
  assert.deepEqual(a.data, b.data);
  assert.deepEqual(await server_(n), b.data);
});

await test("mất câu trả lời rồi chơi tiếp: không trừ sao hai lần", async () => {
  const [n, a] = await pair({ "clash-stars": "100" });
  a.data["clash-stars"] = "90";
  a.net = "lost";
  assert.equal(await a.sync(), false);
  a.data["clash-stars"] = "80";
  assert.ok(await a.sync());
  assert.equal(a.data["clash-stars"], "80");
  assert.equal((await server_(n))["clash-stars"], "80");
});

await test("mất mạng rồi có lại: thay đổi lúc mất mạng còn nguyên", async () => {
  const [n, a, b] = await pair({ "clash-stars": "10", "clash-hints": "1" });
  a.net = "off";
  a.data["clash-hints"] = "2";
  assert.equal(await a.sync(), false);
  b.data["clash-stars"] = "15";
  await b.sync();
  a.net = "ok";
  await a.sync();
  assert.deepEqual([a.data["clash-stars"], a.data["clash-hints"]], ["15", "2"]);
  assert.deepEqual(await server_(n), a.data);
});

await test("đổi trong lúc đang gửi: không bị câu trả lời đè", async () => {
  const [n, a, b] = await pair({ "clash-stars": "10" });
  b.data["clash-stars"] = "20";
  await b.sync();
  a.during = () => (a.data["clash-stars"] = "7");
  await a.sync();
  assert.equal(a.data["clash-stars"], "17");
  assert.equal((await server_(n))["clash-stars"], "17");
});

await test("lịch sử: máy giữ bản cũ trong bộ nhớ ghi đè cũng không xoá trận của APK", async () => {
  const [n, a] = await pair({ "clash-match-history": history("t1") });
  await change(sql, n, () => localStorage.setItem("clash-match-history", history("t1", "t2")));
  await a.sync();
  a.data["clash-match-history"] = history("t1", "t5"); // bản trong bộ nhớ trang chưa có t2
  await a.sync();
  assert.deepEqual(ids((await server_(n))["clash-match-history"]), ["t1", "t2", "t5"]);
  assert.deepEqual(ids(a.data["clash-match-history"]), ["t1", "t2", "t5"]);
});

await test("khoá tên lạ không bị lọc mất rồi xoá theo", async () => {
  const [n, a, b] = await pair({});
  a.data["clash-board-layout-v12-Đồng cỏ_A"] = "x";
  await a.sync();
  await b.sync();
  await a.sync();
  assert.equal(a.data["clash-board-layout-v12-Đồng cỏ_A"], "x");
  assert.equal(b.data["clash-board-layout-v12-Đồng cỏ_A"], "x");
});

await test("xoá có chủ ý thì lan sang máy kia; máy kia đã sửa thì giữ bản sửa", async () => {
  const [, a, b] = await pair({ "clash-hints": "1", "clash-lang": "vi" });
  delete a.data["clash-hints"];
  delete a.data["clash-lang"];
  await a.sync();
  b.data["clash-lang"] = "en";
  await b.sync();
  assert.deepEqual([b.data["clash-hints"], b.data["clash-lang"]], [undefined, "en"]);
});

await test("lịch sử quá lớn được gọt khi gửi, máy giữ nguyên bản đầy đủ", async () => {
  const [n, a] = await pair({});
  const big = J({ version: 1, matches: Array.from({ length: 40 }, (_, i) => ({ id: `t${i}`, endedAt: i, log: ["x".repeat(100_000)], events: [] })) });
  a.data["clash-match-history"] = big;
  assert.ok(await a.sync());
  assert.equal(a.data["clash-match-history"], big);
  const kept = (await server_(n))["clash-match-history"];
  assert.ok(kept.length <= 900_000 && JSON.parse(kept).matches.length === 40);
  assert.ok(slimHistory(big).length <= 800_000);
});

await test("kho giữ bản ngay trước để cứu", async () => {
  const [n, a] = await pair({ "clash-stars": "10" });
  a.data["clash-stars"] = "0";
  await a.sync();
  const [row] = await sql`select backup from clash_account_state where name_key = ${n}`;
  assert.equal(JSON.parse(row.backup)["clash-stars"], "10");
});

await test("máy đầy bộ nhớ: không đẩy bản cũ đè kho, hết đầy thì lấy đủ", async () => {
  const [n, a, b] = await pair({ "clash-stars": "10", "clash-hints": "1" });
  b.data["clash-hints"] = "2".repeat(50);
  await b.sync();
  a.data["clash-stars"] = "12";
  a.full = "clash-hints";
  assert.equal(await a.sync(), false);
  assert.equal(await a.sync(), false);
  assert.equal((await server_(n))["clash-hints"], "2".repeat(50));
  a.full = null;
  assert.ok(await a.sync());
  assert.deepEqual([a.data["clash-hints"], a.data["clash-stars"]], ["2".repeat(50), "12"]);
});

await test("trang cũ đăng xuất (không đồng bộ) không mất gì của nó lẫn của APK", async () => {
  const n = `dongbo${(users += 1)}`;
  const made = await registerCore(sql, { username: n, password: "matkhau1", confirm: "matkhau1", email: `${n}@x.co`, playerId: "QWERTYUI" });
  assert.ok(made.ok);
  await change(sql, n, () => localStorage.setItem("clash-owned", J(["apk"])));
  assert.ok((await logoutCore(sql, { token: made.account.token, data: J({ "clash-owned": J(["web"]), "clash-hints": "h" }) })).ok);
  const again = await loginCore(sql, { username: n, password: "matkhau1" });
  const data = JSON.parse(again.account.data);
  assert.deepEqual(JSON.parse(data["clash-owned"]).sort(), ["apk", "web"]);
  assert.equal(data["clash-hints"], "h");
});

await server.close();
process.exit(0);
