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

const SERVER_DOWN = { ok: false as const, error: "Không kết nối được máy chủ, thử lại sau." };

export const registerAccount = createServerFn({ method: "POST" })
  .validator((data: RegisterIn) => data)
  .handler(async ({ data }) => {
    try {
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
      const { sql, mod } = await core();
      return { taken: await mod.displayTakenCore(sql, String(data.name ?? "")) };
    } catch {
      return { taken: false };
    }
  });

export const logoutAccount = createServerFn({ method: "POST" })
  .validator((data: LogoutIn) => data)
  .handler(async ({ data }) => {
    try {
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
      const { sql, mod } = await core();
      const row = await mod.accountOf(sql, data.token);
      if (!row) return { error: "phien" as const };
      const { pushState } = await import("@/lib/account-state");
      return await pushState(sql, row.name_key, data);
    } catch {
      return { error: "may-chu" as const };
    }
  });
