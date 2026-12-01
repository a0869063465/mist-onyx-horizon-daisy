import { useEffect, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import "@/auth-screens.css";
import { needsCharacter, needsLogin } from "@/lib/account-store";

/**
 * Cổng tài khoản (chủ game 30/11): chưa có tài khoản (hoặc chưa tạo nhân vật) trên máy thì mọi trang đều chuyển về /start.
 * Có tài khoản thì không hiện gì, lần sau vào thẳng. Che màn bằng tấm nền tối tới khi kiểm xong để không loé màn chính.
 * Khoá `clash-no-gate` = "1" (chỉ cho máy thử) bỏ qua cổng.
 */
export function AccountGate() {
  const navigate = useNavigate();
  const path = useRouterState({ select: (state) => state.location.pathname });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let skip = false;
    try {
      skip = localStorage.getItem("clash-no-gate") === "1";
    } catch {
      skip = true;
    }
    if (!skip && path !== "/start" && (needsLogin() || needsCharacter())) {
      void navigate({ to: "/start", replace: true });
      return;
    }
    setReady(true);
  }, [path, navigate]);
  return ready ? null : <div className="gate-cover" aria-hidden="true" />;
}
