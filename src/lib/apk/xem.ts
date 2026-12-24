/** Những gì gửi về điện thoại: trận của duel.ts, che phần người chơi không được thấy, kèm số đã tính sẵn. */
import { comboGuide } from "@/lib/combo-guide";
import { lurking, visibleStats, type Duel, type FieldMon, type Player } from "@/lib/duel";
import { monsterCard, spellCard } from "@/lib/catalog";

const HIDDEN = "?";

function hidePlayer(player: Player, mine: boolean): Player {
  const blank = <T extends { id: string }>(list: T[]) => list.map(() => ({ id: HIDDEN }) as T);
  return {
    ...player,
    // Thứ tự xấp bài là bí mật với cả hai bên; chỉ còn số lá.
    monsterDeck: blank(player.monsterDeck),
    spellDeck: player.spellDeck.map(() => HIDDEN),
    spellTax: undefined,
    order: undefined,
    ...(mine
      ? {}
      : {
          hand: player.hand.map(() => HIDDEN),
          reserve: blank(player.reserve),
          shown: player.shown,
          field: player.field.map((mon) => (mon && (lurking(mon) || mon.capped) ? { ...mon, cardId: HIDDEN } : mon)),
        }),
  };
}

export function viewOf(state: Duel) {
  const duel = {
    ...state,
    players: [hidePlayer(state.players[0], true), hidePlayer(state.players[1], false)] as Duel["players"],
    hold: state.hold ? { ...state.hold, seed: undefined } : null,
    events: undefined,
    // Danh sách lá hai bên (`cards`) chỉ gửi khi trận đã xong, cho bảng tổng kết.
    faces: state.faces?.map(({ deck, cover, name, cards }) => ({ deck, cover, name, ...(state.winner !== null ? { cards } : {}) })) as unknown as Duel["faces"],
    log: state.log.slice(-30),
    adapt: undefined,
    ...Object.fromEntries(
      (["wileAsk", "dragonAsk", "rescueAsk", "hauntAsk"] as const).map((key) => [key, state[key]?.map((ask) => (ask.side === 0 ? ask : { ...ask, picks: [] }))]),
    ),
    ...Object.fromEntries((["hexAsk", "tutorAsk", "linkAsk", "mageAsk"] as const).map((key) => [key, state[key]?.side === 1 ? { ...state[key], picks: [] } : state[key]])),
  };

  /** Công, thủ, thủ phép, máu đúng như số hiện trên lá của bản web. */
  const so: Record<string, ReturnType<typeof visibleStats>> = {};
  const la: Record<string, { ten: string; loai: "quai" | "phep" }> = {};
  const name = (id: string) => {
    const monster = monsterCard(id);
    const card = monster ?? spellCard(id);
    if (card) la[id] = { ten: card.name, loai: monster ? "quai" : "phep" };
  };
  for (const player of duel.players) {
    for (const mon of player.field) {
      if (!mon) continue;
      name(mon.cardId);
      if (mon.cardId !== HIDDEN) so[mon.uid] = visibleStats(mon as FieldMon, player.field);
    }
    player.hand.forEach(name);
    player.reserve.forEach((held) => name(held.id));
    player.spent?.forEach(name);
  }
  // Hướng dẫn combo nam châm: chỉ lá, quái, ô Từ trường nên bấm sáng xanh ngọc.
  const { hand, units, field } = comboGuide(state, 0);
  return { duel, so, la, ...(hand.length || units.length || field ? { combo: { hand, units, field } } : {}) };
}
