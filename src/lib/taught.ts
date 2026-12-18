/**
 * Ván dạy máy (chủ game 18/12): ván nào chủ game bấm nút cây bút ở hồ sơ thì sổ thói quen (`habit-book.ts`) chỉ học từ
 * những ván đó. Chưa đánh dấu ván nào thì máy học từ mọi ván như trước. Lưu mã ván lịch sử (`MatchRecord.id`) trên máy.
 */
const KEY = "clash-taught-matches";

export function taughtIds(): Set<string> {
  try {
    const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(list) ? list.filter((id): id is string => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

/** Bật/tắt dấu dạy máy của một ván; trả về true khi vừa bật. */
export function toggleTaught(id: string): boolean {
  const ids = taughtIds();
  const on = !ids.has(id);
  if (on) ids.add(id);
  else ids.delete(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...ids]));
  } catch {
    /* bộ nhớ đầy hoặc bị chặn: bỏ qua, dấu không lưu được */
  }
  return on;
}
