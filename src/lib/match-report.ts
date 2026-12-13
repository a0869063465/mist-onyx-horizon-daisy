import type { Duel } from "./duel";

/**
 * Sao chép lịch sử trận (chủ game 12/12): một bấm chép lại cả trận để dán cho Claude tra lỗi. Chỉ đọc từ trận đang
 * chạy, không gửi đi đâu. Bỏ phần "mắt nhìn" (`look`) của từng sự kiện cho nhẹ: tra lỗi không cần các nước khác.
 */
export function matchReport(duel: Duel): string {
  const sides = duel.players.map((player, side) => ({
    side,
    hp: player.hp,
    orb: player.orb,
    flask: player.flask,
    stars: player.stars,
    hand: player.hand,
    reserve: player.reserve.map((held) => held.id),
    field: player.field.map((mon) => (mon ? { id: mon.cardId, atk: mon.atk, def: mon.def, mdef: mon.mdef, hp: mon.hp } : null)),
  }));
  const events = (duel.events ?? []).map((row) => {
    const { look: _look, ...rest } = row;
    return rest;
  });
  const head = {
    mode: duel.mode,
    winner: duel.winner,
    turn: duel.turn,
    step: duel.step,
    clock: duel.clock ?? null,
    ua: typeof navigator === "undefined" ? "" : navigator.userAgent,
    at: new Date().toISOString(),
  };
  return JSON.stringify({ head, now: sides, log: duel.log, events });
}

export async function copyMatchReport(duel: Duel): Promise<boolean> {
  const text = matchReport(duel);
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}
