// Bài nhạc đầu chỉ được tải một lần (màn tải); trình phát không tự tải thêm. node scripts/nhac-tai-mot-lan-rules.mjs
import assert from "node:assert";
import { readFileSync } from "node:fs";

const music = readFileSync(new URL("../src/components/menu-music.tsx", import.meta.url), "utf8");
assert.match(music, /audio\.preload = "none"/);
assert.doesNotMatch(music, /preload = "auto"/);
assert.match(readFileSync(new URL("../src/lib/preload.ts", import.meta.url), "utf8"), /clip\(FIRST_TRACK\)/);
console.log("nhac-tai-mot-lan-rules: đạt");
assert.match(music, /if \(waiting\(audio\)\) return;/);
assert.match(music, /audio\.paused && !waiting\(audio\)/);
