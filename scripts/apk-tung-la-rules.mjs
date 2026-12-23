// Thử TỪNG lá và kỹ năng của cửa APK so với bảng của web (`apk/tung-la.ts`) và vài ca riêng (`apk/ca-rieng.ts`):
//   node scripts/apk-tung-la-rules.mjs        (LA=<id> chỉ thử một lá; PHAN=4 số tiến trình song song)
// Không cần build, không đụng kho dữ liệu. Khoảng một phút với 4 tiến trình.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

for (const key of Object.keys(process.env)) if (/DATABASE|STORAGE|POSTGRES/.test(key)) delete process.env[key];
process.env.BRAIN_MS ??= "15";
const PARTS = process.env.LA ? 1 : Number(process.env.PHAN ?? 4);

if (process.env.PHAN_SO === undefined) {
  const from = Date.now();
  const runs = await Promise.all(
    Array.from({ length: PARTS }, (_, part) => new Promise((done) => {
      const child = spawn(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, PHAN: String(PARTS), PHAN_SO: String(part) }, stdio: ["ignore", "pipe", process.env.LA ? "inherit" : "ignore"] });
      let text = "";
      child.stdout.on("data", (chunk) => (text += chunk));
      child.on("close", (code) => {
        const line = text.split("\n").find((one) => one.startsWith("KQ "));
        done(line ? JSON.parse(line.slice(3)) : { loi: { [`phần ${part} dừng giữa chừng (mã ${code})`]: "" }, dung: {}, canh: 0, bang: 0, lua: 0, ca: [] });
      });
    })),
  );
  const errors = runs.flatMap((run) => [...Object.entries(run.loi).map(([what, where]) => `${what}  @${where}`), ...run.ca]);
  const idle = runs.flatMap((run) => Object.entries(run.dung).filter(([, uses]) => !uses).map(([id]) => id));
  const sum = (key) => runs.reduce((all, run) => all + run[key], 0);
  for (const error of errors.slice(0, 60)) console.log(`LỖI ${error}`);
  // Mượn xác hoàn hồn tự hỏi khi có đồng minh hy sinh; Chân kén không có việc gì để làm.
  const strange = process.env.LA ? [] : idle.filter((id) => !["muon-xac-hoan-hon", "chan-ken"].includes(id));
  if (strange.length) console.log(`LỖI không thế trận nào dùng được: ${strange.join(" ")} (thêm vào rare() của apk/tung-la.ts)`);
  const failed = errors.length + strange.length;
  console.log(`${failed ? "HỎNG" : "ĐẠT"}: ${runs.reduce((all, run) => all + Object.keys(run.dung).length, 0)} lá, ${sum("canh")} thế trận, ${sum("bang")} bảng, ${sum("lua")} lựa chọn, ${failed} lỗi; ${Math.round((Date.now() - from) / 1000)} s`);
  process.exit(failed ? 1 : 0);
}

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "silent" });
const part = Number(process.env.PHAN_SO);
const { run } = await vite.ssrLoadModule("/scripts/apk/tung-la.ts");
const report = run(part, PARTS, process.env.LA);
const ca = part === 0 ? (await vite.ssrLoadModule("/scripts/apk/ca-rieng.ts")).runCases() : [];
const line = `KQ ${JSON.stringify({ ...report, ca })}\n`;
process.stdout.write(line, () => process.exit(0));
