/**
 * Số dự báo lúc hàng chờ đang mở (Gc6 của web), gửi nguyên `Forecast` của `preview.ts`: `{ uid | "face:0" | "face:1": Forecast }`.
 * Ở đây chỉ chọn lúc được báo (đúng `foreFates` của play.tsx) và bỏ mọi số của quái ẩn. Chỉ dành cho bên 0.
 */
import type { Duel } from "@/lib/duel";
import { queueFates, type Forecast } from "@/lib/preview";
import { tach } from "./nuoc-di.ts";

const bare = (f: Forecast) => (f.hidden ? { key: f.key, kind: f.kind, side: f.side, sure: false, hidden: true, statuses: [], cleared: [] } : f);

export function bao(s: Duel): Record<string, unknown> | null {
  if (s.winner !== null || s.opener) return null;
  const open = s.fast ? s.fast.by === 0 : (s.step === "respond" && s.hold) || (s.reel && s.reel.phase === "wait") || (s.wheel && s.wheel.sector === null) || s.counterAsk;
  if (!open) return null;
  try {
    const now = [...queueFates(tach(s), 0).now].map(([key, item]) => [key, bare(item)] as const);
    return now.length ? Object.fromEntries(now) : null;
  } catch {
    return null;
  }
}
