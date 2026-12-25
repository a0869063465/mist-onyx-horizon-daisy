h.scenes = () => p.evaluate(fs.readFileSync("scenes.js", "utf8"));
h.stage = async (n) => { await h.scenes(); await p.evaluate((n) => window.__lab.stage(window.__S[n]), n); await h.wait(300); };
h.act = (name, ...a) => p.evaluate(([name, a]) => window.__lab.act(name, ...a), [name, a]);
h.st = () => p.evaluate(() => { const d = window.__lab.get(); return { live: d.live, turn: d.turn, step: d.step, clock: d.clock, p: d.players.map((p) => [p.orb, p.flask, p.stars, p.starGems, p.hp]), hand: d.players[0].reserve.map((x) => x.id).concat(d.players[0].hand), f: d.players.map((p) => p.field.map((m) => m && m.uid + ":" + m.hp)) }; });
h.box = async (sel) => { const r = await p.locator(sel).first().boundingBox(); return { ...r, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; };
h.hand = (k) => h.box(`.hand [data-hand="${k}"]`);
h.slot = (side, i) => h.box(`[data-slot="${side}-${i}"]`);
h.pt = async (kind, x, y, at) => { S.marks?.push([kind, at ?? S.map(Date.now() / 1000), Math.round(x), Math.round(y)]); };
h.tap = async (x, y, hold = 60) => { await h.pt("tap", x, y); await p.mouse.move(x, y); await p.mouse.down(); await h.vw(hold); await p.mouse.up(); };
/** Kéo từ a tới b trong `ms` mili giây của trận. */
h.drag = async (a, b, ms = 450, after = 0) => {
  await h.pt("down", a.cx, a.cy); await p.mouse.move(a.cx, a.cy); await p.mouse.down(); const N = 16;
  for (let i = 1; i <= N; i++) { const k = i / N, e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k); const x = a.cx + (b.cx - a.cx) * e, y = a.cy + (b.cy - a.cy) * e; await p.mouse.move(x, y); h.pt("move", x, y); await h.vw(ms / N); }
  if (after) await h.vw(after); await h.pt("up", b.cx, b.cy); await p.mouse.up(); };
h.tile = (...n) => { const { execSync } = process.getBuiltinModule("child_process"); execSync(`ffmpeg -v error -y ${n.map((x) => `-i ${x}.png`).join(" ")} -filter_complex hstack=${n.length} m.png`); };
h.btn = async (re) => p.evaluate((re) => { const R = new RegExp(re); const b = [...document.querySelectorAll("button")].filter((b) => b.offsetParent && R.test((b.innerText || b.getAttribute("aria-label") || "").trim())).pop(); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, re);
h.tapBtn = async (re) => { const q = await h.btn(re); if (!q) throw new Error("no btn " + re); await h.tap(...q); return q; };
h.tapSlot = async (s, i) => { const q = await h.slot(s, i); await h.tap(q.cx, q.cy); };
const MID = { cx: 212, cy: 560 };
h.uid = (s, i) => p.evaluate(([s, i]) => window.__lab.get().players[s].field[i]?.uid, [s, i]);
h.begin = async (n, scene) => { await h.fresh(); await p.addStyleTag({ content: ".mreport,.copy-json,[class*=copy-report],[class*=json-btn]{display:none!important}" }); await p.mouse.move(5, 300); await h.stage(scene); await h.wait(3500); await h.setRate(0.12); await h.start(process.cwd() + "/cap/" + n); };
h.end = async () => { const n = await h.stop(); await h.setRate(1); return [n, await h.st()]; };
h.log = (o) => S.marks.push(["ev:" + o, S.map(Date.now() / 1000)]);
h.go = async (label, ...a) => { h.log(label); return await h.act(...a); };

/** Kéo từng nấc: mỗi 1/60 giây của trận là một vị trí mới và đúng một ảnh chụp, nên không có hình lặp hay nhảy bước.
 *  Nhấc lá: lớn dần từ lá trên tay. Thả lá: lá đang cầm lớn dần vào giữa (game vốn cho lá biến mất rồi bay lại từ tay). */
h.sdrag = async (key, b, sec = 0.85, hold = 0.06, tail = 0.62) => {
  const FP = 60, N = Math.round(sec * FP), M = Math.round(hold * FP), Q = Math.round(tail * FP), was = h.rate, a = await h.hand(key);
  await p.evaluate(fs.readFileSync("smooth.js", "utf8")); await p.evaluate((k) => window.__sm.arm(`.hand [data-hand="${k}"]`), key);
  let v = Math.max(S.map(Date.now() / 1000), (S.frames.at(-1) ?? 0) + 1 / FP);
  S.stepping = true; const RT = 0.014; await h.setRate(RT); S.track = S.track ?? [];
  const step = async (f) => { const t0 = Date.now(); await f?.(); v += 1 / FP; await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 92 }); const n = String(S.frames.length).padStart(5, "0"); fs.writeFileSync(`${S.dir}/${n}.jpg`, Buffer.from(data, "base64")); S.frames.push(v); const left = 1000 / FP / RT - (Date.now() - t0); if (left > 0) await h.wait(left); else S.late = (S.late ?? 0) + 1; };
  await p.mouse.move(a.cx, a.cy); await p.mouse.down(); S.marks.push(["down", v, a.cx, a.cy]);
  for (let i = 1; i <= N + M; i++) await step(async () => { const k = Math.min(1, i / N), e = k * k * (3 - 2 * k); const x = a.cx + (b.cx - a.cx) * e, y = a.cy + (b.cy - a.cy) * e; await p.mouse.move(x, y); S.marks.push(["move", v + 1 / FP, x, y]); });
  S.kept = await p.evaluate(() => { const r = window.__sm.keep(); window.__sm.watch(420); return r; }); S.marks.push(["up", v, b.cx, b.cy]); await p.mouse.up();
  for (let i = 0; i < Q; i++) await step();
  v += 1 / FP; await h.setRate(was); S.b0 = Date.now() / 1000; S.v0 = v; S.stepping = false; };
