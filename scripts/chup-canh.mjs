// Dựng cảnh rồi chụp: nạp một thế cờ vào GIAO DIỆN THẬT (/play, chế độ Test), chạy chuỗi thao tác, chụp khung hình + soi lỗi.
// Chỉ là công cụ lúc phát triển, không đụng src/. Hướng dẫn: docs/chup-canh.md
//   node scripts/chup-canh.mjs <cảnh.json | bản chép ván.json> [--ra thư-mục] [--ghi-chu N] [--buoc '[...]' | --buoc file.json]
//                              [--nhip 0.25] [--khung 150] [--net 1] [--cong 8080] [--video] [--thu-glow]
import { spawn, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "playwright";

const { values: co, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    ra: { type: "string" }, "ghi-chu": { type: "string" }, buoc: { type: "string" }, nhip: { type: "string", default: "0.25" }, khung: { type: "string", default: "150" },
    net: { type: "string", default: "1" }, cong: { type: "string", default: "8080" }, video: { type: "boolean" }, "thu-glow": { type: "boolean" },
  },
});
const GOC = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [tep] = positionals;
if (!tep) {
  console.error("Thiếu file cảnh. Xem docs/chup-canh.md, cảnh mẫu ở scripts/canh/.");
  process.exit(1);
}
const NHIP = Number(co.nhip), KHUNG = Number(co.khung), NET = Number(co.net);
const ra = resolve(co.ra ?? mkdtempSync(join(tmpdir(), "chup-canh-")));
mkdirSync(join(ra, "khung"), { recursive: true });
// Chạy lại vào cùng thư mục: xoá ảnh của lần trước (chỉ đúng tên do công cụ này đặt) để khỏi xem nhầm.
for (const [thuMuc, mau] of [[join(ra, "khung"), /^\d{4}\.jpg$/], [ra, /^(buoc-\d+(-cuoi)?\.(jpg|png)|glow-.*\.png|hong\.png|canh\.mp4)$/]]) for (const t of readdirSync(thuMuc)) if (mau.test(t)) unlinkSync(join(thuMuc, t));
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));

/* ── Đầu vào ── */
const goc = JSON.parse(readFileSync(tep, "utf8"));
const canh = { ten: basename(tep, ".json"), buoc: [] };
if (goc.now || goc.ghiChuLoi) {
  // Bản chép ván: ghi chú lỗi có `state` = nguyên trạng thái trận LÚC GHI (tức sau khi lỗi đã xảy ra).
  const ghi = (goc.ghiChuLoi ?? [])[Number(co["ghi-chu"] ?? 0)];
  if (co["ghi-chu"] !== undefined && !ghi) throw new Error(`Bản chép không có ghi chú lỗi số ${co["ghi-chu"]}.`);
  if (ghi?.state) {
    canh.tran = { ...ghi.state, events: [], log: [], live: "" };
    console.log(`Ghi chú lỗi: [${ghi.where}] ${ghi.text}`);
  } else {
    // Bản cũ không có state: dựng gần đúng từ máu/mana/tay/sân (mất trạng thái bất lợi, buff, tường, bộ bài).
    console.log("⚠ Bản chép không có trạng thái đầy đủ: dựng GẦN ĐÚNG từ bảng tóm tắt (mất bất lợi, tường, bộ bài).");
    canh.ben = (ghi?.board ?? goc.now).map((p) => ({ mau: p.hp, mana: [p.orb, p.flask], sao: p.stars, tay: [...p.reserve, ...p.hand], san: Object.fromEntries(p.field.flatMap((m, i) => (m ? [[i, m]] : []))) }));
    canh.luot = ghi?.turn ?? goc.head?.turn ?? 0;
  }
} else Object.assign(canh, goc);
if (canh.tran) canh.tran = { ...canh.tran, ...(canh.them ?? {}), mode: "test", events: canh.tran.events ?? [], log: canh.tran.log ?? [], opener: null };
for (const b of canh.ben ?? []) if (typeof b.bo === "string") b.bo = JSON.parse(readFileSync(resolve(GOC, b.bo), "utf8"));
if (co.buoc) canh.buoc = JSON.parse(co.buoc.trim().startsWith("[") ? co.buoc : readFileSync(co.buoc, "utf8"));

/* ── Máy chủ dev: dùng cái đang chạy, không có thì tự mở và tự tắt đúng cái đó ── */
const URL_GOC = `http://localhost:${co.cong}`;
const song = () => fetch(`${URL_GOC}/play`, { signal: AbortSignal.timeout(60000) }).then((r) => r.ok, () => false);
let mayChu = null;
const tatMayChu = () => {
  if (!mayChu) return;
  try { process.kill(-mayChu.pid, "SIGTERM"); } catch { /* đã tắt */ }
  mayChu = null;
};
process.on("exit", tatMayChu);
for (const tin of ["SIGINT", "SIGTERM"]) process.on(tin, () => process.exit(1));
if (!(await song())) {
  mayChu = spawn("node", ["scripts/with-app-env.mjs", "vite", "dev", "--host", "127.0.0.1", "--port", co.cong, "--strictPort"], { cwd: GOC, detached: true, stdio: "ignore", env: { ...process.env, PATH: `${join(GOC, "node_modules/.bin")}:${process.env.PATH}` } });
  for (let n = 0; n < 60 && !(await song()); n += 1) await ngu(1000);
  if (!(await song())) throw new Error("Không mở được máy chủ dev.");
}

/* ── Trình duyệt ── */
const chrome = "/opt/pw-browsers/chromium";
const duyet = await chromium.launch({ ...(existsSync(chrome) ? { executablePath: chrome } : {}), args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio", "--hide-scrollbars"] });
const nguCanh = await duyet.newContext({ viewport: { width: 424, height: 928 }, deviceScaleFactor: NET });
const loi = [];
// Không gọi mạng ngoài, không gọi máy chủ game (tài khoản, bạn bè): chỉ cần trang trận.
await nguCanh.route((u) => u.host !== `localhost:${co.cong}` || u.pathname.startsWith("/_serverFn"), (r) => r.abort());
// Nhật ký hiệu ứng: chép thêm mỗi dòng kèm giờ ra ngoài, chỉ trong trình duyệt này.
let mocNhatKy = false;
await nguCanh.route(/\/src\/lib\/match-journal\.ts/, async (r) => {
  const tra = await r.fetch();
  const chu = await tra.text();
  const moi = chu.replace(/(export function journal\(kind, what\) \{)/, "$1 window.__canh?.nhatKy.push({ t: Date.now(), kind, what });");
  mocNhatKy = moi !== chu;
  await r.fulfill({ response: tra, body: moi });
});
// Bản dev bọc React.StrictMode nên hiệu ứng lúc gắn chạy hai lần, bản người chơi thì không: gỡ ra để phần nghi lặp không báo nhầm.
let goStrict = false;
await nguCanh.route(/default-entry\/client\.tsx/, async (r) => {
  const tra = await r.fetch();
  const chu = await tra.text();
  const moi = chu.replace('["StrictMode"]', '["Fragment"]');
  goStrict = moi !== chu;
  await r.fulfill({ response: tra, body: moi });
});
await nguCanh.route(`${URL_GOC}/__canh-trong`, (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><title>canh</title>" }));
await nguCanh.addInitScript(readFileSync(join(GOC, "scripts/chup-canh-trang.js"), "utf8"));
// Qua màn đăng nhập bằng tài khoản giả chỉ có trong trình duyệt này (mọi lời gọi máy chủ đã bị chặn ở trên).
await nguCanh.addInitScript(() => {
  try { localStorage.setItem("clash-account", JSON.stringify({ token: "chup-canh-chup-canh", username: "chupcanh", playerId: "000001", displayName: "Người chơi", avatar: null })); } catch { /* trang trống */ }
});
const trang = await nguCanh.newPage();
trang.setDefaultTimeout(120000);
trang.on("pageerror", (e) => loi.push(`LỖI TRANG: ${e.message}`));
trang.on("console", (m) => {
  if (m.type() === "error" && !/Failed to load resource|ERR_FAILED/.test(m.text())) loi.push(`console: ${m.text().slice(0, 400)}`);
});
const cdp = await nguCanh.newCDPSession(trang);
await cdp.send("Animation.enable");

// Dựng thế cờ ở trang trống cùng địa chỉ, cất vào sessionStorage rồi mới mở trang trận.
await trang.goto(`${URL_GOC}/__canh-trong`);
const tran = await trang.evaluate(async (canh) => { await window.__canh.nap(); return JSON.stringify(canh.tran ?? window.__canh.dung(canh)); }, canh);
writeFileSync(join(ra, "the-co.json"), tran);
async function moTran() {
  await datNhip(1);
  await trang.evaluate((t) => { sessionStorage.setItem("clash-mode", "test"); sessionStorage.setItem("clash-test-duel", t); sessionStorage.removeItem("clash-net"); }, tran);
  // Lần đầu máy chủ dev gói thư viện rồi tự tải lại trang: chờ không thấy bàn thì mở lại.
  for (let lan = 0; ; lan += 1) {
    await trang.goto(`${URL_GOC}/play`);
    if (await trang.waitForSelector("main.stage.is-play [data-slot]", { timeout: 45000 }).catch(() => null)) break;
    if (lan === 2) throw new Error("Không vào được trang trận (xem hong.png).");
  }
  await trang.waitForFunction(() => !document.querySelector(".load-screen"));
  await trang.evaluate(() => window.__canh.nap());
  await trang.waitForFunction(() => window.__canh.lane());
  await ngu(1200);
}
async function datNhip(r) {
  await trang.evaluate((r) => window.__canh.datNhip(r), r);
  await cdp.send("Animation.setPlaybackRate", { playbackRate: r });
}

/* ── Quay ── */
let quay = null;
cdp.on("Page.screencastFrame", (f) => {
  cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  quay?.khung.push({ that: f.metadata.timestamp * 1000, data: f.data });
});
async function batDauQuay() {
  const gio = await trang.evaluate(() => window.__canh.gio());
  quay = { khung: [], doi: (that) => gio.trang + (that - gio.that) * NHIP, tu: gio.trang };
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: 424 * NET, maxHeight: 928 * NET, everyNthFrame: 1 });
}
async function dungQuay() {
  await cdp.send("Page.stopScreencast");
  await ngu(120);
  const xong = quay;
  quay = null;
  return xong;
}

const diem = async (cho) => {
  const d = await trang.evaluate((c) => window.__canh.diem(c), cho);
  if (!d) throw new Error(`Không thấy "${cho}" trên màn. Nút đang có: ${(await trang.evaluate(() => window.__canh.nut())).join(" | ")}`);
  return d;
};
async function bam(cho) {
  const d = await diem(cho);
  await trang.mouse.move(d.x, d.y);
  await trang.mouse.down();
  await ngu(60 / NHIP);
  await trang.mouse.up();
}
async function keo([tu, toi]) {
  const a = await diem(tu), b = await diem(toi);
  await trang.mouse.move(a.x, a.y);
  await trang.mouse.down();
  for (let i = 1; i <= 14; i += 1) {
    await trang.mouse.move(a.x + ((b.x - a.x) * i) / 14, a.y + ((b.y - a.y) * i) / 14);
    await ngu(30 / NHIP);
  }
  await trang.mouse.up();
}
const gon = (cho) => (typeof cho === "string" ? cho : JSON.stringify(cho));
const nhanBuoc = (b) => b.ten ?? (b.bam ? `bấm ${b.bam}` : b.keo ? `kéo ${b.keo.join(" → ")}` : b.luat ? `luật ${b.luat.map(gon).join(" ")}` : b.js ? "chạy js" : `chờ ${b.cho ?? ""}`);

/** Tờ ảnh ghép: mỗi khung kèm mốc giờ và hiệu ứng bắt đầu trong khoảng đó. Trình duyệt riêng: mở trang thứ hai cạnh trang trận làm lệch cỡ khung quay. */
const thoVe = await chromium.launch(existsSync(chrome) ? { executablePath: chrome } : {});
async function toAnh(tep, tieuDe, o) {
  const to = await thoVe.newPage();
  const thoat = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  await to.setViewportSize({ width: 1100, height: 800 });
  await to.setContent(`<style>body{margin:0;padding:6px;background:#111;color:#eee;font:11px sans-serif;width:1088px}h1{font-size:14px;margin:2px 0 6px}
    div{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}figure{margin:0}img{width:100%;display:block}b{color:#ffd43b}figcaption{min-height:14px;word-break:break-word}</style>
    <h1>${thoat(tieuDe)}</h1><div>${o.map((x) => `<figure><img src="data:image/jpeg;base64,${x.data}"><figcaption><b>${(x.t / 1000).toFixed(2)}s</b> ${thoat(x.chu)}</figcaption></figure>`).join("")}</div>`);
  await to.screenshot({ path: tep, fullPage: true, type: "jpeg", quality: 85 });
  await to.close();
}

/** Tên ngắn của một dòng nhật ký. */
function ngan(row) {
  if (row.kind !== "hieu-ung") return `${row.kind}: ${row.what}`;
  const e = JSON.parse(row.what);
  return [e.t, e.act, e.kind, e.phase, e.rank, e.card, e.x !== undefined ? `(${Math.round(e.x)},${Math.round(e.y)})` : ""].filter(Boolean).join(" ");
}
/** Cùng một hiệu ứng, cùng chỗ, hai lần sát nhau: nghi chạy lặp (chỉ là NGHI: hai đòn liền nhau vào một quái cũng ra vậy, đối chiếu log). */
function nghiLap(rows) {
  const ra = [], HAN = { "hieu-ung": 700, am: 60, lao: 1500 };
  const khoa = (r) => {
    if (r.kind !== "hieu-ung") return r.what.replace(/ \+\d+ms$/, "").replace(/\(-?\d+,-?\d+\)/, "");
    const { x, y, x1, y1, x2, y2, power: _p, ...e } = JSON.parse(r.what);
    return JSON.stringify([e, [x, y, x1, y1, x2, y2].map((n) => (n === undefined || n === null ? null : Math.round(n / 4)))]);
  };
  const truoc = new Map();
  for (const r of rows) {
    if (!(r.kind in HAN)) continue;
    const k = r.kind + khoa(r), cu = truoc.get(k);
    if (cu !== undefined && r.t - cu <= HAN[r.kind]) ra.push(`${ngan(r)} chạy 2 lần cách nhau ${r.t - cu} ms`);
    truoc.set(k, r.t);
  }
  return ra;
}

const baoCao = { canh: canh.ten, buoc: [], loi };
let soKhung = 0;
const phim = [];
async function chayBuoc(b, so) {
  const ten = nhanBuoc(b);
  const dau = await trang.evaluate(() => ({ nk: window.__canh.nhatKy.length, log: window.__canh.tran().log.length, stepNo: window.__canh.tran().stepNo, dau: window.__canh.dau() }));
  await datNhip(NHIP);
  await batDauQuay();
  let hong = null, luatDoi;
  try {
    if (b.bam) await bam(b.bam);
    if (b.keo) await keo(b.keo);
    if (b.js) await trang.evaluate((ma) => new Function("T", ma)(window.__canh), b.js);
    if (b.luat) luatDoi = await trang.evaluate(([h, ...a]) => window.__canh.luat(h, a), b.luat);
  } catch (e) { hong = e.message; }
  await ngu((b.cho ?? 1000) / NHIP);
  const han = Date.now() + (b.toiDa ?? 9000) / NHIP;
  while (Date.now() < han && !(await trang.evaluate(() => window.__canh.yen()))) await ngu(120);
  const dungLuc = await trang.evaluate(() => Date.now());
  const q = await dungQuay();
  await datNhip(1);
  const cuoi = await trang.evaluate((dau) => {
    const T = window.__canh, d = T.tran();
    return { nk: T.nhatKy.slice(dau.nk), log: d.log.length >= dau.log ? d.log.slice(dau.log) : [...d.log], live: d.live, doi: d.stepNo !== dau.stepNo || d.log.length !== dau.log, manDoi: T.dau() !== dau.dau, nut: T.nut(), glow: T.glow(), luot: d.turn, buocLuat: d.step };
  }, dau);

  // Khung hình: mỗi `KHUNG` ms giờ trận lấy khung mới nhất trước mốc đó.
  const kh = q.khung.map((k) => ({ t: q.doi(k.that) - q.tu, data: k.data })).filter((k) => k.t >= -50);
  const dai = dungLuc - q.tu;
  const o = [];
  const phut = [];
  for (let t = 0, i = 0; t <= dai + KHUNG && kh.length; t += KHUNG) {
    while (i + 1 < kh.length && kh[i + 1].t <= t) i += 1;
    const tepKhung = `${String(soKhung).padStart(4, "0")}.jpg`;
    writeFileSync(join(ra, "khung", tepKhung), Buffer.from(kh[i].data, "base64"));
    soKhung += 1;
    phut.push({ t, tep: tepKhung });
    const moi = cuoi.nk.filter((r) => r.t - q.tu > t - KHUNG && r.t - q.tu <= t && r.kind !== "am").map(ngan);
    o.push({ t, data: kh[i].data, chu: moi.join("; ") });
  }
  for (const k of kh) phim.push(k.data);
  // Tờ ghép tối đa 20 ô: dài hơn thì bỏ bớt ô không có hiệu ứng mới bắt đầu, cách đều.
  const nhay = Math.max(1, Math.ceil(o.length / 20));
  const chon = o.map((x, i) => ({ ...x, i })).filter((x) => x.i % nhay === 0 || x.i === o.length - 1);
  for (const x of chon) x.chu = o.slice(Math.max(0, x.i - nhay + 1), x.i + 1).map((y) => y.chu).filter(Boolean).join("; ");
  const to = `buoc-${String(so).padStart(2, "0")}.jpg`;
  await toAnh(join(ra, to), `Bước ${so}: ${ten}  |  khung/${phut[0]?.tep} … ${phut.at(-1)?.tep}, mỗi khung ${KHUNG} ms`, chon);
  await trang.screenshot({ path: join(ra, `buoc-${String(so).padStart(2, "0")}-cuoi.png`) });

  const canhBao = [];
  if (hong) canhBao.push(`BƯỚC HỎNG: ${hong}`);
  if (luatDoi === false) canhBao.push("Hàm luật không đổi trận (luật từ chối).");
  if ((b.bam || b.keo) && !hong && !cuoi.manDoi) canhBao.push("Thao tác KHÔNG làm gì thay đổi (bấm mà không có phản ứng).");
  if (!cuoi.doi && cuoi.nk.some((r) => r.kind === "hieu-ung" && !/"t":"(flare|ailments)"/.test(r.what))) canhBao.push("Có hiệu ứng nhưng trận không đổi.");
  for (const r of nghiLap(cuoi.nk)) canhBao.push(`NGHI LẶP: ${r}`);
  for (const r of cuoi.glow.rows) canhBao.push(`GLOW LỆCH LUẬT: ${r}`);
  if (dai > (b.toiDa ?? 9000)) canhBao.push("Hết giờ chờ mà màn vẫn chưa yên.");
  baoCao.buoc.push({
    so, ten, anh: to, dai: Math.round(dai), khung: [phut[0]?.tep, phut.at(-1)?.tep], canhBao, thongBaoTran: cuoi.log, luot: cuoi.luot, buocLuat: cuoi.buocLuat, nut: cuoi.nut, glow: cuoi.glow.shown,
    nhatKy: cuoi.nk.map((r) => ({ t: Math.round(r.t - q.tu), ten: ngan(r) })),
  });
  console.log(`\nBước ${so}: ${ten}  (${(dai / 1000).toFixed(1)}s, ${kh.length} khung thật) → ${join(ra, to)}`);
  for (const l of cuoi.log) console.log(`  trận: ${l}`);
  for (const r of cuoi.nk) if (r.kind !== "am") console.log(`  ${String(Math.round(r.t - q.tu)).padStart(6)}ms ${ngan(r)}`);
  console.log(`  nút: ${cuoi.nut.join(" | ")}`);
  for (const c of canhBao) console.log(`  ⚠ ${c}`);
  return !hong;
}

let ma = 0;
try {
  await moTran();
  if (!mocNhatKy) console.log("⚠ Không móc được nhật ký hiệu ứng (match-journal.ts đổi dạng?): phần nghi lặp không chạy.");
  if (!goStrict) console.log("⚠ Không gỡ được React.StrictMode của bản dev: hiệu ứng/âm lúc gắn có thể bị báo NGHI LẶP nhầm (cách nhau 0-3 ms).");
  let so = 0;
  for (const b of [{ ten: "thế cờ ban đầu", cho: 300 }, ...canh.buoc]) if (!(await chayBuoc(b, so++))) { ma = 1; break; }

  // Bấm thử từng quái/lá đang sáng ở thế cờ ban đầu: sáng mà bấm không ra gì là lỗi.
  if (co["thu-glow"]) {
    await moTran();
    const sang = (await trang.evaluate(() => window.__canh.glow())).shown.filter((x) => x.sang.length);
    baoCao.thuGlow = [];
    console.log("\nBấm thử lá đang sáng:");
    for (const x of sang) {
      await moTran();
      const truoc = await trang.evaluate(() => ({ dau: window.__canh.dau(), nut: window.__canh.nut() }));
      const d = await diem(x.cho);
      await trang.mouse.click(d.x, d.y);
      await ngu(700);
      const sau = await trang.evaluate(() => ({ dau: window.__canh.dau(), nut: window.__canh.nut() }));
      const con = [...truoc.nut];
      const them = sau.nut.filter((n) => { const i = con.indexOf(n); if (i >= 0) con.splice(i, 1); return i < 0; });
      const dong = { ...x, nutMoi: them, coPhanUng: truoc.dau !== sau.dau };
      baoCao.thuGlow.push(dong);
      await trang.screenshot({ path: join(ra, `glow-${x.cho.replace(/[^\w-]/g, "_")}.png`) });
      console.log(`  ${x.cho} ${x.la} [${x.sang.join(",")}] → ${dong.coPhanUng ? `mở ra: ${them.join(" | ") || "(chỉ đổi hình)"}` : "⚠ BẤM KHÔNG RA GÌ"}${x.luat ? `   luật cho: ${x.luat.join(", ")}` : ""}`);
    }
  }
  if (co.video && phim.length) {
    const vid = mkdtempSync(join(tmpdir(), "chup-canh-vid-"));
    phim.forEach((d, i) => writeFileSync(join(vid, `${String(i).padStart(5, "0")}.jpg`), Buffer.from(d, "base64")));
    execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", "15", "-i", join(vid, "%05d.jpg"), "-pix_fmt", "yuv420p", join(ra, "canh.mp4")]);
    console.log(`\nVideo (chậm, 15 khung/giây, không tiếng): ${join(ra, "canh.mp4")}`);
  }
} catch (e) {
  ma = 1;
  console.error(`\nHỎNG: ${e.message}`);
  await trang.screenshot({ path: join(ra, "hong.png") }).catch(() => {});
} finally {
  writeFileSync(join(ra, "bao-cao.json"), JSON.stringify(baoCao, null, 1));
  console.log(`\nLỗi console/trang: ${loi.length}`);
  for (const l of [...new Set(loi)]) console.log(`  ${l}`);
  console.log(`Báo cáo: ${join(ra, "bao-cao.json")}`);
  await duyet.close();
  await thoVe.close();
  tatMayChu();
}
process.exit(ma);
