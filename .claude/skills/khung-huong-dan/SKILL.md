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

## Định dạng MỨC 3 đầy đủ (chủ game 07/12: "tất cả giống mức 3", khung này PHẢI y hệt)
- **Khung bao chữ**: ô nền tối `rgba(8,14,30,.72)`, viền xanh `rgba(120,190,255,.55)` 1 px, bo `0.6rem`, đệm `0.55rem 0.7rem`, bóng trong xanh nhạt (`.gate-intro-box`). Chữ nằm trong khung; tranh lá và câu hỏi ngoài kỹ năng nằm ngoài.
- **Bố cục**: thành phần `TaggedBody` (tagged-text.tsx) trong khung có class `msheet-desc`. Mỗi câu MỘT dòng, đầu dòng là dấu thoi vàng `#ffd43b` (hình vuông 0.45rem xoay 45°, đặt ở `left .2rem`, cách chữ `1.25rem`), các dòng cách nhau `0.5rem`, cỡ chữ `1.02em`, giãn dòng `1.42`, chữ mặc định trắng `#e8edf9`. Không viết `<p>` chữ trần hay tô bằng `askInk` ở khung này.
- **Dòng Lưu ý** (nếu có): trường `notes` của dữ liệu, hiện ở ô riêng bên dưới có viền gạch đứt, tiêu đề "LƯU Ý" nhỏ, chấm tròn xám đầu dòng.
- **Chữ đậm**: mọi cụm có màu đều đậm (`b[class*="ink-t-"]` 700); chữ thường không đậm.
- **Màu**: đúng bảng `.ink-t-*` trong styles.css (mon cam `#ff8a00`, spell hồng `#ff4f93`, skill xanh da trời `#3ec6ff`, mana `#9ef4ff`, atk/foe đỏ `#ff4d4d`, phys `#ffe14a`, ward `#c084fc`, tru `#d6d6d6`, turn cam `#ff7a1a`, def `#ffbe0b`, mdef `#c084fc`, hp `#3ddc6a`, evo `#ff7ad9`, blood `#ff3b3b`, act vàng `#ffd43b`, ally xanh lá `#22b04f`, place cát `#d9a86c`, hide xám, star1..4). Màu chỉ ăn trong vùng `.msheet-desc`/`.hp-desc`/`.act-note`/`.op-sub`/`.msheet-brief`: khung mới phải có class `msheet-desc` (hoặc thêm vào danh sách `:is(...)`).
- **Tên skill**: nhãn `spellu` = hồng + gạch chân (`text-decoration: underline`, offset `0.15em`), nằm ĐẦU dòng của skill, sau đó dấu hai chấm và chữ trắng.
- **Quy tắc tô vai trò** (đối tượng/hành động/nơi chốn/số lượt…) lấy từ skill `chu-mo-ta`, mục "Tô màu theo VAI TRÒ"; phần chủ game đã sửa ở trên của skill này ưu tiên khi lệch.
- Dữ liệu mức 3 chỉ có MỘT nguồn (`card-tags.ts`): sửa ở đó thì màn giới thiệu, bảng thông tin lá, bảng xem nhanh cùng đổi. Không chép chữ sang chỗ khác.
