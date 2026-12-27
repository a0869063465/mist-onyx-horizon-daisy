# Án lệ mô tả tinh gọn mức 1

Mức 1 đã bật trong game (`src/lib/pick-briefs.ts`); file này giữ án lệ để học cách viết. Màu lệch thì theo bảng ở skill `chu-mo-ta`. Bản dưới là bản cuối chủ game duyệt 06/12 (lô 1–2 ban đầu chủ game viết cụt, sau đó viết lại theo kiểu câu đầy đủ).

Màu (nhãn `{màu|cụm}`): hành động `act` vàng; phe địch `foe` đỏ; đối tượng/đồng minh `ally` xanh lá; trạng thái xấu `mute` xám sáng; chỉ số theo mức 3 (`sheet-atk` công cam, `sheet-def` thủ vàng, `sheet-mdef` thủ phép tím, `sheet-guard` phòng ngự vàng-tím, `sheet-hp` máu xanh lá, `sheet-turn` lượt cam). Số đứng trước cụm tô CÙNG màu cụm ("1 quái thú địch", "1 phòng ngự"). KHÔNG ghi số lượt/thời hạn (chủ game 06/12, đã bỏ ở lô 1, 3, 5).

## Lô 1: 5 lá phép Long thần
- `long-than-transform`: {act|Chọn} 1/6 dạng của Long thần để ứng biến
- `long-than-phuong-hoang`: Long thần {act|ra đòn đánh phép} và {act|tăng} {sheet-def|4 thủ}
- `long-than-nguyet-quang`: {act|Ban khiên phép} cho Long thần và {act|hồi} {sheet-hp|1 máu} cho toàn thể đồng minh
- `long-than-kiem-vuong`: Long thần {act|ra đòn bỏ qua phòng ngự} và {act|vô hiệu} skill bị động của mục tiêu
- `long-than-bach-ho`: Long thần {act|ra đòn gây đóng băng}

## Lô 2
- `long-than-cuong-quyen`: {act|Tăng} {sheet-guard|1 phòng ngự} và {act|hồi} {sheet-hp|2 máu} cho Long thần
- `long-than-huy-su`: {act|Phá huỷ} {foe|1 quái thú ẩn của đối thủ}
- `huy-diet`: {act|Tiêu diệt} {foe|1 quái thú địch}
- `song-sat`: {ally|2 quái thú đồng minh} cùng {act|tấn công} {foe|1 quái thú địch}
- `thoi-bay`: {act|Huỷ} 2 lá phép ngẫu nhiên trên tay {foe|đối thủ}

## Lô 3
- `soi-xich-dia-nguc`: {act|Khống chế} và {act|xoá} {sheet-guard|phòng ngự} của {foe|1 quái thú địch}
- `phan-nguyen`: {act|Chuyển} {mute|trạng thái xấu} đang chịu sang {foe|1 quái thú địch}
- `tan-cong-than-toc`: {ally|1 quái thú đồng minh} {act|tấn công} {foe|1 quái thú địch}
- `hoi-sinh-quai-thu`: {act|Hồi sinh} {ally|1 quái thú đã chết của cả 2 phe} và {act|lao ra chặn đòn}
- `mua-ma-thuat`: {act|Hồi} {sheet-hp|2 máu} cho tất cả đồng minh và {act|giải trừ} mọi trạng thái bất lợi (Claude đề xuất, chủ game "làm cả lô" = duyệt)

## Lô 4 (Claude đề xuất, chủ game "làm cả lô" = duyệt; lá 5 chưa chọn)
- `bay-thu`: {act|Tiêu diệt} quái thú địch máu dưới 4 khi nó {act|được triệu hồi} hoặc {act|tấn công}
- `hop-ma-thuat`: {act|Hoán đổi} vị trí quái thú đồng minh bị nhắm với {foe|1 quái thú địch} đến hết lượt
- `suoi-nguon-sinh-menh`: {act|Hồi} {sheet-hp|1 máu} và {act|tăng} {sheet-hp|2 máu tối đa} cho {ally|1 đồng minh}
- `guong-phong-ho`: {act|Chặn} đòn giáp lá cà và {act|cướp} 1/2 chỉ số của {foe|quái thú đang tấn công}

## Lô 5: 20 lá phép (Claude đề xuất, chủ game sửa 7 dòng, còn lại duyệt)
- `la-chan-phan-don`: {act|Phản} skill đang nhắm mình sang {foe|1 quái thú địch}
- `vong-nguyen-rua-ac-ma`: {act|Chặn} đòn tấn công của quái thú và {act|nguyền} nó {act|giảm một nửa sát thương}
- `sung-loi-pha`: {act|Gắn sừng} cho 1 quái thú, {act|tăng} {sheet-atk|3 công} và {act|biến} đòn đánh thường thành skill phép
- `hap-thu-ma-phap`: {act|Hấp thụ} {ally|lá phép đang thi triển}
- `phuc-kich`: {act|Chặn đòn} và {act|tăng} {sheet-atk|2 công} cho 1 quái thú để {act|đánh} quái đang tấn công
- `hoan-doi`: {act|Hoán đổi} quái thú đồng minh bị nhắm với 1 quái thú khác
- `vong-xoay-bao-ho`: {act|Ngăn chặn} đòn tấn công và {act|buộc} {foe|đối thủ} kết thúc lượt
- `ngan-chan-phong-ngu`: {act|Ngăn} {foe|1 quái thú địch} tham gia phòng ngự hoặc được che chắn
- `thanh-guom-anh-sang`: {act|Ngăn} mọi quái thú đối phương tấn công và {act|làm hiện hình} quái thú ẩn mình
- `thu-hoi-quai-thu`: {act|Thu} quái và phép về bộ rồi {act|rút} lại đúng số lá, {act|triệu hồi} lại quái ra sân
- `ke-dao-mo`: {act|Đào lại} 1 quái thú hoặc phép của {foe|đối thủ} đã rời sân
- `co-may-thoi-gian`: {act|Đưa} quái thú đồng minh bị nhắm về trạng thái trước đó
- `giap-co-khi`: {act|Tăng} {sheet-atk|2 công} và {sheet-mdef|2 thủ phép} cho quái thú đồng minh bị skill nhắm và {act|phản đòn}
- `qua-trung-thien-su`: {act|Ngăn chặn} đòn của quái thú địch và {act|cho} quái thú bị nhắm {act|trả đòn}
- `trai-tim-thien-su`: {act|Giải trừ} mọi bất lợi và {act|hồi đầy} {sheet-hp|máu} cho {ally|1 quái thú đồng minh}
- `guong-ky-uc`: {act|Tạo bản sao} {ally|1 đồng minh đã hy sinh}
- `giai-thoat-linh-hon`: {act|Xoá} mọi quái thú trong mộ của cả 2 bên và {act|huỷ} bản sao cùng tên
- `kinh-van-hoa`: {act|Tạo bản sao} {ally|1 quái thú đồng minh} với {sheet-hp|1 máu}, hoặc {act|rút} 1 lá Harpie Lady
- `giap-va-vuot`: {act|Huỷ} đòn đánh thường nhắm vào 1 quái thú, {act|tăng} {sheet-def|1 thủ} và {act|cho} nó {act|trả đòn} phép ngay
- `me-hoac`: {act|Kích động} {foe|1 quái thú địch} {act|tấn công} 1 {ally|quái thú đồng minh}

## Lô 6: 10 lá phép (Claude đề xuất, chủ game sửa Mũ ảo thuật, Đòn cuối cùng, Con mắt, Mũi tên phá phép)
Chủ game 06/12: BỎ hết 9 lá môi trường (Biển sâu, Thảo nguyên, Đất đá, Núi, Rừng rậm, Bóng tối, Cứ địa máy móc, Thánh địa thiên sứ, Núi dung nham): không viết mức 1 cho lá môi trường.
- `sam-set-tan-the`: {act|Gây} sát thương chuẩn lên {foe|mọi quái thú địch}
- `virus-an-mon`: {act|Ăn mòn} dần quái thú cấp cao trong bộ bài {foe|đối thủ}
- `mu-ma-phap`: {act|Úp mũ} lên quái thú bị nhắm và tối đa 3 quái khác để {act|giấu} chúng đi
- `don-cuoi-cung`: {act|Trả đòn} {foe|quái thú địch} vừa hạ quái của bạn
- `con-mat-thau-su-that`: {act|Lật ngửa} mọi lá của {foe|đối thủ}
- `roi-dien`: {act|Huỷ} đòn skill nhắm đồng minh, {act|tăng} {sheet-atk|1 công} cho nó và {act|trả đòn} ngay
- `bao-ho`: {act|Ban khiên phép} cho {ally|1 đồng minh}
- `dau-an-phuong-hoang`: {act|Rút} {ally|1 quái thú mạnh nhất bộ bài} dưới dạng Tan rã
- `mui-ten-pha-phep`: {act|Chuyển} phép đang nhắm vào bạn sang {foe|đối thủ}
- `bi-kip-ma-thuat`: {act|Tăng} 3 sát thương phép cho kỹ năng gây sát thương kế tiếp của {ally|1 quái đồng minh}
Chưa tô màu: "sát thương chuẩn", "sát thương phép" (chưa có quy tắc). Đã bỏ phần "rút 1 lá" phụ ở Con mắt và Suối nguồn; "rút" là hành động chính (Dấu ấn phượng hoàng, Kính vạn hoa, Thu hồi) thì giữ.

# LÁ QUÁI (chủ game dạy 06/12; Claude đề xuất lần đầu quá dài, chủ game viết lại cả 5)

## Quái lô 1 (5 quái đầu catalog): chữ chủ game viết, màu Claude tự gắn theo bảng (CHỜ xác nhận)
- `phu-thuy-thoi-gian`: Làm suy yếu/ Tiêu diệt kẻ địch hoặc cường hoá/ Tiến hoá đồng minh
  → {act|Làm suy yếu}/ {act|Tiêu diệt} {foe|kẻ địch} hoặc {act|cường hoá}/ {act|Tiến hoá} {ally|đồng minh}
- `rong-phun-hoa-cau` (2 dòng, 2 skill):
  → Gây sát thương và giảm {sheet-mdef|thủ phép} {foe|kẻ địch}
  → {act|Làm lộ diện} quái trên tay {foe|địch}
- `chien-si-gam-nham`: Tự cường hoá khi phòng ngự → Tự {act|cường hoá} khi phòng ngự
- `kiem-si-lua-thieng`: Đổi máu và gây lượng sát thương khổng lồ → {act|Đổi máu} và {act|gây} lượng sát thương khổng lồ
- `dau-si-bo-tot`: Hạ gục đối thủ để cường hoá → {act|Hạ gục} {foe|đối thủ} để {act|cường hoá}
Rút ra (Claude tự thấy, CHỜ xác nhận): không ghi tên skill; không số, không chi tiết; buff chỉ số gọi chung là "cường hoá" (không kể công/thủ/máu); gom nhiều ý nhỏ của 1 skill thành 1 cụm ("đổi máu và gây lượng sát thương khổng lồ"); mỗi skill khác loại một dòng riêng (Rồng canh pháo đài 2 dòng), skill cùng nhóm gộp 1 dòng ngăn bằng "/" (Phù thuỷ thời gian); chủ động đặt trước điều kiện ("khi phòng ngự") ở cuối.

## Quái lô 2 (quái 6–10): Claude đề xuất, chủ game "Ổn" = duyệt nguyên bản
- `trieu-hoi-ac-ma`: {act|Hiến} linh hồn để {act|triệu hồi} / {act|Gây} sát thương phép lên {foe|1 kẻ địch}, {foe|kẻ ẩm ướt} bị nặng hơn
- `ky-si-bong-toi`: Khi giáp lá cà, tự {act|cường hoá} / {act|Hiến tế} để {act|tiến hoá} thành Chiến binh huyền thoại
- `yeu-tinh-chuc-phuc`: {act|Tăng phòng ngự} cho quái khác của bạn / {act|Ban phước} cho {ally|quái thú đồng minh} tấn công hoặc chặn đòn
- `mo-voi-ma-mut`: Tự {act|nguyền} mình và {act|ám lời nguyền} lên {foe|kẻ địch từng giáp lá cà}
- `ong-khong-lo`: {act|Gây tê liệt} {foe|1 quái thú}
(Mỗi " / " là một dòng riêng trong game. Lô 1 và 2 quái chung quy tắc: không tên skill, không số, 1 dòng mỗi skill khác loại.)

## Quái lô 3 (quái 11–15): Claude đề xuất, chủ game bỏ dòng 2 của Lính chiến đá, còn lại duyệt
- `linh-chien-da-khong-lo`: {foe|Quái địch} chỉ được {act|tấn công} nó
- `khung-long-vay-kiem`: {act|Giảm} {sheet-def|thủ} của {foe|quái địch} khi giáp lá cà
- `rong-boc-trung`: {act|Chuyển} thế công để {act|tăng công} / {act|Chuyển} thế thủ để {act|tăng phòng ngự} và {act|hồi máu}
- `ga-he-dang-so`: {act|Tích} năng lượng bóng tối để {act|gây} sát thương lớn lên {foe|1 kẻ địch}
- `tho-den-tinh-nghich`: {act|Né} đòn đánh vật lý
Chủ game 06/12: nội tại phụ (giảm sát thương nhận vào) bỏ, mỗi quái chỉ giữ ý chính (Lính chiến đá còn 1 dòng).

## Quái lô 4 (quái 16–20): Claude đề xuất, chủ game sửa 4 quái
- `sangan`: {act|Bỏ} 1 lá để {act|rút} 2 lá 1 sao / {act|Hiến tế} mình để {act|triệu hồi} thêm 1 quái 1 sao (bỏ chữ "miễn phí")
- `cuc-bong-ma-quai` (Kuriboh): Tự {act|phát nổ} khi giáp lá cà / {act|Tự nhân đôi} sau khi bị tiêu diệt (bỏ phần "gây sát thương chuẩn lên quái đối đầu")
- `quai-thu-thien-su`: {act|Làm tăng} mana mộ nhanh hơn (gộp 2 skill thành 1 dòng nêu tác dụng chung)
- `tinh-linh-dan-hac`: {act|Tạo thêm mana} cho bạn
- `thien-su-vo-hinh`: {act|Rút} 1 lá khi {act|gây} sát thương lên người chơi (bỏ chữ "đối thủ", ngầm hiểu)
Rút ra (Claude tự thấy, CHỜ xác nhận): bỏ chữ "miễn phí", bỏ chi tiết sát thương đi kèm khi có hành động chính khác; nhiều skill cùng một tác dụng chung thì gộp thành 1 dòng nêu tác dụng; bỏ "đối thủ" khi ngầm hiểu (nhưng "kẻ địch/quái địch" nêu để phân biệt phe thì giữ).

## Quái lô 5 (quái 21–25): Claude đề xuất, chủ game sửa 3 quái
- `robot-mini`: {act|Lấy} 1 quái trong bộ bài của bạn lên tay / {act|Lắp ghép} với Long thần hoàn để {act|cường hoá} cho nó
- `te-giac-be-con`: {act|Tiến hoá} sau khi ra đòn đủ
- `phu-thuy-ti-hon`: {act|Gây} sát thương phép lên {foe|kẻ địch} hoặc người chơi
- `sau-non`: {act|Hoá kén} và {act|tiến hoá} thành Ngài (bỏ "theo số lần đếm")
- `trai-tim-hai-long`: {act|Gây} sát thương đơn/ diện rộng (chủ game gõ "điện rộng", Claude sửa lỗi gõ) / {act|Chặn} ô của {foe|đối phương} khi hạ gục
Rút ra (Claude tự thấy, CHỜ xác nhận): buff chỉ số của skill gọi chung "cường hoá" cả khi nó là hiệu quả của hành động khác (lắp ghép); bỏ cơ chế đếm/mốc; gộp nhiều mức sát thương của 1 skill thành "đơn/ diện rộng".

## Quái lô 6 (quái 26–30): Claude đề xuất, chủ game sửa 2 quái
- `sua-hut-ma-phap`: {act|Tiêu diệt} {foe|quái thú} tấn công phép vào nó
- `con-thinh-no-cua-hai-vuong`: {act|Tích} thịnh nộ mỗi khi bị nhắm để {act|gây} sát thương lên {foe|1 kẻ địch} (bỏ dòng "nhận lá chắn", là nội tại phụ)
- `chien-binh-lan-khuat`: {act|Ẩn mình} để {act|ám sát} {foe|kẻ địch} (bỏ "mà không bị phản đòn")
- `ke-san-moi-tu-than`: {act|Truy sát} 1 mục tiêu liên tục cho đến khi gục
- `sat-nhan-bat-giu`: {act|Khoá cứng} {foe|1 quái thú địch}
Rút ra (Claude tự thấy, CHỜ xác nhận): lại bỏ nội tại phụ (khiên, lá chắn) khi quái có skill chủ động rõ; bỏ chữ giải thích kèm hành động ("mà không bị phản đòn").

## Quái lô 7 (quái 31–35): Claude đề xuất, chủ game sửa 2 quái
- `kraken`: {act|Tiêu diệt} {foe|quái thú} tấn công vật lý vào nó
- `nang-va-gio`: {act|Chặn} đòn khi bị nhắm và {act|thổi bay} mana của {foe|đối thủ} / {act|Gây} sát thương chuẩn lên quái thú và người chơi 2 bên
- `rua-may-ban-da`: {act|Dùng} quái trên sân của mình làm đạn để {act|gây} sát thương chuẩn
- `long-than-hoan`: {act|Biến hình} để {act|cường hoá} và {act|ứng biến} (chỉ 1 dòng, bỏ Linh hoạt)
- `kazura`: {act|Hồi máu} cho Người tiền sử đất bằng sát thương gây ra (bỏ dòng Ngủ đông)
Chủ game 06/12: sau MỖI lần sửa, Claude tự báo mình học được gì, KHÔNG tự sang 5 lá mới. Chỉ đề xuất lô kế khi chủ game bảo.

## Quái lô 8 (quái 36–40): Claude đề xuất, chủ game sửa 3 quái
- `kizuran`: {act|Biến} sát thương nhận thành điểm để {act|tạo giáp ảo} cho Người tiền sử dung nham
- `ke-giam-ho-linh-hon`: {act|Tăng} {sheet-hp|máu tối đa} theo máu người chơi đã mất / {act|Hiến tế} máu người chơi để {act|cường hoá} khi tấn công
- `mat-xanh-huy-diet` (chủ game sửa): Đòn đánh thành {spell|tia sáng} {act|gây} sát thương chuẩn (Claude tự tô hồng "tia sáng" theo luật đối tượng trong skill, CHỜ xác nhận)
- `mat-do-tan-pha` (chủ game sửa): {act|Khạc} {spell|cầu lửa} {act|gây} {mix|sát thương hỗn hợp} và lan sang {foe|kẻ địch} (cầu lửa tô hồng = `spell`)
- `hoa-an-thit-nguoi` (chủ game sửa): {act|Chịu} đòn vật lý để {act|cướp} {sheet-hp|máu tối đa} (bỏ số 2)

## Quái lô 9 (quái 41–45): Claude đề xuất, chủ game sửa 2 quái
- `thuong-quan-long`: {act|Bắn} 3 nòng, mỗi nòng {act|gây} sát thương khác loại lên {foe|kẻ địch} ngẫu nhiên
- `may-nem-bom-hinh-nhen`: {act|Ném} {spell|bom} {act|gây} sát thương chuẩn vào mục tiêu chính và lan sang {foe|kẻ địch khác}
- `khong-lo-mot-mat`: {act|Tăng công} sau mỗi đòn đánh (bỏ chữ "thường")
- `may-quay-thuong`: {act|Quay thưởng} mỗi lượt để nhận hiệu ứng / {act|Gây} sát thương phép theo số lần quay trượt
- `rong-con`: {act|Gây} sát thương chuẩn và phép lên mục tiêu (thay "1 kẻ địch hoặc người chơi")

## Quái lô 10 (quái 46–50): Claude đề xuất, chủ game sửa 3 quái (Điểu long nhỏ, Tiểu quỷ tinh nghịch, Giáp thú địa lôi)
- `dieu-long-nho`: {act|Để lại dấu ấn} {act|cường hoá} {ally|chim/ rồng} triệu hồi sau đó
- `tieu-quy-tinh-nghich`: Mỗi hành động của {foe|đối thủ} có nguy cơ bị {act|tấn công siêu tốc} vào {foe|quái thú} ít máu nhất
- `giap-thu-dia-loi`: {act|Bọc} lớp giáp {act|cường hoá} {sheet-guard|phòng ngự} và {act|đẩy nhanh} mana mộ / {act|Tích điện} để {act|tăng công} và {act|gây} sát thương phép lên mục tiêu
- `lang-nha-bac`: Khi tấn công, {act|tăng công} cho nó và {ally|đồng minh} / {act|Gọi} Sói con ra sân
- `rong-doi-quy`: {act|Phóng} {spell|Hắc hoả} {act|gây} sát thương phép lên {foe|1 kẻ địch}, mỗi lượt tiếp tục {act|gây} sát thương

## Quái lô 11 (quái 51–55): Claude đề xuất, chủ game sửa 1 quái, bỏ qua 1 quái
- `nha-ao-thuat-bong-toi`: TẠM BỎ QUA (chủ game 06/12), chưa viết
- `tieu-quy-co-sung`: {act|Cường hoá} khi ra đòn, ra đòn lần nữa thì {act|giữ} vĩnh viễn và {act|hồi mana}
- `qua-trung-sinh-menh`: {act|Bỏ} lá bài của mình và của {foe|đối phương}, rồi {act|rút} lại
- `tu-than-cua-nhung-la-bai`: {act|Tấn công} người chơi để {act|bắt huỷ} lá trên tay {foe|đối thủ}
- `dong-ho-kho-doan`: {act|Đổi} trạng thái hung bạo hoặc mỏng manh

## Quái lô 12 (quái 56–60): Claude đề xuất, chủ game sửa Chiến binh kỳ nhông
- `doi-mat-tran-giu`: {act|Giải giới} {foe|1 quái thú địch}
- `chien-binh-ky-nhong`: {act|Tăng khả năng né} đòn tấn công mạnh khi bị nhắm (chủ game: dùng "đòn tấn công", KHÔNG "đòn đánh": "đánh" dễ hiểu nhầm là đánh thường)
- `chien-binh-rong`: {act|Chia} sát thương nhận vào ra nhiều lượt
- `may-chem`: không có skill trong chữ lá, dòng mức 1 để trống
- `ma-dao-si`: {act|Bắn} 3 phát {spell|ma đạn} {act|gây} sát thương tăng dần
Từ vựng chủ game 06/12: "tấn công" = đánh thường + skill; "đòn đánh"/"ra đòn" dễ nhầm đánh thường (Song sát và vài lá viết "ra đòn", đúng là "tấn công"). Chỗ cũ còn "ra đòn/đòn đánh" cần rà lại (CHỜ chủ game xác nhận): Song sát, Tấn công thần tốc, Khổng lồ 1 mắt, Mắt xanh huỷ diệt. Chữ lá gốc đã ghi "ra đòn" thật (Bạch hổ, Tiểu quỷ có sừng, Tê giác bé con) thì có thể giữ.

Chủ game 06/12: chỉ sửa "ra đòn" thành "tấn công" ở Song sát và Tấn công thần tốc; Khổng lồ 1 mắt, Mắt xanh huỷ diệt giữ "đòn đánh", Bạch hổ/Tiểu quỷ có sừng/Tê giác bé con giữ "ra đòn".

## Quái lô 13 (quái 61–65): Claude đề xuất, chủ game duyệt cả 5 (Hộ vệ bỏ dòng đầu rồi đổi ý giữ lại)
- `loi-nguyen-cua-rong`: {act|Gây} sát thương chuẩn lên mọi {foe|quái địch}
- `thien-than-be-nho`: {act|Tạo lá chắn} cho {ally|đồng minh} bị nhắm / {act|Tạo lá chắn} cho đồng minh {act|chặn đòn} cho cô
- `hiep-si-cua-vua`: {act|Tăng} {sheet-guard|phòng ngự} trước khi nhận sát thương / {act|Tăng công} khi tấn công
- `hiep-si-ho-ve` (chủ game bỏ dòng Lời thề rồi đổi ý, GIỮ lại 3 dòng): {act|Xuất trận} như quái ít sao hơn, đủ sao thì {act|cường hoá} / {act|Tăng} {sheet-guard|phòng ngự} trước khi nhận sát thương / {act|Hoán đổi} vị trí hiệp sĩ với quái thú bị nhắm
- `hiep-si-cua-hau`: {act|Tăng} {sheet-guard|phòng ngự} trước khi nhận sát thương / {act|Tăng công} khi tấn công
