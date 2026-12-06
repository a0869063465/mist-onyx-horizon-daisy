/**
 * Mức 1 (chủ game 04/12): chữ siêu tinh gọn cho bảng chọn lá (PickPanel), đọc biết đại khái lá làm gì (hơn 70%), ngắn hơn
 * dòng tóm tắt mức 2 (`icon-briefs.ts`). Lá quái chỉ ghi 1–3 skill chủ chốt. Tra theo mã lá; lá chưa có ở đây thì bảng chọn
 * dùng mức 2. Nhãn màu `{màu|chữ}` đọc trong `noticeParts`. Chữ do Claude đề xuất, CHỜ chủ game duyệt.
 */
/** Mức 1 đang ẨN (chủ game 06/12): chủ game viết tay từng lô 5 lá cho tới khi Claude học được skill `mo-ta-tinh-gon`; bật lại khi chủ game nói. */
export const PICK_BRIEFS_ON = false;
export const PICK_BRIEFS: Record<string, string[]> = {
  "long-than-phuong-hoang": ["{atk|Đánh phép}, tăng {sheet-def|thủ}"],
  "long-than-nguyet-quang": ["{spell|Khiên phép}, {sheet-hp|hồi máu}"],
  "long-than-kiem-vuong": ["Xoá phòng ngự, ngăn nội tại"],
  "long-than-bach-ho": ["{sheet-mute|Đóng băng} quái địch"],
  "long-than-cuong-quyen": ["{sheet-hp|Hồi máu}, tăng {sheet-def|thủ}"],
  "long-than-huy-su": ["Phá huỷ quái ẩn"],
};
