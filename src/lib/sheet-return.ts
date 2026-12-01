/**
 * Màn Sở hữu của một lá mở từ đâu (chủ game 01/12): từ Mua pack, Build deck hay Đến album bấm trở về thì về ĐÚNG nơi đó
 * với đúng lá đó đang mở, không về trang mẹ. Nơi mở ghi lại trước khi đi; trang đích bấm trở về thì quay lại `path`;
 * nơi mở đọc bản ghi lúc dựng lại rồi mở lại màn Sở hữu của lá.
 */
export type OwnFrom = "vault" | "album" | "deck" | "shop";
export type SheetBack = { path: "/collection" | "/deck" | "/shop"; from: OwnFrom; id: string; album?: string; at?: number; view?: Record<string, unknown> };

const KEY = "clash-sheet-back";
export const SHEET_BACK_EVENT = "clash-sheet-back";

export const pathOf = (from: OwnFrom): SheetBack["path"] => (from === "deck" ? "/deck" : from === "shop" ? "/shop" : "/collection");

/** Mỗi nơi mở đăng ký một hàm chụp trạng thái trang (ô tìm, bộ lọc, vị trí cuộn…) để khôi phục y nguyên lúc quay về. */
const views: Partial<Record<OwnFrom, () => Record<string, unknown>>> = {};
export function registerView(from: OwnFrom, read: () => Record<string, unknown>): () => void {
  views[from] = read;
  return () => {
    if (views[from] === read) delete views[from];
  };
}

/** Quay về thì mở lại bảng ngay, không chạy hiệu ứng bật lên (chủ game 01/12). */
let quietUntil = 0;
export const markQuiet = () => {
  quietUntil = Date.now() + 1500;
};
export const isQuiet = () => Date.now() < quietUntil;

export function setSheetBack(back: SheetBack) {
  let view: Record<string, unknown> | undefined;
  try {
    view = views[back.from]?.();
  } catch {
    view = undefined;
  }
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...back, view, at: Date.now() }));
  } catch {
    // Chỉ lần này thì không quay lại đúng lá.
  }
}

export function peekSheetBack(): SheetBack | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    const back = raw ? (JSON.parse(raw) as SheetBack) : null;
    // Bản ghi cũ quá 30 phút coi như bỏ (người chơi đã đi chỗ khác).
    return back && Date.now() - (back.at ?? 0) < 30 * 60 * 1000 ? back : null;
  } catch {
    return null;
  }
}

/** Lấy bản ghi nếu đúng nơi mở (`from`), xoá nó. */
export function takeSheetBack(from: OwnFrom): SheetBack | null {
  const back = peekSheetBack();
  if (!back || back.from !== from) return null;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // bỏ qua
  }
  return back;
}

export function dropSheetBack() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // bỏ qua
  }
}
