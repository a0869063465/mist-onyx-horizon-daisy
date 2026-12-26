// Phòng đấu hai người (net-room.ts) trên PGLite: ai được ghi nước đi. node scripts/phong-dau-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

for (const key of Object.keys(process.env)) if (/DATABASE|STORAGE|POSTGRES/.test(key)) delete process.env[key]; // không bao giờ chạy trên kho thật

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "silent", optimizeDeps: { noDiscovery: true } });
const net = await server.ssrLoadModule("/src/lib/net-room.ts");
const { runWithStartContext } = await server.ssrLoadModule("@tanstack/start-storage-context");
const run = (fn, data) => runWithStartContext({ startOptions: {}, contextAfterGlobalMiddlewares: {}, getRouter: () => null, request: new Request("http://x/"), executedRequestMiddlewares: new Set() }, () => fn({ data }));

let failed = 0;
async function test(name, fn) {
  try {
    await fn();
    console.log("ok  ", name);
  } catch (error) {
    failed += 1;
    console.log("FAIL", name, "\n    ", error.message);
  }
}
const deck = { monsters: ["rong-con"], spells: [] };
const main = { mid: "m1", turn: 0, step: "main", winner: null, hold: null, again: null };
async function room(first = main) {
  const { code } = await run(net.openRoom, { deck });
  assert.ok((await run(net.joinRoom, { code, deck })).ok);
  const push = async (seat, duel) => (await run(net.pushDuel, { code, seat, duel: JSON.stringify(duel) })).ok;
  const now = async () => JSON.parse((await run(net.pollRoom, { code, seat: "host" })).duel);
  assert.ok(await push("host", first));
  return { push, now };
}

await test("chưa tới lượt thì không ghi được, kể cả khi bỏ trường winner hoặc ghi số lạ", async () => {
  const { push, now } = await room();
  const { winner: _w, ...no } = main;
  for (const bad of [{ ...main, gian: 1 }, { ...no, gian: 2 }, { ...main, winner: 2 }, { ...main, winner: "0" }, { ...main, winner: false }, null, 5]) assert.equal(await push("guest", bad), false, JSON.stringify(bad));
  assert.deepEqual(await now(), main);
});

await test("người đang đi cũng không ghi được ván thiếu winner", async () => {
  const { push, now } = await room();
  assert.equal(await push("host", { ...main, winner: undefined }), false);
  assert.deepEqual(await now(), main);
});

await test("đường đúng vẫn chạy: đi nước, đầu hàng ngoài lượt, bỏ phiếu chơi lại, mở ván mới", async () => {
  const { push, now } = await room();
  assert.ok(await push("host", { ...main, turn: 1 }));
  assert.equal(await push("host", { ...main, turn: 1 }), false);
  assert.ok(await push("guest", { ...main, turn: 0 }));
  assert.equal(await push("guest", { ...main, winner: 1 }), false, "không tự xử thắng ngoài lượt");
  assert.ok(await push("guest", { ...main, step: "over", winner: 0 }), "đầu hàng lúc nào cũng được");
  assert.ok(await push("guest", { ...main, step: "over", winner: 0, again: [null, "want"] }));
  assert.deepEqual((await now()).again, [null, "want"]);
  assert.ok(await push("host", { ...main, mid: "m2" }));
  assert.equal((await now()).mid, "m2");
});

await test("đổi bài đầu trận: hai bên cùng chọn", async () => {
  const start = { ...main, opener: { done: [false, false] } };
  const { push } = await room(start);
  assert.ok(await push("guest", { ...start, opener: { done: [false, true] } }));
  assert.ok(await push("host", { ...start, opener: { done: [true, true] } }));
});

console.log(failed ? `${failed} bài hỏng` : "đạt hết");
await server.close();
process.exit(failed ? 1 : 0);
