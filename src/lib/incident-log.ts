/**
 * Báo sự cố (chủ game 28/12): game âm thầm ghi lỗi code, lúc đứng máy lâu, vài chục thao tác gần nhất và mã bản đang
 * chạy. Cất trong máy nên tắt game mở lại vẫn còn. Không gửi đi đâu: người dùng tự tải tệp rồi gửi.
 * Đối chiếu khi nhận tệp: `builds` cho biết bản chạy êm trước đó, `git diff <bản êm>..<bản lỗi>` là phần cần soi.
 */
import type { Duel } from "./duel";
import { incidentNote, matchReport } from "./match-report";

declare const __BUILD_ID__: string | undefined;
const BUILD = typeof __BUILD_ID__ === "string" ? __BUILD_ID__ : "dev";

const KEY = "clash-su-co";
const SCENE_KEY = "clash-su-co-tran";
const STALL_MS = 500;

type Row = { at: string; build: string; text: string };
type Build = { id: string; first: string; last: string; errors: number; stalls: number };
type Store = { builds: Build[]; errors: Row[]; stalls: Row[]; actions: Row[] };

let store: Store | null = null;
let duel: Duel | null = null;
let started = false;

function load(): Store {
  if (store) return store;
  let saved: Partial<Store> = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Store>;
  } catch {
    // Bản ghi hỏng thì bỏ, ghi lại từ đầu.
  }
  store = { builds: saved.builds ?? [], errors: saved.errors ?? [], stalls: saved.stalls ?? [], actions: saved.actions ?? [] };
  return store;
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(load()));
  } catch {
    // Hết chỗ cất thì thôi, không làm hỏng game.
  }
}

function thisBuild(): Build {
  const data = load();
  const now = new Date().toISOString();
  let build = data.builds[data.builds.length - 1];
  if (!build || build.id !== BUILD) {
    build = { id: BUILD, first: now, last: now, errors: 0, stalls: 0 };
    data.builds = [...data.builds, build].slice(-8);
  }
  build.last = now;
  return build;
}

/** Bỏ phần sau dấu ? của địa chỉ (có thể chứa mã riêng) và cắt cho ngắn. */
const clean = (text: string, max = 600) => text.replace(/\?[^\s:)]*/g, "").slice(0, max);

function push(list: "errors" | "stalls" | "actions", text: string, max: number) {
  const data = load();
  data[list] = [...data[list], { at: new Date().toISOString(), build: BUILD, text }].slice(-max);
}

/** Trang trận đưa trận đang chạy vào đây (chỉ giữ tham chiếu, không tốn gì); `null` khi rời trận. */
export function setIncidentDuel(next: Duel | null) {
  duel = next;
}

export function recordError(error: unknown, where = "") {
  if (typeof window === "undefined") return;
  const text = error instanceof Error ? `${error.name}: ${error.message}\n${error.stack ?? ""}` : String(error);
  // Trình duyệt chặn âm thanh/video tự phát hay huỷ tải: không phải lỗi game.
  if (/ResizeObserver loop|AbortError|NotAllowedError/.test(text)) return;
  const line = clean(`${where ? `${where} ` : ""}${location.pathname} | ${text}`, 1500);
  const data = load();
  // Lỗi lặp liên tục thì chỉ ghi một lần.
  if (data.errors[data.errors.length - 1]?.text === line) return;
  thisBuild().errors += 1;
  push("errors", line, 20);
  save();
  // Thế cờ ngay lúc lỗi, giữ lần mới nhất.
  if (!duel) return;
  try {
    localStorage.setItem(SCENE_KEY, JSON.stringify({ build: BUILD, note: incidentNote(duel, line.slice(0, 300)) }));
  } catch {
    // Thế cờ quá lớn so với chỗ còn lại: vẫn còn dòng lỗi.
  }
}

export function startIncidentLog() {
  if (started || typeof window === "undefined") return;
  started = true;
  thisBuild();
  save();
  window.addEventListener("error", (event) => recordError(event.error ?? event.message));
  window.addEventListener("unhandledrejection", (event) => recordError(event.reason, "(promise)"));
  document.addEventListener(
    "click",
    (event) => {
      const el = event.target as Element | null;
      const button = el?.closest?.("button,a,[role=button]");
      const label = (button?.getAttribute("aria-label") || button?.textContent || el?.getAttribute?.("class") || "").trim().slice(0, 40);
      push("actions", `${location.pathname} ${label}`, 60);
      thisBuild();
      save();
    },
    true,
  );
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.duration < STALL_MS || document.hidden) continue;
        thisBuild().stalls += 1;
        push("stalls", `${location.pathname} đứng ${Math.round(entry.duration)} ms`, 30);
        save();
      }
    }).observe({ type: "longtask" });
  } catch {
    // Trình duyệt không đo được lúc đứng máy.
  }
}

/** Nội dung tệp báo sự cố. `ghiChuLoi` cùng khuôn bản chép ván nên `scripts/nap-van.mjs` nạp được. */
export function incidentFile(text: string): string {
  const data = load();
  let scene: { note?: unknown } | null = null;
  try {
    scene = JSON.parse(localStorage.getItem(SCENE_KEY) ?? "null") as { note?: unknown } | null;
  } catch {
    scene = null;
  }
  const match = duel ? (JSON.parse(matchReport(duel)) as { ghiChuLoi: unknown[] }) : null;
  const notes = [...(duel ? [incidentNote(duel, text)] : []), ...(match?.ghiChuLoi ?? []), ...(scene?.note ? [scene.note] : [])];
  return JSON.stringify({
    loai: "su-co",
    huongDan:
      "Báo sự cố Clash of the Beasts. moTa: lời người dùng. builds: các bản đã chạy trên máy này (bản không có errors/stalls là bản êm; so `git diff <bản êm>..<bản lỗi>`). ghiChuLoi: thế cờ, nạp bằng `node scripts/nap-van.mjs <tệp>` hoặc `node scripts/chup-canh.mjs <tệp>`.",
    moTa: text,
    build: BUILD,
    at: new Date().toISOString(),
    ua: navigator.userAgent,
    screen: `${innerWidth}x${innerHeight}`,
    ...data,
    ...(match ?? {}),
    ghiChuLoi: notes,
  });
}

export function downloadIncident(text: string) {
  const body = incidentFile(text);
  const name = `su-co-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.json`;
  const url = URL.createObjectURL(new File([body], name, { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Safari đọc tệp sau khi hàm này xong: thu hồi muộn.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
