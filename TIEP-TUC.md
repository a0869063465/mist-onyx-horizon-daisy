# Việc đang dở (đọc đầu mỗi phiên)

Nạp tự động nên giữ NHẸ: mỗi việc 1 dòng, chỉ việc còn dở hoặc còn chờ. Trước khi làm việc nào thì tìm bản đầy đủ của nó: `grep -n -i "tên" docs/viec-dang-do-luu.md docs/nhat-ky.md`.

- Luật chủ game chốt: ghi vào `docs/luat-da-chot.md`, không ghi ở đây.
- Việc xong và đã áp `main`: chuyển sang `docs/nhat-ky.md`, xoá khỏi đây. Chi tiết dài của việc còn dở: `docs/viec-dang-do-luu.md`.
- Cách dựng trận để thử bằng Playwright: `grep -n "Cách thử: " docs/nhat-ky.md`.
- Ý chưa làm gom từ phiên cũ: `docs/y-chua-lam.md`.

## Đang làm, chưa lên `main`
- CẤM DUNG HỢP QUÁI ĐÃ HÀNH ĐỘNG 27/12: luật + máy xong (`cam-dung-hop-rules.mjs`), `main` đã hoàn lại phần này. Còn: giao diện `trioOf` (`play.tsx`), thử mắt.
- KHU DUYỆT 27/12: xong, chưa gộp, chưa thử điện thoại. Sửa xong lỗi nào thì thêm mục vào `src/lib/review-cases.ts` theo `docs/duyet.md`.
- KHOÁ DUNG HỢP 2 LƯỢT + LÁ CHẮN 25/12: đã ở `main` (1f5e816a), nhánh `claude/blissful-newton-bxq41z` chưa có code.

## Chờ chủ game trả lời
- Khoá dung hợp 2 lượt: lá chắn khoá và lá chắn khác vỡ cùng lúc; Giải trừ hợp nhất không gỡ; Chị em Harpie chung 1 lá chắn (Claude tự hiểu).
- Cổng dung hợp: hiệu ứng khi bị tiêu diệt vẫn chạy; bản sao Kính vạn hoa chết thì biến mất; ghép lúc Cổng tạm dừng; Safe mode của Valkyrion; lá bỏ vì dư tay không về bộ. Thêm 5 điểm agent tự hiểu từ 21/12 và chữ Lưu ý đếm bộ.
- Hiến tế tính điểm: làm tròn thưởng, trần N + 0,5, quái 1-2 sao không hiến, người chơi của Ra tính vào tổng, Linh thể nhận token.
- "Sát thương hỗn hợp": game đang tô vàng (chốt sau, 22/12); bản chốt trước cùng ngày là gradient hồng tím sang xám trắng. Giữ bản nào?
- Chiến binh thỏ đen: có né trả đòn do phép (Quả trứng thiên sứ, Giáp và Vuốt, Roi điện), skill bị phép đổi hướng, Học trò bắn theo không? Đang vẫn né.
- Lá trên tay: máu buff về bộ còn bằng máu gốc; Tê giác tiến hoá về bộ giữ dạng; Kén ngài triệu hồi Ẩn không hỏi mọc Chân kén.
- Giải trừ hợp nhất: hàng đề xuất đầy thì sang hàng kia rồi mới lên tay; Trang bị bị gỡ vào mộ; màu mức 3.
- Siêu tốc hiện ở hàng chờ: 4 điểm luật + 2 điểm giao diện.
- Dự báo "?": phản ứng chồng lên đòn chỉ báo phản ứng nổ trước.
- Glow: 7 điểm luật (Bắt Giữ khi giải giới, Dụ dỗ, Gương phòng hộ lượt chính...); quái dính `hex` tắt glow xanh dù luật cho đánh.
- Dung hợp trên sân: áp cả Chị em Harpie, Valkyrion, Khổng lồ, ba hiệp sĩ?
- Long thần hoàn mốc sao: nhiều quái 1 sao thì tự hiến con yếu nhất?
- Đánh cắp linh hồn, Phá giải phép thuật: tên mới Claude tự ghép; Bào mòn sinh mệnh: thêm câu "số đếm bắt đầu 1" vào chữ lá?
- Màu chữ còn mơ hồ: "cả hai" chỉ hai quái (Thay đổi trái tim); "Tấn công phép thuật" mức 3.
- Keyword và Liên kết sức mạnh, các câu "CHỜ" cũ hơn 18/12: `grep -n "CHỜ" docs/viec-dang-do-luu.md`.
- Chữ chờ duyệt: 4 thư luật chơi cơ bản (kèm hình), thư tin tức B.0.1, hướng dẫn cơ bản bước 7-10 và 20, Gương của các linh hồn (C1b).
- Nút mắt xem trước bị khép lúc kéo quái (G4/Gx, chưa làm): cần chủ game tả lại.
- Dạy máy: 4 combo chờ giải thích điều kiện; gói 20 ván chờ tệp (`node scripts/day-may.mjs nap <tệp>`).
- Giật máy, vào game chậm: chờ báo cáo mới từ điện thoại rồi mới tối ưu tiếp.
- APK Godot, tài khoản chung: điểm chờ quyết ở `docs/godot-may-chu.md`, `docs/dong-bo-rui-ro.md`; chưa thử Neon thật.

## Còn thiếu (chưa làm)
- Hàng nhịp hiệu ứng: 2 đòn của Song sát còn nổ chung 1 nhịp; chưa thử online.
- 2 máy Yami Yugi: chưa biết dùng Hồi sinh quái thú; Gươm ánh sáng, Bí kíp ma thuật chưa dùng lần nào. APK chưa biết Mở cổng. Máy chưa tính mana hoàn của Huỷ diệt, chưa học từ ghi chú Dạy.
- Hiến tế quái thường: nút Hiến tế trên lá chỉ thử con đầu. Hiến tế máu người chơi, Trả đòn skill, mana/token/tường chưa có số dự báo; "về tay" chưa có dấu riêng.
- Cổng dung hợp: tóm tắt mức 1/2/3, màu chữ giới thiệu, ảnh lá, thử online. Dung hợp trên sân: bảng chọn ô, hiệu ứng bay, số "1 mana" trên nút.
- Glow: dung hợp từ tay còn sáng khi mọi ô khoá; Gặm nhắm hàng trước bị đánh vào người không sáng vàng.
- Icon skill, hiệu ứng riêng còn TẠM: Hoa ác ma, Hoa mãng xà tử thần, Chiến binh thỏ đen, Giải trừ hợp nhất, Thay đổi trái tim (chữ lá còn trống), Đánh cắp linh hồn, Phá giải phép thuật, Liên kết sức mạnh, Long thần hoàn (Tiến hóa, Linh hoạt).
- Gã hề chưa hiện số đếm trên tay; `BALANCE_LOG`/card-clock cho 32 lá đổi mana và các lá mới (chạy `stamp-cards` khi áp main); lá Gaia/tường chưa có dòng log riêng thì chưa lóe.
- Quái về tay: hiệu ứng bay chỉ có với Hoán vị từ trường. Mắt xem trước chưa có cho skill đang ngắm và phép.
- Màu chữ: `docs/so-duyet/gen_tags.py` chưa đồng bộ; bảng thông báo (`.banner`) chưa có lớp vàng cho `act`; khoảng 60 lá thiếu màu.
- Hiệu năng: mp3 hoa-tau-1, nạp trùng frame-hand/home-bg.mp4, nhạc 18 s, khựng lúc triệu hồi; xoá ảnh gốc .jpg/.png sau khi chủ game kiểm.
- Lỗi/việc lưu tạm 18/12 (V2, V3, L2, L5, L8, hỏi trước khi làm): `grep -n "LƯU TẠM" docs/viec-dang-do-luu.md`. Ván đứng ở ô "Bị đứng" 19/12 chưa tìm ra: xin bản chép ván ngay lúc đứng.
- Bài thử hỏng sẵn từ trước: `horn-rules`, `apk-hoi-rules`, `apk-tran-rules`.
- Video hướng dẫn phần 2-4: làm khi chủ game bảo (skill `video-huong-dan`).
- Để sau: chủ game đang cân nhắc Trả đòn tự động, không tốn mana (kể cả skill); né phép của Kỳ nhông/Gazelle/Chiến binh thỏ đen ("cứ để đó, cân bằng sau"); tiến hoá trong thư luật chơi.

## Chờ chủ game thử bằng mắt (đã ở `main`)
- Đợt 27/12: mũi tên + chọn mục tiêu, số sát thương ở ô công + OK 2 giai đoạn, hàng nhịp hiệu ứng, 2 máy Yami Yugi, gói 20 ván dạy máy (điện thoại).
- Đợt 21-25/12: khoá dung hợp 2 lượt, Cổng dung hợp + Mở cổng, hiến tế tính điểm, lá trên tay, siêu tốc ở hàng chờ, dự báo "?", nút mắt thông báo (đủ 3 chấm), glow, Giải trừ hợp nhất, họ Hoa, Thỏ đen, Dòng chảy thời gian trượt, ô thành, màu chữ các đợt, 6 lỗi ván 24/12, hướng dẫn cơ bản, sao chép JSON.
- Đợt 18-20/12: lô C1a-C1f, Hủy diệt tay bài, Liên kết sức mạnh, Long thần hoàn mốc sao, lá về tay ngửa, cân bằng L6, các lỗi G/L/V/Gc.
- Lá cũ hơn (mã DK03, danh sách ở `docs/viec-dang-do-luu.md`, grep "Lá mới/đổi đang CHƯA thử"); quét máy: `scripts/fuzz-duel.mjs`, `scripts/desc-coverage.mjs`.
