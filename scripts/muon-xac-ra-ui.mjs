// Mượn xác hoàn hồn chọn Dực Thần Long Ra (chủ game báo 26/12): bảng vật tế phải nằm trên cùng, bấm được, không kẹt trận.
// Chạy: UI_PORT=<cổng máy chủ thử> node scripts/muon-xac-ra-ui.mjs
import assert from "node:assert/strict";
import { board, loadRules, openMatch } from "./ui-san.mjs";

const { duel: D } = await loadRules("duel");
const base = board(D, { 0: ["rong-con"], 1: ["khong-lo-mot-mat"], 2: ["may-chem"] }, { 0: ["khong-lo-mot-mat"] });
const start = { ...base, players: base.players.map((p, i) => (i === 0 ? { ...p, hand: ["giao-keo-voi-ac-quy", "muon-xac-hoan-hon"], tolls: [false, false], spent: [D.RA, "sau-non"] } : p)) };
let ask = D.castSpell(start, 0, start.players[0].field[0].uid);
for (let i = 0; i < 6 && ask.step === "respond" && !ask.borrowAsk; i += 1) ask = D.passResponse(ask);
assert.ok(ask.borrowAsk?.picks.includes(D.RA), ask.live);

const { browser, page, set, get, shot, errors } = await openMatch(start);
/** Tên các bảng đang mở, và bảng nằm trên cùng tại giữa nút OK. */
const panels = () =>
  page.evaluate(() => {
    const all = [...document.querySelectorAll(".op")].filter((el) => el.querySelector(".op-ok"));
    const box = all[0]?.querySelector(".op-ok")?.getBoundingClientRect();
    const top = box ? document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest(".op") : null;
    const name = (el) => el?.querySelector(".op-title")?.textContent ?? null;
    return { open: all.map(name), top: name(top) };
  });
const pickRa = async () => {
  await page.locator('.pk-card:has(img[src*="duc-than-long-ra"])').click();
  await page.locator(".op-ok").last().click();
  await page.waitForTimeout(700);
};
try {
  await set(ask);
  await page.waitForSelector(".pk-card");
  await page.waitForTimeout(800);
  await pickRa();
  await shot("ra-bang-vat-te");
  const now = await panels();
  console.log("Bảng đang mở:", JSON.stringify(now));
  assert.equal(now.top, "Mượn xác Dực Thần Long Ra", "bảng vật tế nằm dưới bảng khác, không bấm được");
  assert.deepEqual(now.open, ["Mượn xác Dực Thần Long Ra"], "chỉ còn bảng vật tế");
  // Huỷ bảng vật tế thì trở lại bảng chọn quái, chọn lại được.
  await page.locator(".op .rb-cancel").click();
  await page.waitForTimeout(500);
  assert.deepEqual((await panels()).open, ["Mượn xác hoàn hồn"], "huỷ thì về bảng chọn quái");
  await pickRa();
  await page.locator(".pk-card:has(.pk-face-feed)").click();
  await page.locator(".op-ok").click();
  await page.waitForTimeout(1500);
  await shot("ra-len-san");
  const done = await get();
  assert.equal(done.borrowAsk ?? null, null, "hết câu hỏi, trận đi tiếp");
  assert.ok(done.players[0].field.some((mon) => mon?.cardId === D.RA), done.live);
  assert.deepEqual(errors, []);
  console.log("PASS Mượn xác hoàn hồn chọn Ra: bảng vật tế bấm được, Ra ra sân");
} catch (error) {
  console.log("FAIL", error.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
process.exit();
