# Án lệ mô tả tinh gọn mức 1

Mỗi lô 5 lá chủ game tự viết. Ghi: mã lá, tên lá, dòng chủ game viết, "rút ra" 1–3 dòng.

## Lô 1 (06/12): 5 lá phép Long thần (chủ game viết, chưa nói bảng nào hiện, chưa gắn màu)
- `long-than-transform` Transform: "Chọn 1/6 dạng của Long thần để ứng biến."
- `long-than-phuong-hoang` Phượng hoàng: "Đòn đánh phép và tăng 4 thủ"
- `long-than-nguyet-quang` Nguyệt quang: "Khiên phép cho Long thần và hồi 1 máu toàn thể" (chủ game gõ "Khiẻn", Claude sửa lỗi gõ)
- `long-than-kiem-vuong` Kiếm vương: "Đòn đánh Bỏ qua phòng ngự và Vô hiệu skill bị động"
- `long-than-bach-ho` Bạch hổ: "Đòn đánh gây đóng băng 2 lượt"

(Chỉ ghi ở đây để học; KHÔNG chép vào code. Chưa rút quy tắc nào.)

## Lô 2 (06/12): Claude đề xuất, chủ game sửa 2 lá, duyệt phần còn lại
Màu chủ game chốt: **CHỈ SỐ theo màu mức 3 (bảng lá `sheet-ink.ts`: công cam `sheet-atk`, thủ vàng `sheet-def`, thủ phép tím `sheet-mdef`, phòng ngự vàng-tím `sheet-guard`, máu xanh lá `sheet-hp`, N lượt cam `sheet-turn`; chủ game 06/12)**; hành động = vàng `act`, phe địch = đỏ `foe`, đối tượng (đồng minh) = xanh lá `ally`**, còn lại theo quy tắc mức 3.
- `long-than-cuong-quyen` Cuồng quyền (chủ game sửa): "{act|Tăng} {sheet-guard|1 phòng ngự} và {act|hồi} {sheet-hp|2 máu}" (phòng ngự = cả thủ và thủ phép; chữ lá ghi "ban 1 phòng ngự")
- `long-than-huy-su` Huy sư: "{act|Phá huỷ} 1 {foe|quái ẩn} của đối thủ"
- `huy-diet` Huỷ diệt: "{act|Tiêu diệt} 1 {foe|quái thú địch}"
- `song-sat` Song sát (chủ game sửa): "2 {ally|đồng minh} {act|ra đòn} lên 1 {foe|kẻ địch}"
- `thoi-bay` Thổi bay: "{act|Huỷ} 2 lá phép ngẫu nhiên trên tay {foe|đối thủ}"
Chủ game xác nhận: bỏ "sau đó về dạng cơ bản" của Huy sư là đúng (làm như Transform); Song sát dòng tóm tắt chỉ dùng ở bảng chọn lá khác, bảng Song sát dùng dòng hướng dẫn riêng (hiện chưa có câu trả lời rõ cho 2 điểm này: Claude hiểu "đúng việc anh nói").
Chỗ Claude tự gắn màu (CHỜ xác nhận): "Phá huỷ/Tiêu diệt/Huỷ/Ra đòn/Tăng/Hồi" vàng; "quái ẩn", "quái thú địch", "kẻ địch", "đối thủ" đỏ; "đồng minh" xanh lá.

Áp quy tắc chỉ số cho lô 1 khi cần gắn màu: Phượng hoàng "{act|tăng} {sheet-def|4 thủ}", Nguyệt quang "{act|hồi} {sheet-hp|1 máu}", Bạch hổ "{act|đóng băng} {sheet-turn|2 lượt}" (Claude suy theo quy tắc trên, CHỜ xác nhận, vì lô 1 chưa gắn màu).

Chủ game 06/12 thêm: chỉ số tô KÈM SỐ đứng trước ("1 phòng ngự", "2 máu" cùng một màu); các động từ tăng, hồi, đóng băng là vàng `act`.
