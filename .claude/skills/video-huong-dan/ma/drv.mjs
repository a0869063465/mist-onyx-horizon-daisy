import { createRequire } from "node:module";
import http from "node:http"; import fs from "node:fs";
const req = createRequire("/home/user/mist-onyx-horizon-daisy/package.json");
const { chromium } = req("playwright");
const DPR = +(process.env.DPR || 1), PORT = +(process.env.PORT || 9911);
const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required", `--window-size=${Math.round(424 * DPR)},${Math.round(928 * DPR)}`, `--force-device-scale-factor=${DPR}`, "--hide-scrollbars", "--mute-audio"] });
const c = await b.newContext({ viewport: null });
await c.route((u) => !u.host.startsWith("127.0.0.1") || u.pathname.startsWith("/_serverFn"), (r) => r.abort());
await c.addInitScript(() => { localStorage.setItem("clash-account", JSON.stringify({ token: "quay-video-quay-video", username: "quayvideo", playerId: "000001", displayName: "Người chơi", avatar: null })); });
const p = await c.newPage(); p.setDefaultNavigationTimeout(120000); p.on("pageerror", (e) => console.log("ERR", e.message));
await c.addInitScript(fs.readFileSync(new URL("./warp.js", import.meta.url), "utf8"));
await c.route(/\/src\/lib\/brain-client\.ts/, (r) => r.fulfill({ contentType: "text/javascript", body: `export function think(){ return new Promise(()=>{}); }` }));
await c.addInitScript(() => { try { sessionStorage.setItem("clash-mode", "ai"); } catch {} });
await c.addInitScript(fs.readFileSync(new URL("./lab.js", import.meta.url), "utf8"));
const cdp = await c.newCDPSession(p);
await cdp.send("Animation.enable");
const S = { frames: [], rec: false };
cdp.on("Page.screencastFrame", (f) => {
  cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  if (!S.rec || S.stepping || f.metadata.timestamp < S.b0) return;
  const n = String(S.frames.length).padStart(5, "0");
  fs.writeFile(`${S.dir}/${n}.jpg`, Buffer.from(f.data, "base64"), () => {});
  S.frames.push(S.map(f.metadata.timestamp));
});
S.map = (r) => S.v0 + (r - S.b0) * h.rate; // giây thật -> giây của trận
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const h = {
  wait,
  rate: 1,
  async setRate(r) { h.rate = r; await p.evaluate((r) => window.__setRate(r), r); await cdp.send("Animation.setPlaybackRate", { playbackRate: r }); },
  vw: (ms) => wait(ms / h.rate),
  async start(dir) { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); S.dir = dir; S.frames = []; S.marks = []; S.b0 = Date.now() / 1000; S.v0 = 0; S.stepping = false; S.rec = true; await cdp.send("Page.stopScreencast").catch(() => {}); await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, everyNthFrame: 1, maxWidth: 4000, maxHeight: 4000 }); },
  mark(name) { S.marks.push([name, S.map(Date.now() / 1000)]); },
  async stop() { await cdp.send("Page.stopScreencast"); S.rec = false; await wait(300); fs.writeFileSync(`${S.dir}/meta.json`, JSON.stringify({ rate: 1, t: S.frames, marks: S.marks })); return S.frames.length; },
  duel: () => p.evaluate(() => JSON.parse(sessionStorage.getItem("clash-test-duel"))),
  async load(d) { if (d) await p.evaluate((s) => sessionStorage.setItem("clash-test-duel", s), JSON.stringify(d)); await h.setRate(1); await p.reload({ waitUntil: "load" }); },
};
const AF = Object.getPrototypeOf(async function () {}).constructor;
http.createServer((q, s) => { let t = ""; q.on("data", (x) => (t += x)); q.on("end", async () => { try { const r = await new AF("p", "c", "cdp", "h", "fs", "S", fs.readFileSync("hh.js", "utf8") + t)(p, c, cdp, h, fs, S); s.end(typeof r === "string" ? r : JSON.stringify(r) ?? "ok"); } catch (e) { s.end("ERR " + e.stack); } }); }).listen(PORT, "127.0.0.1");
console.log("up");
h.fresh = async () => {
  await h.setRate(1).catch(() => {}); await p.goto("http://127.0.0.1:8080/play", { waitUntil: "load" }); await p.waitForSelector("text=THAY THẾ", { timeout: 90000 });
  for (let i = 0; i < 20 && (await p.locator("text=THAY THẾ").count()); i++) { await wait(1500); await p.mouse.click(212, 640); }
  for (let i = 0; i < 20; i++) { await wait(1000); const y = p.locator("button:text-is('Có')"); if (await y.count()) { await y.first().click(); await wait(1500); break; } }
  await p.evaluate(() => window.__lab.mods().then(() => 1));
};
h.shot = async (n = "s") => { await p.screenshot({ path: `/tmp/claude-0/s/916570603297/scratchpad/vid/w2/${n}.png` }); };
