import { useEffect, useRef, useState } from "react";
import type { Duel } from "@/lib/duel";
import { addMatchNote, copyMatchReport, type MatchNoteKind } from "@/lib/match-report";

const HOLD_MS = 700;
const NEAR_PX = 56;

/** Tên gọn của một phần tử giao diện: id, hoặc 2 class đầu (bỏ class chung chung), để chủ game bấm gần là biết vùng nào. */
function labelOf(el: Element): string {
  const named = el.getAttribute("aria-label") || el.getAttribute("data-zone");
  if (named) return named;
  if (el.id) return `#${el.id}`;
  const classes = Array.from(el.classList).filter((name) => !/^(press|act|alt|sheet|overlay|is-|on|off)$/.test(name)).slice(0, 2);
  return classes.length ? `.${classes.join(".")}` : el.tagName.toLowerCase();
}

/** Bấm gần là tính (chủ game 20/12): lá trên tay, ô trên sân, hay vùng giao diện nào ở quanh điểm bấm (bán kính NEAR_PX). */
function whereOf(el: Element, x: number, y: number): string {
  const direct = (target: Element) => {
    const hand = target.closest("[data-hand]")?.getAttribute("data-hand");
    if (hand) return `tay ${hand}`;
    const slot = target.closest("[data-slot]") as HTMLElement | null;
    if (slot) return `ô ${slot.dataset.slot}${slot.dataset.uid ? ` (${slot.dataset.uid})` : ""}`;
    return null;
  };
  const hit = direct(el);
  if (hit) return hit;
  // Lá hoặc ô gần nhất quanh điểm bấm.
  let best: { name: string; dist: number } | null = null;
  document.querySelectorAll("[data-hand], [data-slot]").forEach((node) => {
    const rect = node.getBoundingClientRect();
    const dx = Math.max(rect.left - x, 0, x - rect.right);
    const dy = Math.max(rect.top - y, 0, y - rect.bottom);
    const dist = Math.hypot(dx, dy);
    if (dist > NEAR_PX || (best && dist >= best.dist)) return;
    const name = direct(node);
    if (name) best = { name, dist };
  });
  if (best) return `gần ${(best as { name: string }).name}`;
  // Vùng giao diện khác (menu cài đặt, xấp bài, giữa sân, tường thành...): chuỗi phần tử có tên, từ gần đến ngoài.
  const chain: string[] = [];
  for (let node: Element | null = el; node && node !== document.body && chain.length < 3; node = node.parentElement) {
    const label = labelOf(node);
    if (label !== "div" && label !== "span" && chain[chain.length - 1] !== label) chain.push(label);
  }
  const pos = `${Math.round((x / window.innerWidth) * 100)}%,${Math.round((y / window.innerHeight) * 100)}%`;
  return `${chain.join(" < ") || "sân"} @${pos}`;
}

/** Giữ vào bất kỳ chỗ nào trong trận (gần lá, ô, menu, xấp bài, tường thành...) thì hiện bảng ghi chú lỗi (OK lưu vào báo cáo trận, Huỷ bỏ). Chủ game 19/12. */
export function MatchNoteLayer({ duel }: { duel: Duel }) {
  const [ask, setAsk] = useState<{ where: string } | null>(null);
  const [text, setText] = useState("");
  const [kind, setKind] = useState<MatchNoteKind>("bug");
  const duelRef = useRef(duel);
  duelRef.current = duel;
  useEffect(() => {
    let timer = 0;
    let start = { x: 0, y: 0 };
    const clear = () => window.clearTimeout(timer);
    const down = (event: PointerEvent) => {
      const el = event.target as Element | null;
      if (!el?.closest || el.closest("[data-match-note]") || el.closest("input, textarea")) return;
      clear();
      start = { x: event.clientX, y: event.clientY };
      const where = whereOf(el, event.clientX, event.clientY);
      timer = window.setTimeout(() => {
        setText("");
        setKind("bug");
        setAsk({ where });
      }, HOLD_MS);
    };
    const move = (event: PointerEvent) => {
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) clear();
    };
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", clear, true);
    window.addEventListener("pointercancel", clear, true);
    return () => {
      clear();
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", clear, true);
      window.removeEventListener("pointercancel", clear, true);
    };
  }, []);
  if (!ask) return null;
  return (
    <div className="overlay" data-match-note style={{ zIndex: 9999 }} onPointerDown={(event) => event.stopPropagation()}>
      <div className="sheet">
        <h2>
          {kind === "teach" ? "Ghi chú dạy" : "Ghi chú lỗi"} ({ask.where})
        </h2>
        <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <button type="button" className={`act press${kind === "bug" ? "" : " alt"}`} aria-pressed={kind === "bug"} onClick={() => setKind("bug")}>
            Lỗi
          </button>
          <button type="button" className={`act press${kind === "teach" ? "" : " alt"}`} aria-pressed={kind === "teach"} onClick={() => setKind("teach")}>
            Dạy
          </button>
        </div>
        <textarea autoFocus value={text} onChange={(event) => setText(event.target.value)} rows={4} style={{ width: "100%" }} />
        <button
          type="button"
          className="act press"
          onClick={() => {
            if (text.trim()) addMatchNote(duelRef.current, ask.where, text.trim(), kind);
            setAsk(null);
          }}
        >
          OK
        </button>
        <button type="button" className="act alt press" onClick={() => setAsk(null)}>
          Huỷ
        </button>
      </div>
    </div>
  );
}

/** Hết trận (chủ game 22/12): nút "Sao chép JSON" chép bản ghi ván + ghi chú Lỗi/Dạy để dán cho Claude. */
export function EndCopyIcon({ duel }: { duel: Duel }) {
  const [state, setState] = useState<boolean | null>(null);
  useEffect(() => setState(null), [duel.mid]);
  return (
    <button
      type="button"
      className="act press"
      aria-label="Sao chép JSON"
      onClick={() => void copyMatchReport(duel).then((ok) => {
        setState(ok);
        window.setTimeout(() => setState(null), 2400);
      })}
      style={{ position: "fixed", top: 8, right: 8, zIndex: 9998, padding: "6px 12px" }}
    >
      {state === true ? "Đã sao chép" : state === false ? "Không sao chép được" : "Sao chép JSON"}
    </button>
  );
}
