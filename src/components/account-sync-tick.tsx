import { useEffect } from "react";
import { claimTab, savedAccount } from "@/lib/account-store";
import { dirty, recoverSync, syncNow } from "@/lib/account-sync";

/** Lấy dữ liệu mới khi mở trang / quay lại tab; có thay đổi thì gửi lên (xem mỗi 20 giây và khi rời tab). */
export function AccountSyncTick() {
  useEffect(() => {
    claimTab();
    recoverSync();
    void syncNow();
    let token = savedAccount()?.token;
    // Tab khác đăng xuất hoặc đổi tài khoản: trang này còn giữ dữ liệu của người trước, tải lại để không ghi nhầm.
    const other = (event: StorageEvent) => {
      if (event.key !== null && event.key !== "clash-account") return;
      claimTab();
      const now = savedAccount()?.token;
      if (token && now !== token) window.location.reload();
      token = now;
    };
    window.addEventListener("storage", other);
    const tick = window.setInterval(() => dirty() && void syncNow(), 20_000);
    const seen = () => {
      if (document.visibilityState === "visible" || dirty()) void syncNow();
    };
    document.addEventListener("visibilitychange", seen);
    return () => {
      window.clearInterval(tick);
      window.removeEventListener("storage", other);
      document.removeEventListener("visibilitychange", seen);
    };
  }, []);
  return null;
}
