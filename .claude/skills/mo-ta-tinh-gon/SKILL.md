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
- Dòng chủ game viết thì chép NGUYÊN VĂN vào `pick-briefs.ts`, không chỉnh chữ.

## Quy trình mỗi lô
1. Chép lô (mã lá, tên lá, dòng chủ game viết) vào `an-le.md`.
2. So với chữ mức 2/3 của lá: chủ game giữ gì, bỏ gì, dùng màu nào. Ghi 1–3 dòng "rút ra".
3. Gom quy tắc lặp lại từ 2 lô trở lên vào mục "Quy tắc đã chắc" dưới đây.
4. Chép dòng vào `pick-briefs.ts`, chạy `npx tsc --noEmit`, báo ngắn.

## Quy tắc đã chắc
(chưa có, chờ lô đầu tiên của chủ game)

## Mẫu có sẵn
6 dòng Biến hoá (Long thần hoàn) trong `pick-briefs.ts`, Claude đề xuất 04/12, CHƯA duyệt: không coi là án lệ.
