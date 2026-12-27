// Tấn công thần tốc: chọn quái đồng minh xong, nút hành động không được đè lên dòng hướng dẫn (khung 412x915).
// Cần dev server đang chạy. Chạy: node scripts/huong-dan-phep-che-ui.mjs [địa chỉ=http://127.0.0.1:8080]
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const URL_BASE = process.argv[2] ?? "http://127.0.0.1:8080";
const require = createRequire(`${process.cwd()}/package.json`);
const { chromium } = require("playwright");
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true, include: [] }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");

const mine = ["khong-lo-mot-mat", "phu-thuy-ti-hon", "rong-con"];
const deck = { monsters: mine, spells: ["tan-cong-than-toc"] };
let s = D.createDuel(deck, "test", deck);
for (const id of mine) s = D.testGrant(s, 0, id, true);
s = D.testGrant(s, 1, mine[0], true);
s = { ...s, players: s.players.map((p) => ({ ...p, hand: [], reserve: [], tolls: [] })) };
s = D.testGrant(s, 0, "tan-cong-than-toc", false);
s = { ...s, opening: false, opener: null, turn: 0, round: 0, clock: 4 };

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true });
await context.addInitScript((duel) => {
  localStorage.setItem("clash-no-gate", "1");
  if (!sessionStorage.getItem("clash-test-duel")) sessionStorage.setItem("clash-test-duel", duel);
  sessionStorage.setItem("clash-mode", "test");
}, JSON.stringify(s));
await context.route(/\.(mp4|webm|mp3)(\?.*)?$/, (route) => route.abort());
const page = await context.newPage();
await page.goto(`${URL_BASE}/play`, { timeout: 90000 });
await page.waitForSelector("section.board", { timeout: 60000 });
await page.waitForSelector(".load-screen", { state: "detached", timeout: 120000 });
await page.waitForTimeout(2500);
const tap = async (locator, dy) => {
  const box = await locator.boundingBox({ timeout: 15000 });
  await page.touchscreen.tap(box.x + box.width / 2, box.y + (dy ?? box.height / 2));
  await page.waitForTimeout(1500);
};
await tap(page.locator(".hand-card.is-spell").first(), 30);
await tap(page.getByRole("button", { name: /Dùng phép/ }).first());
for (let i = 0; i < 3; i += 1) {
  const ok = page.getByRole("button", { name: /Dùng phép|^OK/ }).first();
  if (!(await ok.count())) break;
  await tap(ok);
}
await tap(page.locator('[data-slot="0-1"]'));
await page.waitForSelector(".unit-act", { timeout: 10000 });
const text = await page.locator(".aim-mark-text").boundingBox();
const acts = await page.locator(".unit-act").evaluateAll((list) => list.map((e) => e.getBoundingClientRect().toJSON()));
if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
await browser.close();
await server.close();
const hit = acts.filter((a) => a.left < text.x + text.width && a.right > text.x && a.top < text.y + text.height && a.bottom > text.y);
console.log(`${hit.length ? "HỎNG" : "ĐẠT"}: chữ ${Math.round(text.y)}-${Math.round(text.y + text.height)}, ${acts.length} nút, đè ${hit.length}`);
process.exit(hit.length ? 1 : 0);
