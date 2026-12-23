import { createServerFn } from "@tanstack/react-start";
import type { CharacterIn, LoginIn, LogoutIn, RegisterIn } from "./account-core";

/**
 * Tài khoản (chủ game 30/11): đăng ký, đăng nhập, tạo nhân vật, đăng xuất (cất gói dữ liệu máy lên tài khoản).
 * Phần chạy thật nằm ở `account-core.ts` (chỉ máy chủ, nạp động để không lọt vào bản cho trình duyệt).
 */

async function core() {
  const [{ getSql }, mod] = await Promise.all([import("@/lib/db"), import("@/lib/account-core")]);
  return { sql: await getSql(), mod };
}

const TOO_MANY = { ok: false as const, error: "Bạn thao tác quá nhiều lần. Thử lại sau ít phút." };

/** Chặn gọi dồn: chưa đăng nhập thì theo địa chỉ mạng, đã đăng nhập thì theo tài khoản (nhiều người có thể chung một mạng 4G). */
async function busy(kind: "login" | "register" | "name" | "sync" | "save", token?: unknown): Promise<boolean> {
  const [{ sql, mod }, { allow, callerKey, callerOf }] = await Promise.all([core(), import("@/lib/rate-limit")]);
  if (token === undefined) {
    const { getRequest } = await import("@tanstack/react-start/server");
    return !(await allow(sql, callerOf(getRequest()), kind));
  }
  const row = await mod.accountOf(sql, token);
  // Phiên lạ: hàm bên dưới tự từ chối, không ghi gì vào kho.
  return row !== null && !(await allow(sql, callerKey(`tk:${row.name_key}`), kind));
}

const SERVER_DOWN = { ok: false as const, error: "Không kết nối được máy chủ, thử lại sau." };

export const registerAccount = createServerFn({ method: "POST" })
  .validator((data: RegisterIn) => data)
  .handler(async ({ data }) => {
    try {
      if (await busy("register")) return TOO_MANY;
      const { sql, mod } = await core();
      return await mod.registerCore(sql, data);
    } catch {
      return SERVER_DOWN;
    }
  });

export const loginAccount = createServerFn({ method: "POST" })
  .validator((data: LoginIn) => data)
  .handler(async ({ data }) => {
    try {
      if (await busy("login")) return TOO_MANY;
      const { sql, mod } = await core();
      return await mod.loginCore(sql, data);
    } catch {
      return SERVER_DOWN;
    }
  });

export const saveCharacter = createServerFn({ method: "POST" })
  .validator((data: CharacterIn) => data)
  .handler(async ({ data }) => {
    try {
      if (await busy("save", data.token)) return TOO_MANY;
      const { sql, mod } = await core();
      return await mod.characterCore(sql, data);
    } catch {
      return SERVER_DOWN;
    }
  });

/** Tên hiển thị đã có người dùng chưa (nút xúc xắc). Lỗi máy chủ thì coi như còn trống, lúc lưu sẽ kiểm lại. */
export const displayTaken = createServerFn({ method: "POST" })
  .validator((data: { name: string }) => data)
  .handler(async ({ data }) => {
    try {
      if (await busy("name")) return { taken: false };
      const { sql, mod } = await core();
      return { taken: await mod.displayTakenCore(sql, String(data.name ?? "").slice(0, 100)) };
    } catch {
      return { taken: false };
    }
  });

export const logoutAccount = createServerFn({ method: "POST" })
  .validator((data: LogoutIn) => data)
  .handler(async ({ data }) => {
    try {
      if (await busy("save", data.token)) return TOO_MANY;
      const { sql, mod } = await core();
      return await mod.logoutCore(sql, data);
    } catch {
      return SERVER_DOWN;
    }
  });

/** Đồng bộ dữ liệu máy với kho trên tài khoản (web và APK dùng chung). */
export const syncAccount = createServerFn({ method: "POST" })
  .validator((data: { token: string; rev: number; set: Record<string, string>; del: string[]; id: string }) => data)
  .handler(async ({ data }) => {
    try {
      if (await busy("sync", data.token)) return { error: "nhieu" as const };
      const { sql, mod } = await core();
      const row = await mod.accountOf(sql, data.token);
      if (!row) return { error: "phien" as const };
      const { pushState } = await import("@/lib/account-state");
      return await pushState(sql, row.name_key, data);
    } catch {
      return { error: "may-chu" as const };
    }
  });
