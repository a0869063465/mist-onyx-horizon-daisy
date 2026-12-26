// Chạy đúng các câu SQL trong docs/sao-luu-khoi-phuc.md trên PGLite, cùng phần đồng bộ thật. node scripts/khoi-phuc-rules.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

for (const key of Object.keys(process.env)) if (/DATABASE|STORAGE|POSTGRES/.test(key)) delete process.env[key]; // không bao giờ chạy trên kho thật

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "silent", optimizeDeps: { noDiscovery: true } });
const load = (p) => server.ssrLoadModule(p);
const sql = await (await load("/src/lib/db.ts")).getSql();
const { pushState, readState } = await load("/src/lib/account-state.ts");
const { syncRun } = await load("/src/lib/sync-engine.ts");

const doc = readFileSync("docs/sao-luu-khoi-phuc.md", "utf8");
const cau = (tag, name) => sql.query(new RegExp("```sql " + tag + "\\n([\\s\\S]*?)```").exec(doc)[1].replaceAll("ten_dang_nhap", name));

const tao = async (name) => void (await sql`insert into clash_accounts (name_key, username, email_key, pass_hash, player_id, created_at) values (${name}, ${name}, ${name}, 'x', ${name}, 0)`);
function may(name) {
  const d = { data: {}, meta: { user: name, rev: 0, base: {} } };
  d.dong = async (data) => {
    Object.assign(d.data, data);
    assert.ok(
      await syncRun({
        read: () => ({ ...d.data }),
        write: (k, v) => (v === undefined ? delete d.data[k] : (d.data[k] = v)),
        loadMeta: () => structuredClone(d.meta),
        saveMeta: (m) => (d.meta = structuredClone(m)),
        send: (push) => pushState(sql, name, structuredClone(push)),
      }),
    );
    return d.data["clash-stars"];
  };
  return d;
}
const kho = async (name) => (await readState(sql, name)).data["clash-stars"];

await tao("mot");
await tao("hai");
const [a, b] = [may("mot"), may("hai")];
await a.dong({ "clash-stars": "100" });
await a.dong({ "clash-stars": "0" }); // sự cố
await b.dong({ "clash-stars": "7" });
assert.equal((await cau("xem", "mot")).length, 1);
await cau("lui", "mot");
assert.equal(await kho("mot"), "100");
assert.equal(await a.dong({}), "100", "máy người chơi phải nhận bản cứu");
assert.equal(await kho("hai"), "7", "không đụng người khác");
await a.dong({ "clash-stars": "105" });
assert.equal(await kho("mot"), "105");
console.log("ok   cứu một người bằng cột backup: máy nhận lại, chơi tiếp được");

const cu = await sql`select name_key, rev, data, updated_at from clash_account_state`;
await a.dong({ "clash-stars": "150" });
for (const row of cu) await sql`update clash_account_state set rev = ${row.rev}, data = ${row.data} where name_key = ${row.name_key}`;
await cau("sau-khoi-phuc", "");
assert.equal(await a.dong({}), "105", "máy theo kho đã khôi phục, như tài liệu ghi");
await a.dong({ "clash-stars": "106" });
assert.equal(await kho("mot"), "106");
assert.equal(await b.dong({}), "7");
console.log("ok   khôi phục cả kho rồi tăng rev: máy và kho khớp nhau");
await server.close();
process.exit(0);
