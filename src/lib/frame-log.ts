/**
 * Ghi lúc game giật (chủ game 12/12): khi bật, ghi lại các khung hình dài hơn 80 ms kèm hàm gây ra, để chủ game bấm
 * "Sao chép báo cáo" rồi dán cho Claude đọc. Mặc định tắt, chỉ lưu trong bộ nhớ trang (không gửi đi đâu).
 */
const KEY = "clash-framelog";
const MIN_MS = 80;
const MAX_ENTRIES = 300;

type Entry = { at: number; ms: number; blocking: number; scripts: string[]; dom: number; anims: number };
type Commit = { at: number; ms: number; phase: string };
const commits: Commit[] = [];
let renders = 0;

/** Gắn vào onRender của React.Profiler: chỉ ghi lần dựng từ 25 ms trở lên. */
export function profileRender(_id: string, phase: string, actual: number) {
  renders++;
  if (!frameLogOn() || actual < 25) return;
  commits.push({ at: Math.round(performance.now()), ms: Math.round(actual), phase });
  if (commits.length > 300) commits.shift();
}

const entries: Entry[] = [];
let observer: PerformanceObserver | null = null;
let kind: "frame" | "task" | "none" = "none";

export function frameLogOn(): boolean {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

function watch() {
  if (observer || typeof PerformanceObserver === "undefined") return;
  const push = (entry: PerformanceEntry & { blockingDuration?: number; scripts?: Array<Record<string, unknown>> }) => {
    if (entry.duration < MIN_MS) return;
    const scripts = (entry.scripts ?? []).slice(0, 3).map((script) => {
      const name = String(script.sourceFunctionName || script.invoker || "?");
      const file = String(script.sourceURL || "").split("/").pop()?.split("?")[0] ?? "";
      return `${name}@${file}:${script.sourceCharPosition ?? "?"} ${Math.round(Number(script.duration) || 0)}ms`;
    });
    entries.push({ at: Math.round(entry.startTime), ms: Math.round(entry.duration), blocking: Math.round(entry.blockingDuration ?? 0), scripts, dom: document.getElementsByTagName("*").length, anims: document.getAnimations ? document.getAnimations().length : -1 });
    if (entries.length > MAX_ENTRIES) entries.shift();
  };
  for (const type of ["long-animation-frame", "longtask"] as const) {
    try {
      const next = new PerformanceObserver((list) => list.getEntries().forEach((entry) => push(entry as never)));
      next.observe({ type, buffered: false });
      observer = next;
      kind = type === "long-animation-frame" ? "frame" : "task";
      return;
    } catch {
      // thử loại kế tiếp
    }
  }
}

function stop() {
  observer?.disconnect();
  observer = null;
  kind = "none";
}

/** Gọi một lần khi vào trận: nếu đang bật thì bắt đầu ghi. */
export function initFrameLog() {
  if (frameLogOn()) watch();
}

export function setFrameLog(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // bỏ qua
  }
  if (on) watch();
  else stop();
}

export function clearFrameLog() {
  entries.length = 0;
}

/** Báo cáo dạng chữ để dán cho Claude. */
export function frameLogReport(): string {
  const nav = typeof navigator === "undefined" ? null : (navigator as Navigator & { deviceMemory?: number });
  const head = [
    `Báo cáo khung hình dài (>= ${MIN_MS} ms), loại đo: ${kind === "frame" ? "khung hình" : kind === "task" ? "tác vụ dài (máy này không có đo khung hình)" : "chưa đo"}`,
    `Máy: ${nav?.userAgent ?? "?"}`,
    `Nhân CPU: ${nav?.hardwareConcurrency ?? "?"}, RAM: ${nav?.deviceMemory ?? "?"} GB, DPR: ${typeof window === "undefined" ? "?" : window.devicePixelRatio}, màn: ${typeof window === "undefined" ? "?" : `${window.innerWidth}x${window.innerHeight}`}`,
    `Tệp game: ${Array.from(document.scripts).map((s) => s.src.split("/").pop()).filter(Boolean).join(", ")}`,
    `Số lần: ${entries.length} (>=150 ms: ${entries.filter((e) => e.ms >= 150).length}, >=300 ms: ${entries.filter((e) => e.ms >= 300).length})`,
    "",
    "giây | ms | chặn | số phần tử DOM | hoạt ảnh đang chạy | hàm gây ra",
  ];
  const rows = entries.map((e) => `${(e.at / 1000).toFixed(1)} | ${e.ms} | ${e.blocking} | ${e.dom} | ${e.anims} | ${e.scripts.join(" ; ") || "-"}`);
  const slow = commits.map((c) => `${(c.at / 1000).toFixed(1)} | ${c.ms} | ${c.phase}`);
  return [...head, ...rows, "", `Lần dựng của sân (React Profiler): tổng ${renders}; chỉ ghi lần >= 25 ms`, "giây | ms | giai đoạn", ...slow].join("\n");
}

export async function copyFrameLog(): Promise<boolean> {
  const text = frameLogReport();
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}
