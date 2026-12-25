// Gửi lệnh hỏng (sai kiểu, sai ô, tên lạ) vào cửa trận APK: node scripts/apk-gui-bay-rules.mjs   (LA=<số lá, mặc định 40> SEED=1)
// Không được: ném lỗi, treo máy chủ, làm sân đổi số ô, làm trận trong kho phình to, làm hỏng đối tượng chung.
// Khoảng một phút với 4 tiến trình (LUONG).
import { fork } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { webPlayPlugin } from "./apk/web-play-plugin.mjs";

for (const key of Object.keys(process.env)) if (/DATABASE|STORAGE|POSTGRES/.test(key)) delete process.env[key];
process.env.BRAIN_MS ??= "10";
const seed = Number(process.env.SEED ?? 1);
const count = Number(process.env.LA ?? 40);
const workers = Number(process.env.LUONG ?? 4);

if (process.env.GUI_BAY_CON) {
  const require = createRequire(`${process.cwd()}/package.json`);
  const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
  const vite = await createServer({
    configFile: false, appType: "custom", logLevel: "silent", plugins: [webPlayPlugin()], resolve: { tsconfigPaths: true },
    optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  });
  const { cards } = await vite.ssrLoadModule("/scripts/apk/tung-la.ts");
  const { run } = await vite.ssrLoadModule("/scripts/apk/gui-bay.ts");
  const step = Math.max(1, Math.floor(cards.length / count));
  const some = cards.filter((_, at) => (at + seed) % step === 0).slice(0, count);
  const mine = some.filter((_, at) => at % workers === Number(process.env.GUI_BAY_CON) - 1);
  process.send(run(mine, seed + Number(process.env.GUI_BAY_CON)), () => process.exit(0));
} else {
  const all = { lenh: 0, cham: 0, toNhat: 0, loi: {} };
  await Promise.all(Array.from({ length: workers }, (_, at) => new Promise((done) => {
    let got = false;
    const child = fork(fileURLToPath(import.meta.url), [], { env: { ...process.env, GUI_BAY_CON: String(at + 1) } });
    child.on("message", (part) => {
      got = true;
      all.lenh += part.lenh;
      all.cham = Math.max(all.cham, part.cham);
      all.toNhat = Math.max(all.toNhat, part.toNhat);
      Object.assign(all.loi, part.loi);
    });
    child.on("exit", (code) => {
      if (!got) all.loi[`tiến trình ${at + 1} chết (mã ${code})`] = "xem dòng lỗi bên trên";
      done();
    });
  })));
  const errors = Object.entries(all.loi);
  for (const [what, where] of errors.slice(0, 40)) console.log(`FAIL ${what}\n     ${where}`);
  console.log(`${count} lá, ${all.lenh} lệnh hỏng, chậm nhất ${Math.round(all.cham)} ms, trận to nhất ${all.toNhat} ký tự, ${errors.length} loại lỗi`);
  process.exit(errors.length ? 1 : 0);
}
