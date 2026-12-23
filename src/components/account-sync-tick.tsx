import { useEffect } from "react";
import { dirty, syncNow } from "@/lib/account-sync";

/** Lấy dữ liệu mới khi mở trang / quay lại tab; có thay đổi thì gửi lên (xem mỗi 20 giây và khi rời tab). */
export function AccountSyncTick() {
  useEffect(() => {
    void syncNow();
    const tick = window.setInterval(() => dirty() && void syncNow(), 20_000);
    const seen = () => {
      if (document.visibilityState === "visible" || dirty()) void syncNow();
    };
    document.addEventListener("visibilitychange", seen);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", seen);
    };
  }, []);
  return null;
}
