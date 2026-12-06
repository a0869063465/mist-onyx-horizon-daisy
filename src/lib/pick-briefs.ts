/**
 * Mức 1 (chủ game 04/12): chữ siêu tinh gọn cho bảng chọn lá (PickPanel), đọc biết đại khái lá làm gì (hơn 70%), ngắn hơn
 * dòng tóm tắt mức 2 (`icon-briefs.ts`). Lá quái chỉ ghi 1–3 skill chủ chốt. Tra theo mã lá; lá chưa có ở đây thì bảng chọn
 * dùng mức 2. Nhãn màu `{màu|chữ}` đọc trong `noticeParts`. Chữ do Claude đề xuất, CHỜ chủ game duyệt.
 */
export const PICK_BRIEFS: Record<string, string[]> = {
  "long-than-transform": ["Chọn 1/6 dạng của Long thần để ứng biến."],
  "long-than-phuong-hoang": ["Đòn đánh phép và tăng 4 thủ"],
  "long-than-nguyet-quang": ["Khiên phép cho Long thần và hồi 1 máu toàn thể"],
  "long-than-kiem-vuong": ["Đòn đánh Bỏ qua phòng ngự và Vô hiệu skill bị động"],
  "long-than-bach-ho": ["Đòn đánh gây đóng băng 2 lượt"],
  "long-than-cuong-quyen": ["{sheet-hp|Hồi máu}, tăng {sheet-def|thủ}"],
  "long-than-huy-su": ["Phá huỷ quái ẩn"],
};
