// Bài thử bảo mật tài khoản và dữ liệu máy gửi lên: node scripts/bao-mat-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

for (const key of Object.keys(process.env)) if (/DATABASE|STORAGE|POSTGRES/.test(key)) delete process.env[key]; // không bao giờ chạy trên kho thật

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const load = (p) => server.ssrLoadModule(p);
const { apkRequest } = await load("/src/lib/apk/http.server.ts");
const { getSql } = await load("/src/lib/db.ts");
const { registerCore, loginCore, logoutCore, accountOf } = await load("/src/lib/account-core.ts");
const { change, onData, peekState, pushState, readState, STATE_MAX } = await load("/src/lib/account-state.ts");
const { syncRun } = await load("/src/lib/sync-engine.ts");
const { TRACKED, mergeKey, HISTORY_KEY, MAIL_KEY } = await load("/src/lib/sync-merge.ts");
const store = await load("/src/lib/account-store.ts");
const { MAILS } = await load("/src/lib/mails.ts");
const sql = await getSql();
const J = JSON.stringify;

let failed = 0;
async function test(name, fn) {
  try {
    await fn();
    console.log("ok  ", name);
  } catch (error) {
    failed += 1;
    console.log("FAIL", name, "\n    ", error.message.split("\n").slice(0, 22).join("\n     "));
  }
}
let n = 0;
async function user(pass = "matkhau1") {
  const name = `baomat${(n += 1)}`;
  const made = await registerCore(sql, { username: name, password: pass, confirm: pass, email: `${name}@x.co`, playerId: "" });
  assert.ok(made.ok, made.error);
  return { name, token: made.account.token, id: made.account.playerId };
}
let ip = 0;
const call = async (path, body, addr = `10.1.${(ip += 1) >> 8}.${ip & 255}`) => {
  const res = await apkRequest(new Request(`http://x/api/apk/${path}`, { method: "POST", headers: { "x-real-ip": addr }, body: typeof body === "string" ? body : J(body) }), path);
  return { status: res.status, body: await res.json() };
};

await test("dò mật khẩu cùng lúc: 40 lần gửi song song vẫn chỉ được thử 5 lần", async () => {
  const u = await user();
  const tries = await Promise.all(Array.from({ length: 40 }, () => loginCore(sql, { username: u.name, password: "sai-mat-khau" })));
  assert.equal(tries.filter((r) => r.error.startsWith("Sai tên")).length, 5);
  assert.match((await loginCore(sql, { username: u.name, password: "matkhau1" })).error, /quá nhiều lần/);
  // Hết hạn khoá thì vào được; gọi thêm lúc đang khoá không kéo dài khoá.
  assert.ok((await loginCore(sql, { username: u.name, password: "matkhau1" }, Date.now() + 5 * 60_000 + 1000)).ok);
});

await test("tên rác, mật khẩu quá dài: không ghi gì vào kho", async () => {
  const count = async () => Number((await sql`select count(*) as n from clash_login_fails`)[0].n);
  const before = await count();
  for (const username of ["a".repeat(100_000), "có dấu cách", "'; drop table clash_accounts; --"]) assert.equal((await loginCore(sql, { username, password: "x" })).ok, false);
  assert.equal((await loginCore(sql, { username: "tenhople", password: "x".repeat(100_000) })).ok, false);
  assert.equal(await count(), before);
});

await test("một địa chỉ mạng gọi đăng nhập dồn thì bị chặn, kể cả đổi tên liên tục", async () => {
  const got = [];
  for (let i = 0; i < 25; i += 1) got.push((await call("tk/dang-nhap", { ten: `nguoila${i}`, matKhau: "matkhau1" }, "9.9.9.9")).status);
  assert.equal(got.filter((s) => s === 401).length, 20);
  assert.equal(got.at(-1), 429);
});

await test("mã phiên: kho chỉ giữ bản băm, phiên sai / kiểu lạ bị từ chối, phiên người này không đọc được người kia", async () => {
  const [a, b] = [await user(), await user()];
  assert.equal((await sql`select 1 from clash_sessions where token_hash = ${a.token}`).length, 0);
  for (const bad of [null, 1, {}, [a.token], "", "0".repeat(64), `${a.token}x`, a.token.toUpperCase().replace(/[0-9]/g, "0")]) assert.equal(await accountOf(sql, bad), null);
  await change(sql, a.name, () => localStorage.setItem("clash-stars", "777"));
  const seen = await call("tk/ho-so", { phien: b.token, ten: a.name, name_key: a.name });
  assert.equal(seen.body.ho_so.sao, 0);
  assert.ok(!J(seen.body).includes(a.name) && !J(seen.body).includes("@"));
  await call("tk/dang-xuat", { phien: b.token });
  assert.equal((await call("tk/ho-so", { phien: b.token })).status, 401);
  assert.equal((await call("tk/ho-so", { phien: a.token })).status, 200);
});

await test("lệnh và mã thư lạ không chạm vào prototype của máy chủ", async () => {
  const u = await user();
  for (const verb of ["constructor", "toString", "__proto__", "hasOwnProperty", "valueOf"]) assert.equal((await call(`tk/${verb}`, { phien: u.token })).status, 404, verb);
  const before = Object.getOwnPropertyNames(Object).length;
  for (const id of ["__proto__", "constructor", "toString", "khong-co", { a: 1 }]) for (const verb of ["doc", "nhan", "xoa"]) assert.equal((await call(`tk/${verb}`, { phien: u.token, id })).status, 200);
  assert.equal({}.read, undefined);
  assert.equal(Object.getOwnPropertyNames(Object).length, before);
  delete Object.prototype.read;
});

await test("thân yêu cầu APK hỏng, quá lớn, sai kiểu: báo lỗi gọn, không 500", async () => {
  const u = await user();
  for (const body of ["{", "null", "[]", "1", `"${"x".repeat(30_000)}"`]) assert.ok([400, 401].includes((await call("tk/ho-so", body)).status), body.slice(0, 10));
  for (const bo of [null, 1, "x", [], { monsters: ["__proto__"], spells: [null] }, { monsters: Array(61).fill("a"), spells: [] }]) assert.equal((await call("tk/bo-bai", { phien: u.token, bo })).status, 400);
});

const JUNK = ["", "null", "1", '"x"', "[]", "{}", "[null]", "[[1]]", '{"a":null}', '{"__proto__":{"x":1}}', '{"matches":1}', '{"version":1,"matches":[null,{"id":1},{"id":"t"}]}', '{"decks":[null,1,{"n":"a"},{"n":1}],"active":"x"}', '{"recent":[null,1],"games":"x","chain":1,"modes":[]}', '{"start":"x","done":[1],"claims":null}', '{"day":1,"claimed":{}}', "{", "NaN", "-5", "1e999"];
await test("dữ liệu hỏng ở bất kỳ khoá nào: gộp không ném lỗi, không bẩn prototype", () => {
  for (const key of [...TRACKED, HISTORY_KEY, MAIL_KEY, "clash-khac"]) for (const a of JUNK) for (const b of JUNK) for (const base of [undefined, "", ...JUNK.slice(3, 9)]) assert.equal(typeof mergeKey(key, a, b, base), "string", `${key} ${a} ${b}`);
  assert.equal({}.x, undefined);
});

await test("gói web lạ: khoá không phải clash-*, giá trị không phải chữ, kiểu sai đều bị bỏ; kho vẫn dùng được", async () => {
  const u = await user();
  const { rev } = await readState(sql, u.name);
  const set = JSON.parse('{"clash-stars":"5","__proto__":"x","other":"1","clash-obj":{"a":1},"clash-mail":"{\\"m\\":null}","clash-match-history":"[1]"}');
  assert.ok((await pushState(sql, u.name, { rev, set, del: ["__proto__", 1, null, "clash-mail"], id: { toString: 1 } })).ok);
  const { data } = await readState(sql, u.name);
  assert.deepEqual(Object.keys(data).sort(), ["clash-mail", "clash-match-history", "clash-stars", "clash-starter-v1"]);
  for (const push of [{}, { rev: "1" }, { rev: NaN, set: null }, { rev: rev + 1, set: [], del: {} }]) await pushState(sql, u.name, push);
  for (const id of ["constructor.a", "__proto__.a", "toString.a"]) assert.equal((await pushState(sql, u.name, { rev: -1, set: {}, del: [], id })).last, null, id);
  assert.equal((await call("tk/ho-so", { phien: u.token })).body.ho_so.sao, 5);
});

await test("kho không phình: 60 lượt lịch sử nặng vẫn ghi được, đăng nhập được, đủ 40 ván mới nhất", async () => {
  const u = await user();
  const rows = Array.from({ length: 60 }, (_, i) => ({ id: `v${i}`, endedAt: i, log: Array(40).fill("Quái thú đánh nhau ".repeat(100)), events: [] }));
  const d = { data: {}, meta: { user: "x", rev: 0, base: {} } };
  for (let i = 0; i < rows.length; i += 1) {
    d.data[HISTORY_KEY] = J({ version: 1, matches: rows.slice(Math.max(0, i - 39), i + 1) });
    assert.ok(await syncRun({ read: () => ({ ...d.data }), write: (k, v) => (d.data[k] = v), loadMeta: () => structuredClone(d.meta), saveMeta: (m) => (d.meta = structuredClone(m)), send: (push) => pushState(sql, u.name, structuredClone(push)) }));
  }
  const { data } = await readState(sql, u.name);
  assert.ok(J(data).length < STATE_MAX && data[HISTORY_KEY].length < 850_000);
  assert.equal(JSON.parse(data[HISTORY_KEY]).matches.length, 40);
  assert.ok(JSON.parse(d.data[HISTORY_KEY]).matches.every((m) => m.log.length === 40), "máy phải còn đủ chi tiết");
  assert.ok(Buffer.byteLength(J(await loginCore(sql, { username: u.name, password: "matkhau1" }))) < 4_500_000);
  await assert.rejects(pushState(sql, u.name, { rev: (await readState(sql, u.name)).rev, set: { "clash-to": "x".repeat(STATE_MAX) }, del: [], id: "a.b" }));
  assert.ok((await peekState(sql, u.name)).data[HISTORY_KEY]);
});

await test("tài khoản chỉ mới dùng APK: lá nhận từ quà không bị bước 'bộ bài Khởi đầu' xoá", async () => {
  const u = await user();
  const gift = MAILS.find((m) => m.gifts?.some((g) => g.kind === "card")) ?? null;
  await change(sql, u.name, () => localStorage.setItem("clash-owned", J(["rong-con", "rong-con"])));
  if (gift) await call("tk/nhan", { phien: u.token, id: gift.id });
  const bo = (await call("tk/ho-so", { phien: u.token })).body.ho_so.bo_bai.decks[0];
  await call("tk/bo-bai", { phien: u.token, bo });
  const { data } = await readState(sql, u.name);
  assert.ok(JSON.parse(data["clash-owned"] ?? "[]").filter((id) => id === "rong-con").length >= 2);
  // Máy web đăng nhập lần đầu cũng phải có cờ, không thì chính trang web xoá.
  const login = await loginCore(sql, { username: u.name, password: "matkhau1" });
  assert.equal(JSON.parse(login.account.data)["clash-starter-v1"], "1");
});

await test("đăng xuất sau khi APK vừa ghi: gói của web không kéo kho về bản cũ", async () => {
  const u = await user();
  await change(sql, u.name, () => (localStorage.setItem("clash-stars", "10"), localStorage.setItem("clash-beasts-deck", "moi")));
  const old = J({ "clash-stars": "500", "clash-beasts-deck": "cu" });
  assert.ok((await logoutCore(sql, { token: u.token, data: old, synced: true })).ok);
  const data = JSON.parse((await loginCore(sql, { username: u.name, password: "matkhau1" })).account.data);
  assert.deepEqual([data["clash-stars"], data["clash-beasts-deck"]], ["10", "moi"]);
});

await test("phiên bị đóng giữa chừng: đăng nhập lại cùng tên thì còn nguyên; người khác vào thì không thấy, chủ cũ quay lại vẫn còn", () => {
  const view = (username, token, data = null) => ({ token: token.repeat(64), username, playerId: "ABCDEFGH", displayName: "A", avatar: null, data });
  onData({}, () => {
    store.afterLogin(view("Nguoi_A", "a", J({ "clash-stars": "10" })));
    localStorage.setItem("clash-stars", "15"); // chưa kịp gửi
    store.dropSession("a".repeat(64));
    assert.equal(store.savedAccount(), null);
    store.afterLogin(view("nguoi_a", "b", J({ "clash-stars": "10" })));
    assert.equal(localStorage.getItem("clash-stars"), "15");
    assert.equal(JSON.parse(localStorage.getItem("cbsync")).user, "b".repeat(16));
    store.dropSession("b".repeat(64));
    store.afterLogin(view("Nguoi_B", "c", J({ "clash-stars": "3" })));
    assert.equal(localStorage.getItem("clash-stars"), "3");
    store.wipeDevice();
    store.afterLogin(view("Nguoi_A", "d", J({ "clash-stars": "10" })));
    assert.equal(localStorage.getItem("clash-stars"), "15");
    assert.equal(JSON.parse(localStorage.getItem("cbsync")).vals["clash-stars"], "10");
    store.dropSession("d".repeat(64));
    store.afterRegister(view("Nguoi_C", "e"));
    assert.equal(localStorage.getItem("clash-stars"), null);
  });
});

await test("hai tab chung máy: tab kia không mang ván của người trước sang tài khoản sau", async () => {
  const history = await load("/src/lib/match-history.ts");
  const view = (username, token) => ({ token: token.repeat(64), username, playerId: "ABCDEFGH", displayName: "A", avatar: null, data: null });
  const tab = () => onData({}, () => localStorage).out; // một kho kiểu localStorage cho mỗi tab
  const [one, two] = [tab(), tab()];
  const use = (now) => Object.defineProperty(globalThis, "sessionStorage", { value: now, configurable: true });
  const play = (id) => history.rememberMatch({ id, startedAt: 1, endedAt: 2, mode: "ai", winner: 0, decks: null, log: [], events: [] });
  onData({}, () => {
    use(one);
    store.afterLogin(view("nguoi_a", "a"));
    store.claimTab();
    use(two);
    store.claimTab();
    assert.ok(play("van-cua-a").ok);
    use(one); // tab một: A đăng xuất, B đăng nhập
    store.wipeDevice();
    store.afterLogin(view("nguoi_b", "b"));
    store.claimTab();
    sessionStorage.setItem("clash-mode", "ai");
    store.claimTab();
    assert.equal(sessionStorage.getItem("clash-mode"), "ai", "cùng tài khoản thì không dọn");
    use(two); // tab hai tải lại trang: bộ nhớ sạch, sessionStorage còn
    history.resetHistoryFallback();
    store.claimTab();
    assert.ok(play("van-cua-b").ok);
    assert.deepEqual(JSON.parse(localStorage.getItem("clash-match-history")).matches.map((m) => m.id), ["van-cua-b"]);
  });
  delete globalThis.sessionStorage;
  history.resetHistoryFallback();
});

await test("đăng ký tới nơi mà mất câu trả lời: đăng nhập lại không xoá dữ liệu đang có trên máy", async () => {
  const name = "matloi01";
  const local = { "clash-stars": "70", "clash-owned": J(["rong-con"]) };
  const reach = async (first) => (await first(), (await loginCore(sql, { username: name, password: "matkhau1" })).account);
  const account = await reach(() => registerCore(sql, { username: name, password: "matkhau1", confirm: "matkhau1", email: `${name}@x.co`, playerId: "" }));
  const after = onData(local, () => (store.triedRegister(` ${name.toUpperCase()} `), store.afterLogin(account))).data;
  assert.deepEqual([after["clash-stars"], after["clash-owned"]], ["70", J(["rong-con"])]);
  assert.equal(after.cbreg, undefined);
  // Rồi lên kho được.
  const d = { data: Object.fromEntries(Object.entries(after).filter(([k]) => k === "clash-stars" || k === "clash-owned")), meta: { user: "x", rev: 0, base: {} } };
  assert.ok(await syncRun({ read: () => ({ ...d.data }), write: (k, v) => (d.data[k] = v), loadMeta: () => structuredClone(d.meta), saveMeta: (m) => (d.meta = structuredClone(m)), send: (push) => pushState(sql, name, structuredClone(push)) }));
  assert.equal((await readState(sql, name)).data["clash-stars"], "70");
  // Tài khoản khác, hoặc tài khoản đã có dữ liệu trên kho: vẫn theo kho như cũ.
  assert.equal(onData(local, () => (store.triedRegister("nguoikhac"), store.afterLogin(account))).data["clash-stars"], undefined);
  const used = (await loginCore(sql, { username: name, password: "matkhau1" })).account;
  assert.equal(onData({ "clash-stars": "1" }, () => (store.triedRegister(name), store.afterLogin(used))).data["clash-stars"], "70");
});

await server.close();
console.log(failed ? `${failed} bài hỏng` : "đạt hết");
process.exit(failed ? 1 : 0);
