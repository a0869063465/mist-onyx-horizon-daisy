"use strict";
const W = 1080, H = 1920, K = W / 424, P = window.PLAN;
const cv = document.getElementById("c"), g = cv.getContext("2d");
const COL = { mana: "#3ec6ff", sao: "#ffbe0b", act: "#ffd43b", skn: "#ff4f93", mag: "#ee5bff", ok: "#4dff9a", bad: "#ff4d4d", atk: "#ff8a1a", w: "#ffffff", t1: "#46e874", t2: "#ffd23f", t3: "#ff9a2e", t4: "#ff4a3d", t5: "#ff7ac8", t6: "#c77dff", t7: "#fffffe", t8: "#fffffe" };
const V1 = P.dur, B = window.BLOCK, T0 = B.at, TOTAL = V1 + B.dur;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; };
const out3 = (k) => 1 - (1 - clamp(k)) ** 3, back = (k) => { k = clamp(k); const c = 2.2; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const seg = (t, a, b) => clamp((t - a) / (b - a)), rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const bell = (t, a, b, fin = 0.2, fout = 0.25) => Math.min(seg(t, a, a + fin), 1 - seg(t, b - fout, b));
const img = {}, clips = {};
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const pad = (n) => String(n).padStart(5, "0");
/* ---------- mốc trong clip ---------- */
const vt = (c, real) => (real - c.t[0]) * c.rate;
const evAt = (c, name) => { const m = c.marks.find((x) => x[0] === "ev:" + name); return vt(c, m[1]); };
let cuts = [];
async function boot() {
  for (const [r, u] of [["latin", "U+0000-00FF,U+2000-206F,U+2192,U+00D7"], ["latin-ext", "U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF"], ["vietnamese", "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB"]]) {
    const f = new FontFace("BC", `url(/pub/fonts/barlow-condensed-${r}-800-normal.woff2)`, { weight: "800", unicodeRange: u }); await f.load(); document.fonts.add(f);
  }
  await document.fonts.load('800 60px BC', "Ắấộữ aA1");
  for (const [k, s] of [["logo", "ui/logo.webp"], ["gem", "ui/gem.webp"], ["star", "ui/star.webp"]]) img[k] = await load("/pub/" + s);
  for (const c of new Set(P.cuts.map((x) => x.clip))) { const m = await (await fetch(`/cap/${c}/meta.json`)).json(); clips[c] = { name: c, ...m, vt: m.t.map((x) => (x - m.t[0]) * m.rate), cache: new Map() }; }
  cuts = P.cuts.map((x, i) => { const c = clips[x.clip]; const dn = c.marks.filter((m) => m[0] === "down"), base = x.dn != null ? vt(c, x.tp ? c.marks.filter((m) => m[0] === "tap" && m[1] > dn[x.dn][1])[x.tp - 1][1] : dn[x.dn][1]) + x.off : x.abs ?? evAt(c, x.ev) + (x.off || 0); return { ...x, c, end: P.cuts[i + 1]?.t ?? V1, src: (T) => base + (T - x.at) * (x.rate ?? 1) }; });
  for (const k of ["mana", "sao", "ok", "bad", "skn", "mag", "atk", "w", "t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8"]) img["dot_" + k] = dot(COL[k]);
}
function dot(c) { const o = new OffscreenCanvas(128, 128), x = o.getContext("2d"), r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "#fff"); r.addColorStop(0.18, c); r.addColorStop(0.45, c + "66"); r.addColorStop(1, c + "00"); x.fillStyle = r; x.fillRect(0, 0, 128, 128); return o; }
async function frameOf(c, s) {
  let lo = 0, hi = c.vt.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (c.vt[m] <= s + 0.003) lo = m; else hi = m - 1; }
  if (!c.cache.has(lo)) { if (c.cache.size > 3) c.cache.delete(c.cache.keys().next().value); c.cache.set(lo, await createImageBitmap(await (await fetch(`/cap/${c.name}/${pad(lo)}.jpg`)).blob())); }
  return c.cache.get(lo);
}
/* ---------- máy quay: [giây, cx, cy, z, nhảy?] ---------- */
const CAM = [
  [0, 110, 640, 1.35, 1], [0.75, 100, 630, 1.75], [0.75, 190, 450, 1.25, 1], [1.45, 170, 420, 1.6], [1.45, 212, 470, 1.2, 1], [2.1, 212, 470, 1.55],
  [2.1, 212, 551, 1, 1], [2.35, 212, 551, 1], [3.1, 330, 760, 2.15], [4.0, 330, 757, 2.25],
  [4.0, 212, 525, 0.95, 1], [6.5, 212, 525, 0.965], [6.95, 212, 540, 0.97], [6.95, 260, 640, 1.3, 1], [7.7, 312, 735, 1.9], [10.8, 315, 735, 1.98], [13.4, 315, 735, 2.02], [13.75, 260, 640, 1.4],
  [13.75, 212, 551, 1, 1], [14.4, 218, 556, 1.03], [15.0, 212, 497, 0.9], [16.9, 212, 497, 0.9], [17.65, 212, 497, 0.91], [17.65, 212, 497, 0.9, 1], [19.0, 212, 497, 0.9], [19.6, 212, 551, 1.0], [20.35, 212, 551, 1.04],
  [20.35, 212, 551, 1.02, 1], [21.0, 205, 551, 1.06], [22.55, 200, 540, 1.1], [22.55, 212, 640, 1.3, 1], [23.2, 212, 712, 1.72], [25.1, 212, 712, 1.8],
  [25.1, 212, 551, 1, 1], [26.9, 212, 551, 1.02], [27.35, 212, 551, 1.03], [28.0, 318, 655, 2.0], [30.0, 322, 655, 2.15], [30.6, 212, 551, 1.1], [36.2, 212, 551, 1.25],
  [36.2, 212, 620, 1.2, 1], [36.9, 212, 497, 0.9], [39.25, 212, 497, 0.91], [39.25, 212, 497, 0.9, 1], [40.6, 212, 497, 0.9], [41.1, 170, 590, 1.35], [42.35, 160, 595, 1.45],
  [42.35, 212, 551, 1, 1], [42.9, 212, 551, 1.02], [43.4, 300, 640, 1.7], [44.7, 305, 645, 1.8], [44.7, 212, 497, 0.9, 1], [46.1, 212, 497, 0.9], [46.5, 235, 600, 1.45], [47.3, 240, 600, 1.5], [47.9, 318, 660, 1.9], [49.2, 320, 660, 2.0],
  [49.2, 212, 551, 1, 1], [49.9, 212, 551, 1.0], [50.3, 300, 640, 1.6], [51.0, 300, 640, 1.65], [51.4, 212, 551, 1.0], [52.1, 212, 551, 1.02], [52.1, 212, 551, 1.05, 1], [52.9, 160, 600, 1.3], [53.6, 130, 610, 1.6], [55.2, 140, 600, 1.5], [55.8, 212, 551, 1.0], [58.1, 212, 551, 1.06],
  [58.1, 212, 540, 0.97, 1], [59.6, 212, 540, 0.98], [59.6, 212, 540, 0.98, 1], [61.7, 212, 520, 1.0], [62.1, 150, 430, 1.4], [63.3, 160, 440, 1.4], [64.0, 212, 551, 1], [67.4, 212, 551, 1.15],
];
function cam(t) {
  let i = 0; while (i + 1 < CAM.length && CAM[i + 1][0] <= t) i++;
  const a = CAM[i], b = CAM[i + 1]; let r = a.slice(1, 4);
  if (b && !b[4] && b[0] > a[0]) { const k = ease((t - a[0]) / (b[0] - a[0])); r = [lerp(a[1], b[1], k), lerp(a[2], b[2], k), Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), k))]; }
  let [x, y, z] = r; for (const q of QUAKE) { const d = t - q[0]; if (d > 0 && d < 0.6) { const p = q[1] * (1 - d / 0.6) ** 2; x += Math.sin(d * 71) * p; y += Math.cos(d * 57) * p; z *= 1 + 0.012 * p * (1 - d / 0.6); } }
  const w = 424 / z / 2, h = H / K / z / 2; x = w * 2 >= 424 ? 212 : clamp(x, w, 424 - w); y = clamp(y, 62 + h, 928 - h); if (2 * h > 866) y = 495; return { x, y, z };
}
const QUAKE = [[0.35, 5], [0.95, 4], [27.3, 4], [41.4, 3], [46.9, 6], [50.95, 5], [53.1, 9], [62.0, 7]];
let C; const X = (x) => W / 2 + (x - C.x) * C.z * K, Y = (y) => H / 2 + (y - C.y) * C.z * K;
/* ---------- phụ đề ---------- từ {màu|chữ} */
const CAPS = [
  [0, 1.07, "Trong {sao|Clash of the Beasts},"], [1.44, 2.97, "muốn làm gì bạn cũng cần nhìn {mana|mana}."],
  [3.68, 4.14, "Đầu mỗi lượt,"], [4.38, 5.53, "hai bên cùng {act|nhận} {mana|2 mana}."],
  [6.03, 7.1, "{mana|Mana} chưa dùng được {act|giữ lại},"], [7.24, 8.18, "quả cầu chứa tối đa {mana|3},"], [8.34, 9.22, "bình chứa tối đa {mana|2}."], [9.73, 11.03, "Đầy cả hai thì phần dư {bad|bị mất}."],
  [11.74, 12.94, "Bạn {act|tiêu} {mana|mana} để {act|rút bài},"], [13.29, 14.0, "mỗi lượt {mana|1 lá},"], [14.35, 15.1, "mỗi lá {mana|1 mana}."],
  [15.41, 16.02, "{act|Triệu hồi} quái,"], [16.19, 17.96, "dùng {skn|kỹ năng} hay dùng {skn|phép} cũng có thể tốn {mana|mana}."], [18.52, 20.08, "Có lá {ok|miễn phí}, có lá bắt buộc {act|phải trả}."],
  [20.78, 21.8, "{mana|Mana} đã tiêu không mất đi."], [22.15, 22.95, "Nó vào {mana|mộ mana},"], [23.11, 24.18, "gom đủ thì đổi thành {sao|sao}."],
  [24.9, 26.16, "{t1|Sao đầu tiên} cần {mana|1 mana}."], [26.46, 27.58, "{t2|Sao thứ hai} cần thêm {mana|3}."], [28.1, 28.74, "Từ {t3|sao thứ ba},"], [28.92, 29.8, "mỗi {sao|sao} cần thêm {mana|4}."],
  [30.6, 31.95, "{sao|Sao} quyết định bạn {act|gọi} được quái nào."], [32.31, 32.81, "Có {t1|1 sao},"], [32.97, 34.21, "bạn chỉ {act|gọi} được quái {t1|1 sao}."], [34.61, 36.02, "{act|Lên sao} là bạn bước sang giai đoạn mới,"], [36.42, 37.35, "{act|gọi} được quái mạnh hơn."],
  [38.05, 39.04, "{act|Gọi} quái không làm mất {sao|sao}."], [39.39, 39.98, "Đạt {t7|7 sao},"], [39.98, 41.07, "bạn {act|gọi} được cả quái {t8|8 sao}."],
  [41.89, 42.16, "Vì vậy,"], [42.52, 43.96, "tiêu {mana|mana} sớm thì {act|lên sao} sớm."], [44.31, 46.28, "Nhưng nhớ {act|chừa lại} {mana|mana} để {bad|đáp trả} đối thủ."],
];
const vmap = (s) => { for (const [a, b, o] of P.voice) if (s >= a - 1e-6 && s <= b + 1e-6) return o + s - a; throw new Error("voice " + s); };
const mkCaps = (list, vm) => { const caps = list.map(([a, b, s]) => { const words = []; for (const m of s.matchAll(/\{(\w+)\|([^}]+)\}([.,]?)|(\S+)/g)) { if (m[4]) words.push({ w: m[4], c: COL.w }); else { const p = m[2].split(" "); p.forEach((w, i) => words.push({ w: w, tail: i === p.length - 1 ? m[3] : "", c: COL[m[1]] })); } } return { a: vm(a), b: vm(b), words }; });
caps.forEach((c, i) => { const n = caps[i + 1]; c.end = Math.min(c.b + 0.9, n ? n.a - 0.02 : c.b + 1.2); }); return caps; };
const caps = mkCaps(CAPS, vmap);
const CAPY = [[0, 1360], [2.1, 760], [4.0, 1010], [6.95, 800], [13.75, 1470], [22.55, 620], [25.1, 1470], [28.0, 1420], [30.2, 1560], [36.2, 1470], [43.3, 1420], [44.7, 1470], [47.6, 1420], [49.2, 1470], [58.1, 1290], [59.6, 1400]];
const pick = (tab, t) => { let v = tab[0][1]; for (const r of tab) if (r[0] <= t) v = r[1]; return v; };
const F = (n) => `800 ${n}px BC`;
function strokeText(s, x, y, size, col, o = {}) { g.save(); g.font = F(size); g.textAlign = o.align ?? "center"; g.textBaseline = "middle"; g.lineJoin = "round"; if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = o.blur ?? 28; } g.lineWidth = o.lw ?? size * 0.16; g.strokeStyle = o.stroke ?? "rgba(6,10,28,.95)"; g.strokeText(s, x, y); g.shadowBlur = 0; g.fillStyle = col; if (o.metal) { const q = g.createLinearGradient(0, y - size / 2, 0, y + size / 2); q.addColorStop(0, "#fff7c9"); q.addColorStop(0.45, col); q.addColorStop(1, "#ff8a1a"); g.fillStyle = q; } g.fillText(s, x, y); g.restore(); }
function drawCaption(t, list = caps, ys = CAPY) {
  const c = list.find((c) => t >= c.a - 0.12 && t < c.end); if (!c) return;
  const size = 86, y0 = pick(ys, c.a + 0.05), sp = 20; g.save(); g.font = F(size);
  const ws = c.words.map((w) => g.measureText(w.w + (w.tail ?? "")).width); const lines = [[]]; let lw = 0;
  const total = ws.reduce((a, b) => a + b + sp, -sp), max = total > 940 ? Math.max(total / 2 + 90, 520) : 960;
  ws.forEach((w, i) => { if (lw + w > max && lines.at(-1).length) { lines.push([]); lw = 0; } lines.at(-1).push(i); lw += w + sp; });
  const k0 = out3((t - c.a + 0.12) / 0.22), kx = 1 - seg(t, c.end - 0.12, c.end), LH = 102, hh = lines.length * LH;
  const wid = Math.max(...lines.map((l) => l.reduce((a, i) => a + ws[i] + sp, -sp)));
  g.globalAlpha = k0 * kx; const bw = (wid + 90) * lerp(0.7, 1, k0), top = y0 - hh / 2 - 22;
  const pl = g.createLinearGradient(W / 2 - bw / 2, 0, W / 2 + bw / 2, 0); pl.addColorStop(0, "rgba(8,14,44,0)"); pl.addColorStop(0.12, "rgba(8,14,44,.82)"); pl.addColorStop(0.88, "rgba(8,14,44,.82)"); pl.addColorStop(1, "rgba(8,14,44,0)");
  g.fillStyle = pl; g.fillRect(W / 2 - bw / 2, top, bw, hh + 44);
  const ln = g.createLinearGradient(W / 2 - bw / 2, 0, W / 2 + bw / 2, 0); const sh = (t * 0.6) % 1; ln.addColorStop(0, "rgba(62,198,255,0)"); ln.addColorStop(clamp(sh * 0.8 + 0.1, 0.02, 0.98), "#ffffff"); ln.addColorStop(1, "rgba(255,190,11,0)"); g.fillStyle = ln; g.fillRect(W / 2 - bw / 2, top, bw, 4); g.fillRect(W / 2 - bw / 2, top + hh + 40, bw, 4);
  const N = c.words.length; let n = 0;
  lines.forEach((l, li) => { let x = W / 2 - l.reduce((a, i) => a + ws[i] + sp, -sp) / 2; const y = y0 - hh / 2 + LH * (li + 0.5);
    for (const i of l) { const w = c.words[i], ta = c.a - 0.1 + ((c.b - c.a) * n++) / N * 0.92, k = back((t - ta) / 0.26), a = clamp((t - ta) / 0.12); if (a > 0) { const cx = x + ws[i] / 2, pop = w.c !== COL.w ? 1 + 0.1 * Math.max(0, 1 - (t - ta) / 0.5) : 1; g.save(); g.globalAlpha = a * kx; g.translate(cx, y + (1 - k) * 34); g.scale(pop * lerp(0.6, 1, k), pop * lerp(0.6, 1, k)); g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 14; g.strokeStyle = "#060a1c"; if (w.c !== COL.w) { g.shadowColor = w.c; g.shadowBlur = 22; } const s = w.w + (w.tail ?? ""); g.strokeText(s, -ws[i] / 2, 0); g.shadowBlur = 0; g.fillStyle = "#fff"; g.fillText(s, -ws[i] / 2, 0); if (w.c !== COL.w) { g.fillStyle = w.c; g.fillText(w.w, -ws[i] / 2, 0); } g.restore(); } x += ws[i] + sp; } });
  g.restore();
}
/* ---------- hiệu ứng ---------- */
const sprite = (k, x, y, r, a = 1) => { g.globalAlpha = a; g.drawImage(img["dot_" + k], x - r, y - r, r * 2, r * 2); };
function icon(k, x, y, h, rot = 0, a = 1) { const i = img[k], w = (h * i.width) / i.height; g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); }
const lum = (c, k, to) => { const n = parseInt(c.slice(1), 16), f = (s) => Math.round(lerp((n >> s) & 255, to, 1 - k)); return `rgb(${f(16)},${f(8)},${f(0)})`; };
function starV(x, y, r, tier, rot = 0) { // sao hai tông như sao trên lá: mỗi cánh nửa sáng nửa tối, màu theo cấp
  const c = COL["t" + tier], hi = lum(c, 0.7, 255), lo = lum(c, 0.78, 0), q = (i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.4 : r; return [Math.cos(a) * d, Math.sin(a) * d]; };
  g.save(); g.translate(x, y); g.rotate(rot); g.lineJoin = "round"; g.beginPath(); for (let i = 0; i < 10; i++) g.lineTo(...q(i)); g.closePath(); g.shadowColor = c; g.shadowBlur = r * 0.45; g.strokeStyle = "#05070c"; g.lineWidth = r * 0.16; g.stroke(); g.shadowBlur = 0;
  for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(...q(i)); g.lineTo(...q(i + 1)); g.closePath(); g.fillStyle = g.strokeStyle = i % 2 ? hi : lo; g.lineWidth = 1; g.fill(); g.stroke(); } g.restore(); }
function ring(t, a, b, x, y, r, k = "mana") { // vòng khoanh quay, có hạt chạy quanh
  const p = bell(t, a, b, 0.35, 0.3); if (p <= 0) return; const sx = X(x), sy = Y(y), R = r * C.z * K * lerp(2.4, 1, out3((t - a) / 0.4)) * (1 + 0.035 * Math.sin(t * 7)); g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = p;
  g.strokeStyle = COL[k]; g.shadowColor = COL[k]; g.shadowBlur = 26; g.lineWidth = 7; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(sx, sy, R, t * 2.4 + i * 2.094, t * 2.4 + i * 2.094 + 1.45); g.stroke(); }
  g.shadowBlur = 0; g.lineWidth = 3; g.globalAlpha = p * 0.7; g.setLineDash([6, 16]); g.lineDashOffset = t * 60; g.beginPath(); g.arc(sx, sy, R * 1.16, 0, 7); g.stroke(); g.setLineDash([]);
  for (let i = 0; i < 10; i++) { const an = -t * 1.7 + i * 0.628, q = R * (1.12 + 0.1 * Math.sin(t * 5 + i * 2)); sprite(i % 3 ? k : "w", sx + Math.cos(an) * q, sy + Math.sin(an) * q, 13 + 9 * rnd(i), p * 0.9); } g.restore();
}
function spot(t, a, b, list, dark = 0.55) { const p = bell(t, a, b, 0.3, 0.3); if (p <= 0) return; const o = spot.c ??= new OffscreenCanvas(W / 4, H / 4), x = o.getContext("2d"); x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, W, H); x.fillStyle = `rgba(3,5,22,${dark * p})`; x.fillRect(0, 0, W, H); x.globalCompositeOperation = "destination-out"; for (const [cx, cy, r] of list) { const R = (r * C.z * K) / 4, px = X(cx) / 4, py = Y(cy) / 4, q = x.createRadialGradient(px, py, R * 0.8, px, py, R * 1.5); q.addColorStop(0, "#000"); q.addColorStop(1, "transparent"); x.fillStyle = q; x.fillRect(0, 0, W, H); } g.save(); g.drawImage(o, 0, 0, W, H); g.restore(); }
function burst(t, a, x, y, k, n = 34, spd = 520, life = 0.95, seed = 1, scr = false) { const d = t - a; if (d < 0 || d > life) return; const sx = scr ? x : X(x), sy = scr ? y : Y(y); g.save(); g.globalCompositeOperation = "lighter"; const f = 1 - d / life;
  sprite(k, sx, sy, 60 + 520 * out3(d / 0.35), 0.75 * (1 - clamp(d / 0.4))); g.globalAlpha = f * 0.9; g.strokeStyle = COL[k]; g.lineWidth = 16 * f; g.beginPath(); g.arc(sx, sy, 40 + 430 * out3(d / life), 0, 7); g.stroke();
  for (let i = 0; i < n; i++) { const an = rnd(i + seed * 37) * 6.283, v = spd * (0.35 + rnd(i * 3 + seed)), q = v * out3(d / life), px = sx + Math.cos(an) * q, py = sy + Math.sin(an) * q + 240 * d * d; sprite(i % 4 ? k : "w", px, py, (10 + 22 * rnd(i + 9)) * f, f); } g.restore(); }
function fly(t, a, dur, p0, p1, o = {}) { // ngọc bay cong có đuôi sáng
  const n = o.n ?? 1, gap = o.gap ?? 0.1; for (let j = 0; j < n; j++) { const s = a + j * gap, k = (t - s) / dur; if (k < 0 || k > 1.25) continue; const at = (q) => { const e = ease(q), bx = (p0[0] + p1[0]) / 2 + (o.bow ?? 160) * (j % 2 ? -0.6 : 1), by = (p0[1] + p1[1]) / 2 - (o.up ?? 120); return [(1 - e) ** 2 * p0[0] + 2 * e * (1 - e) * bx + e * e * p1[0], (1 - e) ** 2 * p0[1] + 2 * e * (1 - e) * by + e * e * p1[1]]; };
    g.save(); g.globalCompositeOperation = "lighter"; for (let i = 14; i > 0; i--) { const q = k - i * 0.022; if (q > 0 && q < 1) { const [x, y] = at(q); sprite(o.k ?? "mana", x, y, (o.size ?? 90) * 0.55 * (1 - i / 15), 0.55 * (1 - i / 15)); } } g.restore(); if (k <= 1) { const [x, y] = at(k); g.save(); if (o.tier) starV(x, y, (o.size ?? 90) * 0.56 * (1 + 0.25 * Math.sin(k * 3.14)), o.tier, Math.sin(k * 9) * 0.3); else icon(o.icon ?? "gem", x, y, (o.size ?? 90) * (1 + 0.25 * Math.sin(k * 3.14)), Math.sin(k * 9) * 0.3); g.restore(); } } }
function pop(t, a, b, s, x, y, size, col, o = {}) { if (t < a || t > b) return; const k = back((t - a) / 0.3), e = 1 - seg(t, b - 0.25, b); g.save(); g.globalAlpha = clamp((t - a) / 0.1) * e; g.translate(x, y - (o.rise ?? 0) * out3((t - a) / (b - a))); g.scale(k, k); g.rotate(o.rot ?? 0); strokeText(s, 0, 0, size, col, { glow: col, ...o }); g.restore(); }
function pill(t, a, b, s, x, y, col, o = {}) { const p = bell(t, a, b, 0.25, 0.2); if (p <= 0) return; const size = o.size ?? 58; g.save(); g.font = F(size); const w = g.measureText(s).width + 64 + (o.icon ? size * 1.05 : 0), h = size * 1.55, k = back((t - a) / 0.32); g.translate(x, y); g.scale(k, k); g.globalAlpha = p; g.shadowColor = col; g.shadowBlur = 30; const q = g.createLinearGradient(0, -h / 2, 0, h / 2); q.addColorStop(0, "#1b2a66"); q.addColorStop(1, "#090f30"); g.fillStyle = q; g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill(); g.stroke(); g.shadowBlur = 0; if (o.icon) icon(o.icon, -w / 2 + 34 + size * 0.42, 0, size * 1.05); g.textBaseline = "middle"; g.textAlign = "center"; g.fillStyle = o.ink ?? "#fff"; g.fillText(s, o.icon ? size * 0.5 : 0, 3); g.restore(); }
function link(t, a, b, x0, y0, x1, y1, col) { const p = bell(t, a, b, 0.3, 0.2); if (p <= 0) return; const k = out3((t - a) / 0.35); g.save(); g.globalAlpha = p; g.strokeStyle = col; g.lineWidth = 6; g.shadowColor = col; g.shadowBlur = 18; g.beginPath(); g.moveTo(x0, y0); g.lineTo(lerp(x0, x1, k), lerp(y0, y1, k)); g.stroke(); g.restore(); }
function chip(t, a, b, s) { const p = bell(t, a, b, 0.25, 0.25); if (p <= 0) return; g.save(); g.globalAlpha = p; const x = 46 - (1 - out3((t - a) / 0.35)) * 260; g.font = F(46); const w = g.measureText(s).width + 56; const q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, "#ff8a1a"); q.addColorStop(1, "#ff4f93"); g.fillStyle = q; g.beginPath(); g.moveTo(x, 70); g.lineTo(x + w + 22, 70); g.lineTo(x + w, 138); g.lineTo(x - 22, 138); g.fill(); g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText(s, x + 24, 106); g.restore(); }
function dim(a) { g.fillStyle = `rgba(4,6,26,${a})`; g.fillRect(0, 0, W, H); }
function rays(t, x, y, k, a) { g.save(); g.globalCompositeOperation = "lighter"; g.translate(x, y); g.rotate(t * 0.25); for (let i = 0; i < 14; i++) { g.rotate(6.283 / 14); const q = g.createLinearGradient(0, 0, 1300, 0); q.addColorStop(0, k[i % k.length] + "aa"); q.addColorStop(1, k[i % k.length] + "00"); g.globalAlpha = a * (0.5 + 0.3 * Math.sin(t * 2 + i)); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.lineTo(1300, -110); g.lineTo(1300, 110); g.fill(); } g.restore(); }
function motes(t, a = 0.5) { g.save(); g.globalCompositeOperation = "lighter"; const ks = ["mana", "sao", "mag", "w"]; for (let i = 0; i < 26; i++) { const s = 0.03 + 0.05 * rnd(i), y = H * (1 - ((t * s + rnd(i + 50)) % 1.1)), x = W * rnd(i + 7) + 40 * Math.sin(t * 0.7 + i); sprite(ks[i % 4], x, y, 5 + 9 * rnd(i + 3), a * (0.4 + 0.4 * Math.sin(t * 2 + i * 1.7))); } g.restore(); }
function wipe(t, at, cols) { const d = (t - at + 0.17) / 0.38; if (d < 0 || d > 1) return; g.save(); g.translate(W / 2, H / 2); g.rotate(-0.42); cols.forEach((c, i) => { const y = lerp(-2100, 2100, ease(clamp(d * 1.25 - i * 0.08))), h = 760 - i * 150; g.fillStyle = c; g.globalAlpha = 0.95; g.fillRect(-1400, y - h / 2, 2800, h); }); g.restore(); }
function flash(t, at, a = 0.7, d = 0.22) { const k = (t - at) / d; if (k >= 0 && k < 1) { g.save(); g.globalAlpha = a * (1 - k) ** 2; g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.restore(); } }
function finger(t, cut) { const s = cut.src(t); let pos = null, down = false; for (const m of cut.c.marks) { const mt = vt(cut.c, m[1]); if (mt > s + 0.001) break; if (m[0] === "tap") { const d = s - mt; if (d < 0.45) { const x = X(m[2]), y = Y(m[3]), k = d / 0.45; g.save(); g.globalAlpha = 1 - k; g.strokeStyle = "#fff"; g.lineWidth = 9 * (1 - k) + 2; g.beginPath(); g.arc(x, y, 26 + 74 * out3(k), 0, 7); g.stroke(); g.fillStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.arc(x, y, 34 * (1 - k), 0, 7); g.fill(); g.restore(); } } if (m[0] === "down" || m[0] === "move") { pos = m; down = true; } if (m[0] === "up") down = false; }
  if (down && pos) { const x = X(pos[2]), y = Y(pos[3]); g.save(); g.fillStyle = "rgba(255,255,255,.5)"; g.strokeStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 36, 0, 7); g.fill(); g.stroke(); g.restore(); } }
/* chỗ trong trận (toạ độ màn game) */
const ORB = [377, 875], FLASK = [388, 907], FORB = [362, 165], FFLASK = [380, 196], STAR = [331, 672], GRAVE = [374, 672], PILE = [354, 598];
const S = (p) => [X(p[0]), Y(p[1])];
function ladder(t) { // 7 bậc: số ngọc cần thêm cho từng sao (STAR_COST)
  const T0 = 30.35, need = [1, 3, 4, 4, 4, 4, 4], when = [31.0, 32.45, 34.6, 34.85, 35.1, 35.35, 35.6], p = bell(t, T0, 36.2, 0.35, 0.25); if (p <= 0) return;
  g.save(); g.globalAlpha = p; rays(t, W / 2, 760, ["#3ec6ff", "#ff4f93", "#ffbe0b", "#7a5cff"], 0.22 * p); strokeText("MANA CẦN CHO MỖI SAO", W / 2, 236, 74, COL.sao, { metal: true, glow: "#ff8a1a" });
  need.forEach((n, i) => { const ka = out3((t - T0 - 0.06 * i) / 0.4); if (ka <= 0) return; const y = 1300 - i * 156, x = 90 + i * 22, w = 900 - i * 0, lit = clamp((t - when[i]) / 0.25), done = clamp((t - when[i] - 0.1 * n - 0.1) / 0.25);
    g.save(); g.translate((1 - ka) * (i % 2 ? 500 : -500), 0); g.globalAlpha = p * ka; const q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, lit ? "rgba(40,70,190,.95)" : "rgba(20,30,80,.85)"); q.addColorStop(1, lit ? "rgba(140,40,170,.85)" : "rgba(16,20,56,.8)"); g.fillStyle = q; g.strokeStyle = done > 0 ? COL["t" + (i + 1)] : "rgba(120,160,255,.45)"; g.lineWidth = done > 0 ? 6 : 3; if (done > 0) { g.shadowColor = COL["t" + (i + 1)]; g.shadowBlur = 24 * done; } g.beginPath(); g.roundRect(x - i * 11, y - 64, w - i * 11 - 20, 128, 26); g.fill(); g.stroke(); g.shadowBlur = 0;
    const sx = x - i * 11 + 84; g.save(); g.globalAlpha *= lerp(0.35, 1, done); starV(sx, y, 58 * (1 + 0.35 * Math.sin(3.14 * done)), i + 1, done * 6.283 * 0.2 * (1 - done)); g.restore(); strokeText(String(i + 1), sx, y + 6, 56, "#fff", { lw: 10 });
    for (let j = 0; j < n; j++) { const kj = clamp((t - when[i] - j * 0.1) / 0.28), gx = sx + 140 + j * 92; g.save(); g.globalAlpha *= 0.22; icon("gem", gx, y, 84); g.restore(); if (kj > 0) { const e = back(kj); g.save(); icon("gem", lerp(gx, gx, e), y - (1 - out3(kj)) * 200, 88 * lerp(1.5, 1, out3(kj)), 0, kj); g.restore(); } }
    if (lit > 0) { g.globalAlpha = p * lit; strokeText((i ? "+" : "") + n, x + w - i * 22 - 100, y + 4, 84 * lerp(1.5, 1, out3(lit)), COL.mana, { glow: COL.mana }); } g.restore();
    if (t >= when[i] + 0.1 * n + 0.1) burst(t, when[i] + 0.1 * n + 0.1, sx, y, "t" + (i + 1), 16, 300, 0.7, i, true); });
  g.restore();
}
function overlay(t, cut) {
  // mở đầu
  if (t < 2.25) { const k = back(seg(t, 0.05, 0.5)), o = seg(t, 1.9, 2.22); rays(t, W / 2, 740, ["#ffbe0b", "#ff4f93", "#3ec6ff"], 0.5 * (1 - o)); g.save(); g.globalAlpha = 1 - o; g.translate(W / 2, 740); const z = k * (1 + 0.02 * Math.sin(t * 6)) * (1 + 0.7 * o); g.scale(z, z); icon("logo", 0, 0, 860); g.restore(); burst(t, 0.3, W / 2, 740, "sao", 60, 900, 1.1, 5, true); }
  if (t > 2.1 && t < 4.05) { spot(t, 2.6, 4.2, [[377, 880, 44]], 0.6); ring(t, 2.7, 4.2, 377, 877, 40); }
  // nhận 2 mana
  if (t > 4 && t < 7) { spot(t, 4.1, 6.9, [[...ORB, 46], [...FORB, 46]], 0.45); ring(t, 4.3, 6.9, ...ORB, 32); ring(t, 4.5, 6.9, FORB[0], FORB[1], 32, "bad"); for (const [q, d] of [[ORB, 0], [FORB, 0.05]]) { fly(t, 4.42 + d, 0.42, [W / 2, 1010], S(q), { n: 2, gap: 0.09, size: 96 }); burst(t, 4.95 + d, q[0], q[1], "mana", 26, 360, 0.8, 3); } pop(t, 5.0, 6.8, "+2", X(ORB[0]) - 190, Y(ORB[1]) - 60, 150, COL.mana, { rise: 30 }); pop(t, 5.05, 6.8, "+2", X(FORB[0]) - 190, Y(FORB[1]) + 40, 150, COL.mana, { rise: 30 }); }
  chip(t, 4.95, 6.85, "VÒNG 2"); chip(t, 7.5, 10.7, "VÒNG 3"); chip(t, 11.35, 13.6, "VÒNG 4");
  // giữ lại, cầu 3 bình 2
  if (t > 6.9 && t < 13.8) { ring(t, 8.0, 9.35, ...ORB, 25); ring(t, 9.1, 10.75, FLASK[0] - 2, FLASK[1], 19, "sao"); fly(t, 7.05, 0.42, [300, 900], S(ORB), { n: 2, size: 92 }); burst(t, 7.6, ...ORB, "mana", 24, 360, 0.8, 8);
    const o = S(ORB), f = S(FLASK); link(t, 8.05, 10.75, 330, 1120, o[0] - 95, o[1] - 70, COL.mana); pill(t, 8.0, 10.75, "Quả cầu: tối đa 3", 330, 1080, COL.mana, { icon: "gem", size: 62 }); link(t, 9.15, 10.75, 330, 1300, f[0] - 90, f[1] - 16, COL.sao); pill(t, 9.1, 10.75, "Bình: tối đa 2", 330, 1260, COL.sao, { icon: "gem", size: 62 });
    // dư thì mất
    if (t > 11) { ring(t, 11.1, 13.5, ORB[0] + 4, ORB[1] + 14, 40, "bad"); const h = [o[0] - 60, o[1] - 110], d = t - 11.95; if (d < 0) fly(t, 11.42, 0.5, [260, 900], h, { n: 2, gap: 0.03, size: 110, k: "mana" }); else { g.save(); for (let i = 0; i < 26; i++) { const a = -2.6 + rnd(i) * 2.2, v = 300 + 520 * rnd(i + 4), x = h[0] + Math.cos(a) * v * d, y = h[1] + Math.sin(a) * v * d + 900 * d * d, r = 14 + 26 * rnd(i + 2), al = 1 - d / 1.1; if (al > 0) { g.globalAlpha = al; g.fillStyle = ["#3ec6ff", "#9fe6ff", "#1f7bd8"][i % 3]; g.save(); g.translate(x, y); g.rotate(d * 9 * (rnd(i) - 0.5) + i); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.6, r * 0.5); g.lineTo(-r * 0.5, r * 0.7); g.fill(); g.restore(); } } g.restore(); burst(t, 11.95, h[0], h[1], "bad", 24, 460, 0.7, 9, true); } pop(t, 12.0, 13.55, "Đầy 3 + 2", 400, 1010, 96, COL.mana); pop(t, 12.25, 13.55, "Dư 2: MẤT", 400, 1140, 130, COL.bad, { rot: -0.05 }); } }
  // rút bài
  if (t > 13.7 && t < 17.7) { ring(t, 13.8, 14.6, ...PILE, 40, "sao"); const o = S(ORB); ring(t, 14.6, 17.4, ...ORB, 27); pop(t, 14.65, 16.6, "−1", o[0] - 20, o[1] - 175, 130, COL.mana, { rise: 40 }); fly(t, 14.75, 0.7, o, S(GRAVE), { size: 84, bow: 120, up: 0 }); burst(t, 15.4, ...GRAVE, "mana", 20, 280, 0.7, 2); pill(t, 16.45, 17.65, "1 lá = 1 mana", 540, 905, COL.mana, { icon: "gem", size: 58 }); }
  // triệu hồi, kỹ năng
  if (t > 17.6 && t < 20.4) { const o = S(ORB); pop(t, 19.3, 20.35, "−1", o[0] - 20, o[1] - 175, 130, COL.mana, { rise: 40 }); fly(t, 19.35, 0.6, o, S(GRAVE), { size: 84, bow: 120, up: 0 }); burst(t, 19.85, 174, 612, "sao", 36, 480, 0.9, 6); burst(t, 19.95, ...GRAVE, "mana", 18, 280, 0.7, 2); }
  if (t > 20.3 && t < 22.6) { ring(t, 20.4, 21.05, 88, 612, 46, "atk"); const p = bell(t, 21.45, 22.6, 0.25, 0.2); if (p > 0) { g.save(); g.globalAlpha = p; g.strokeStyle = COL.mana; g.shadowColor = COL.mana; g.shadowBlur = 26; g.lineWidth = 6; const x0 = X(52), y0 = Y(431), x1 = X(192), y1 = Y(455); g.setLineDash([26, 12]); g.lineDashOffset = -t * 90; g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, 18); g.stroke(); g.restore(); } }
  if (t > 22.5 && t < 25.15) { const a = S([211, 868]), b = S([292, 868]); spot(t, 22.6, 25.3, [[211, 870, 46], [292, 870, 46]], 0.55); burst(t, 23.0, 292, 870, "ok", 20, 320, 0.8, 4); burst(t, 23.95, 211, 870, "mana", 20, 320, 0.8, 5); link(t, 23.05, 25.1, 790, 1130, b[0], b[1] - 270, COL.ok); link(t, 23.95, 25.1, 330, 1130, a[0], a[1] - 270, COL.mana); pill(t, 23.0, 25.1, "0 mana: miễn phí", 760, 1080, COL.ok, { size: 56 }); pill(t, 23.9, 25.1, "1 mana: phải trả", 300, 1080, COL.mana, { size: 56 }); }
  // mộ mana -> sao
  if (t > 25 && t < 30.7) { const o = S(ORB), q = S(GRAVE), s = S(STAR); ring(t, 25.4, 26.9, ...ORB, 27); fly(t, 26.75, 0.62, o, q, { size: 120, bow: 160, up: 0 }); burst(t, 27.37, ...GRAVE, "mana", 34, 420, 0.8, 2); ring(t, 26.8, 27.9, ...GRAVE, 22); fly(t, 27.5, 0.45, q, s, { size: 100, tier: 2, k: "t2", up: 160, bow: 0 }); burst(t, 27.95, ...STAR, "t2", 60, 760, 1.2, 7); ring(t, 28.0, 30.2, ...STAR, 20, "t2"); pop(t, 28.05, 30.3, "LÊN 2 SAO!", 540, 470, 150, COL.t2, { rot: -0.04 }); }
  ladder(t);
  // sao quyết định
  chip(t, 36.4, 37.4, "VÒNG 1"); chip(t, 42.6, 44.6, "VÒNG 6"); chip(t, 49.45, 55.2, "VÒNG 14"); chip(t, 58.3, 63.8, "VÒNG 15");
  if (t > 36.2 && t < 42.4) { const p = bell(t, 37.7, 39.25, 0.25, 0.15); if (p > 0) { g.save(); g.globalAlpha = p; g.strokeStyle = COL.bad; g.shadowColor = COL.bad; g.shadowBlur = 34; g.lineWidth = 8; const e = 6 + 3 * Math.sin(t * 9), x0 = X(128 - e), y0 = Y(599 - e), x1 = X(296 + e), y1 = Y(636 + e); g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, 26); g.stroke(); g.restore(); } ring(t, 38.4, 39.25, ...STAR, 20, "sao"); burst(t, 41.4, 88, 612, "t1", 44, 560, 1, 6); ring(t, 40.95, 42.2, ...STAR, 18, "t1"); pop(t, 41.1, 42.3, "1 sao gọi quái 1 sao", 560, 420, 92, COL.t1); }
  if (t > 42.3 && t < 49.3) { const s = S(STAR); fly(t, 42.75, 0.6, S(ORB), S(GRAVE), { size: 100, bow: 140, up: 0 }); burst(t, 43.4, ...STAR, "t3", 60, 760, 1.2, 7); ring(t, 43.4, 44.6, ...STAR, 20, "t3"); pop(t, 43.45, 44.65, "LÊN 3 SAO!", 400, 1205, 150, COL.t3, { rot: 0.03 }); burst(t, 46.9, 260, 612, "mag", 70, 900, 1.2, 11); burst(t, 46.97, 260, 612, "sao", 40, 620, 1, 12); ring(t, 47.7, 49.1, ...STAR, 20, "t3"); pop(t, 47.8, 49.15, "Vẫn 3 sao", s[0] - 230, s[1] + 175, 120, COL.t3); }
  if (t > 49.2 && t < 55.4) { burst(t, 50.1, ...STAR, "t7", 70, 860, 1.3, 7); ring(t, 50.1, 51.3, ...STAR, 20, "t7"); pop(t, 50.6, 51.9, "ĐỦ 7 SAO!", 540, 420, 160, COL.t7, { rot: -0.03 }); burst(t, 53.05, 88, 612, "bad", 90, 1100, 1.3, 13); burst(t, 53.15, 88, 612, "sao", 60, 800, 1.1, 14); pop(t, 53.4, 55.2, "QUÁI 8 SAO", 560, 330, 150, COL.t8); pop(t, 53.8, 55.2, "Obelisk còn cần hiến tế quái", 560, 460, 60, "#ffffff", {}); }
  if (t > 55.2 && t < 58.3) { const p = bell(t, 55.3, 58.3, 0.3, 0.2); g.save(); g.globalAlpha = p; dim(0.5 * p); for (let i = 0; i < 7; i++) { const x = 126 + i * 138, y = 560 - Math.sin((i / 6) * 3.14) * 90, a = 56.15 + i * 0.2; g.save(); g.globalAlpha = p * 0.25; starV(x, y, 72, i + 1); g.restore(); fly(t, a - 0.42, 0.42, S(ORB), [x, y], { size: 80, bow: 80 - i * 40, up: 260 }); if (t > a) { starV(x, y, 73 * (1 + 0.5 * Math.max(0, 1 - (t - a) / 0.3)) + 2.8 * Math.sin(t * 5 + i), i + 1); strokeText(String(i + 1), x, y + 6, 60, "#fff", { lw: 10 }); burst(t, a, x, y, "t" + (i + 1), 16, 320, 0.7, i, true); } } g.restore(); }
  if (t > 58.1 && t < 64.2) { ring(t, 58.25, 59.6, ...ORB, 30); pill(t, 58.3, 59.6, "Còn 3 mana", 640, 1500, COL.mana, { icon: "gem", size: 62 }); const o = S(ORB); pop(t, 59.7, 61.0, "−1", o[0] - 20, o[1] - 175, 130, COL.mana, { rise: 40 }); burst(t, 61.95, 88, 354, "skn", 90, 1000, 1.3, 13); burst(t, 62.05, 88, 354, "atk", 50, 700, 1.1, 14); pop(t, 62.1, 63.9, "ĐÁP TRẢ!", 690, 1560, 170, COL.skn, { rot: -0.05 }); }
  if (t > 63.9) { const p = seg(t, 63.9, 64.4); dim(0.78 * p); rays(t, W / 2, 700, ["#ffbe0b", "#ff4f93", "#3ec6ff", "#7a5cff"], 0.55 * p); g.save(); g.globalAlpha = p; g.translate(W / 2, 700); const k = back(seg(t, 64.0, 64.5)) * (1 + 0.015 * Math.sin(t * 4)); g.scale(k, k); icon("logo", 0, 0, 780); g.restore(); burst(t, 64.35, W / 2, 700, "sao", 80, 1100, 1.4, 21, true); pop(t, 64.6, 68, "PHẦN 1", W / 2, 1270, 110, "#ffffff"); pop(t, 64.85, 68, "MANA VÀ SAO", W / 2, 1410, 150, COL.sao, { metal: true, glow: "#ff8a1a" }); g.save(); g.globalAlpha = seg(t, 65.1, 65.5); icon("gem", 90, 1410, 115, Math.sin(t * 3) * 0.15); icon("star", 990, 1410, 115, Math.sin(t * 3) * 0.15); g.restore(); }
}
const seekV1 = async (t) => {
  let i = 0; while (i + 1 < cuts.length && cuts[i + 1].t <= t) i++; const cut = cuts[i]; C = cam(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.fillStyle = "#050a16"; g.fillRect(0, 0, W, H);
  const f = await frameOf(cut.c, cut.src(t)), q = f.width / 424, x0 = X(0), y0 = Y(0), sw = 424 * C.z * K, sh = 928 * C.z * K; g.imageSmoothingQuality = "high";
  if (x0 > 0) { g.save(); g.drawImage(f, 0, 0, 4 * q, f.height, 0, y0, x0 + 1, sh); g.drawImage(f, 420 * q, 0, 4 * q, f.height, W - x0 - 1, y0, x0 + 1, sh); g.restore(); }
  g.drawImage(f, x0, y0, sw, sh);
  if (t < 2.1) dim(0.38); if (t > 30.2 && t < 36.2) dim(0.8 * bell(t, 30.2, 36.2, 0.5, 0.2));
  g.save(); if (t > 2.1 && t < 63.9) finger(t, cut); g.restore();
  motes(t, 0.45); overlay(t, cut); drawCaption(t);
  for (const [a, cs] of [[2.1, ["#3ec6ff", "#1b3cff"]], [4.0, ["#3ec6ff", "#7a5cff", "#ff4f93"]], [13.75, ["#ffbe0b", "#ff4f93"]], [36.2, ["#ff8a1a", "#ff4f93", "#7a5cff"]], [42.35, ["#4dff9a", "#3ec6ff"]], [49.2, ["#ff4f93", "#7a5cff", "#ffbe0b"]], [58.1, ["#ff4d4d", "#ff8a1a"]], [T0, WIPE_B]]) wipe(t, a, cs);
  for (const [a, k] of [[0.75, 0.6], [1.45, 0.6], [6.95, 0.35], [17.65, 0.3], [25.1, 0.35], [27.95, 0.5], [46.9, 0.45], [50.1, 0.5], [53.05, 0.75], [61.95, 0.7], [64.0, 0.5]]) flash(t, a, k);
  const e = Math.max(1 - seg(t, 0, 0.12), seg(t, V1 - 0.4, V1)); if (e > 0) { g.fillStyle = `rgba(0,0,0,${e})`; g.fillRect(0, 0, W, H); }
};
window.seek = async (T) => (T < T0 ? seekV1(T) : T < T0 + B.dur ? seekBlock(T - T0) : seekV1(T - B.dur));
window.shot = async (t, name, q = 0.95) => { await window.seek(t); const b = await new Promise((r) => cv.toBlob(r, "image/jpeg", q)); await fetch("/out/" + name, { method: "POST", body: b }); };

