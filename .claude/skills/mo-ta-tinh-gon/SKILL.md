---
name: mo-ta-tinh-gon
description: Viết/sửa dòng mô tả tinh gọn MỨC 1 (src/lib/pick-briefs.ts) cho bảng chọn lá. Dùng khi chủ game nhờ viết, sửa, duyệt chữ tinh gọn của lá, hoặc đưa lô 5 lá để Claude học cách viết. Đọc kèm `chu-mo-ta` (màu chữ, luật không tự viết chữ lá) và `an-le.md` cùng thư mục.
---

# Mô tả tinh gọn mức 1 (chủ game 06/12)

## Nó là gì
- Mức 3 = bảng đầy đủ, mức 2 = `icon-briefs.ts`, **mức 1 = `src/lib/pick-briefs.ts`** (tra theo mã lá; chưa có thì bảng dùng mức 2).
- **MỖI LÁ 1 DÒNG.** Tóm gọn để người chơi biết **chọn lá đó thì sẽ có chuyện gì xảy ra**. Không mô tả đủ; đọc biết đại khái (hơn 70%).
- Màu chữ lấy theo mức 3 (nhãn `{màu|chữ}`, bảng màu ở skill `chu-mo-ta`), nhưng có chỗ khác chút: xem từng án lệ.

## Không phải bảng nào cũng hiện dòng này
- Bảng có **dòng hướng dẫn riêng** (Song sát: "Gây X sát thương lên Y (x/y)", Pháo kích chọn đạn, Mũ ảo thuật…) thì hiện đúng thứ bảng đó cần, KHÔNG hiện dòng tóm tắt.
- Trước khi viết hoặc gắn dòng cho một lá, tự hỏi: **bảng này để làm gì, người chơi đang chọn gì?** Chưa rõ thì hỏi chủ game, không đoán.

## Cách học (chủ game 06/12)
- Chủ game TỰ viết tay mỗi lô 5 lá cho tới khi Claude học được. Trong lúc đó Claude KHÔNG tự viết dòng cho lá khác, chỉ ghi lô vào `an-le.md`, rút quy tắc, và hỏi lại chỗ chưa chắc.
- Khi chủ game nói "đã học được" mới đề xuất bản viết sẵn để chủ game duyệt (ghi "chờ duyệt" trong code).
- **Mức 1 đang ẨN trong game** (`PICK_BRIEFS_ON = false` trong `pick-briefs.ts`): dòng chủ game viết tay CHỈ ghi vào `an-le.md` để học, KHÔNG chép vào `pick-briefs.ts`. Chỉ bật và chép khi chủ game nói đã học xong.
- Không tự rút quy tắc từ chỗ chủ game không viết; quy tắc chỉ ghi khi chủ game nói ra hoặc lặp qua nhiều lô và được xác nhận.

## Sau mỗi lần chủ game sửa (chủ game 06/12)
Tự báo ngắn mình học được gì từ lần sửa đó, rồi DỪNG. KHÔNG tự đề xuất 5 lá kế; chỉ làm khi chủ game bảo.

## Quy trình mỗi lô
1. Chép lô (mã lá, tên lá, dòng chủ game viết) vào `an-le.md`.
2. Hỏi chủ game về chỗ chưa rõ (bảng nào, màu nào); không tự đoán.
3. Gom quy tắc lặp lại từ 2 lô trở lên vào mục "Quy tắc đã chắc" dưới đây.
4. Báo ngắn đã ghi. Không đụng code game.

## Quy tắc đã chắc
Chủ game xác nhận 06/12 (qua lô 1–4):
- Viết CÂU ĐẦY ĐỦ, có chữ nối ("và", "cho", "của", "trong"), đọc hiểu được; chỉ tóm cực kỳ tinh gọn phần nội dung. Đừng cụt kiểu bỏ chữ.
- Không ghi chữ tốc độ và mana ("Siêu tốc 1 mana"), chỉ ghi chuyện xảy ra khi chọn lá.
- Màu theo `an-le.md` (đầu file): hành động vàng, phe địch đỏ, đồng minh/đối tượng xanh lá, trạng thái xấu xám sáng, chỉ số theo màu mức 3; số đứng trước ăn cùng màu cụm; tô cả cụm.
- Bỏ chữ giới hạn/giải thích phụ: "bất kỳ", "vĩnh viễn", "mà không bị phản đòn", "trên sân/trên tay", "lên tay", "trước", và SỐ LƯỢT/thời hạn. Chỉ giữ việc xảy ra, không giữ điều kiện hay cách xảy ra.
- Một hành động cốt lõi là đủ ("chặn đòn tấn công" đã bao đòn lẫn skill, không liệt kê thêm).
- Bỏ cả điều kiện "nếu…" và phần giải thích kết quả ("biến mọi sát thương thành…", "nếu công vượt sát thương"). Bỏ phần "rút 1 lá" thêm vào; "rút" là hành động chính của lá thì giữ.
- Lá môi trường KHÔNG viết mức 1.
- Đối tượng của hành động tô xanh lá, kể cả khi không phải quái ("lá phép đang thi triển").
- Quái/lá có dòng hướng dẫn riêng trong bảng thì không dùng dòng này (Song sát, Pháo kích).

## Mẫu có sẵn
6 dòng Biến hoá (Long thần hoàn) trong `pick-briefs.ts`, Claude đề xuất 04/12, CHƯA duyệt: không coi là án lệ.
