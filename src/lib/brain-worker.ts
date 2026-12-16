import { brainChoose, setHabitBook, type Act } from "./brain.ts";
import type { HabitBook } from "./habit-book.ts";
import type { Duel } from "./duel.ts";

/** Luồng suy nghĩ của máy: nhận trận, trả nước đi máy chọn, để trang trận không bị khựng lúc máy nghĩ. */
type Ask = { id: number; state: Duel; budget: number; book?: HabitBook | null };

const scope = globalThis as unknown as {
  addEventListener: (type: "message", handler: (event: MessageEvent<Ask>) => void) => void;
  postMessage: (data: { id: number; act: Act | null }) => void;
};

scope.addEventListener("message", (event) => {
  const { id, state, budget, book } = event.data;
  // Sổ thói quen đi kèm mỗi lần hỏi: luồng này không đọc được lịch sử trong bộ nhớ trình duyệt.
  setHabitBook(book ?? null);
  let act: Act | null = null;
  try {
    act = brainChoose(state, budget);
  } catch {
    act = null;
  }
  scope.postMessage({ id, act });
});
