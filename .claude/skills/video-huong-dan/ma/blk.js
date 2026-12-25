"use strict";
/* Đoạn cấp sao: lá thật chụp từ game, màu theo cấp. Thời gian cục bộ t = 0 ở đầu đoạn. */
var WIPE_B = ["#ffbe0b", "#ff4f93", "#7a5cff"];
const PAIR = { 1: ["#46e874", "#1f9bff"], 2: ["#ffd23f", "#ff8a1a"], 3: ["#ff9a2e", "#ff4f93"], 4: ["#ff4a3d", "#ff8a1a"], 5: ["#ff7ac8", "#c77dff"], 7: ["#ffffff", "#ffbe0b"] };
const BG = {}; let capsB = [];
async function bootBlock() {
  for (const s of B.scenes) for (const c of s.cards ?? []) img["k_" + c[0]] ??= await load(`/cards/${c[0]}.png`);
  for (const s of B.scenes) for (const c of s.mats ?? []) img["k_" + c[0]] ??= await load(`/cards/${c[0]}.png`);
  for (const s of B.scenes) for (const e of s.evo ?? []) for (const i of [0, 2]) img["k_" + e[i]] ??= await load(`/cards/${e[i]}.png`);
  img.back = await load("/pub/ui/card-back-you.webp");
  for (const n of ["c20", "c22"]) { const m = await (await fetch(`/cap/${n}/meta.json`)).json(); clips[n] = { name: n, ...m, vt: m.t.map((x) => (x - m.t[0]) * m.rate), cache: new Map() }; }
  const f = await load("/cap/c7/00005.jpg"), o = new OffscreenCanvas(W / 8, H / 8), x = o.getContext("2d"); x.filter = "blur(5px)"; const h = (o.width / f.width) * f.height; x.drawImage(f, -14, (o.height - h) / 2 - 14, o.width + 28, h + 28); BG.board = o;
  const list = []; const mp = (s) => { for (const v of s.voice) list.push([v, s]); }; B.scenes.forEach(mp);
  capsB = B.scenes.flatMap((s) => mkCaps(s.caps, (x) => { for (const [, a, b, o] of s.voice) if (x >= a - 1e-6 && x <= b + 1e-6) return s.t0 + o + x - a; throw new Error("voice " + s.id + " " + x); }).map((c) => ({ ...c, end: Math.min(c.end, s.t0 + s.dur - 0.15) })));
}
const CW = 300, CH = 457.5; // lá trong ảnh: lề 14 x 24
function card(id, cx, cy, w, flip = 1) { const s = w / CW; g.save(); g.translate(cx, cy); if (flip < 0.5) { g.scale(Math.max(0.02, Math.cos(flip * Math.PI)), 1); g.drawImage(img.back, -w / 2, (-CH * s) / 2, w, CH * s); } else { g.scale(Math.max(0.02, -Math.cos(flip * Math.PI)), 1); g.drawImage(img["k_" + id], -w / 2 - 14 * s, (-CH * s) / 2 - 24 * s, 334 * s, 495.5 * s); } g.restore(); }
function backdrop(t, col, a = 0.42) { // sân thật làm mờ, phủ màu theo cấp
  g.imageSmoothingQuality = "high"; g.drawImage(BG.board, 0, 0, W, H); g.fillStyle = "rgba(6,8,34,.72)"; g.fillRect(0, 0, W, H);
  const q = g.createRadialGradient(W / 2, 820, 60, W / 2, 820, 1150); q.addColorStop(0, col[0] + "66"); q.addColorStop(0.5, col[1] + "33"); q.addColorStop(1, "rgba(5,6,26,.55)"); g.fillStyle = q; g.fillRect(0, 0, W, H); rays(t, W / 2, 820, [col[0], col[1], "#7a5cff"], a); }
function fit(s, x, y, size, col, max, o) { g.save(); g.font = F(size); const w = g.measureText(s).width; g.restore(); strokeText(s, x, y, w > max ? (size * max) / w : size, col, o); }
function name2(s, x, y, size, max, a) { // tên lá: xanh lam như trong game, dài thì hai dòng
  g.save(); g.globalAlpha *= a; g.font = F(size); const mw = g.measureText(s).width; if (mw * 0.76 <= max) strokeText(s, x, y, Math.min(size, (size * max) / mw), "#8fe0ff", { glow: COL.mana, blur: 16 }); else { const w = s.split(" "); let k = 1, best = 1e9; for (let i = 1; i < w.length; i++) { const m = Math.max(g.measureText(w.slice(0, i).join(" ")).width, g.measureText(w.slice(i).join(" ")).width); if (m < best) { best = m; k = i; } } const z = Math.min(size, (size * max) / best); strokeText(w.slice(0, k).join(" "), x, y, z, "#8fe0ff", { glow: COL.mana, blur: 16 }); strokeText(w.slice(k).join(" "), x, y + z * 1.02, z, "#8fe0ff", { glow: COL.mana, blur: 16 }); } g.restore(); }
const SPOTS = { 1: [[540, 790, 560]], 2: [[285, 790, 440], [795, 790, 440]], 3: [[285, 590, 330], [795, 590, 330], [540, 1190, 330]], 4: [[285, 590, 330], [795, 590, 330], [285, 1190, 330], [795, 1190, 330]] };
function deal(t, c, spot, tier, i, big) { // lá bay từ dưới lên, lật mặt, đáp có tia sáng
  const [id, at, nm, tag] = c, [x, y, w] = spot, d = t - at; if (d < 0) return; const k = clamp(d / 0.42), e = out3(k), from = i % 2 ? 1 : -1, land = Math.max(0, 1 - Math.abs(d - 0.42) / 0.16), key = "t" + tier;
  const cx = lerp(W / 2 + from * 460, x, e), cy = lerp(H + 260, y, e) + (k >= 1 ? 7 * Math.sin((d - 0.42) * 2.2 + i) : 0), sc = (1 + 0.1 * land) * lerp(0.7, 1, e), ch = (w * CH) / CW;
  g.save(); g.globalCompositeOperation = "lighter"; sprite(key, cx, cy, w * 1.05, 0.5 * e + 0.05 * Math.sin(t * 5 + i)); g.restore();
  if (k >= 1) burst(t, at + 0.42, x, y, key, big ? 60 : 34, big ? 900 : 620, 0.9, 20 + i, true);
  g.save(); g.translate(cx, cy); g.rotate((1 - e) * from * 0.7); card(id, 0, 0, w * sc, clamp(d / 0.36));
  const gl = (d - 0.55) / 0.55; if (gl > 0 && gl < 1) { g.beginPath(); g.roundRect(-w / 2, -ch / 2, w, ch, 14); g.clip(); g.globalCompositeOperation = "lighter"; const gx = lerp(-w * 1.3, w * 1.3, gl), q = g.createLinearGradient(gx - 90, -60, gx + 90, 60); q.addColorStop(0, "rgba(255,255,255,0)"); q.addColorStop(0.5, "rgba(255,255,255,.55)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(-w / 2, -ch / 2, w, ch); }
  g.restore(); const na = clamp((d - 0.35) / 0.2); if (na > 0) { name2(nm, x, y + ch / 2 + 46, big ? 76 : 56, big ? 960 : 512, na); if (tag) { g.save(); g.globalAlpha = na; pill(t, at + 0.45, 1e3, tag, x - w * 0.2, y - ch / 2 + 4, "#ee5bff", { size: 42 }); g.restore(); } } }
function head(t, s, col) { const n = s.tiers.length, k = back((t - 0.05) / 0.3); if (t < 0.05) return; s.tiers.forEach((q, i) => { const x = W / 2 + (i - (n - 1) / 2) * 190, r = 74 * k * (1 + 0.03 * Math.sin(t * 5 + i)); starV(x, 118, r, q, (1 - clamp((t - 0.05) / 0.4)) * 2.5); g.save(); g.translate(x, 124); g.scale(k, k); strokeText(String(q), 0, 0, 74, q > 6 ? "#fff" : "#fff", { lw: 12 }); g.restore(); burst(t, 0.12 + i * 0.08, x, 118, "t" + q, 18, 380, 0.7, i, true); });
  const e = back((t - 0.15) / 0.3); if (t > 0.15) { g.save(); g.translate(W / 2, 250); g.scale(e, e); fit(s.title, 0, 0, 100, s.god || s.fuse ? "#ffe08a" : col, 1000, s.god || s.fuse ? { metal: true, glow: s.fuse ? "#c77dff" : "#ff8a1a" } : { glow: col }); g.restore(); } }
function swirl(t, x, y, a, r0) { const d = t - a; if (d < 0 || d > 0.55) return; const k = d / 0.55; g.save(); g.globalCompositeOperation = "lighter"; for (let j = 0; j < 3; j++) for (let i = 0; i < 22; i++) { const q = clamp(k - i * 0.012), an = j * 2.094 + q * 9, r = r0 * (1 - out3(q)); sprite(["mag", "sao", "mana"][j], x + Math.cos(an) * r, y + Math.sin(an) * r, 44 * (1 - i / 24), 0.55 * (1 - i / 24)); } g.restore(); }
async function play(clip, ev, off, t, C0) { const c = clips[clip]; C = C0; const f = await frameOf(c, evAt(c, ev) + off + t); g.imageSmoothingQuality = "high"; g.drawImage(f, X(0), Y(0), 424 * C.z * K, 928 * C.z * K); }
const camTo = (a, b, k) => { const e = ease(k); let z = Math.exp(lerp(Math.log(a[2]), Math.log(b[2]), e)), h = 928 && H / K / z / 2, w = 212 / z; return { x: clamp(lerp(a[0], b[0], e), w, 424 - w), y: clamp(lerp(a[1], b[1], e), 62 + h, 928 - h), z }; };
async function growth(t, s) {
  const [A, Bq] = [2.45, 4.45];
  if (t < A) { await play("c20", "vow", 0, t, camTo([212, 551, 1.0], [130, 600, 1.5], (t - 0.5) / 0.9)); pop(t, 0.35, A, "HIẾN TẾ 3 QUÁI", 540, 170, 124, COL.bad, { rot: -0.03 }); deal(t, ["mat-xanh-huy-diet", 1.0, "Rồng trắng mắt xanh"], [540, 480, 270], 7, 0, false); }
  else if (t < Bq) { const u = t - A; await play("c22", "end", 0, u, camTo([212, 551, 1.05], [212, 620, 2.0], (u - 0.1) / 0.7)); pill(t, A + 0.12, Bq, "PHÁT TRIỂN", 540, 300, COL.ok, { size: 130, ink: COL.ok }); pill(t, A + 0.3, Bq, "Hắc ám kỵ sĩ Gaia → Chiến binh huyền thoại", 540, 460, COL.mana, { size: 50, ink: "#8fe0ff" }); }
  else { backdrop(t, ["#4dff9a", "#3ec6ff"], 0.4); const p = back((t - Bq - 0.05) / 0.3); if (t > Bq + 0.05) { g.save(); g.translate(W / 2, 170); g.scale(p, p); strokeText("PHÁT TRIỂN DẦN", 0, 0, 120, COL.ok, { glow: COL.ok }); g.restore(); }
    s.evo.forEach(([a, an, b, bn, at], i) => { const y = [560, 1180][i], d = t - at; if (d < 0) return; deal(t, [a, at, an], [250, y, 300], [4, 5][i], 0); const m = clamp((d - 0.4) / 0.25); if (m > 0) { g.save(); g.globalAlpha = m; const ax = lerp(430, 540, out3(m)) + 8 * Math.sin(t * 9); g.shadowColor = COL.ok; g.shadowBlur = 30; g.fillStyle = COL.ok; g.beginPath(); g.moveTo(ax - 80, y - 26); g.lineTo(ax + 5, y - 26); g.lineTo(ax + 5, y - 66); g.lineTo(ax + 80, y); g.lineTo(ax + 5, y + 66); g.lineTo(ax + 5, y + 26); g.lineTo(ax - 80, y + 26); g.fill(); g.restore(); } deal(t, [b, at + 0.5, bn], [810, y, 350], [8, 7][i], 1, false); }); }
}
function mats(t, s) { // nguyên liệu dung hợp: hiện theo nhóm rồi xoáy vào giữa
  const m = s.merge; for (const [at, txt, y, col] of s.matLabels) if (t > at && t < m + 0.1) pop(t, at, m + 0.1, txt, W / 2, y, 72, col);
  s.mats.forEach((c, i) => { const [id, at, nm, x, y, w] = c; if (t < m) return deal(t, [id, at, nm], [x, y, w], STARS[id], i, false); const k = clamp((t - m - i * 0.03) / 0.42), e = k * k * k; if (k >= 1) return; const an = Math.atan2(y - 850, x - 540) + e * 3.2, r = Math.hypot(y - 850, x - 540) * (1 - e); g.save(); g.translate(540 + Math.cos(an) * r, 850 + Math.sin(an) * r); g.rotate(e * 2.4); g.globalCompositeOperation = "lighter"; sprite("mag", 0, 0, w * (1 - e * 0.5), 0.7); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; card(id, 0, 0, w * (1 - 0.85 * e)); g.restore(); });
  swirl(t, 540, 850, m - 0.05, 700); burst(t, m + 0.42, 540, 850, "mag", 80, 1200, 1.1, 31, true); burst(t, m + 0.45, 540, 850, "sao", 60, 900, 1.1, 32, true); flash(t, m + 0.42, 0.75, 0.3); }
async function seekBlock(t) {
  let i = 0; while (i + 1 < B.scenes.length && B.scenes[i + 1].t0 <= t) i++; const s = B.scenes[i], u = t - s.t0; C = { x: 212, y: 551, z: 1 };
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.fillStyle = "#050a16"; g.fillRect(0, 0, W, H);
  if (s.growth) await growth(u, s); else { const q = s.tiers[0], pr = s.fuse ? ["#c77dff", "#ffbe0b"] : s.god ? PAIR[7] : PAIR[q] ?? PAIR[7]; backdrop(t, pr, s.god || s.fuse ? 0.6 : 0.42); const n = s.cards.length, tierOf = (id) => STARS[id];
    if (s.mats) mats(u, s); s.cards.forEach((c, j) => { const sp = SPOTS[n][j]; if (s.fuse) swirl(u, sp[0], sp[1], c[1] - 0.45, 620); }); s.cards.forEach((c, j) => deal(u, c, SPOTS[n][j], tierOf(c[0]), j, n === 1)); head(u, s, COL["t" + s.tiers.at(-1)]); if (s.god || s.fuse) for (const c of s.cards) flash(u, c[1] + 0.4, 0.3); }
  C = { x: 212, y: 551, z: 1 }; motes(t, 0.5); drawCaption(t, capsB, [[0, 1500], [B.scenes[1].t0, 1330], [B.scenes[2].t0, 1500], [B.scenes[3].t0, 1660]]);
  B.scenes.forEach((z, j) => { if (j) wipe(t, z.t0, z.growth ? ["#4dff9a", "#3ec6ff"] : z.fuse ? ["#c77dff", "#ffbe0b", "#3ec6ff"] : z.god ? ["#ffffff", "#ffbe0b", "#ff4f93"] : [COL["t" + z.tiers.at(-1)], COL["t" + z.tiers[0]] === COL["t" + z.tiers.at(-1)] ? "#7a5cff" : COL["t" + z.tiers[0]]]); });
  const gs = B.scenes.find((z) => z.growth); flash(t, gs.t0 + 2.45, 0.5); flash(t, gs.t0 + 4.45, 0.5); wipe(t, 0, WIPE_B); wipe(t, B.dur, WIPE_B);
}
const STARS = { "hiep-si-cua-vua": 3, "hiep-si-ho-ve": 4, "hiep-si-cua-hau": 3, "kiem-si-diet-rong": 6, "rong-con": 1, "yeu-tinh-chuc-phuc": 2, "linh-chien-da-khong-lo": 2, "rong-phun-hoa-cau": 3, "loi-nguyen-cua-rong": 4, "nu-phu-thuy-bong-dem": 4, "chien-binh-tho-den": 4, "trieu-hoi-ac-ma": 5, "ky-si-bong-toi": 5, "nha-ao-thuat-bong-toi": 6, "hiep-si-huyen-bi": 7, "chien-binh-nam-cham-valkyrion": 7, "sieu-ma-dao-kiem-si": 7, "mat-xanh-huy-diet": 7, "than-rong-bau-troi-osiris": 8, "cu-than-binh-obelisk": 8, "duc-than-long-ra": 8 };
window.ready = boot().then(bootBlock);
