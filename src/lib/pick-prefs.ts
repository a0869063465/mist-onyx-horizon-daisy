/** Mô tả + làm tối lá khi chọn trong bảng chọn lá (chủ game 05/12). Bật sẵn (người mới); tắt trong Cài đặt của trận cho người chơi quen. */
const KEY = "clash-pick-desc";

export function pickDescOn(): boolean {
  if (typeof localStorage === "undefined") return true;
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true;
  }
}

export function setPickDescOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    // Không lưu được thì chỉ giữ trong phiên này.
  }
}
