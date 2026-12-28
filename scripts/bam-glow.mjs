// Bấm thật vào MỌI THỨ ĐANG SÁNG trên giao diện thật (/play, chế độ Test): sáng mà bấm không ra gì là trượt; luật (`glow.ts`) cho mà
// không sáng, không có nút cũng trượt. `glow-rules.mjs` so glow.ts với luật, bài này so MÀN HÌNH với glow.ts. Hướng dẫn: docs/chup-canh.md
//   node scripts/bam-glow.mjs [--van 4] [--buoc-van 60] [--hat 1] [--luong 3] [--cong 8080] [--loc regex] [--canh file.json] [--ra thư-mục]
// Thế cờ lấy từ các ván chơi ngẫu nhiên bằng 4 bộ `scripts/decks/chu-game-*.json`; mỗi loại glow/nút (theo từng lá) chỉ bấm một lần.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "playwright";

const { values: co } = parseArgs({ options: { van: { type: "string", default: "4" }, "buoc-van": { type: "string", default: "60" }, hat: { type: "string", default: "1" }, luong: { type: "string", default: "3" }, cong: { type: "string", default: "8080" }, loc: { type: "string" }, canh: { type: "string" }, ra: { type: "string" } } });
const GOC = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const URL_GOC = `http://localhost:${co.cong}`;
const LOC = co.loc ? new RegExp(co.loc) : null;
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
if (co.ra) mkdirSync(co.ra, { recursive: true });

/* ── Máy chủ dev: dùng cái đang chạy, không có thì tự mở và tự tắt ── */
const song = () => fetch(`${URL_GOC}/play`, { signal: AbortSignal.timeout(60000) }).then((r) => r.ok, () => false);
let mayChu = null;
process.on("exit", () => { if (mayChu) try { process.kill(-mayChu.pid, "SIGTERM"); } catch { /* đã tắt */ } });
for (const tin of ["SIGINT", "SIGTERM"]) process.on(tin, () => process.exit(1));
if (!(await song())) {
  mayChu = spawn("node", ["scripts/with-app-env.mjs", "vite", "dev", "--host", "127.0.0.1", "--port", co.cong, "--strictPort"], { cwd: GOC, detached: true, stdio: "ignore", env: { ...process.env, PATH: `${join(GOC, "node_modules/.bin")}:${process.env.PATH}` } });
  for (let n = 0; n < 60 && !(await song()); n += 1) await ngu(1000);
}

/* ── Thế cờ: chơi ngẫu nhiên, thế nào có loại glow chưa gặp thì giữ ── */
/** Mọi thứ phải sáng / phải có nút ở thế này theo `glow.ts`: { khoa: loại, cho: chỗ bấm, nut?: khoá nút }. */
function phaiSang(G, D, s, side) {
  const ra = [];
  const you = s.players[side];
  const them = (khoa, cho, nut) => ra.push({ khoa, cho, ...(nut ? { nut } : {}) });
  // Chặn: mỗi kiểu đòn đang chờ là một loại riêng (ai ra chiêu, có gì khác trong chuỗi).
  const don = s.pending ? [s.pending.kind, s.pending.cardId ?? s.players.flatMap((p) => p.field).find((m) => m && m.uid === (s.pending.attacker ?? s.pending.caster))?.cardId, ...Object.keys(s.hold ?? {}).filter((k) => !["priority", "passed", "blocker", "blockerSkill", "armed", "seed"].includes(k) && s.hold[k])].join("+") : "";
  you.field.forEach((mon, slot) => {
    if (!mon || mon.hp <= 0) return;
    for (const nut of G.unitLive(s, side, mon.uid)) them(`${s.step} ${mon.cardId} nút ${nut}${nut === "block" ? ` trước ${don}` : ""}`, `${side}-${slot}`, nut);
  });
  you.reserve.forEach((held, i) => {
    if (G.summonGlow(s, side, i)) them(`tay ${held.id} triệu hồi`, `r:${i}`);
    if (G.standGlow(s, side, i)) them(`tay ${held.id} thế thân`, `r:${i}`);
    if (G.fuseWays(s, side, i).length) them(`tay ${held.id} dung hợp`, `r:${i}`);
  });
  you.hand.forEach((id, i) => { if (G.spellGlow(s, side, i)) them(`${s.step} tay ${id} dùng phép`, `s:${i}`); });
  if (G.drawGlow(s, side)) them("rút bài", "css:.face-pile");
  if (G.fieldGlow(s, side)) them(`${s.step} từ trường`, "css:.env-card.is-magnet");
  return ra;
}
const the = [];
if (co.canh) for (const tep of co.canh.split(",")) { const canh = JSON.parse(readFileSync(tep, "utf8")); the.push({ ten: tep.split("/").pop(), ...(canh.tran?.players ? { tran: JSON.stringify(canh.tran) } : { canh }) }); }
else {
  const { api } = await import("./glow-rules.mjs");
  const { D, G } = api;
  const bo = readdirSync(join(GOC, "scripts/decks")).filter((t) => /^chu-game-.*\.json$/.test(t)).map((t) => JSON.parse(readFileSync(join(GOC, "scripts/decks", t), "utf8")));
  const daCo = new Set();
  for (let van = 0; van < Number(co.van) * bo.length; van += 1) {
    api.reseed(Number(co.hat) * 7919 + van);
    let s = D.createDuel(bo[van % bo.length], "hotseat", bo[(van + 1 + Math.floor(van / bo.length)) % bo.length]);
    for (let buoc = 0; buoc < Number(co["buoc-van"]) && s.winner == null; buoc += 1) {
      const side = api.actorOf(s);
      const moi = phaiSang(G, D, s, side).filter((x) => !daCo.has(x.khoa) && (!LOC || LOC.test(x.khoa)));
      if (moi.length && !s.opener) {
        for (const x of moi) daCo.add(x.khoa);
        the.push({ ten: `ván ${van} bước ${buoc}`, tran: JSON.stringify({ ...s, mode: "test", log: [], events: [], live: "" }), viec: moi });
      }
      const next = api.walk(s, side, api.truth(s, side));
      if (!next) break;
      s = next;
    }
  }
  await api.server.close();
}
console.log(`${the.length} thế cờ, ${the.reduce((n, t) => n + (t.viec?.length ?? 0), 0)} loại glow/nút phải bấm.`);

/* ── Trình duyệt ── */
const chrome = "/opt/pw-browsers/chromium";
const moDuyet = () => chromium.launch({ ...(existsSync(chrome) ? { executablePath: chrome } : {}), args: ["--mute-audio", "--hide-scrollbars", "--disable-dev-shm-usage"] });
// Máy thiếu bộ nhớ thì Chromium có thể bị hệ thống tắt giữa chừng: mỗi luồng một trình duyệt riêng, chết thì mở lại và thử lại thế cờ đó.
process.on("uncaughtException", (e) => { if (!/Assertion error/.test(e.message)) { console.error(e); process.exit(1); } });

/** Chạy trong trang. */
const trongTrang = () => {
  const QUIET = new Set(["log", "live", "events", "stepNo", "fx", "tone", "glimpse", "seq", "starPing", "mends", "skill", "trap", "rites"]);
  const hien = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" && !el.disabled; };
  const ten = (el) => (el.innerText || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 60);
  const khoaNut = (el) => { const k = Object.keys(el).find((x) => x.startsWith("__reactFiber")); return k ? el[k].key : null; };
  const LOAI = [
    [".act-note.is-ask .an-btn.is-ok", "ok-hoi"], [".unit-act", "nut-quai"], [".hand-use", "nut-la"], [".hand-arrow", "dua-la"], [".row-arrow:not(.is-off)", "chon-hang"], [".stage-opts button, .fuse-pick button, .hand-acts button, .an-btns .an-btn", "lua-chon"],
    [".op-ok, .pk-act, .lane-go", "xac-nhan"], [".pk-card, .pk-slot, .vow3d-pick, .kin-card, .hat-pick, .lurk-card, .op.is-pick button", "chon-la"], [".slot.is-hot, .face-drop", "muc-tieu"], [".env-card.is-shell, .wall-card.is-shell", "muc-tieu"], [".fuse3d-catch", "cham-man"], [".medal-act.is-pass", "ok"],
  ];
  window.__bam = {
    dau() { const d = window.__canh.tran(); return JSON.stringify(Object.fromEntries(Object.entries(d).filter(([k]) => !QUIET.has(k)))); },
    daDung(goc, i) {
      const truoc = JSON.parse(goc), sau = window.__canh.tran();
      const la = [0, 1].map((ben) => [truoc, sau].map((d) => d.players[ben].hand.filter((id) => id === truoc.players[ben].hand[i]).length));
      return la.some(([a, b]) => b < a) || ["swap", "hatAsk", "fogAsk", "hexAsk", "tradeAsk", "linkAsk", "recall"].some((k) => sau[k] && !truoc[k]);
    },
    man: () => window.__canh.dau(),
    ban: () => { const l = window.__canh.lane()?.memoizedState; return Boolean(l?.frames.length) || window.__canh.S.fxUntil() > Date.now(); },
    live: () => window.__canh.tran()?.live ?? "",
    /** Mọi thứ bấm tiếp được, theo thứ tự ưu tiên. */
    tiep() {
      const ra = [], da = new Set();
      for (const [css, loai] of LOAI) for (const el of document.querySelectorAll(css)) {
        if (da.has(el) || !hien(el) || (loai !== "nut-quai" && /^(Huỷ|Không|Bỏ|Đóng|Thoát|Khoá)( |$)/.test(ten(el)))) continue;
        da.add(el);
        const r = el.getBoundingClientRect();
        ra.push({ loai, ten: ten(el), nut: loai === "nut-quai" ? khoaNut(el) : null, cho: el.dataset.slot ?? null, x: r.x + r.width / 2, y: r.y + r.height * (loai === "cham-man" ? 0.97 : 0.5) });
      }
      return ra;
    },
    nutQuai: () => [...document.querySelectorAll(".unit-act")].filter(hien).map(khoaNut),
    cho(cho) {
      const el = cho.startsWith("css:") ? [...document.querySelectorAll(cho.slice(4))].filter(hien).pop() : /^[rs]:/.test(cho) ? document.querySelector(`.hand [data-hand="${cho}"] .hand-card`) : document.querySelector(`[data-slot="${cho}"]`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      // Lá xoè chồng nhau: bấm vào chỗ còn lộ ra.
      // Quái trên sân: bấm giữa lá, tránh các icon trạng thái ở nửa trên (bấm icon chỉ hiện chú thích).
      for (const fx of [0.5, 0.3, 0.7, 0.15, 0.85]) for (const fy of el.dataset.slot ? [0.55, 0.7] : [0.4, 0.2, 0.7]) {
        const x = r.x + r.width * fx, y = r.y + r.height * fy;
        if (el.contains(document.elementFromPoint(x, y))) return { x, y, lop: el.className };
      }
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, lop: el.className, che: true };
    },
  };
};

const hong = [];
let soAnh = 0;
async function tho(viec) {
  let duyet, nc, p, daVao = false, soVao = 0;
  let loiTrang = [];
  // Có người sửa code giữa chừng thì vite tải lại trang: kết quả của thế cờ đó bỏ, thử lại từ đầu.
  let taiLai = 0;
  /** Mở trang mới tinh; trang trận giữ nhiều hình và video nên dùng lâu thì trình duyệt cạn bộ nhớ. */
  async function moTrang() {
    await Promise.race([duyet?.close().catch(() => {}), ngu(5000)]);
    duyet = await moDuyet();
    nc = await duyet.newContext({ viewport: { width: 424, height: 928 } });
    await nc.route((u) => u.host !== `localhost:${co.cong}` || u.pathname.startsWith("/_serverFn"), (r) => r.abort());
    await nc.route(`${URL_GOC}/__canh-trong`, (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><title>canh</title>" }));
    await nc.addInitScript(readFileSync(join(GOC, "scripts/chup-canh-trang.js"), "utf8"));
    await nc.addInitScript(trongTrang);
    await nc.addInitScript(() => { try { localStorage.setItem("clash-account", JSON.stringify({ token: "chup-canh-chup-canh", username: "chupcanh", playerId: "000001", displayName: "Người chơi", avatar: null })); } catch { /* trang trống */ } });
    p = await nc.newPage();
    p.setDefaultTimeout(60000);
    p.on("pageerror", (e) => loiTrang.push(e.message));
    p.on("load", () => { if (daVao) taiLai += 1; });
    daVao = false;
    soVao = 0;
    await p.goto(`${URL_GOC}/__canh-trong`);
    await p.evaluate(() => window.__canh.nap());
  }
  async function vao(tran) {
    if (++soVao > 8) { await moTrang(); soVao = 1; }
    await p.evaluate((t) => { sessionStorage.setItem("clash-mode", "test"); sessionStorage.setItem("clash-test-duel", t); sessionStorage.removeItem("clash-net"); }, tran);
    if (daVao) {
      // Đổi trang rồi quay lại: gỡ sạch trạng thái trang trận, nhanh hơn tải lại nhiều lần.
      await p.evaluate(() => window.__TSR_ROUTER__.navigate({ to: "/guide" }));
      await p.waitForFunction(() => !document.querySelector("main.stage.is-play"));
      await p.evaluate(() => window.__TSR_ROUTER__.navigate({ to: "/play" }));
    } else for (let lan = 0; lan < 3; lan += 1) {
      await p.goto(`${URL_GOC}/play`);
      if (await p.waitForSelector("main.stage.is-play [data-slot]", { timeout: 45000 }).catch(() => null)) break;
    }
    await p.waitForSelector("main.stage.is-play [data-slot]");
    await p.waitForFunction(() => !document.querySelector(".load-screen") && window.__canh.lane());
    await p.evaluate(() => window.__canh.nap());
    await p.waitForLoadState("load");
    daVao = true;
    await p.waitForFunction(() => !window.__bam.ban());
    await ngu(350);
  }
  /** Chờ màn hoặc trận đổi. */
  async function doi(truoc, ms = 900) {
    const het = Date.now() + ms;
    while (Date.now() < het) { if ((await p.evaluate(() => window.__bam.man())) !== truoc) { await ngu(130); return true; } await ngu(40); }
    return false;
  }
  /** Chờ tới 12 giây (cảnh dung hợp dài, máy bận còn chậm hơn) cho trận đổi hoặc màn hiện thứ khác. */
  async function cho2(goc) {
    const truoc = await p.evaluate(() => JSON.stringify(window.__bam.tiep().map((y) => [y.loai, y.nut, y.cho, y.ten])));
    for (const hetGio = Date.now() + 12000; Date.now() < hetGio; await ngu(80)) {
      const [dau, tiep] = await p.evaluate(() => [window.__bam.dau(), JSON.stringify(window.__bam.tiep().map((y) => [y.loai, y.nut, y.cho, y.ten]))]);
      if (dau !== goc || tiep !== truoc) return true;
    }
    return false;
  }
  const bam = async (d) => { await p.mouse.move(d.x, d.y); await p.mouse.down(); await ngu(25); await p.mouse.up(); };
  await moTrang();

  async function mot(t) {
    const cuaToi = [];
    const thuLai = () => { if ((t.lan ?? 0) >= 3) return false; viec.push({ ...t, lan: (t.lan ?? 0) + 1 }); return true; };
    let moc = 0;
    try {
      const tran = t.tran ?? (await p.evaluate((c) => JSON.stringify(window.__canh.dung(c)), t.canh));
      await vao(tran);
      moc = taiLai;
      for (const lech of (await p.evaluate(() => window.__canh.glow())).rows) cuaToi.push({ loai: "MÀN LỆCH LUẬT", ten: t.ten, khoa: lech, tran });
      const ds = t.viec ?? (await p.evaluate((ma) => { const T = window.__canh; return new Function(`return ${ma}`)()(T.G, T.D, T.tran(), T.glow().side); }, phaiSang.toString()));
      // Bảng chọn đang mở, hoặc hiệu ứng trước đang đòi chọn mục tiêu (Cứu bồ, chọn lá...): lúc này người chơi chỉ trả lời bảng, glow bên dưới không tính.
      if (await p.evaluate(() => Boolean(document.querySelector(".pk-back, .op-dim, .act-ask-back, .slot.is-hot, .face-drop")))) { console.log(`  bỏ qua ${t.ten}: đang mở bảng chọn hoặc đang chọn mục tiêu (${ds.map((x) => x.khoa).join(", ")})`); hong.push(...cuaToi); return; }
      const daXemNut = new Set();
      for (const x of ds) {
        let xong = null, vet = [];
        for (let lan = 0; lan < 4 && !xong; lan += 1) {
          if (lan || x !== ds[0]) await vao(tran);
          vet = [];
          const goc = await p.evaluate(() => window.__bam.dau());
          const cho = await p.evaluate((c) => window.__bam.cho(c), x.cho);
          if (!cho) { vet.push("không thấy trên màn"); break; }
          let man = await p.evaluate(() => window.__bam.man());
          // Trả đòn: danh sách nút tự mở sẵn, không cần bấm quái.
          const moSan = Boolean(x.nut) && (await p.evaluate(() => window.__bam.nutQuai())).includes(x.nut);
          if (!moSan) await bam(cho);
          if (!moSan && !(await doi(man))) { vet.push(`bấm ${x.cho} không ra gì${cho.che ? " (bị che)" : ""}`); if (lan) break; continue; }
          if (x.nut && !daXemNut.has(x.cho)) {
            // Danh sách nút trên quái phải đúng bằng danh sách luật cho.
            daXemNut.add(x.cho);
            let thay = [];
            for (const hetGio = Date.now() + 1200; !thay.length && Date.now() < hetGio; await ngu(60)) thay = await p.evaluate(() => window.__bam.nutQuai());
            if (!thay.length) { cuaToi.push({ loai: "CÚ BẤM ĐẦU BỊ NUỐT", ten: t.ten, khoa: x.khoa, tran }); vet.push("cú bấm đầu không mở nút"); continue; }
            const luat = await p.evaluate((c) => { const T = window.__canh, d = T.tran(), [b, o] = c.split("-").map(Number); return [...T.G.unitLive(d, b, d.players[b].field[o].uid)]; }, x.cho);
            const la = x.khoa.split(" nút ")[0];
            for (const k of luat) if (!thay.includes(k)) cuaToi.push({ loai: "LUẬT CHO MÀ KHÔNG CÓ NÚT", ten: t.ten, khoa: `${la} nút ${k}`, tran });
            for (const k of thay) if (!luat.includes(k) && k !== "skip-counter") cuaToi.push({ loai: "CÓ NÚT MÀ LUẬT KHÔNG CHO", ten: t.ten, khoa: `${la} nút ${k}`, tran });
          }
          const daBam = new Map();
          let het = false, cuoi = "";
          for (let b = 0; b < 14 && !xong; b += 1) {
            if ((await p.evaluate(() => window.__bam.dau())) !== goc) {
              // Nút OK lớn cũng là "bỏ lượt": trận đổi mà lá vẫn nằm trên tay, không mở câu hỏi nào thì chưa dùng được gì.
              if (cuoi === "ok" && x.cho.startsWith("s:") && !(await p.evaluate(([g, i]) => window.__bam.daDung(g, i), [goc, Number(x.cho.slice(2))]))) { vet.push("(chỉ là bỏ lượt)"); break; }
              xong = vet;
              break;
            }
            let ds2 = await p.evaluate(() => window.__bam.tiep());
            if (x.nut && !daBam.size) ds2 = ds2.filter((y) => y.loai !== "nut-quai" || y.nut === x.nut);
            const maCua = (y) => `${y.loai}:${y.nut ?? ""}:${y.cho ?? ""}:${y.ten}`;
            const chua = ds2.filter((y) => (daBam.get(maCua(y)) ?? 0) < (["ok", "ok-hoi", "xac-nhan"].includes(y.loai) ? 3 : ["lua-chon", "muc-tieu"].includes(y.loai) ? 2 : 1));
            // Hết thứ để bấm: lá có khi còn đang bay xuống sân, chờ thêm rồi mới kết luận.
            if (!chua.length) { if (het) break; het = !(await cho2(goc)); b -= 1; continue; }
            // Bấm mục tiêu lần đầu có khi chỉ dời mũi tên tới, bấm lại mới chọn (chủ game 27/12) nên được bấm 2 lần. Lần thử sau chọn khác đi trong cùng một loại (mục tiêu khác, lá khác).
            const dau = chua.filter((y) => y.loai === chua[0].loai);
            const chon = dau[lan === 0 ? 0 : (lan * 3 + b) % dau.length];
            // OK lúc chưa ngắm gì là "bỏ qua": chỉ bấm khi đã đi được ít nhất một bước.
            if (chon.loai === "ok" && !daBam.size) break;
            daBam.set(maCua(chon), (daBam.get(maCua(chon)) ?? 0) + 1);
            cuoi = chon.loai;
            vet.push(chon.cho ?? (chon.ten || chon.loai));
            man = await p.evaluate(() => window.__bam.man());
            await bam(chon);
            await doi(man, 700);
          }
          if (!xong) vet.push(`thông báo: ${await p.evaluate(() => window.__bam.live())}`);
        }
        if (!xong) {
          cuaToi.push({ loai: "BẤM KHÔNG RA GÌ", ten: t.ten, khoa: x.khoa, vet, tran, anh: soAnh + 1 });
          if (co.ra) await p.screenshot({ path: join(co.ra, `${++soAnh}.png`) });
        }
        console.log(`${xong ? "  được" : "✗ TRƯỢT"} ${x.khoa} [${t.ten}] ${vet.join(" → ").slice(0, 260)}`);
      }
    } catch (e) { if (/context was destroyed|navigation|crashed|closed/i.test(e.message) && thuLai()) { await ngu(1500); await moTrang(); loiTrang = []; return; } cuaToi.push({ loai: "BÀI THỬ HỎNG", ten: t.ten, khoa: e.message.split("\n")[0] }); console.log(`? ${t.ten}: ${e.message.split("\n")[0]}`); daVao = false; }
    if (moc && taiLai !== moc && thuLai()) { daVao = false; loiTrang = []; return; }
    for (const l of new Set(loiTrang)) cuaToi.push({ loai: "LỖI TRANG", ten: t.ten, khoa: l });
    loiTrang = [];
    hong.push(...cuaToi);
  }
  for (let t = viec.shift(); t; t = viec.shift()) {
    // Trang chết mà không báo thì bỏ sau 4 phút, mở trình duyệt mới và thử lại.
    const xong = await Promise.race([mot(t).then(() => true), ngu(240000)]);
    if (!xong) { console.log(`? ${t.ten}: quá 4 phút, thử lại`); if ((t.lan ?? 0) < 2) viec.push({ ...t, lan: (t.lan ?? 0) + 1 }); else hong.push({ loai: "BÀI THỬ HỎNG", ten: t.ten, khoa: "quá 4 phút" }); await moTrang(); }
  }
  await duyet.close().catch(() => {});
}
const hang = [...the];
await Promise.all(Array.from({ length: Number(co.luong) }, () => tho(hang)));

if (co.ra) hong.forEach((h, i) => { if (h.tran) writeFileSync(join(co.ra, `the-${i + 1}.json`), JSON.stringify({ ten: h.khoa, tran: JSON.parse(h.tran), buoc: [] })); });
console.log("");
const gop = new Map();
hong.forEach((h, i) => { const k = `${h.loai}: ${h.khoa}`; const cu = gop.get(k); gop.set(k, { n: (cu?.n ?? 0) + 1, i: cu?.i ?? i + 1, h: cu?.h ?? h }); });
for (const [k, { n, i, h }] of gop) console.log(`TRƯỢT ${n}x ${k} — ${h.ten} (the-${i}.json)${h.vet ? ` | ${h.vet.join(" → ")} | ảnh ${h.anh}.png` : ""}`);
console.log(gop.size ? `HỎNG: ${gop.size} loại.` : "ĐẠT: thứ gì sáng cũng bấm được.");
process.exit(gop.size ? 1 : 0);
