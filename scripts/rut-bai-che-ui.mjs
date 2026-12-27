// Lá vừa rút hiện to giữa màn: bảng mô tả phải nằm trên lá, không để lá đè lên chữ (khung 412x915).
// Cần dev server đang chạy. Chạy: node scripts/rut-bai-che-ui.mjs [địa chỉ=http://127.0.0.1:8080]
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const URL_BASE = process.argv[2] ?? "http://127.0.0.1:8080";
const require = createRequire(`${process.cwd()}/package.json`);
const { chromium } = require("playwright");
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true, include: [] }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");

// Phù Thuỷ Áo Đen có mô tả dài nhất trong các quái hay rút.
const deck = { monsters: Array(8).fill("nha-ao-thuat-bong-toi"), spells: [] };
let s = D.createDuel(deck, "test", deck);
s = { ...s, opening: false, opener: null, turn: 0, round: 0, clock: 4, players: s.players.map((p) => ({ ...p, hand: [], reserve: [], tolls: [], draws: 0 })) };

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true });
await context.addInitScript((duel) => {
  localStorage.setItem("clash-no-gate", "1");
  sessionStorage.setItem("clash-mode", "test");
  sessionStorage.setItem("clash-test-duel", duel);
}, JSON.stringify(s));
await context.route(/\.(mp4|webm|mp3)(\?.*)?$/, (route) => route.abort());
const page = await context.newPage();
await page.goto(`${URL_BASE}/play`, { timeout: 90000 });
await page.waitForSelector("section.board", { timeout: 60000 });
await page.waitForSelector(".load-screen", { state: "detached", timeout: 120000 });
await page.waitForTimeout(2500);
const pile = await page.locator(".face-pile").boundingBox();
await page.touchscreen.tap(pile.x + pile.width / 2, pile.y + pile.height / 2);
await page.waitForSelector(".is-draw .hand-peek", { timeout: 15000 });
await page.waitForTimeout(2000);
const peek = await page.locator(".is-draw .hand-peek").boundingBox();
const card = await page.locator(".is-draw .card-show").boundingBox();
await browser.close();
await server.close();
const ok = peek.y + peek.height <= card.y;
console.log(`${ok ? "ĐẠT" : "HỎNG"}: bảng mô tả đáy ${Math.round(peek.y + peek.height)}, lá đỉnh ${Math.round(card.y)}`);
process.exit(ok ? 0 : 1);
