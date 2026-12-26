// Thử tài khoản chung bằng hai trình duyệt thật (hai máy). Cần server thử đang chạy, KHÔNG có DATABASE_URL:
//   env -u DATABASE_URL npx vite dev --host 127.0.0.1 --port 8099    rồi    node scripts/dong-bo-trinh-duyet.cjs 8099
// Dòng "lỗi trang ... hydrating" là có sẵn: cổng đăng nhập chuyển trang lúc đang dựng, React tự làm lại.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const URL0 = "http://127.0.0.1:" + (process.argv[2] ?? 8099);
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (tag) => { const c = await browser.newContext({ viewport: { width: 424, height: 928 }, hasTouch: true }); c.on("page", (p) => p.on("pageerror", (e) => errors.push(`${tag}: ${e.message}`))); c.setDefaultTimeout(20000); return c; };
  const open = async (c, path) => { const p = await c.newPage(); await p.goto(URL0 + path, { waitUntil: "domcontentloaded" }); await p.waitForTimeout(2500); return p; };
  const step = async (name, fn) => { try { await fn(); console.log("ok  ", name); } catch (e) { console.log("FAIL", name, "\n   ", e.message.slice(0, 600)); process.exitCode = 1; } };
  const mod = (p, fn, arg) => p.evaluate(`(async()=>{const m={};for(const k of ["account","account-store","account-sync","deck-book","match-history","shop"])Object.assign(m,await import("/src/lib/"+k+".ts"));return (${fn})(m,${JSON.stringify(arg ?? null)})})()`);
  const ls = (p, k) => p.evaluate((k) => localStorage.getItem(k), k);
  const reg = (p, name) => mod(p, `async(m,u)=>{const r=await m.registerAccount({data:{username:u,password:"matkhau1",confirm:"matkhau1",email:u+"@x.co",playerId:""}});if(!r.ok)throw new Error(r.error);m.afterRegister(r.account);const s=await m.saveCharacter({data:{token:r.account.token,displayName:u,avatar:null}});m.afterCharacter(u,null);await m.syncNow();return s}`, name);
  const u1 = "web" + Date.now().toString(36), u2 = "wex" + Date.now().toString(36);
  const [A, B] = [await mk("A"), await mk("B")];
  const [a, b] = await Promise.all([open(A, "/start"), open(B, "/start")]);

  await step("đăng ký ở máy A, đăng nhập bằng màn thật ở máy B", async () => {
    await reg(a, u1);
    await mod(a, `async(m)=>{localStorage.setItem("clash-stars","42");return m.syncFresh()}`);
    const fill = async (label, text) => { await b.getByText(label, { exact: true }).first().click(); await b.locator("input").first().fill(text); await b.keyboard.press("Enter"); await b.waitForTimeout(200); };
    await fill("Tên đăng nhập", u1); await fill("Mật khẩu", "matkhau1");
    await b.waitForTimeout(500);
    if (!(await ls(b, "clash-account"))) await b.locator("button.auth-btn").first().click().catch(() => {});
    await b.waitForFunction(() => localStorage.getItem("clash-account"));
    assert.equal(await ls(b, "clash-stars"), "42");
  });

  await step("màn Bộ bài đang mở ở A, B xếp lại bộ: A sửa tiếp trên màn đó không đè bộ của B", async () => {
    await a.goto(URL0 + "/deck"); await a.waitForTimeout(3000);
    const made = await mod(b, `async(m)=>{await m.syncNow();const k=m.loadBook();const d=k.decks.find(x=>x.n===k.active)??k.decks[0];d.monsters=d.monsters.slice(1);d.at=Date.now();d.name="Bo cua B";m.saveBook(k);return [await m.syncFresh(),d.monsters.length]}`);
    assert.equal(made[0], true);
    assert.equal(await mod(a, `(m)=>m.syncNow()`), true);
    await a.waitForTimeout(800);
    await a.getByText("Phù thuỷ tí hơn").first().click(); await a.waitForTimeout(800);
    await a.getByLabel("Bỏ 1 bản khỏi bộ").first().click(); await a.waitForTimeout(500);
    await a.goto(URL0 + "/tune"); await a.waitForTimeout(1500);
    const got = await mod(a, `async(m)=>{await m.syncFresh();const k=m.loadBook();const d=k.decks.find(x=>x.name==="Bo cua B");return [k.decks.length,d&&d.monsters.length]}`);
    const other = await mod(b, `async(m)=>{await m.syncNow();const k=m.loadBook();const d=k.decks.find(x=>x.name==="Bo cua B");return [k.decks.length,d&&d.monsters.length]}`);
    assert.equal(got[1], made[1] - 1, "phải còn đủ cả lá B bỏ lẫn lá A bỏ"); assert.deepEqual(got, other);
  });

  let t2;
  await step("mất mạng lúc đăng xuất: không dọn máy", async () => {
    await a.goto(URL0 + "/tune"); await a.waitForTimeout(2500);
    await a.evaluate(() => localStorage.setItem("clash-stars", "43"));
    await a.evaluate('import("/src/lib/account-store.ts").then(async(m)=>{await import("/src/lib/account-sync.ts");await import("/src/lib/account.ts");window.__store=m})');
    await A.setOffline(true);
    const r = await mod2(a); assert.equal(r.ok, false);
    assert.equal(await ls(a, "clash-stars"), "43"); assert.ok(await ls(a, "clash-account"));
    await A.setOffline(false);
  });
  async function mod2(p) { return p.evaluate(() => window.__store.logoutDevice()); }
  await step("có mạng lại, đăng xuất: máy sạch, tab kia của A cũng về màn đăng nhập, ván không lọt sang tài khoản sau", async () => {
    t2 = await open(A, "/deck");
    await mod(a, `async(m)=>{localStorage.setItem("clash-match-history",JSON.stringify({version:1,matches:[]}));return 1}`);
    const r = await mod2(a); assert.equal(r.ok, true, JSON.stringify(r));
    assert.equal(await ls(a, "clash-stars"), null); assert.equal(await ls(a, "clash-account"), null);
    await t2.waitForTimeout(4000);
    assert.match(t2.url(), /\/start/);
    await a.goto(URL0 + "/start"); await a.waitForTimeout(1500);
    await reg(a, u2);
    const state = await mod(a, `(m)=>[m.loadStars?.(),localStorage.getItem("clash-stars"),m.loadMatchHistory(localStorage).length]`);
    assert.notEqual(state[1], "43"); 
  });
  await step("thay đổi cuối trước lúc đăng xuất vẫn tới máy B", async () => {
    assert.equal(await mod(b, `async(m)=>{await m.syncNow();return localStorage.getItem("clash-stars")}`), "43");
  });
  await step("đọc phiên của người khác qua server function: phiên sai thì từ chối", async () => {
    assert.deepEqual(await mod(a, `(m)=>m.syncAccount({data:{token:"0".repeat(64),rev:0,set:{},del:[],id:"a.b"}})`).then((r) => r.error), "phien");
  });
  // Máy A nhận bản của B rồi còn phải gửi thêm một lượt; giữ lượt đó 5 giây và bấm trong lúc chờ: tên B đặt phải còn.
  await Promise.all(["/deck", "/modes"].map((path) => step(`sửa trên ${path} lúc đồng bộ chưa xong: không đè bản vừa kéo về`, async () => {
    const [C, D] = [await mk("C"), await mk("D")];
    const [c, d] = await Promise.all([open(C, "/start"), open(D, "/start")]);
    const u = "wt" + path.slice(1, 3) + Date.now().toString(36);
    await reg(c, u);
    await c.goto(URL0 + path); await c.waitForTimeout(3000); await mod(c, `(m)=>m.syncFresh()`);
    await mod(d, `async(m,u)=>{const r=await m.loginAccount({data:{username:u,password:"matkhau1"}});m.afterLogin(r.account);const k=m.loadBook();k.decks[0].name="Ten cua B";k.decks[0].at=Date.now();m.saveBook(k);return m.syncFresh()}`, u);
    let posts = 0;
    await c.route("**/_serverFn/**", async (route) => { if (!(route.request().postData() ?? "").includes("clash-hints")) return route.continue(); posts += 1; if (posts === 2) await new Promise((r) => setTimeout(r, 5000)); await route.continue(); });
    await c.evaluate(() => localStorage.setItem("clash-hints", '{"x":1}'));
    const done = mod(c, `(m)=>m.syncNow()`);
    await c.waitForTimeout(1500);
    assert.equal(posts, 2, "phải đang chờ lượt gửi thứ hai");
    if (path === "/modes") await c.getByLabel("Bộ bài mới").first().click();
    else { await c.getByText("Phù thuỷ tí hơn").first().click(); await c.waitForTimeout(500); await c.getByLabel("Bỏ 1 bản khỏi bộ").first().click(); }
    await done; await c.unroute("**/_serverFn/**");
    await c.goto(URL0 + "/tune"); await c.waitForTimeout(1500); await mod(c, `(m)=>m.syncFresh()`);
    assert.equal(await mod(d, `async(m)=>{await m.syncNow();return m.loadBook().decks[0].name}`), "Ten cua B");
  })));
  await step("mất mạng lúc bấm Đăng nhập: có báo, nút bấm lại được", async () => {
    const E = await mk("E"), e = await open(E, "/start");
    const fill = async (label, text) => { await e.getByText(label, { exact: true }).first().click(); await e.locator("input").first().fill(text); await e.keyboard.press("Enter"); await e.waitForTimeout(200); };
    await E.setOffline(true);
    await fill("Tên đăng nhập", "matmang1"); await fill("Mật khẩu", "matkhau1");
    if (!(await e.locator(".auth-msg").count())) await e.getByAltText("Đăng nhập", { exact: true }).click();
    await e.getByText("Không kết nối được máy chủ, thử lại sau.").waitFor({ timeout: 5000 });
    if (process.env.ANH) await e.screenshot({ path: process.env.ANH });
    assert.equal(await e.locator("button.auth-btn").first().isEnabled(), true);
  });
  console.log("lỗi trang:", [...new Set(errors)].slice(0, 6));
  await browser.close();
})();
