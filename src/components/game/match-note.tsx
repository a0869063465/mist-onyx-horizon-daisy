import { useEffect, useRef, useState } from "react";
import type { Duel } from "@/lib/duel";
import { addMatchNote, copyMatchReport } from "@/lib/match-report";

const HOLD_MS = 700;
const TARGETS = "[data-hand], [data-slot], .face-drop";

function whereOf(el: Element): string {
  const hand = el.closest("[data-hand]")?.getAttribute("data-hand");
  if (hand) return `tay ${hand}`;
  const slot = el.closest("[data-slot]") as HTMLElement | null;
  if (slot) return `ô ${slot.dataset.slot}${slot.dataset.uid ? ` (${slot.dataset.uid})` : ""}`;
  return "người chơi";
}

/** Giữ vào lá hoặc ô trong trận thì hiện bảng ghi chú lỗi (OK lưu vào báo cáo trận, Huỷ bỏ). Chủ game 19/12. */
export function MatchNoteLayer({ duel }: { duel: Duel }) {
  const [ask, setAsk] = useState<{ where: string } | null>(null);
  const [text, setText] = useState("");
  const duelRef = useRef(duel);
  duelRef.current = duel;
  useEffect(() => {
    let timer = 0;
    let start = { x: 0, y: 0 };
    const clear = () => window.clearTimeout(timer);
    const down = (event: PointerEvent) => {
      const el = event.target as Element | null;
      if (!el?.closest?.(TARGETS)) return;
      clear();
      start = { x: event.clientX, y: event.clientY };
      const where = whereOf(el);
      timer = window.setTimeout(() => {
        setText("");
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
    <div className="overlay" style={{ zIndex: 9999 }} onPointerDown={(event) => event.stopPropagation()}>
      <div className="sheet">
        <h2>Ghi chú lỗi ({ask.where})</h2>
        <textarea autoFocus value={text} onChange={(event) => setText(event.target.value)} rows={4} style={{ width: "100%" }} />
        <button
          type="button"
          className="act press"
          onClick={() => {
            if (text.trim()) addMatchNote(duelRef.current, ask.where, text.trim());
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

/** Hết trận: tự chép báo cáo; bị chặn thì hiện icon, bấm để chép (chủ game 19/12). */
export function EndCopyIcon({ duel }: { duel: Duel }) {
  const [state, setState] = useState<boolean | null>(null);
  const tried = useRef<string | null>(null);
  useEffect(() => {
    if (tried.current === (duel.mid ?? "")) return;
    tried.current = duel.mid ?? "";
    setState(null);
    void copyMatchReport(duel).then(setState);
  }, [duel]);
  return (
    <button
      type="button"
      className="press"
      aria-label="Sao chép lịch sử trận"
      onClick={() => void copyMatchReport(duel).then(setState)}
      style={{ position: "fixed", top: 8, right: 8, zIndex: 9998, width: 40, height: 40, borderRadius: 20, fontSize: 20 }}
    >
      {state === true ? "✓" : state === false ? "!" : "⧉"}
    </button>
  );
}
