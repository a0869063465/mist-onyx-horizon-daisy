// TẠM (chủ game 17/12): tự ghi số liệu chậm khi chạy game, bấm nút để chép gửi cho Claude.
// Sửa xong độ chậm thì XOÁ file này + dòng <PerfProbe /> trong routes/__root.tsx.
import { useEffect, useState } from "react";

type Row = { t: number; d: number; text: string };

const T0 = typeof performance !== "undefined" ? performance.now() : 0;
const longTasks: Row[] = [];
const gaps: Row[] = [];
const slowEvents: Row[] = [];
const routes: Row[] = [];
const clicks: Row[] = [];
const frames: Row[] = [];
const resources: PerformanceResourceTiming[] = [];
const paints: string[] = [];
let started = false;

const sec = (ms: number) => (ms / 1000).toFixed(2);
const nowT = () => performance.now() - T0;
const short = (u: string) => {
  try {
    const x = new URL(u, location.href);
    return (x.origin === location.origin ? "" : x.host) + x.pathname.split("/").slice(-3).join("/");
  } catch {
    return u.slice(-60);
  }
};

function cap(list: Row[], row: Row, max = 400) {
  list.push(row);
  if (list.length > max) list.shift();
}

function start() {
  if (started || typeof window === "undefined" || typeof PerformanceObserver === "undefined") return;
  started = true;
  try { performance.setResourceTimingBufferSize(3000); } catch {}
  const watch = (type: string, fn: (list: PerformanceEntry[]) => void, extra: object = {}) => {
    try {
      const po = new PerformanceObserver((l) => fn(l.getEntries()));
      po.observe({ type, buffered: true, ...extra } as PerformanceObserverInit);
    } catch {}
  };
  watch("longtask", (l) => l.forEach((e) => cap(longTasks, { t: e.startTime - T0, d: e.duration, text: "" })));
  // Khung hình dài kèm tên hàm/tệp gây treo (Chrome 123+).
  watch("long-animation-frame", (l) => l.forEach((e) => {
    const f = e as unknown as {
      blockingDuration?: number; renderStart?: number; styleAndLayoutStart?: number;
      scripts?: { sourceFunctionName?: string; sourceURL?: string; sourceCharPosition?: number; invoker?: string; invokerType?: string; duration: number; forcedStyleAndLayoutDuration?: number }[];
    };
    const sc = (f.scripts || []).slice().sort((a, b) => b.duration - a.duration).slice(0, 3)
      .map((x) => `[${Math.round(x.duration)}ms ${x.invokerType || ""} ${x.invoker || ""} → ${x.sourceFunctionName || "?"} @${short(x.sourceURL || "")}:${x.sourceCharPosition ?? ""}${x.forcedStyleAndLayoutDuration ? ` ép bố cục ${Math.round(x.forcedStyleAndLayoutDuration)}ms` : ""}]`).join(" ");
    const render = f.renderStart ? Math.round(e.startTime + e.duration - f.renderStart) : 0;
    cap(frames, { t: e.startTime - T0, d: e.duration, text: `chặn ${Math.round(f.blockingDuration || 0)}ms, vẽ ${render}ms, bố cục ${f.styleAndLayoutStart ? Math.round(e.startTime + e.duration - f.styleAndLayoutStart) : 0}ms ${sc || "(không có script: do vẽ/bố cục)"}` });
  }));
  watch("resource", (l) => l.forEach((e) => resources.push(e as PerformanceResourceTiming)));
  watch("paint", (l) => l.forEach((e) => paints.push(`${e.name} ${sec(e.startTime)}s`)));
  watch("largest-contentful-paint", (l) => l.forEach((e) => paints.push(`LCP ${sec(e.startTime)}s`)));
  watch("event", (l) => l.forEach((e) => {
    const ev = e as PerformanceEventTiming;
    if (ev.duration >= 200) cap(slowEvents, { t: e.startTime - T0, d: e.duration, text: `${e.name} (xử lý trễ ${ev.processingStart - e.startTime | 0}ms)` });
  }), { durationThreshold: 200 });

  // Khung hình khựng.
  let last = performance.now();
  const tick = (n: number) => {
    const d = n - last;
    if (d > 120 && !document.hidden) cap(gaps, { t: n - T0, d, text: "" });
    last = n;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  document.addEventListener("visibilitychange", () => { last = performance.now(); });

  // Đổi trang.
  routes.push({ t: nowT(), d: 0, text: location.pathname });
  for (const k of ["pushState", "replaceState"] as const) {
    const orig = history[k];
    history[k] = ((...a: Parameters<typeof orig>) => {
      const r = orig.apply(history, a);
      cap(routes, { t: nowT(), d: 0, text: location.pathname + location.search });
      return r;
    }) as typeof orig;
  }
  window.addEventListener("popstate", () => cap(routes, { t: nowT(), d: 0, text: location.pathname + " (popstate)" }));
  document.addEventListener("click", (e) => {
    const el = e.target as HTMLElement | null;
    const b = el?.closest("button,a,[role=button]") as HTMLElement | null;
    const label = (b?.getAttribute("aria-label") || b?.textContent || el?.className || "").toString().trim().slice(0, 40);
    cap(clicks, { t: nowT(), d: 0, text: `${b?.tagName || el?.tagName || "?"} ${label}` });
  }, true);
}
start();

function build(): string {
  const out: string[] = [];
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  const nc = (navigator as unknown as { connection?: { effectiveType?: string; downlink?: number } }).connection;
  const mem = (performance as unknown as { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory;
  out.push("== MÁY ==");
  out.push(`Đã chạy ${sec(nowT())}s | ${innerWidth}x${innerHeight} | CPU ${navigator.hardwareConcurrency || "?"} nhân | RAM ${(navigator as unknown as { deviceMemory?: number }).deviceMemory ?? "?"}GB | mạng ${nc?.effectiveType ?? "?"} ${nc?.downlink ?? "?"}Mb/s`);
  if (mem) out.push(`Bộ nhớ JS ${(mem.usedJSHeapSize / 1048576).toFixed(0)}MB / ${(mem.jsHeapSizeLimit / 1048576).toFixed(0)}MB`);
  out.push(navigator.userAgent);
  if (nav) out.push(`Tải trang: phản hồi ${sec(nav.responseStart)}s, DOM xong ${sec(nav.domContentLoadedEventEnd)}s, load ${sec(nav.loadEventEnd)}s`);
  out.push(`Vẽ: ${paints.join(", ") || "?"}`);

  const byType = new Map<string, { n: number; bytes: number; ms: number }>();
  for (const r of resources) {
    const k = r.initiatorType || "khác";
    const v = byType.get(k) || { n: 0, bytes: 0, ms: 0 };
    v.n++; v.bytes += r.transferSize || 0; v.ms += r.duration; byType.set(k, v);
  }
  out.push("", `== TẢI TÀI NGUYÊN (${resources.length} tệp) ==`);
  byType.forEach((v, k) => out.push(`${k}: ${v.n} tệp, ${(v.bytes / 1048576).toFixed(1)}MB mạng, tổng thời gian ${sec(v.ms)}s`));
  out.push("Chậm nhất (bắt đầu lúc / mất bao lâu / dung lượng):");
  [...resources].sort((a, b) => b.duration - a.duration).slice(0, 25).forEach((r) =>
    out.push(`  ${sec(r.startTime)}s +${sec(r.duration)}s ${((r.transferSize || r.encodedBodySize) / 1024).toFixed(0)}KB ${short(r.name)}`));
  out.push("Nặng nhất:");
  [...resources].sort((a, b) => (b.transferSize || b.encodedBodySize) - (a.transferSize || a.encodedBodySize)).slice(0, 15).forEach((r) =>
    out.push(`  ${((r.transferSize || r.encodedBodySize) / 1024).toFixed(0)}KB +${sec(r.duration)}s ${short(r.name)}`));

  const block = (title: string, rows: Row[], n = 30) => {
    out.push("", `== ${title} (${rows.length}) ==`);
    [...rows].sort((a, b) => b.d - a.d).slice(0, n).sort((a, b) => a.t - b.t)
      .forEach((r) => out.push(`  ${sec(r.t)}s  ${Math.round(r.d)}ms ${r.text}`));
  };
  block("KHUNG HÌNH DÀI KÈM HÀM GÂY TREO (LoAF)", frames, 40);
  block("TREO LUỒNG CHÍNH >50ms (longtask)", longTasks);
  block("KHỰNG KHUNG HÌNH >120ms", gaps);
  block("BẤM XONG MÀ ĐỢI LÂU >200ms", slowEvents);
  out.push("", "== ĐỔI TRANG / BẤM (theo thời gian, 40 đầu + 60 cuối) ==");
  const all = [...routes.map((r) => ({ ...r, text: "ĐỔI TRANG → " + r.text })), ...clicks].sort((a, b) => a.t - b.t);
  (all.length > 100 ? [...all.slice(0, 40), { t: 0, d: 0, text: "…" }, ...all.slice(-60)] : all).forEach((r) => out.push(`  ${sec(r.t)}s ${r.text}`));
  return out.join("\n");
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;left:0;top:0;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export function PerfProbe() {
  const [note, setNote] = useState("");
  const [show, setShow] = useState(true);
  useEffect(() => {
    start();
    const upd = () => setShow(!location.pathname.startsWith("/play"));
    upd();
    const id = window.setInterval(upd, 1000);
    return () => window.clearInterval(id);
  }, []);
  if (!show) return null;
  return (
    <button
      type="button"
      aria-label="Sao chép số liệu chậm (tạm)"
      onClick={async () => { setNote((await copy(build())) ? "Đã chép" : "Không chép được"); window.setTimeout(() => setNote(""), 2500); }}
      style={{
        position: "fixed", left: 6, bottom: 6, zIndex: 99999, padding: "6px 10px", borderRadius: 10,
        border: "1px solid #ffd43b", background: "rgba(0,0,0,.75)", color: "#ffd43b", font: "700 12px sans-serif",
      }}
    >
      {note || "Chép số liệu"}
    </button>
  );
}
