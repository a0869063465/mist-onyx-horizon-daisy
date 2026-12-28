import type { Duel, FxAct } from "@/lib/duel";

/**
 * Khoá hiệu ứng vào luật (chủ game 28/12): đọc sổ `Duel.acts`, việc luật ghi là ĐÃ NỔ THẬT. Màn trận hỏi ở đây "việc này có xảy ra
 * không" thay vì so hai thế cờ rồi đoán. Không có dòng trong sổ = bị chặn, bị nuốt, bị huỷ, kẻ ra đòn chết trước: không hình, không âm.
 * Cách dùng ghi ở `docs/hieu-ung-hang-nhip.md`.
 */

/** Việc vừa nổ trong lần đổi trận này, theo thứ tự. */
export function freshActs(prev: Duel, next: Duel): FxAct[] {
  if (prev.mid !== next.mid || !next.acts?.length) return [];
  const last = prev.acts?.at(-1)?.id ?? 0;
  return next.acts.filter((act) => act.id > last);
}

/** Đòn, kỹ năng hay phép ĐANG CHỜ ở `prev` đã nổ thật chưa: trả về dòng của nó, bị ngắt hay còn chờ thì null. */
export function pendingAct(prev: Duel, acts: FxAct[]): FxAct | null {
  const pending = prev.pending;
  if (!pending) return null;
  return acts.find((act) => {
    if (act.src !== "pending") return false;
    if (pending.kind === "spell") return act.kind === "spell" && act.cardId === pending.cardId;
    if (pending.kind === "lash") return act.kind === "lash" && act.by === pending.bird;
    const by = pending.kind === "beam" || pending.kind === "gnaw-skill" ? pending.caster : pending.attacker;
    return act.by === by && (act.kind === "blow" || act.kind === "skill");
  }) ?? null;
}

/** Kỹ năng vừa nổ không phải việc đang chờ: Trả đòn bằng kỹ năng, kỹ năng do Tấn công thần tốc phát động. */
export function sideSkill(acts: FxAct[]): FxAct | null {
  return acts.find((act) => act.kind === "skill" && (act.src === "rush" || act.src === "counter")) ?? null;
}

/** Đòn đánh tay vừa nổ từ `src`. */
export function blowOf(acts: FxAct[], src: FxAct["src"]): FxAct | null {
  return acts.find((act) => act.kind === "blow" && act.src === src) ?? null;
}

/**
 * Chữ và sắc thái để chọn âm: dòng nhật ký của chính kỹ năng, phép vừa nổ, không phải dòng cuối trận (dòng cuối có thể là "được Trả
 * đòn", "Tấn công thần tốc kết thúc" nên âm nổ từng bị mất). Không có việc nào trong sổ thì dùng dòng cuối như cũ. Song sát nổ 2 đòn
 * chung một nhịp nên giữ dòng cuối.
 */
export function toldBy(prev: Duel, next: Duel, acts: FxAct[]): { said: string; tone: Duel["tone"] } {
  const live = next.fx !== prev.fx ? next.live : "";
  const cast = acts.filter((act) => act.kind !== "blow" && act.src !== "duo");
  if (!cast.length) return { said: live, tone: next.tone };
  const says = cast.map((act) => act.say);
  if (!says.some((say) => say.includes(live))) says.push(live);
  return { said: says.join(" "), tone: cast.at(-1)!.tone };
}

/** Kỹ năng để chọn hình: dấu `Duel.skill` của luật, hoặc kỹ năng cuối trong sổ khi dòng sau đã xoá dấu đó. */
export function skillShown(next: Duel, acts: FxAct[]): Duel["skill"] {
  if (next.skill) return next.skill;
  const act = acts.filter((row) => row.kind === "skill" && (row.src === "pending" || row.src === "rush" || row.src === "counter" || row.src === "now")).at(-1);
  return act ? { id: act.cardId, index: act.index ?? 0, aim: act.target, hits: act.hits, vols: act.vols } : null;
}
