// Bảng chú thích khi bấm icon trên dòng chảy (.rx-tip) không được tràn ra ngoài màn hình (khung 412x915).
// Cần dev server đang chạy. Chạy: node scripts/rx-tip-man-ui.mjs [địa chỉ=http://127.0.0.1:8080]
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const URL_BASE = process.argv[2] ?? "http://127.0.0.1:8080";
const require = createRequire(`${process.cwd()}/package.json`);
const { chromium } = require("playwright");
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true, include: [] }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");

const deck = { monsters: Array(8).fill("linh-chien-da-khong-lo"), spells: [] };
let s = D.createDuel(deck, "test", deck);
s = D.testGrant(s, 0, "linh-chien-da-khong-lo", true);
s = D.testGrant(s, 1, "linh-chien-da-khong-lo", true);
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
const tap = async (selector) => {
  const box = await page.locator(selector).first().boundingBox({ timeout: 15000 });
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(900);
};
await tap('[data-slot="0-0"]');
await tap(".unit-act.is-attack");
await tap('[data-slot="1-0"]');
await page.waitForTimeout(800);
await tap(".rx-icon");
await page.waitForSelector(".rx-tip", { timeout: 10000 });
await page.waitForTimeout(600);
const tip = await page.locator(".rx-tip").boundingBox();
await page.screenshot({ path: process.env.SHOT ?? "/dev/null", type: "png" }).catch(() => {});
await browser.close();
await server.close();
const ok = tip.x >= 0 && tip.x + tip.width <= 412;
console.log(`${ok ? "ĐẠT" : "HỎNG"}: bảng chú thích từ ${Math.round(tip.x)} đến ${Math.round(tip.x + tip.width)}`);
process.exit(ok ? 0 : 1);
