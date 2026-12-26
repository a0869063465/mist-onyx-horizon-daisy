// Súng phóng lựu bắn vào người chơi (chủ game báo 26/12): kéo quái hàng trước lên đỡ được, cả khi quái đó dính đạn lạc.
// Chạy: UI_PORT=<cổng máy chủ thử> node scripts/sung-phong-luu-ui.mjs
import assert from "node:assert/strict";
import { board, dragTo, loadRules, openMatch, until } from "./ui-san.mjs";

const { duel: D } = await loadRules("duel");
const tough = { hp: 40, maxHp: 40, def: 0, mdef: 0 };
/** Đạn đã rải với mầm đầu tiên mà `want(người bị trúng, sân bị bắn)` đúng; quyền đang ở bên bị bắn. */
function rolled(theirs, want) {
  const s = board(D, { 0: ["may-nem-bom-hinh-nhen"] }, theirs);
  const fired = D.declareSkill(s, s.players[0].field[0].uid, null, 0);
  const staged = D.stageHold(fired);
  for (let seed = 1; seed < 400; seed += 1) {
    const sure = D.confirmStage(staged, seed);
    if (want(D.spreadHits(sure) ?? [], sure.players[1].field)) return { sure, steps: [s, fired, sure] };
  }
  throw new Error("không tìm được mầm phù hợp");
}
const one = { 0: ["khong-lo-mot-mat", tough] };
const free = rolled({ ...one, 1: ["may-chem", tough] }, (hits, field) => hits.length === 2 && hits.includes("face:1") && !hits.includes(field[1].uid));
const stray = rolled(one, (hits) => hits.length === 2);
const clean = rolled(one, (hits) => hits.length === 1 && hits[0] === "face:1");
const scenes = [
  { name: "quái không dính đạn, thả lên đường đạn", slot: 1, drop: "lane", ...free },
  { name: "quái không dính đạn, thả lên icon Súng phóng lựu", slot: 1, drop: "icon", ...free },
  { name: "1 quái và nó dính đạn lạc, thả lên đường đạn", slot: 0, drop: "lane", ...stray },
  { name: "1 quái và nó dính đạn lạc, thả lên icon Súng phóng lựu", slot: 0, drop: "icon", ...stray },
  { name: "chỉ trúng người, thả lên icon Súng phóng lựu", slot: 0, drop: "icon", ...clean },
];
/** Điểm trên đường đạn vào người chơi, đoạn đã qua khỏi các lá trên sân (đọc `branchLanes` của trang trận). */
const lanePoint = (page) =>
  page.evaluate(() => {
    const el = document.querySelector(".board");
    const key = Object.keys(el).find((k) => k.startsWith("__reactFiber"));
    for (let f = el[key]; f; f = f.return)
      for (let h = f.memoizedState; h; h = h.next) {
        const list = h.memoizedState?.current;
        if (!Array.isArray(list) || !list[0]?.hit || !list[0]?.pts) continue;
        const pts = list.find((lane) => lane.hit === "face:1")?.pts;
        const rect = el.getBoundingClientRect();
        const way = (pts ?? []).map((pt) => ({ x: rect.left + (pt.x / 100) * rect.width, y: rect.top + (pt.y / 100) * rect.height }));
        return way.find((pt) => pt.y > rect.top + rect.height * 0.78) ?? null;
      }
    return null;
  });
const middle = async (page, sel) => {
  const box = await page.locator(sel).first().boundingBox({ timeout: 1000 }).catch(() => null);
  return box && box.width > 0 ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : null;
};
let failed = 0;
for (const [at, scene] of scenes.entries()) {
  const { browser, page, set, get, shot: photo, errors } = await openMatch(scene.steps[0]);
  try {
    // Đi đủ các bước như trận thật: bắn, đạn rải xong.
    for (const step of scene.steps.slice(1)) {
      await set(step);
      await page.waitForTimeout(1000);
    }
    const guard = scene.sure.players[1].field[scene.slot].uid;
    const to = await until(page, () => (scene.drop === "lane" ? lanePoint(page) : middle(page, "[data-react]")));
    await page.waitForTimeout(1500);
    const from = await until(page, () => middle(page, `[data-uid="${guard}"]`));
    await photo(`luu-${at + 1}-truoc-keo`);
    assert.ok(to && from, "không thấy đường đạn hoặc icon Súng phóng lựu");
    await dragTo(page, from, to);
    await page.waitForTimeout(1500);
    await photo(`luu-${at + 1}-tha-tay`);
    const now = await get();
    const stands = now.hold?.blocker === guard || (now.hold?.covers ?? []).some((row) => row.blocker === guard && row.target === "face:1");
    assert.ok(stands, `không đỡ được (${now.live})`);
    assert.deepEqual(errors, []);
    console.log("PASS", scene.name);
  } catch (error) {
    failed += 1;
    console.log("FAIL", scene.name, "|", error.message);
  }
  await browser.close();
}
process.exit(failed ? 1 : 0);
