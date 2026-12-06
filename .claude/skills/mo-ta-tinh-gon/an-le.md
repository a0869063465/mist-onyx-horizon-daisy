# Án lệ mô tả tinh gọn mức 1

Chỉ ghi ở đây để học; KHÔNG chép vào code (mức 1 đang ẩn). Bản dưới là bản cuối chủ game duyệt 06/12 (lô 1–2 ban đầu chủ game viết cụt, sau đó viết lại theo kiểu câu đầy đủ).

Màu (nhãn `{màu|cụm}`): hành động `act` vàng; phe địch `foe` đỏ; đối tượng/đồng minh `ally` xanh lá; trạng thái xấu `mute` xám sáng; chỉ số theo mức 3 (`sheet-atk` công cam, `sheet-def` thủ vàng, `sheet-mdef` thủ phép tím, `sheet-guard` phòng ngự vàng-tím, `sheet-hp` máu xanh lá, `sheet-turn` lượt cam). Số đứng trước cụm tô CÙNG màu cụm ("1 quái thú địch", "2 lượt", "1 phòng ngự").

## Lô 1: 5 lá phép Long thần
- `long-than-transform`: {act|Chọn} 1/6 dạng của Long thần để ứng biến
- `long-than-phuong-hoang`: Long thần {act|ra đòn đánh phép} và {act|tăng} {sheet-def|4 thủ}
- `long-than-nguyet-quang`: {act|Ban khiên phép} cho Long thần và {act|hồi} {sheet-hp|1 máu} cho toàn thể đồng minh
- `long-than-kiem-vuong`: Long thần {act|ra đòn bỏ qua phòng ngự} và {act|vô hiệu} skill bị động của mục tiêu
- `long-than-bach-ho`: Long thần {act|ra đòn gây đóng băng} {sheet-turn|2 lượt}

## Lô 2
- `long-than-cuong-quyen`: {act|Tăng} {sheet-guard|1 phòng ngự} và {act|hồi} {sheet-hp|2 máu} cho Long thần
- `long-than-huy-su`: {act|Phá huỷ} {foe|1 quái thú ẩn của đối thủ}
- `huy-diet`: {act|Tiêu diệt} {foe|1 quái thú địch}
- `song-sat`: {ally|2 quái thú đồng minh} cùng {act|ra đòn} lên {foe|1 quái thú địch}
- `thoi-bay`: {act|Huỷ} 2 lá phép ngẫu nhiên trên tay {foe|đối thủ}

## Lô 3
- `soi-xich-dia-nguc`: {act|Khống chế} và {act|xoá} {sheet-guard|phòng ngự} của {foe|1 quái thú địch} trong {sheet-turn|2 lượt}
- `phan-nguyen`: {act|Chuyển} {mute|trạng thái xấu} đang chịu sang {foe|1 quái thú địch}
- `tan-cong-than-toc`: {ally|1 quái thú đồng minh} {act|ra đòn} lên {foe|1 quái thú địch}
- `hoi-sinh-quai-thu`: {act|Hồi sinh} {ally|1 quái thú đã chết của cả 2 phe} và {act|lao ra chặn đòn}
- `mua-ma-thuat`: {act|Hồi} {sheet-hp|2 máu} cho tất cả đồng minh và {act|giải trừ} mọi trạng thái bất lợi (Claude đề xuất, chủ game "làm cả lô" = duyệt)

## Lô 4 (Claude đề xuất, chủ game "làm cả lô" = duyệt; lá 5 chưa chọn)
- `bay-thu`: {act|Tiêu diệt} quái thú địch máu dưới 4 khi nó {act|được triệu hồi} hoặc {act|tấn công}
- `hop-ma-thuat`: {act|Hoán đổi} vị trí quái thú đồng minh bị nhắm với {foe|1 quái thú địch} đến hết lượt
- `suoi-nguon-sinh-menh`: {act|Hồi} {sheet-hp|1 máu} và {act|tăng} {sheet-hp|2 máu tối đa} cho {ally|1 đồng minh}, rồi rút 1 lá
- `guong-phong-ho`: {act|Chặn} đòn giáp lá cà và {act|cướp} 1/2 chỉ số của {foe|quái thú đang tấn công}
