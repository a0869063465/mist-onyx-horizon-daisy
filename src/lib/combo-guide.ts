// Hướng dẫn combo nam châm (chủ game 17/12): chỉ glow, không chữ. Chỉ hiện khi bạn có đủ 3 chiến binh nam châm
// (sân, tay, bộ bài hoặc mộ) và lá Từ trường đang ở sân. Mỗi lần bàn đổi, hàm này nhìn lại bàn rồi chọn bước kế gần nhất,
// nên đường nào bị gián đoạn thì tự rẽ sang đường khác. Bước đầu chưa có nam châm nào ở sân thì không glow (chủ game 17/12). Beta không có bước riêng: đợi nó rời sân và tự Hút lá xuống sân.
import { MAG_ALPHA, MAG_BETA, MAG_GRAMMA, magnetChoices, magnetFieldPicks, magnetFieldReady, magnetPicking, magnetPullReady, cannotAct, type Duel, type Side } from "@/lib/duel";

export type ComboGuide = {
  /** Chỉ số lá trên tay nên thả. */
  hand: number[];
  /** uid quái nam châm nên bấm skill. */
  units: string[];
  /** Lá Từ trường nên bấm. */
  field: boolean;
  /** Chỉ số lá trong mộ nên chọn ở bảng Từ trường. */
  fieldPick: number | null;
  /** Mã lựa chọn nên chọn ở bảng Hút/Đẩy. */
  pick: string | null;
};

const NONE: ComboGuide = { hand: [], units: [], field: false, fieldPick: null, pick: null };
const SET = [MAG_ALPHA, MAG_BETA, MAG_GRAMMA];

export function comboGuide(state: Duel, side: Side): ComboGuide {
  const me = state.players[side];
  if (!me.magnet) return NONE;
  const onField = (id: string) => me.field.some((unit) => unit?.cardId === id);
  const inHand = (id: string) => me.reserve.some((held) => held.id === id);
  const inDeck = (id: string) => me.monsterDeck.some((held) => held.id === id);
  const inGrave = (id: string) => (me.spent ?? []).includes(id);
  if (!SET.every((id) => onField(id) || inHand(id) || inDeck(id) || inGrave(id))) return NONE;
  if (SET.every(onField)) return NONE;

  const ask = magnetPicking(state);
  if (ask) {
    if (ask.side !== side) return NONE;
    const choices = magnetChoices(state);
    const best = (zone: string, order: string[]) => {
      for (const id of order) {
        const one = choices.find((c) => c.zone === zone && c.id === id && !onField(id));
        if (one) return one.code;
      }
      return null;
    };
    const verb = choices[0]?.verb;
    let pick: string | null = null;
    if (verb === "push") pick = best("d", [MAG_ALPHA, MAG_BETA]) ?? best("r", [MAG_ALPHA, MAG_BETA]);
    else if (verb === "call") pick = best("d", [MAG_GRAMMA, MAG_ALPHA]);
    else if (verb === "pull") {
      const placing = choices.some((c) => c.zone === "r");
      pick = placing ? best("r", [MAG_ALPHA, MAG_GRAMMA, MAG_BETA]) : best("d", [MAG_GRAMMA, MAG_BETA, MAG_ALPHA]) ?? best("g", [MAG_ALPHA, MAG_BETA, MAG_GRAMMA]);
    }
    return { ...NONE, pick };
  }

  if (state.turn !== side || state.step !== "main" || state.pending || state.hold) return NONE;
  // Bước đầu (chưa có nam châm nào ở sân) không glow: glow xanh lá của các lá khác sẽ át. Hướng dẫn bắt đầu khi có 1 lá đã xuống sân.
  if (!SET.some(onField)) return NONE;
  const missing = SET.filter((id) => !onField(id));
  const out: ComboGuide = { hand: [], units: [], field: false, fieldPick: null, pick: null };

  // Từ trường: Hút 1 nam châm chưa ở sân từ mộ lên tay (ưu tiên Alpha, rồi Beta, rồi Gramma).
  if (magnetFieldReady(state, side)) {
    const picks = magnetFieldPicks(state, side);
    for (const id of [MAG_ALPHA, MAG_BETA, MAG_GRAMMA]) {
      const at = picks.find((index) => me.spent?.[index] === id);
      if (at !== undefined && missing.includes(id)) { out.field = true; out.fieldPick = at; break; }
    }
  }
  // Thả lá nam châm trên tay.
  me.reserve.forEach((held, index) => {
    if (SET.includes(held.id) && !onField(held.id)) out.hand.push(index);
  });
  // Skill Hút của Gramma khi còn nam châm chưa ở sân.
  // G5 (chủ game 18/12): Gramma đã hết hành động (xám/đã dùng), choáng hoặc bị khoá thì không chớp xanh.
  for (const unit of me.field) if (unit?.cardId === MAG_GRAMMA && !unit.dim && !unit.used && unit.stun === 0 && !cannotAct(unit) && magnetPullReady(state, side, unit.uid)) out.units.push(unit.uid);
  return out;
}
