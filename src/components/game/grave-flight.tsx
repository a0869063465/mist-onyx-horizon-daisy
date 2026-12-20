import { useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { clockBase, isMagnet, type Duel, type Side } from "@/lib/duel";

/**
 * Lá từ TAY hoặc BỘ BÀI xuống MỘ (chủ game 20/12, mọi lá, cả hai bên): lá thật (mặt lá) bay từ chỗ nó nằm tới ô môi trường,
 * nơi hiện mộ (lá nam châm thì tới ô Từ trường). Chỉ nhìn state trước/sau, không đụng luật.
 */

/** Nguồn một lá vào mộ: `r` quái trên tay, `s` phép trên tay, `dm` bộ bài quái, `ds` bộ bài phép; `index` là vị trí TRONG state trước. */
export type GraveSource = { id: string; zone: "r" | "s" | "dm" | "ds"; index: number; magnet: boolean };

function counts(list: readonly string[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const id of list) out.set(id, (out.get(id) ?? 0) + 1);
  return out;
}

/** Vị trí (theo `before`) của các lá không còn trong `after`, ghép theo id như nhau. */
function lostAt(before: readonly string[], after: readonly string[]): number[] {
  const left = after.map((_, k) => k);
  const out: number[] = [];
  before.forEach((id, i) => {
    const hit = left.findIndex((k) => after[k] === id);
    if (hit >= 0) left.splice(hit, 1);
    else out.push(i);
  });
  return out;
}

function spend(map: Map<string, number>, id: string, n = 1) {
  const left = (map.get(id) ?? 0) - n;
  if (left > 0) map.set(id, left);
  else map.delete(id);
}

/**
 * Các lá của bên `side` vừa đi từ tay/bộ bài xuống mộ giữa hai state. Mộ tăng id nào, id đó rời tay/bộ bài mà không lên sân
 * thì tính. Bỏ ra: lá phép vừa đánh ra (có cảnh đánh phép riêng), lá bị huỷ khỏi tay (cháy tan riêng), nguyên liệu dung hợp.
 * Tối đa 6 lá một lần.
 */
export function graveBound(prev: Duel, next: Duel, side: Side): GraveSource[] {
  if (prev === next || prev.mid !== next.mid) return [];
  const was = prev.players[side];
  const now = next.players[side];
  const before = counts((was.spent ?? []).map(clockBase));
  const added = new Map<string, number>();
  for (const [id, n] of counts((now.spent ?? []).map(clockBase))) if (n > (before.get(id) ?? 0)) added.set(id, n - (before.get(id) ?? 0));
  if (!added.size) return [];
  const seen = new Set((prev.events ?? []).map((row) => row.id));
  const fresh = (next.events ?? []).filter((row) => !seen.has(row.id) && row.ok && row.actor === side);
  if (fresh.some((row) => row.kind === "fuse")) return [];
  for (const row of fresh) if (row.kind === "spell" && row.cardId) spend(added, clockBase(row.cardId));
  if (next.discard && next.discard.id !== prev.discard?.id) for (const drop of next.discard.drops) if (drop.side === side && drop.card) spend(added, clockBase(drop.card));
  if (!added.size) return [];
  // Quái mới lên sân từ tay/bộ bài (triệu hồi, Hút xuống sân) không phải lá xuống mộ.
  const had = new Set(was.field.map((mon) => mon?.uid));
  const arrived = new Map<string, number>();
  for (const mon of now.field) if (mon && !had.has(mon.uid)) arrived.set(clockBase(mon.cardId), (arrived.get(clockBase(mon.cardId)) ?? 0) + 1);
  const rows: Array<{ id: string; key: string; zone: GraveSource["zone"]; index: number }> = [
    ...lostAt(was.reserve.map((held) => clockBase(held.id)), now.reserve.map((held) => clockBase(held.id))).map((index) => ({ id: was.reserve[index]!.id, key: clockBase(was.reserve[index]!.id), zone: "r" as const, index })),
    ...lostAt(was.hand, now.hand).map((index) => ({ id: was.hand[index]!, key: was.hand[index]!, zone: "s" as const, index })),
    ...lostAt(was.monsterDeck.map((held) => clockBase(held.id)), now.monsterDeck.map((held) => clockBase(held.id))).map((index) => ({ id: was.monsterDeck[index]!.id, key: clockBase(was.monsterDeck[index]!.id), zone: "dm" as const, index })),
    ...lostAt(was.spellDeck, now.spellDeck).map((index) => ({ id: was.spellDeck[index]!, key: was.spellDeck[index]!, zone: "ds" as const, index })),
  ];
  const out: GraveSource[] = [];
  for (const row of rows) {
    if ((added.get(row.key) ?? 0) <= 0) continue;
    if ((arrived.get(row.key) ?? 0) > 0) {
      spend(arrived, row.key);
      continue;
    }
    spend(added, row.key);
    out.push({ id: row.id, zone: row.zone, index: row.index, magnet: isMagnet(row.id) });
    if (out.length >= 6) break;
  }
  return out;
}

export type GraveRect = { left: number; top: number; width: number; height: number };
export type GraveFly = {
  key: number;
  /** Lá vẽ vừa khít khung `from`. */
  face: ReactNode;
  from: GraveRect;
  /** Tâm ô đích (px màn hình) và bề ngang ô đích (px). */
  to: { x: number; y: number; w: number };
  delay: number;
  /** Chạy khi lá tới nơi (lá nam châm: hiệu ứng Từ trường nhận lá). */
  land?: () => void;
};

const FLY_MS = 780;

/** Lá thật bay cong tới ô môi trường, nhỏ dần cho vừa ô rồi mờ đi khi chạm. Không chặn thao tác (pointer-events none). */
export function GraveFlightCard({ fly, onDone }: { fly: GraveFly; onDone: (key: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const dx = fly.to.x - (fly.from.left + fly.from.width / 2);
    const dy = fly.to.y - (fly.from.top + fly.from.height / 2);
    const end = Math.min(1.1, Math.max(0.22, fly.to.w / (fly.from.width || 1)));
    const lift = Math.min(70, Math.hypot(dx, dy) * 0.2 + 18);
    const bow = (dx >= 0 ? -1 : 1) * Math.min(80, Math.abs(dy) * 0.18 + 22);
    const delay = fly.delay * 1000;
    if (delay > 0) el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: delay });
    const run = el.animate(
      [
        { translate: "0px 0px", scale: "1", rotate: "0deg", opacity: 1, offset: 0, easing: "cubic-bezier(.3,.1,.5,1)" },
        { translate: `${dx * 0.12 + bow * 0.5}px ${dy * 0.12 - lift}px`, scale: "1.1", rotate: "-4deg", opacity: 1, offset: 0.22, easing: "cubic-bezier(.4,.1,.6,1)" },
        { translate: `${dx * 0.8 + bow * 0.3}px ${dy * 0.8 - lift * 0.3}px`, scale: String(end * 1.15), rotate: "7deg", opacity: 1, offset: 0.82 },
        { translate: `${dx}px ${dy}px`, scale: String(end), rotate: "10deg", opacity: 0, offset: 1 },
      ],
      { duration: FLY_MS, delay, fill: "forwards" },
    );
    const shade = el.animate(
      [{ filter: "drop-shadow(0 3px 3px rgba(0,0,0,0.5))" }, { filter: "drop-shadow(0 16px 12px rgba(0,0,0,0.38))", offset: 0.3 }, { filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.5))" }],
      { duration: FLY_MS, delay, fill: "forwards" },
    );
    let finished = false;
    const finish = (landed: boolean) => {
      if (finished) return;
      finished = true;
      if (landed) fly.land?.();
      onDone(fly.key);
    };
    run.onfinish = () => finish(true);
    run.oncancel = () => finish(false);
    return () => {
      run.onfinish = null;
      run.oncancel = null;
      run.cancel();
      shade.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return createPortal(
    <div ref={ref} className="grave-fly" aria-hidden="true" style={{ left: fly.from.left, top: fly.from.top, width: fly.from.width, height: fly.from.height }}>
      {fly.face}
    </div>,
    document.body,
  );
}
