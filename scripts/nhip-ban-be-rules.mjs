// Nhịp bạn bè không tính lại bộ sưu tập giữa trận. node --experimental-strip-types scripts/nhip-ban-be-rules.mjs
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { matchCached } from "../src/lib/match-cache.ts";

let runs = 0;
const last = {};
const compute = () => ++runs;
assert.equal(matchCached(true, last, compute), 1, "vào thẳng trận: tính một lần");
assert.equal(matchCached(true, last, compute), 1, "trong trận: dùng lại");
assert.equal(matchCached(false, last, compute), 2, "ngoài trận: tính lại");
assert.equal(matchCached(true, last, compute), 2);
assert.match(readFileSync(new URL("../src/components/friend-pulse.tsx", import.meta.url), "utf8"), /matchCached\(path === "\/play"/);
console.log("nhip-ban-be-rules: đạt");
