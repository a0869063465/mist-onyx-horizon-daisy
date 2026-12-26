/**
 * Mô tả tinh gọn MỨC 1 (chủ game 06/12): MỖI LÁ 1 DÒNG PER SKILL, cho người chơi biết chọn lá đó thì có chuyện gì, đủ hiểu mà không
 * mô tả đủ. Chữ do chủ game dạy/duyệt qua skill `mo-ta-tinh-gon` (nguồn: `.claude/skills/mo-ta-tinh-gon/an-le.md`). Tra theo mã lá.
 * Lá chưa có ở đây (Nhà ảo thuật, lá môi trường, Harpie Lady…) thì KHÔNG hiện mức 1 (bảng chọn dùng mức 2, bảng lá để trống).
 * Nhãn màu `{màu|chữ}` đọc trong `noticeParts` (painted.tsx).
 */
export const PICK_BRIEFS_ON = true;

export const PICK_BRIEFS: Record<string, string[]> = {
  "long-than-transform": ["{act|Chọn} 1/6 dạng của Long thần để ứng biến"],
  "long-than-phuong-hoang": ["Long thần {act|tăng} {sheet-atk|1 công} và {act|lan} đòn đánh kế ra {foe|toàn sân địch} với sát thương chuẩn bằng 35% công"],
  "long-than-nguyet-quang": ["{act|Ban} {ward|khiên phép} cho Long thần và {act|hồi} {sheet-hp|1 máu} cho toàn thể đồng minh"],
  "long-than-kiem-vuong": ["Long thần {atk|ra đòn} {act|bỏ qua} {sheet-guard|phòng ngự}, hạ mục tiêu thì {ally|sát thương dư} {act|đánh thẳng vào người chơi}"], // Claude đề xuất 13/12, CHỜ duyệt
  "long-than-bach-ho": ["Long thần {atk|ra đòn} {act|gây} {mute|đóng băng} và {mute|vô hiệu} skill bị động của mục tiêu"], // Claude đề xuất 13/12, CHỜ duyệt
  "long-than-cuong-quyen": ["{act|Hồi} {sheet-hp|2 máu} cho Long thần, {act|tăng} {sheet-guard|1 phòng ngự} nếu đang bị thương và {act|chặn} được 2 lần"],
  "long-than-huy-su": ["Long thần ra {mag|đòn đánh phép} và {act|tăng} {sheet-def|4 thủ}"],
  "huy-diet": ["{act|Tiêu diệt} {foe|1 quái thú địch}", "Và {act|hoàn lại} cho chủ nhân của nó {mana|1 mana}"],
  "song-sat": ["{ally|2 quái thú đồng minh} cùng {act|tấn công} {foe|1 quái thú địch}"],
  "thoi-bay": ["{act|Huỷ} 2 lá phép ngẫu nhiên trên tay {foe|đối thủ}"],
  "soi-xich-dia-nguc": ["{mute|Khống chế} và {blood|xoá} {sheet-guard|phòng ngự} của {foe|1 quái thú địch}"],
  "phan-nguyen": ["{act|Chuyển} {mute|trạng thái xấu} đang chịu sang {foe|1 quái thú địch}"],
  "tan-cong-than-toc": ["{ally|1 quái thú đồng minh} {act|tấn công} {foe|1 quái thú địch}"],
  "hoi-sinh-quai-thu": ["{act|Hồi sinh} {ally|1 quái thú đã chết của cả 2 phe} và {act|lao ra chặn} {atk|đòn}"],
  "mua-ma-thuat": ["{act|Giải trừ} mọi trạng thái bất lợi và {act|hồi} {sheet-hp|3 máu} cho tất cả đồng minh", "{act|Gây} {mute|ẩm} cho tất cả {foe|kẻ địch}"],
  "hac-thuat-cong-kich": ["{act|Khắc} {spell|ấn chú} lên {foe|1 quái thú địch}", "Và {ally|1 phù thuỷ áo đen đồng minh} {atk|ra đòn} lên quái thú đó"], // chủ game đã duyệt 17/12
  "linh-the": ["{act|Dùng} linh hồn {ally|1 quái thú đồng minh}, {act|gây} 5 sát thương chuẩn lên {foe|1 quái thú địch}"], // chủ game đã duyệt 08/12
  "muon-xac-hoan-hon": ["Khi 1 {ally|quái thú đồng minh} hy sinh, {act|đưa} 1 {mon|quái thú} khác từ mộ trở về với máu cơ bản của đồng minh đó, không có phòng ngự"], // Claude đề xuất 14/12, chờ duyệt
  "giao-keo-voi-ac-quy": ["{blood|Hy sinh} 1 {ally|quái thú đồng minh} để {act|rút} 2 lá bài"], // Claude đề xuất 08/12, chủ game đã duyệt 08/12.
  "bao-mon-sinh-menh": ["{blood|Bỏ} 1 lá bài trên tay để đưa lá này lên {place|sân như tường thành}", "Mỗi lượt của {foe|đối thủ} lá đếm thêm 1, khi số đếm bằng hoặc lớn hơn số lá trên tay {foe|đối thủ}, {foe|đối thủ} {blood|bỏ} toàn bộ bài trên tay"], // Claude đề xuất 14/12, CHỜ duyệt.
  "bay-thu": ["{act|Tiêu diệt} quái thú địch máu dưới 4 khi nó {act|được triệu hồi} hoặc {act|tấn công}"],
  "hop-ma-thuat": ["{act|Hoán đổi} vị trí quái thú đồng minh bị nhắm với {foe|1 quái thú địch} đến hết lượt"],
  "suoi-nguon-sinh-menh": ["{act|Hồi} {sheet-hp|1 máu} và {act|tăng} {sheet-hp|2 máu tối đa} cho {ally|1 đồng minh}"],
  "guong-phong-ho": ["{act|Chặn} đòn giáp lá cà và {act|cướp} 1/2 chỉ số của {foe|quái thú đang tấn công}"],
  "ma-thuat-da-chieu": ["{act|Rút} 1 lá phù thủy yếu nhất trong bộ bài lên tay"], // Claude đề xuất 14/12, chờ duyệt
  "ma-thuat-da-chieu-2": ["{act|Hiến tế} 1 quái thú để {act|huỷ} đòn và {act|tiêu diệt} {foe|quái thú tấn công}", "{act|Rút} phù thủy mạnh nhất trong bộ bài lên tay, giảm 1 sao"], // Claude đề xuất 14/12, chờ duyệt
  "nha-ao-thuat-bong-toi": ["Khi triệu hồi chọn 2 lá phép hắc thuật lên tay, và mỗi lần bạn dùng phép thì khắc ấn chú lên kẻ địch mạnh nhất", "Quả cầu bóng tối gây 5 sát thương phép, người chơi chịu tương tự khi nó đánh quái", "Nghi thức hiến tế 2 quái nhỏ để đổi lấy Vùng hỗn mang"], // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
  "thay-doi-trai-tim": ["{act|Chọn} 1 quái thú đồng minh và 1 kẻ địch từ 2 sao trở xuống", "Cấp lại đầy đủ hành động cho cả hai đến hết lượt"], // Claude viết 19/12, tự duyệt
  "danh-cap-linh-hon": ["{act|Đánh cắp} linh hồn 1 {foe|kẻ địch}, {foe|quái gốc} bị giải giới và trói chân đến khi linh hồn chết"], // Claude viết 19/12, tự duyệt
  "may-chem": ["Không có skill, chỉ {act|tấn công} bằng {atk|đòn đánh thường}"], // Claude viết 22/12, tự duyệt
  "tay-nao": ["{act|Chiếm} 1 quái thú địch dưới 4 sao về sân bạn trong 1 lượt"], // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
  "my-dieu-nhan": ["Tạo lá phép riêng của Harpie Lady lên tay khi triệu hồi và mỗi 3 lượt", "Các lá phép này chỉ dùng được khi còn Harpie Lady trên sân"], // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
  "the-than-cua-shien": ["Trên sân: nhận mọi đòn nhắm vào đồng minh khác", "Trên tay: tốn 1 mana đổi chỗ với đồng minh bị nhắm, lần triệu hồi sau miễn mana"], // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
  "phu-thuy-rung-den": ["Tốn 1 mana nguyền 1 kẻ địch trong 6 lượt: giảm công, sát thương kỹ năng, thủ và thủ phép"], // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
  "te-giap-phi-thu": ["Bị đòn sát thương nhắm vào thì tốn 1 mana tăng 2 phòng ngự và 2 máu, còn sống thì nhận lại mana", "Bay đến đỡ đòn cho mọi đồng minh"], // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
  "man-che-phu-thuy": ["Khi bạn bị tấn công, triệu hồi Phù Thuỷ Áo Đen ra sân và dùng quả cầu hắc thuật đánh kẻ tấn công", "Phù Thuỷ Áo Đen dưới mộ thì lấy nó lại lên tay"], // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
  "pha-giai-phep-thuat": ["{act|Giải trừ} khống chế và bất lợi trên 1 {ally|đồng minh}, hoặc {act|phá} 1 tường thành, hoặc tạm dừng 1 môi trường của {foe|đối thủ} trong {turn|7 lượt}"], // Claude viết 19/12, tự duyệt, chờ chủ game xem
  "huy-diet-tay-bai": ["Hai bên {blood|xé} hết lá trên tay, {act|xáo} bộ bài và {act|rút} lại đúng số lá đó"], // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
  "giai-tru-hop-nhat": ["{act|Tiêu diệt} 1 quái thú dung hợp, trả lại các quái nguyên liệu của nó lên sân với 1 máu, hoặc loại bỏ buff có lợi bên ngoài trên 1 quái thú rồi {act|rút} 1 lá bài"], // Claude viết 21/12, tự duyệt
  "lien-ket-suc-manh": ["Chọn 1 đồng minh có nhóm liên kết trên sân hoặc trên tay", "Lấy 1 lá khác trong nhóm đó từ bộ bài lên tay"], // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
  "kiem-phong-an-the-bai": ["{blood|Xé} 1 lá bài {act|ngẫu nhiên} trên tay {foe|đối thủ}"], // Claude viết 14/12, chủ game ĐÃ DUYỆT 14/12
  "hac-thuat-ma-tran": ["{act|Lấy} 1 phép trong bộ bài lên tay", "{blood|Xoá} lá mạnh nhất trên tay {foe|đối thủ}"], // chờ duyệt
  "la-chan-phan-don": ["{act|Phản} skill đang nhắm mình sang {foe|phía đối thủ}"],
  "vong-nguyen-rua-ac-ma": ["{act|Chặn} đòn tấn công của quái thú và {act|nguyền} nó {act|giảm một nửa sát thương}"],
  "sung-loi-pha": ["{act|Gắn sừng} cho 1 quái thú, {act|tăng} {sheet-atk|3 công} cho đòn đánh đầu tiên và {act|biến} đòn đánh thường thành skill phép"],
  "hap-thu-ma-phap": ["{act|Hấp thụ} {ally|lá phép đang thi triển}"],
  "phuc-kich": ["{act|Chặn} {atk|đòn} và {act|tăng} {sheet-atk|2 công} cho 1 quái thú để {act|đánh} quái đang tấn công"],
  "hoan-doi": ["{act|Hoán đổi} quái thú đồng minh bị nhắm với 1 quái thú khác"],
  "vong-xoay-bao-ho": ["{mute|Ngăn chặn} đòn tấn công và {act|buộc} {foe|đối thủ} kết thúc lượt"],
  "ngan-chan-phong-ngu": ["{mute|Ngăn} {foe|1 quái thú địch} tham gia phòng ngự hoặc được che chắn"],
  "thanh-guom-anh-sang": ["{mute|Ngăn} mọi quái thú đối phương tấn công và {act|làm hiện hình} quái thú ẩn mình"],
  "thu-hoi-quai-thu": ["{act|Thu} quái và phép về bộ rồi {act|rút} lại đúng số lá, {act|triệu hồi} lại quái ra sân"],
  "ke-dao-mo": ["{act|Đào lại} 1 quái thú hoặc phép của {foe|đối thủ} đã rời sân"],
  "co-may-thoi-gian": ["{act|Đưa} quái thú đồng minh bị nhắm về trạng thái trước đó"],
  "giap-co-khi": ["{act|Tăng} {sheet-atk|2 công} và {sheet-mdef|2 thủ phép} cho quái thú đồng minh bị skill nhắm và {atk|phản đòn}"],
  "qua-trung-thien-su": ["{mute|Ngăn chặn} đòn của quái thú địch và {act|cho} quái thú bị nhắm {atk|trả đòn}"],
  "trai-tim-thien-su": ["{act|Giải trừ} mọi bất lợi và {act|hồi đầy} {sheet-hp|máu} cho {ally|1 quái thú đồng minh}"],
  // Claude đề xuất 12/12, chủ game đã duyệt 12/12.
  "song-ma-phap-lan-toa": ["{act|Khắc} thêm {spell|2 ấn chú hắc thuật}, rồi Phù Thuỷ Áo Đen {act|gây} {mag|sát thương phép bóng tối} lên {foe|toàn bộ quái thú địch}"],
  // Claude đề xuất 08/12, CHỜ chủ game duyệt.
  "linh-hon-bat-diet": ["{act|Giải trừ} mọi bất lợi và {act|hồi đầy} {sheet-hp|máu} cho {ally|1 quái thú đồng minh}"],
  "guong-ky-uc": ["{act|Tạo bản sao} {ally|1 đồng minh đã hy sinh}"],
  // Tường thành 08/12: dòng thứ 2 chủ game đã duyệt.
  "guong-cua-cac-linh-hon": ["{place|Án ngữ trên sân như tường thành}", "Mỗi khi 1 {mon|quái thú} xuống {place|mộ}, gây 1 sát thương vào {foe|người chơi} phía còn lại"], // Claude viết 19/12, chờ duyệt.
  "giai-thoat-linh-hon": ["{blood|Xoá} mọi quái thú trong mộ của cả 2 bên và {act|huỷ} bản sao cùng tên", "Án ngữ như tường thành: quái hy sinh về sau kéo bản sao cùng tên xuống mộ"],
  "xieng-xich-pha-hoai": ["{blood|Xoá} mọi quái thú trong mộ của cả 2 bên và {act|huỷ} bản sao cùng tên", "Án ngữ như tường thành: quái hy sinh về sau kéo bản sao cùng tên xuống mộ"],
  "kinh-van-hoa": ["{act|Tạo bản sao} {ally|1 quái thú đồng minh} trên sân hoặc trên tay với {sheet-hp|1 máu}, hoặc {act|rút} 1 lá Harpie Lady"],
  "giap-va-vuot": ["{act|Huỷ} đòn đánh thường nhắm vào 1 quái thú, {act|tăng} {sheet-def|1 thủ} và {act|cho} nó {atk|trả đòn} phép ngay"],
  "me-hoac": ["{act|Kích động} {foe|1 quái thú địch} {act|tấn công} 1 {ally|quái thú đồng minh}"],
  "sam-set-tan-the": ["{act|Gây} sát thương chuẩn lên {foe|mọi quái thú địch}"],
  "virus-an-mon": ["{act|Ăn mòn} dần quái thú cấp cao trong bộ bài {foe|đối thủ}"],
  "mu-ma-phap": ["{act|Úp mũ} lên quái thú bị nhắm và tối đa 3 quái khác để {act|giấu} chúng đi"],
  "don-cuoi-cung": ["{atk|Trả đòn} {foe|quái thú địch} vừa hạ quái của bạn"],
  "ma-phap-nhan-doi": ["Thi triển thêm 1 lần skill hoặc phép kế tiếp của bạn", "Không thi triển thêm được thì rút 1 lá bài"], // Claude viết 14/12, chờ duyệt.
  "con-mat-thau-su-that": ["{act|Lật ngửa} mọi lá của {foe|đối thủ}"],
  "trao-doi": ["Hai bên {act|đổi} cho nhau 1 lá trên tay, rồi bạn {act|rút} 1 lá"], // Claude đề xuất 14/12, chờ duyệt
  "roi-dien": ["{act|Huỷ} đòn skill nhắm đồng minh, {act|tăng} {sheet-atk|1 công} cho nó và {atk|trả đòn} ngay"],
  "bao-ho": ["{act|Ban} {ward|khiên phép} cho {ally|1 đồng minh}"],
  "dau-an-phuong-hoang": ["{act|Rút} {ally|1 quái thú mạnh nhất bộ bài} dưới dạng Tan rã"],
  // Ống ma pháp: Claude đề xuất 08/12, chủ game đã duyệt 08/12.
  "den-tho-cua-quy": ["{blood|Tiêu hao} {sheet-hp|máu} bằng sát thương của đòn, {act|đổi hướng} đòn đó vào {foe|token có máu bằng máu hiện tại của đối thủ}"], // Claude đề xuất 14/12, chủ game ĐÃ DUYỆT 14/12
  "ong-ma-phap": ["{act|Đổi hướng} skill sát thương đơn mục tiêu đang nhắm về phía bạn sang {foe|1 mục tiêu ở phía đối phương}"], // Claude đề xuất 11/12, chờ duyệt
  // Mùi máu: Claude đề xuất 08/12, chủ game đã duyệt 08/12.
  "mui-mau-phep": ["{act|Tiêu diệt} {foe|1 quái thú địch} đang bị thương, hoặc {act|gây} sát thương chuẩn mỗi lượt lên nó"],
  "mui-ten-pha-phep": ["{act|Chuyển} phép đang nhắm vào bạn sang {foe|đối thủ}"],
  "bi-kip-ma-thuat": ["{act|Tăng} 3 sát thương phép cho kỹ năng gây sát thương kế tiếp của {ally|1 quái đồng minh}"],
  "phu-thuy-thoi-gian": ["{act|Làm suy yếu}/ {act|Tiêu diệt} {foe|kẻ địch} hoặc {act|cường hoá}/ {act|Tiến hoá} {ally|đồng minh}"],
  "rong-phun-hoa-cau": ["Gây sát thương và giảm {sheet-mdef|thủ phép} {foe|kẻ địch}", "{act|Làm lộ diện} quái trên tay {foe|địch}"],
  "chien-si-gam-nham": ["Tự {act|cường hoá} khi phòng ngự"],
  "kiem-si-lua-thieng": ["{act|Đổi} {sheet-hp|máu} và {act|gây} lượng sát thương khổng lồ"],
  "dau-si-bo-tot": ["{act|Hạ gục} {foe|đối thủ} để {act|cường hoá}"],
  "trieu-hoi-ac-ma": ["{act|Hiến tế} ít nhất {ally|1 quái thú} để ra sân", "{act|Tiêu hao} {sheet-blood|6 máu} để lấy {spell|1 phép} {mana|1 mana} từ bộ bài, {act|giảm} 1 sao triệu hồi", "{act|Gây} sát thương phép lên {foe|1 kẻ địch}; {act|lan} ra toàn thể quái địch {mute|ẩm ướt} gây thêm 2 sát thương chuẩn"],
  "ky-si-bong-toi": ["{act|Xuyên} {sheet-def|thủ} {foe|kẻ địch} và {act|hồi} {sheet-hp|máu}, chỉ {act|tấn công} bằng lá Vó ngựa huỷ diệt", "{act|Hiến tế} để {act|tiến hoá} thành Chiến binh huyền thoại"],
  "chien-binh-huyen-thoai": ["Khi giáp lá cà, tự {act|cường hoá}"],
  "yeu-tinh-chuc-phuc": ["{act|Tăng} {sheet-guard|phòng ngự} cho quái khác của bạn", "{act|Ban phước} cho {ally|quái thú đồng minh} tấn công hoặc chặn đòn"],
  "mo-voi-ma-mut": ["Tự {act|nguyền} mình và {act|ám lời nguyền} lên {foe|kẻ địch từng giáp lá cà}"],
  "ong-khong-lo": ["{act|Gây tê liệt} {foe|1 quái thú}"],
  "linh-chien-da-khong-lo": ["{foe|Quái địch} chỉ được {act|tấn công} nó"],
  "khung-long-vay-kiem": ["{act|Giảm} {sheet-def|thủ} của {foe|quái địch} khi giáp lá cà"],
  "rong-boc-trung": ["{act|Chuyển} thế công để {act|tăng} {sheet-atk|công}", "{act|Chuyển} thế thủ để {act|tăng} {sheet-guard|phòng ngự} và {act|hồi} {sheet-hp|máu}"],
  "ga-he-dang-so": ["{act|Tích} năng lượng bóng tối để {act|gây} sát thương lớn lên {foe|1 kẻ địch}"],
  "tho-den-tinh-nghich": ["{act|Né} {turn|60%} đòn đánh vật lý"],
  "sangan": ["{blood|Bỏ} 1 lá để {act|rút} 2 lá 1 sao", "{act|Hiến tế} mình để {act|triệu hồi} thêm 1 quái 1 sao"],
  "cuc-bong-ma-quai": ["Tự {act|phát nổ} khi giáp lá cà", "{act|Tự nhân đôi} sau khi bị tiêu diệt"],
  "quai-thu-thien-su": ["{act|Làm tăng} mana mộ nhanh hơn"],
  "tinh-linh-dan-hac": ["{act|Tạo thêm} {mana|mana} cho bạn"],
  "thien-su-vo-hinh": ["{act|Rút} 1 lá khi {act|gây} sát thương lên người chơi"],
  "robot-mini": ["{act|Lấy} 1 quái trong bộ bài của bạn lên tay", "Nếu chọn Long thần hoàn thì hồi 1 mana và thêm 1 mana mộ", "{act|Lắp ghép} với Long thần hoàn để {act|cường hoá} cho nó"],
  "te-giac-be-con": ["{act|Tiến hoá} sau khi ra đòn đủ"],
  // Slime hồi sinh 08/12: Claude viết, CHỜ chủ game duyệt.
  // Hiệp sĩ át chủ bài: Claude viết, CHỜ chủ game duyệt (17/12).
  "hiep-si-huyen-bi": ["Ra đòn: công thành sát thương chuẩn, thêm 3 sát thương vật lý và 3 sát thương phép", "Mỗi lượt tự {act|tạo} lá chắn trước đòn mạnh, hoặc khiên phép trước hiệu ứng bất lợi", "{act|Đổi chỗ} với 1 đồng minh trên sân khi quái thú của bạn bị tấn công"],
  "chimera": ["Khi tấn công, phòng ngự về 0: 1/2 thủ thành sát thương vật lý, 1/2 thủ phép thành sát thương phép, công hiện có thành sát thương chuẩn", "Bị đánh thì phần phòng ngự chặn được {act|chuyển} thành công cho đòn đánh kế", "{blood|Chết} chưa kịp đánh thì ra đòn cuối lên quái địch mạnh nhất", "Không trả đòn, chỉ ra đòn khi tự tấn công"],
  "berfomet": ["Bị đánh thì phần phòng ngự chặn được {act|chuyển} thành công cho đòn đánh kế", "{blood|Chết} chưa kịp đánh thì ra đòn cuối lên quái địch mạnh nhất", "Không trả đòn, chỉ ra đòn khi tự tấn công"],
  // Nữ Phù Thuỷ Bóng Đêm: chủ game ĐÃ DUYỆT 15/12.
  "nu-phu-thuy-bong-dem": ["Mỗi lượt của bạn, trả 1 mana để chọn 1 trong 3 lá phép hắc thuật lấy lên tay", "Cứ 3 lần đồng minh kích hoạt skill, khắc ấn chú hắc thuật lên kẻ địch mạnh nhất", "Quả cầu bóng đêm gây 3 sát thương phép lên 1 kẻ địch, người chơi chịu 50% sát thương quái thú gánh", "Khi có Phù Thuỷ Áo Đen trên sân, bắt chước hành động của ông ấy"],
  "ac-quy-gilfer": ["Khi bị tiêu diệt, chọn 1 kẻ địch và {act|ám} vĩnh viễn kẻ đó", "Cuối mỗi lượt, giảm thêm 1 sát thương do kẻ bị ám gây ra", "Nếu ở lượt của đối thủ mà kẻ bị ám không gây được bất kỳ sát thương nào, nó {blood|bị tiêu diệt}"],
  // Cự thần binh Obelisk: Claude viết, CHỜ chủ game duyệt (15/12).
  "cu-than-binh-obelisk": ["Cần hiến tế 4 quái thú để triệu hồi", "Sát thương trực tiếp từ phép, hiệu ứng trục xuất và vô hiệu của đối thủ không có tác dụng với ta", "Phép hồi sinh chỉ giữ ta sống lại trong 1 lượt", "Hiến tế quái thú để nạp Cú đấm hủy diệt hoặc Nguồn năng lượng cho đòn đánh tay kế"],
  // Claude viết, CHỜ chủ game duyệt (15/12).
  "duc-than-long-ra": ["Hiến tế 4 quái thú để triệu hồi, nhận 50% chỉ số của chúng", "Sát thương trực tiếp từ phép, hiệu ứng trục xuất và vô hiệu của đối thủ không có tác dụng với ta", "Phép hồi sinh chỉ giữ ta sống lại trong 1 lượt", "Tiêu hao 4 mana, tiêu diệt toàn bộ quái thú địch"],
  // Siêu ma đạo kiếm sĩ: Claude viết, CHỜ chủ game duyệt (16/12).
  "sieu-ma-dao-kiem-si": ["Mỗi lần ra đòn, hồi 4 máu và +6 công cho đòn đó, và với mọi mục tiêu ta có quyền cướp lượt để Trả đòn trước", "Mỗi 2 lượt, chọn 1 trong 3 lá phép của hắc pháp sư lên tay; mỗi khi bạn dùng phép, khắc ấn chú hắc thuật lên kẻ địch mạnh nhất"],
  "kiem-si-diet-rong": ["Mỗi lần ra đòn, hồi 3 máu và +4 công cho đòn đó", "Gặp rồng thì nhân đôi hiệu ứng Rút kiếm, rồng tấn công ta thì ta Trả đòn trước"],
  // Claude viết, CHỜ chủ game duyệt (14/12).
  "ve-binh-khien-lon": ["{act|Che chắn} cho đồng đội tối đa 2 lần mỗi lượt, mỗi lần mất 2 {sheet-guard|phòng ngự}"],
  "chien-binh-nam-cham-alpha": ["{act|Hút} hoặc {act|Đẩy} 1 chiến binh nam châm khác loại giữa bộ, mộ, tay và sân; rời sân thì {act|Hoán vị từ trường} 1 kẻ địch; Điện lưu tăng thủ và phản đòn"],
  "chien-binh-nam-cham-beta": ["{act|Hoán vị từ trường} 1 kẻ địch khi triệu hồi, {act|Kích điện} kích lại Khi triệu hồi của 1 nam châm đồng minh, rời sân thì {act|Hút} 1 nam châm khác loại từ bộ bài xuống sân; Điện lưu tăng công"],
  "chien-binh-nam-cham-gramma": ["{act|Đẩy} khi triệu hồi, {act|Hút} khi bấm skill, rời sân thì {act|Hoán vị từ trường} 1 kẻ địch; Điện lưu tăng phép"],
  // Dòng tóm tắt Valkyrion: Claude viết, chủ game ĐÃ DUYỆT (16/12, bỏ phần công về lại ở mức 1).
  "chien-binh-nam-cham-valkyrion": ["{act|Mỗi quái đổi vị trí}: ta +1 công, +0,5 phòng ngự, hồi 1 máu; chặn đòn thì phản phòng ngự thành sát thương phép", "{act|Hoán vị từ trường}: đổi hàng hoặc đẩy về tay tối đa 2 quái địch", "Dưới 4 máu thì tách thành 3 quái nam châm"],
  "slime-hoi-sinh": ["{act|Tự chặn thay} cho mọi mục tiêu, {act|hồi sinh} khi chết, trả mana duy trì mỗi đầu lượt"],
  "than-rong-bau-troi-osiris": ["Chỉ triệu hồi được bằng hiến tế đủ 4 quái", "Sát thương trực tiếp từ phép, hiệu ứng trục xuất và vô hiệu của đối thủ không có tác dụng với nó", "Phép hồi sinh chỉ giữ nó sống lại trong 1 lượt", "Quái đối thủ vừa triệu hồi bị phong ấn rồi nổ 5 sát thương chuẩn cuối lượt", "Gây sát thương chuẩn bằng công lên 1 quái địch hoặc người chơi đối thủ"], // Claude viết 15/12, chờ duyệt.
  "vua-huyen-thu-gazelle": ["Bị nhắm gây sát thương thì tốn 1 mana {act|dịch chuyển né} {atk|đòn}, rồi {atk|ra đòn} lên quái địch mạnh nhất"],
  "phu-thuy-ti-hon": ["{act|Gây} sát thương phép lên {foe|kẻ địch} hoặc người chơi"],
  "sau-non": ["{act|Hoá kén} và {act|tiến hoá} thành Ngài"],
  "trai-tim-hai-long": ["{act|Gây} sát thương đơn/ diện rộng", "{act|Chặn} ô của {foe|đối phương} khi hạ gục"],
  "sua-hut-ma-phap": ["{act|Tiêu diệt} {foe|quái thú} tấn công phép vào nó"],
  "con-thinh-no-cua-hai-vuong": ["{act|Tích} thịnh nộ mỗi khi bị nhắm để {act|gây} sát thương lên {foe|1 kẻ địch}"],
  "chien-binh-lan-khuat": ["{act|Ẩn mình} để {act|ám sát} {foe|kẻ địch}"],
  "ke-san-moi-tu-than": ["{act|Truy sát} 1 mục tiêu liên tục cho đến khi gục"],
  "sat-nhan-bat-giu": ["{mute|Khoá cứng} {foe|1 quái thú địch}"],
  "kraken": ["{act|Tiêu diệt} {foe|quái thú tấn công vật lý} vào nó"],
  "nang-va-gio": ["{act|Chặn} đòn khi bị nhắm và {act|thổi bay} mana của {foe|đối thủ}", "{act|Gây} sát thương chuẩn lên quái thú và người chơi 2 bên"],
  "vua-suong-mu": ["{act|Đổi} {ally|1 quái thú đồng minh} với 1 trong 2 lá cùng mức máu trong bộ bài, lá mới vào sân ở trạng thái úp"],
  "than-gio": ["{act|Thổi} {foe|1 quái thú hoặc 1 lá tường thành} về bộ bài đối thủ, đối thủ rút 1 lá"],
  "rua-may-ban-da": ["{act|Dùng} quái trên sân của mình làm đạn để {act|gây} sát thương chuẩn"],
  "long-than-hoan": ["{act|Biến hình} để {act|cường hoá} và {act|ứng biến}"],
  "kazura": ["{act|Hồi} {sheet-hp|máu} cho Người tiền sử đất bằng sát thương gây ra"],
  "kizuran": ["{act|Biến} sát thương nhận thành điểm để {act|tạo giáp ảo} cho Người tiền sử dung nham"],
  "ke-giam-ho-linh-hon": ["{act|Hồi} {sheet-hp|máu} cho đồng minh bằng sát thương vừa gây ra"],
  "mat-xanh-huy-diet": ["{act|Hiến tế} ít nhất {ally|1 quái thú} để ra sân, mỗi {ally|quái thú} thêm vào {act|giảm} 1 sao triệu hồi", "Đòn đánh thành {spell|tia sáng} {act|gây} sát thương chuẩn"],
  "mat-do-tan-pha": ["{act|Khạc} {spell|cầu lửa} {act|gây sát thương hỗn hợp} và lan sang {foe|kẻ địch}"],
  "hoa-an-thit-nguoi": ["{act|Cướp} 2 {sheet-hp|máu tối đa} của 1 kẻ địch"],
  "hoa-ac-ma": ["{act|Hấp thụ} 3 {sheet-hp|máu tối đa} của 1 kẻ địch, hồi 1 máu và tăng 2 máu tối đa cho mình"],
  "hoa-mang-xa-tu-than": ["{act|Hấp thụ} 4 {sheet-hp|máu tối đa} của 1 kẻ địch, hồi 2 máu và tăng 2 máu tối đa cho mình"],
  "thuong-quan-long": ["{act|Bắn} 3 nòng, mỗi nòng {act|gây} sát thương khác loại lên {foe|kẻ địch} ngẫu nhiên"],
  "may-nem-bom-hinh-nhen": ["{act|Ném} {spell|bom} {act|gây} sát thương chuẩn vào mục tiêu chính và lan sang {foe|kẻ địch khác}"],
  "khong-lo-mot-mat": ["{act|Tăng} {sheet-atk|công} sau mỗi đòn đánh"],
  "may-quay-thuong": ["{act|Quay thưởng} mỗi lượt để nhận hiệu ứng", "{act|Gây} sát thương phép theo số lần quay trượt"],
  "rong-con": ["{act|Gây} sát thương chuẩn và phép lên mục tiêu"],
  "dieu-long-nho": ["{act|Để lại dấu ấn} {act|cường hoá} {ally|chim/ rồng} triệu hồi sau đó"],
  "mam-non-thanh-tinh": ["{act|Triệu hồi} không tính vào lượt chung. Mỗi {ally|quái thú đồng minh} triệu hồi sau {atk|đánh} nó thì bạn hồi 1 {mana|mana} và {act|rút} 1 lá bài"],
  "tieu-quy-tinh-nghich": ["Mỗi hành động của {foe|đối thủ} có nguy cơ bị {act|tấn công siêu tốc} vào {foe|quái thú} ít máu nhất"],
  "giap-thu-dia-loi": ["{act|Bọc} giáp tăng phòng ngự, giáp tan thì {act|tăng} mana mộ và {act|tích điện}", "{act|Tích điện} mỗi lượt, {act|giật} quái đánh tay, đủ 5 thì {act|phóng điện}"],
  "lang-nha-bac": ["Khi tấn công, {act|tăng} {sheet-atk|công} cho nó và {ally|đồng minh}", "{act|Gọi} Sói con ra sân"],
  "rong-doi-quy": ["{act|Phóng} {spell|Hắc hoả} {act|gây} sát thương phép lên {foe|1 kẻ địch}, mỗi lượt tiếp tục {act|gây} sát thương"],
  "tieu-quy-co-sung": ["{act|Cường hoá} khi ra đòn, ra đòn lần nữa thì {act|giữ} vĩnh viễn và {act|hồi} {mana|mana}"],
  "qua-trung-sinh-menh": ["{blood|Bỏ} lá bài của mình và của {foe|đối phương}, rồi {act|rút} lại"],
  "tu-than-cua-nhung-la-bai": ["{act|Tấn công} người chơi để {act|bắt huỷ} lá trên tay {foe|đối thủ}"],
  "dong-ho-kho-doan": ["{act|Đổi} trạng thái hung bạo hoặc mỏng manh"],
  "doi-mat-tran-giu": ["{act|Giải giới} {foe|1 quái thú địch}"],
  "chien-binh-ky-nhong": ["{act|Tăng khả năng né} đòn tấn công mạnh khi bị nhắm"],
  "chien-binh-tho-den": ["{act|Né} {turn|65%} loại sát thương nhiều nhất của đòn nhắm vào nó", "Né trượt thì {act|nhảy về tay}"],
  "chien-binh-rong": ["{act|Chia} sát thương nhận vào ra nhiều lượt"],
  "ma-dao-si": ["{act|Bắn} 3 phát {spell|ma đạn} {act|gây} sát thương tăng dần"],
  "loi-nguyen-cua-rong": ["{act|Gây} sát thương chuẩn lên {foe|quái địch} cùng hàng", "{mute|Vô hiệu hoá} môi trường của {foe|đối thủ}"],
  "thien-than-be-nho": ["{act|Tạo lá chắn} cho {ally|đồng minh} bị nhắm", "{act|Tạo lá chắn} cho đồng minh {act|chặn} {atk|đòn} cho cô"],
  "hiep-si-cua-vua": ["{act|Tăng} {sheet-guard|phòng ngự} trước khi nhận sát thương", "Lần đầu dùng skill thì gọi Hiệp sĩ của hậu lên tay, đã có thì rút 1 lá", "{act|Tăng} {sheet-atk|công} khi tấn công"],
  "hiep-si-ho-ve": ["Có Hiệp sĩ của vua và Hiệp sĩ của hậu trên sân thì tự xuất trận", "Chưa đủ 4 sao thì xuất trận như quái 3 sao, đủ 4 sao thì mạnh hơn", "{act|Tăng} {sheet-guard|phòng ngự} trước khi nhận sát thương", "{act|Hoán đổi} vị trí hiệp sĩ với quái thú bị nhắm"],
  "hiep-si-cua-hau": ["{act|Tăng} {sheet-guard|phòng ngự} trước khi nhận sát thương", "Lần đầu dùng skill thì gọi Hiệp sĩ của vua lên tay, đã có thì rút 1 lá", "{act|Tăng} {sheet-atk|công} khi tấn công"],
};
