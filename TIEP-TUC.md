# Việc đang dở + quy tắc (đọc đầu mỗi phiên)

Bản gọn, nạp tự động. Nguyên văn từng việc và mọi câu "CHỦ GAME CHỐT, ĐỪNG HỎI LẠI" ở `docs/da-chot.md` (KHÔNG nạp tự động). **Đụng tới việc nào thì `grep -n "tên" docs/da-chot.md` và đọc TRƯỚC khi làm hay hỏi.** Nhật ký tính năng đã xong: `docs/nhat-ky.md`. Ý chưa làm: `docs/y-chua-lam.md`. Việc cũ hơn: `docs/viec-dang-do-luu.md`.

Cách ghi: mỗi việc 1 dòng ngắn (dưới 150 ký tự) ở "Đang dở"; chi tiết và điều chốt ghi vào `docs/da-chot.md`. Xong và đã duyệt/áp `main` thì chuyển sang `docs/nhat-ky.md`.

[C] = có điều đã chốt. [M] = chưa thử mắt hay điện thoại.

## Luật chung đã chốt, ĐỪNG HỎI LẠI
- Mọi tường thành của ĐỊCH đều bị Phá giải phép thuật phá, Pháo kích bắn, Nổi gió thổi (`WALLS` + `breakWall`); Vùng hỗn mang là môi trường.
- Môi trường và tường thành dùng chung ô thành (`WALL_SLOTS`), mọi môi trường đều chiếm ô.
- Quái token không có sao (`isToken`), so/cộng sao tính 0. Kén ngài, Hộ vệ đá, Sói con, bản sao Kuriboh giữ sao.
- Quái ngoài bộ: bậc 1 là 1 mana, bậc 2 là 2 mana.
- Thử bộ bài: chỉ đúng 4 bộ `scripts/decks/chu-game-*.json`, bộ khác khi được yêu cầu.

## Đang làm
- Lá Robot đỏ 28/12: chờ chủ game trả lời 5 câu + gửi hình; chưa làm luật.
- CẢI THIỆN QUY TRÌNH 28/12: chụp cảnh, sửa máy, báo sự cố XONG (chưa áp main); còn lỗi Kuriboh, khoá hiệu ứng/glow chờ ok.
- Thử mắt bằng máy 28/12: Robot mini về tay (đã sửa), cấm dung hợp, đáp chuỗi, Báo sự cố, Long thần 2 sao đạt; chờ chủ game xem.

## Đang dở: còn việc hoặc chờ chủ game
- Cửa rời sân chung [C][M]: `leaveDoor` (duel.ts), bài `roi-san-rules`; hàm mới đổi sân phải qua `traced` hoặc cửa này; còn hỏi hiệu ứng lúc lên sân.
- Báo sự cố [M]: xong, chờ áp main; nhận tệp `su-co-*.json` thì so bản êm với bản lỗi (`builds`).
- Cấm dung hợp quái đã hành động [C][M]: XONG 28/12 (bài 25/25), chưa áp main; hỏi lại Vó ngựa, Hắc thuật công kích.
- 2 máy Yami Yugi (đã áp main) [M]: máy chưa biết dùng Hồi sinh quái thú, Gươm ánh sáng, Bí kíp ma thuật.
- Hàng nhịp hiệu ứng (đã áp main) [M]: Song sát còn nổ chung 1 nhịp; cách dùng `docs/hieu-ung-hang-nhip.md`.
- Đập phá 25/12: chờ ok khoá 2 lượt + lá chắn cho dung hợp thiếu sao; Hoa ác ma, Hoa mãng xà tăng máu CHƯA làm.
- Video hướng dẫn: phần 1 xong, phần 2-4 khi được bảo.
- Hướng dẫn cơ bản hết kẹt [M]: chờ chữ bước 7-10, 20.
- Thư luật chơi cơ bản [C]: chờ duyệt chữ + hình. Đổi luật máu/mana/sao/Trả đòn/ẩn thì sửa thư.
- Cổng dung hợp bản mới, Mở cổng [C][M]: chờ thử mắt + hỏi lại vài điểm Claude tự chọn.
- Glow khớp luật [C][M]: màn đã khoá vào cú bấm (`scripts/bam-glow.mjs`); còn 9 câu luật chờ hỏi.
- Máy chủ APK Godot: `docs/godot-may-chu.md`; APK chưa biết Mở cổng.
- Tài khoản chung + cửa APK (đã duyệt): `docs/dong-bo-rui-ro.md`, chưa thử Neon thật.
- Hiến tế tính điểm [C][M]: giao diện còn đếm theo con; thưởng làm tròn chờ duyệt.
- Lá trên tay [C][M]: còn BALANCE_LOG/card-clock 32 lá, số đếm Gã hề trên tay.
- Lá mới 21-22/12, Hoa + thỏ [C][M]: còn icon skill, fx, card-clock.
- Giải trừ hợp nhất [C][M]: còn icon, fx, card-clock, màu mức 3.
- Siêu tốc hiện ở hàng chờ [C][M]: chờ trả lời 4 điểm luật + 2 điểm giao diện.
- Cổng dung hợp môi trường [C][M]: chờ duyệt chữ Lưu ý đếm bộ; card-clock, hiệu ứng bay lá.
- Dự báo dấu "?" [C][M]: "về tay" chưa có dấu; né phép hoãn cân bằng sau.
- Dòng chảy trượt, Trả đòn né, sổ Cổng theo loại lá [C][M]: card-clock.
- Dạy máy: đã nạp 19 ván 28/12 (ván thua không dạy; đấu 2x180 cặp chưa thấy tăng thắng), thiếu ván Yugi Duel Kingdom, ít Long thần/Fusion; 4 combo chờ giải thích.
- Màu chữ đợt 1-5 [C][M]: `gen_tags.py` chưa đồng bộ, `.banner` thiếu vàng; chờ báo cáo kiểm màu 3 mức.
- Kiểm giao diện 21/12 [C][M]: còn quái dính `hex`, glow dung hợp khi ô khoá, Gặm nhắm.
- C1a-C1f lá phép mới [C][M]: chờ duyệt chữ; fx riêng, icon tạm, card-clock, xác nhận tên C1c/C1e.
- Hiệu năng [M]: chờ báo cáo giật mới sau A+B; còn mp3, nạp trùng, khựng lúc triệu hồi, xoá ảnh gốc, nút số liệu tạm.
- Vào game chậm [M]: xin báo cáo mới sau khi thử.
- Máy đứng ở ô 1-1 lượt máy: chưa tìm ra, chờ chép ván lúc đứng.
- Gx/G4 nút mắt khép khi kéo quái (CHƯA làm, đang hỏi chủ game).
- Lỗi lưu tạm: V5 đã sửa phần màn hình 28/12, chờ thử mắt + trả lời câu 1 ở dòng Glow; còn lại đã đóng.
- Thư B.0.1 (3 thư): chữ chờ duyệt. Thư mới chỉ viết khi chủ game bảo.

## Đã làm, chờ chủ game thử mắt [M] (chi tiết trong `docs/da-chot.md`)
- Mũi tên chọn mục tiêu [C]; số sát thương ô công + OK 2 giai đoạn [C]; lỗi dung hợp 23/12; 6 lỗi ván 24/12; báo lỗi ván 24/12.
- Bản chép ván đủ trạng thái; ghi chú Lỗi/Dạy + sao chép JSON [C]; nút mắt thông báo [C]; lá về tay ngửa [C].
- Huỷ diệt; báo trước kết quả; báo trước Gc6 [C]; lỗi ván vs máy Gc1-Gc9; báo cáo ván 19/12, 21/12; lỗi nhỏ 19-20/12 [C]; L1, L4, L6, L7; V1/V4/V5; G1-G11 [C].
- 3 việc 21/12 (Từ trường, Gương linh hồn lóe); ẩn mục xem tác dụng lá; Long thần hoàn mốc sao; dung hợp trên sân L9 [C].
- Hủy diệt tay bài, Liên kết sức mạnh, và các lá cũ chưa thử: grep "CHƯA thử bằng mắt" (mã DK03).
