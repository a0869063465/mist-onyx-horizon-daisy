---
name: khung-huong-dan
description: Làm một khung hướng dẫn/giới thiệu mới (bảng `AskBoard` hiện giữa sân kèm tranh lá + chữ mô tả + nút Có/Không), như màn giới thiệu Cổng không gian GX-01. Dùng khi chủ game nhờ thêm màn giới thiệu cho lá/môi trường/cơ chế mới, hoặc sửa khung chữ hướng dẫn. Chứa các bước từ khung mặc định đến kết quả và các luật màu chủ game đã chỉnh (07/12). Đọc kèm `chu-mo-ta`.
---

# Khung hướng dẫn mới (chủ game dạy 07/12, mẫu: màn giới thiệu Cổng GX-01)

## Các bước (đúng thứ tự chủ game đã dẫn)
1. **Khung mặc định**: dùng `AskBoard` (act-notes.tsx) với `head` = `{name, tone: SKILL_GLOW.active, art, who}`, `body`, `actions`. Tranh lá to đặt đầu `body`, chữ lá bên dưới, nút cuối. Không tự vẽ khung bằng ảnh; muốn dựng bằng code thì hỏi.
2. **Chữ nằm TRONG KHUNG**: bọc chữ trong một ô nền tối viền xanh mảnh bo góc (`.gate-intro-box`), tranh lá nằm NGOÀI khung phía trên.
3. **Câu hỏi cuối** (ví dụ "Bạn đã nắm rõ luật của môi trường chưa?") là câu ngoài kỹ năng: ĐƯA RA NGOÀI khung, dưới khung, canh giữa (`.gate-intro-ask`).
4. **Định dạng theo MỨC 3, không chỉnh tay**: không viết màu thủ công trong `play.tsx`. Đưa chữ vào `card-tags.ts` (mục viết tay `TAGGED_EXTRA_SPELLS` cho lá phép/môi trường ngoài bộ, để `gen_tags.py` không ghi đè) rồi render bằng `taggedSpell(tên)` + `TaggedBody` trong khung có class `msheet-desc` (mỗi dòng một dấu thoi vàng, màu `.ink-t-*`). Cùng dữ liệu này tự dùng ở bảng thông tin lá (card-sheets). Chữ là chữ chủ game, chỉ thêm nhãn `{màu|cụm}`, KHÔNG sửa chữ.
5. **Tên skill**: hồng + gạch chân (nhãn `spellu`, CSS `b.ink-t-spellu`).
6. **Chụp kiểm** (Chromium 412×915): dùng cờ tạm trong play.tsx (`localStorage shot-gate` → `setGateIntro`), chụp, rồi GỠ cờ trước khi commit (grep `shot-gate` phải 0). Dev server cần chờ nạp lâu (~25 giây) kẻo chụp trúng màn tải.
7. `tsc`, bài thử của lá, một dòng `PENDING_NOTES` (tên lá/skill ghi đúng từng chữ), ghi `TIEP-TUC.md`, commit + đẩy nhánh.

## Luật màu chủ game đã sửa (áp cho mọi khung sau)
- Chữ mặc định = TRẮNG (theo mức 3).
- Tên skill = hồng (không phải xanh da trời), gạch chân.
- Cụm là ĐỐI TƯỢNG khớp điều kiện hoặc đối tượng trong skill = hồng ("Bộ bài độc nhất", "khoá").
- Hành động = vàng ("dùng", "giữ", "bỏ hết", "rút ra", "khi …").
- "Bỏ về xấp bài" là DI CHUYỂN, không phải mất bài: KHÔNG tô đỏ, KHÔNG tô trọn cụm.
- Đối tượng là bài/lá của bạn = xanh lá, tô riêng ("bài trên tay", "lá bài trên tay", "đúng số đó" chỉ đối tượng nên xanh lá).
- Nơi chốn = cát nâu ("về xấp bài"); số lượt/số lần = cam ("Mỗi cuối lượt", "tối đa 3 lần").
- Đừng tô trọn một cụm khi trong cụm có nhiều vai: tách động từ, đối tượng, nơi chốn.

## Cách làm việc kèm
- Mỗi lần: kế hoạch ngắn 3 mục + dòng mô hình in đậm, chờ "ok"; chủ game sửa màu thì cập nhật rồi hỏi lại một lần.
- Sửa chữ (ví dụ L-05 → L-03) chỉ khi chủ game nói; đổi cả catalog, log trong duel.ts, dữ liệu mức 3, bài thử.
- Chụp cho chủ game xem (SendUserFile) sau mỗi lần chỉnh.
