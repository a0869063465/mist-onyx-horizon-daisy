---
name: tom-tat-skill
description: Viết hoặc sửa dòng tóm tắt skill/phép (icon-briefs.ts, bảng ngắn khi bấm icon phản ứng) và kiểm màu chữ tự tô. Dùng khi chủ game nhờ viết/sửa dòng tóm tắt, hoặc khi một skill đổi và dòng tóm tắt cũ thành sai.
---
# /tom-tat-skill

Dòng tóm tắt = chữ ngắn hiện khi bấm icon skill/phép trong chuỗi phản ứng (`src/lib/icon-briefs.ts`, mỗi `case` trả về mảng dòng, mỗi dòng một kết quả).

## Luật bắt buộc (AGENTS.project.md, TIEP-TUC.md)
- KHÔNG tự viết hay tự sửa. Chỉ viết khi chủ game bảo ("viết", "sửa lại cho phù hợp, tôi duyệt"). Lá mới không có dòng thì để trống (game tự hiện chữ lá). Lá thay skill thật: sửa code xong, đưa dòng cũ cho chủ game.
- Chủ game nói chữ nào thì dùng đúng chữ đó, giữ cả "Và", "nó"... Không tự bóp gọn.
- Viết xong ghi vào mục "Đang dở" của `TIEP-TUC.md`: dòng nào Claude viết, dòng nào chữ chủ game, CHỜ chủ game duyệt.

## Cách viết
- Đầy đủ như câu nói thường: có chủ thể, động từ, nơi chốn. KHÔNG viết tắt kiểu bỏ chữ. Sai: "Bản sao 1 quái đồng minh". Đúng: "Tạo bản sao 1 đồng minh trên sân lên tay".
- Mỗi dòng một ý/kết quả, thứ tự theo lúc xảy ra. Không nhắc mana, máu phải trả, điểm mạnh yếu, khắc chế (đang ẩn).
- "Đòn tấn công" = đánh thường + skill. "Lượt" = lượt chung. "Phòng ngự" = thủ + thủ phép; "thủ" chỉ def, "thủ phép" chỉ mdef.
- Tên quái, tên skill, tên phép ghi đủ đúng như trong game, khớp từng chữ.
- Dùng đúng từ vựng chiến đấu: tấn công, ra đòn, tham gia giao tranh, trả đòn (AGENTS.project.md).

## Màu chữ tự tô (không tô tay)
- Bảng thông báo và cập nhật (`painted.tsx` `noticeParts`): quái cam `#ff8a00`, quái dung hợp đỏ, quái ẩn xám, phép/lá phép hồng `#ff4f93`, skill/sát thương phép xanh da trời `#3ec6ff`, tấn công đỏ `#ff4d4d`, vật lý/lá chắn vàng `#ffe14a`, khiên phép tím `#c084fc`, sát thương chuẩn xám sáng, mana xanh ngọc. Chỉ cụm khớp ĐÚNG từng chữ (đúng hoa thường) mới có màu; "long thần" viết thường không ăn màu cam của "Long thần hoàn".
- Bảng lá (`sheet-ink.ts`, chỉ thêm ở chỗ bảng thông báo để trống): "N lượt" cam, công cam, thủ vàng, thủ phép tím, phòng ngự vàng-tím, máu xanh lá, tiến hoá hồng, hiến tế đỏ, không thể hành động xám, giải trừ bất lợi xanh; số đứng trước cụm ăn cùng màu.
- Cụm chưa có quy tắc (ví dụ "đòn đánh phép") là chữ thường. Muốn có màu thì HỎI chủ game màu gì rồi thêm quy tắc vào `painted.tsx`/`sheet-ink.ts` (dùng chung nhiều chỗ, liệt kê chỗ dùng trước).

## Việc cần làm khi viết
1. Đọc `case` của lá trong `icon-briefs.ts` và chữ lá trong `catalog.ts`.
2. Chép chữ chủ game (nếu có) hoặc viết theo cách trên; chữ đổi trong catalog thì thêm dòng cũ vào `STALE_SKILLS`/ danh sách chữ cũ ở `src/lib/card-edits.ts`.
3. `npx tsc --noEmit`, thêm dòng NGẮN vào `PENDING_NOTES` (`src/lib/updates.ts`), ghi `TIEP-TUC.md`.
4. Báo chủ game các chữ chưa có màu và đề xuất màu, chờ chủ game chọn.
