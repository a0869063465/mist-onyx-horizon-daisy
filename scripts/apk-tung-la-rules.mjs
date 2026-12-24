// Thử TỪNG lá và kỹ năng của cửa APK so với bảng của web (`apk/tung-la.ts`) và vài ca riêng (`apk/ca-rieng.ts`):
//   node scripts/apk-tung-la-rules.mjs        (LA=<id> chỉ thử một lá; LUONG=4 số tiến trình song song)
// Không cần build, không đụng kho dữ liệu. Khoảng một phút với 4 tiến trình; mỗi tiến trình xong lá này thì nhận lá kế.
import { fork } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { webPlayPlugin } from "./apk/web-play-plugin.mjs";

for (const key of Object.keys(process.env)) if (/DATABASE|STORAGE|POSTGRES/.test(key)) delete process.env[key];
process.env.BRAIN_MS ??= "15";

async function worker() {
  const require = createRequire(`${process.cwd()}/package.json`);
  const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
  // Chỉ cần phần luật: không nạp cấu hình đầy đủ (khung trang, kho thử, dấu ngày lá) nên mở nhanh.
  const vite = await createServer({
    configFile: false, appType: "custom", logLevel: "silent", plugins: [webPlayPlugin()], resolve: { tsconfigPaths: true },
    optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  });
  const { cards, run } = await vite.ssrLoadModule("/scripts/apk/tung-la.ts");
  process.on("message", async (id) => {
    if (id === "ca-rieng") process.send({ ca: (await vite.ssrLoadModule("/scripts/apk/ca-rieng.ts")).runCases() });
    else process.send({ report: run([id]) });
  });
  process.send({ cards });
}

async function main() {
  const from = Date.now();
  const errors = [], idle = [];
  const count = { la: 0, canh: 0, bang: 0, lua: 0 };
  let queue = null;
  const workers = process.env.LA ? 1 : Number(process.env.LUONG ?? 4);
  await Promise.all(Array.from({ length: workers }, () => new Promise((done) => {
    const child = fork(fileURLToPath(import.meta.url), [], { env: { ...process.env, TUNG_LA_CON: "1" }, stdio: ["ignore", "ignore", "inherit", "ipc"] });
    let now = "mở máy thử";
    child.on("message", ({ cards, report, ca }) => {
      queue ??= ["ca-rieng", ...(process.env.LA ? cards.filter((id) => id === process.env.LA) : ["song-sat", ...cards.filter((id) => id !== "song-sat")])];
      if (ca) errors.push(...ca);
      if (report) {
        errors.push(...Object.entries(report.loi).map(([what, where]) => `${what}  @${where}`));
        idle.push(...Object.keys(report.dung).filter((id) => !report.dung[id]));
        count.la += 1;
        for (const key of ["canh", "bang", "lua"]) count[key] += report[key];
      }
      now = queue.shift();
      if (now) child.send(now);
      else (now = null), child.kill();
    });
    child.on("close", (code) => {
      if (now !== null) errors.push(`tiến trình dừng giữa chừng ở ${now} (mã ${code})`);
      done();
    });
  })));
  // Mượn xác hoàn hồn tự hỏi khi có đồng minh hy sinh; Chân kén không có việc gì để làm.
  // Hai Cổng là lá môi trường, tự nằm trên sân: luật luôn từ chối dùng từ tay.
  const strange = idle.filter((id) => !["muon-xac-hoan-hon", "chan-ken", "cong-khong-gian-gx-01", "cong-dung-hop"].includes(id));
  if (strange.length) errors.push(`không thế trận nào dùng được: ${strange.join(" ")} (thêm vào rare() của apk/tung-la.ts)`);
  if (!count.la) errors.push("không thử được lá nào");
  for (const error of errors.slice(0, 60)) console.log(`LỖI ${error}`);
  console.log(`${errors.length ? "HỎNG" : "ĐẠT"}: ${count.la} lá, ${count.canh} thế trận, ${count.bang} bảng, ${count.lua} lựa chọn, ${errors.length} lỗi; ${Math.round((Date.now() - from) / 1000)} s`);
  process.exit(errors.length ? 1 : 0);
}

await (process.env.TUNG_LA_CON ? worker() : main());
