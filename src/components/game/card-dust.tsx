import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { fxUrl } from "@/lib/preload";
import type { BurnRect } from "@/components/game/card-burn";

/**
 * Lá Tan rã bị bỏ (chủ game 29/11, video Grok `8f365557`): bụi sáng xanh vàng tan dần ra từ mép lá, lá mờ đi theo, hết
 * video thì lá mất. Lá xanh trong video chỉ là màu giữ chỗ: `fx/tan-ra.webm` đã khoét phần lá (alpha 0) nên bụi phủ
 * lên chính lá thật. Không có âm (chủ game bỏ âm). Lá ở yên chỗ, không bay.
 */
const SRC = "/fx/tan-ra.webm?v=1";
/** Lá trong khung video 960 px: 486 × 680 px, tâm (486, 430). */
const CARD = { w: 486 / 960, h: 680 / 960, cx: 486 / 960, cy: 430 / 960 };
/** Video dài 6,04 giây; lá giữ nguyên ~1 giây đầu, rồi mờ dần tới hết. */
const CLIP_MS = 6040;

export function CardDust({ rect, children, onDone }: { rect: BurnRect; children: ReactNode; onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  const fire = useRef(false);
  const finish = () => {
    if (fire.current) return;
    fire.current = true;
    done.current();
  };
  useEffect(() => {
    const safety = window.setTimeout(finish, CLIP_MS + 800);
    return () => window.clearTimeout(safety);
  }, []);
  const frameW = rect.width / CARD.w;
  const frameH = rect.height / CARD.h;
  return createPortal(
    <div className="card-dust" aria-hidden="true">
      <div className="card-dust-card" style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height, animationDuration: `${CLIP_MS}ms` }}>
        {children}
      </div>
      <video
        className="card-dust-fx"
        src={fxUrl(SRC)}
        autoPlay
        muted
        playsInline
        onEnded={finish}
        onError={finish}
        style={{ left: rect.left + rect.width / 2 - CARD.cx * frameW, top: rect.top + rect.height / 2 - CARD.cy * frameH, width: frameW, height: frameH }}
      />
    </div>,
    document.body,
  );
}
