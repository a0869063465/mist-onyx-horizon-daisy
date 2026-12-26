// Màn đăng nhập: sân khấu phải đúng tỉ lệ ảnh mẫu 841 × 1870 và phủ kín bề ngang khung 412x915.
// Cần dev server đang chạy. Chạy: node scripts/man-dang-nhap-ui.mjs [địa chỉ=http://127.0.0.1:8080]
import { createRequire } from "node:module";

const URL_BASE = process.argv[2] ?? "http://127.0.0.1:8080";
const require = createRequire(`${process.cwd()}/package.json`);
const { chromium } = require("playwright");

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true });
await context.route(/\.(mp4|webm|mp3)(\?.*)?$/, (route) => route.abort());
const page = await context.newPage();
await page.goto(`${URL_BASE}/start`, { timeout: 90000 });
await page.waitForSelector(".auth-stage", { timeout: 60000 });
await page.waitForSelector(".load-screen", { state: "detached", timeout: 120000 }).catch(() => {});
await page.waitForTimeout(2000);
const box = await page.locator(".auth-stage").boundingBox();
await browser.close();
const ok = box.x <= 1 && box.width >= 410 && Math.abs(box.width / box.height - 841 / 1870) < 0.002;
console.log(`${ok ? "ĐẠT" : "HỎNG"}: sân khấu từ ${box.x.toFixed(1)}, ${box.width.toFixed(1)} × ${box.height.toFixed(1)}`);
process.exit(ok ? 0 : 1);
