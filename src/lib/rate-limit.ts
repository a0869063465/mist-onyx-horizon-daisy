/**
 * Giới hạn số lần gọi theo khung giờ, dùng chung cho cửa APK và các hàm tài khoản của web. Chỉ chạy trên máy chủ.
 * Đếm trong bảng `clash_apk_hits` (mỗi lệnh có thể rơi vào một máy chủ khác nhau nên không đếm trong bộ nhớ được).
 */
import { createHash } from "node:crypto";
import type { Sql } from "./db";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** `login` tính chung web và APK. `sync`, `save` đếm theo tài khoản; còn lại theo địa chỉ mạng (nhiều người có thể chung một địa chỉ 4G). */
export const LIMITS = {
  open: { max: 10, ms: 10 * MINUTE },
  play: { max: 150, ms: MINUTE },
  login: { max: 20, ms: 10 * MINUTE },
  account: { max: 120, ms: MINUTE },
  register: { max: 10, ms: 10 * MINUTE },
  name: { max: 60, ms: MINUTE },
  sync: { max: 60, ms: MINUTE },
  save: { max: 30, ms: 10 * MINUTE },
};

/** Người gọi: địa chỉ mạng do Vercel ghi (điện thoại không giả được), IPv6 gộp theo /64. Kho chỉ cất mã băm. */
export function callerOf(request: Request): string {
  const ip = (request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0] ?? "").trim().toLowerCase();
  let net = ip;
  if (ip.includes(":") && !ip.includes(".")) {
    const [head = "", tail] = ip.split("::");
    const left = head ? head.split(":") : [];
    const right = tail ? tail.split(":") : [];
    const all = tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
    net = all.slice(0, 4).join(":");
  }
  return callerKey(`apk:${net || "?"}`);
}

export const callerKey = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 24);

/** Đếm một lần gọi; false khi đã vượt mức trong khung giờ này. */
export async function allow(sql: Sql, caller: string, kind: keyof typeof LIMITS): Promise<boolean> {
  const { max, ms } = LIMITS[kind];
  const now = Date.now();
  const slot = Math.floor(now / ms) * ms;
  const [row] = await sql<{ n: number }>`insert into clash_apk_hits (caller, kind, slot, n) values (${caller}, ${kind}, ${slot}, 1)
    on conflict (caller, kind, slot) do update set n = clash_apk_hits.n + 1 returning n`;
  // Dọn khung giờ cũ, thỉnh thoảng thôi.
  if (Math.random() < 0.01) await sql`delete from clash_apk_hits where slot < ${now - DAY}`;
  return Number(row!.n) <= max;
}
