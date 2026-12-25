import { createRequire } from "node:module"; const { chromium } = createRequire("/home/user/mist-onyx-horizon-daisy/package.json")("playwright");
const ids = "hiep-si-cua-vua hiep-si-ho-ve hiep-si-cua-hau kiem-si-diet-rong".split(" ");
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 500, height: 700 }, deviceScaleFactor: 3 }); p.on("pageerror", (e) => console.log("E", e.message));
await p.route((u) => !u.host.startsWith("127.0.0.1") || u.pathname.startsWith("/_serverFn"), (r) => r.abort());
await p.goto("http://127.0.0.1:8080/news", { waitUntil: "load" }); await p.waitForTimeout(3000);
const info = await p.evaluate(async (ids) => { const R = (await import("/@id/react")).default, D = (await import("/@id/react-dom/client")), F = await import("/src/components/game/card-face.tsx"), C = await import("/src/lib/catalog.ts"); const all = [...C.MONSTERS, ...C.FORMS];
  const h = document.createElement("div"); h.style.cssText = "position:fixed;inset:0;background:transparent;z-index:999999"; document.body.append(h); for (const e of document.body.children) if (e !== h) e.style.display = "none"; document.documentElement.style.background = document.body.style.background = "transparent";
  window.__show = (id) => { h.innerHTML = ""; const d = document.createElement("div"); d.className = "ghost"; d.id = "K"; d.style.cssText = "position:absolute;left:60px;top:80px;width:300px;transform:none;filter:none"; h.append(d); (D.createRoot ?? D.default.createRoot)(d).render(R.createElement(F.CardFace, { monster: all.find((m) => m.id === id), hand: true })); };
  return ids.map((i) => { const m = all.find((m) => m.id === i); return m ? [i, m.name, m.stars] : [i, null]; }); }, ids);
console.log(JSON.stringify(info)); const fs = await import("node:fs"); fs.writeFileSync("cards/info2.json", JSON.stringify(info));
for (const id of ids) { await p.evaluate((i) => window.__show(i), id); await p.waitForTimeout(700); const r = await p.locator("#K .card").boundingBox(); if (id === "rong-con") console.log(r); await p.screenshot({ path: `cards/${id}.png`, omitBackground: true, clip: { x: r.x - 14, y: r.y - 24, width: r.width + 34, height: r.height + 38 } }); }
await b.close();
