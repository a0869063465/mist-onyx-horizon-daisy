// Đồ dùng chung cho bài thử: dựng thế cờ bằng duel.ts thật; bài giao diện thì nạp thẳng thế cờ vào trang trận (Playwright, khung
// 412x915). Bài giao diện cần game đang chạy ở máy này (vite dev hoặc bản build), rồi UI_PORT=<cổng> node scripts/<bài>-ui.mjs.
// UI_SHOT=<thư mục> thì chụp ảnh từng bước.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(`${process.cwd()}/package.json`);
const PORT = process.env.UI_PORT ?? "8080";

/** Luật thật: gộp các tệp `src/lib/<tên>.ts` thành một mô-đun chạy trong Node (nhẹ hơn dựng cả máy chủ Vite). */
export async function loadRules(...names) {
  const { build } = await import(pathToFileURL(require.resolve("rolldown")).href);
  const dir = mkdtempSync(join(tmpdir(), "luat-"));
  try {
    const src = join(process.cwd(), "src");
    writeFileSync(join(dir, "vao.ts"), names.map((name) => `export * as ${name} from ${JSON.stringify(join(src, "lib", `${name}.ts`))};`).join("\n"));
    const file = join(dir, "ra.mjs");
    await build({ input: join(dir, "vao.ts"), platform: "node", resolve: { alias: { "@": src } }, output: { file, format: "esm", codeSplitting: false }, logLevel: "silent" });
    return await import(pathToFileURL(file).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Trận Test với quái đặt sẵn: mine / theirs = { ô: [mã lá, chỉ số thêm] }; `both` sửa cả hai người chơi. */
export function board(D, mine, theirs, extra = {}, both = {}) {
  const deck = { monsters: ["khong-lo-mot-mat", "may-chem", "rong-con", "khong-lo-mot-mat", "may-chem"], spells: ["hap-thu-ma-phap", "vong-xoay-bao-ho"] };
  let s = D.createDuel(deck, "test");
  for (const [side, spots] of [[0, mine], [1, theirs]]) {
    const field = Array(6).fill(null);
    for (const [slot, [id, stats]] of Object.entries(spots)) {
      s = D.testGrant({ ...s, players: s.players.map((p, i) => (i === side ? { ...p, field: Array(6).fill(null) } : p)) }, side, id, true);
      field[Number(slot)] = { ...s.players[side].field[0], dim: false, ...(Number(slot) >= 3 ? { row: "back" } : {}), ...(stats ?? {}) };
    }
    s = { ...s, players: s.players.map((p, i) => (i === side ? { ...p, field } : p)) };
  }
  const players = s.players.map((p) => ({ ...p, orb: 5, stars: 6, hp: 20, hand: [], tolls: [], reserve: [], ...both }));
  return { ...s, players, turn: 0, round: 0, clock: 5, opening: false, opener: undefined, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, ...extra };
}

/** Ô nhớ giữ trận trong trang (hook `useState` của play.tsx). */
const HOOK = `(() => {
  const el = document.querySelector(".board");
  const key = el && Object.keys(el).find((k) => k.startsWith("__reactFiber"));
  for (let f = key ? el[key] : null; f; f = f.return) {
    for (let h = f.memoizedState; h; h = h.next) {
      const v = h.memoizedState;
      if (v && v.players && v.mode && h.queue && h.queue.dispatch) return h;
    }
  }
  return null;
})()`;

/** Mở trang trận Test ở thế cờ `first`. */
export async function openMatch(first) {
  const pw = await import(pathToFileURL(require.resolve("playwright")).href);
  const chromium = pw.chromium ?? pw.default.chromium;
  const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
  const page = await (await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1 })).newPage();
  page.setDefaultTimeout(30000);
  page.setDefaultNavigationTimeout(240000);
  // Chỉ nói chuyện với máy này, không gọi ra ngoài.
  await page.route((url) => url.hostname !== "localhost", (route) => route.fulfill({ status: 204 }));
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`http://localhost:${PORT}/start`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  await page.evaluate((duel) => {
    localStorage.setItem("clash-no-gate", "1");
    localStorage.setItem("clash-starter-v1", "1");
    sessionStorage.setItem("clash-mode", "test");
    sessionStorage.setItem("clash-test-duel", JSON.stringify(duel));
  }, first);
  await page.goto(`http://localhost:${PORT}/play`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".board", { timeout: 240000 });
  await page.waitForFunction(() => !document.querySelector(".load-screen"), null, { timeout: 240000 });
  await page.waitForTimeout(1000);
  return {
    browser,
    page,
    errors,
    /** Đưa trang sang thế cờ khác, như luật vừa trả về. */
    set: (duel) => page.evaluate(([next, hook]) => (0, eval)(hook).queue.dispatch(next), [duel, HOOK]),
    get: () => page.evaluate((hook) => JSON.parse(JSON.stringify((0, eval)(hook).memoizedState)), HOOK),
    shot: async (name) => {
      if (process.env.UI_SHOT) await page.screenshot({ path: `${process.env.UI_SHOT}/${name}.png` });
    },
  };
}

/** Chờ tới khi `ready()` có kết quả (máy thử chậm thì chờ lâu hơn), quá `ms` thì trả null. */
export async function until(page, ready, ms = 45000) {
  for (let left = ms; left > 0; left -= 300) {
    const got = await ready();
    if (got) return got;
    await page.waitForTimeout(300);
  }
  return null;
}

/** Kéo như ngón tay: trượt ngay (giữ yên một nhịp là trang mở ô ghi chú lỗi), thả. */
export async function dragTo(page, from, to) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (const part of [0.5, 0.9, 1]) await page.mouse.move(from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part);
  await page.mouse.up();
}
