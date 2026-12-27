// Bộ cài ngoại tuyến không được tải tranh chấp với màn tải ở lần đầu.
// Chạy: node --experimental-strip-types scripts/cai-ngoai-tuyen-rules.mjs
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { markGameLoaded, whenSafeToSync } from "../src/lib/offline-start.ts";

const tick = () => new Promise((resolve) => setTimeout(resolve, 10));

let went = false;
await whenSafeToSync(async () => true);
void whenSafeToSync(async () => false).then(() => (went = true));
await tick();
assert.equal(went, false, "máy chưa cài: phải chờ màn tải");
markGameLoaded();
await tick();
assert.equal(went, true, "màn tải xong: đăng ký");

const app = readFileSync(new URL("../src/components/offline-app.tsx", import.meta.url), "utf8");
assert.ok(app.indexOf("whenSafeToSync(installed)") < app.indexOf('register("/sw.js")'), "đăng ký phải đi sau whenSafeToSync");
assert.match(readFileSync(new URL("../src/components/game/load-screen.tsx", import.meta.url), "utf8"), /markGameLoaded\(\)/);
console.log("cai-ngoai-tuyen-rules: đạt");
