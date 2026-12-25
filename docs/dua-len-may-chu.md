# Đưa bản máy chủ mới lên (25/12)

Nhánh `claude/godot-may-chu-gop`, CHƯA lên bản người chơi. Làm từ trên xuống. Tên nút lấy theo tài liệu Neon và Vercel, màn hình thật có thể khác chút.

**Bản này đổi gì:** chỉ đổi máy chủ của APK (nút X rút lại, dự báo, bấm một lệnh thay vì ba). Web, luật trận, tài khoản và kho dữ liệu giữ nguyên.

**Người đang dùng APK cũ:** vẫn chơi được, không phải cài lại. Đã chạy thử 9 đời APK (v0.14 đến v0.212), không ván nào đứng. Bản trước v0.145 không có nút X.

## Bước 1. Sao lưu kho (chủ game làm)

1. Vào `console.neon.tech`, đăng nhập, mở dự án của game. Không nhớ tài khoản Neon thì vào Vercel, mở dự án game, mục **Storage**, mở kho từ đó.
2. Bên trái chọn **Branches**. Nhánh có chữ **Default** là kho đang chạy.
3. Bấm **New Branch**:
   - Tên: `sao-luu-` cộng ngày, ví dụ `sao-luu-2512`.
   - Parent (nhánh gốc): chọn nhánh **Default**.
   - Lấy dữ liệu hiện tại, không chọn ngày giờ cũ.
   - Có mục tự xoá sau vài ngày thì tắt đi.
4. Bấm **Create**. Thấy tên nhánh mới trong danh sách là xong bước tạo.
5. Kiểm bản sao: chọn nhánh `sao-luu-...`, mở **Tables**, xem `clash_accounts` và `clash_account_state` có dòng nào không. Có dòng là được. Trống thì DỪNG, hỏi Claude.

Không xoá, không đổi tên nhánh Default. Bản sao có email và mật khẩu đã băm: đừng gửi cho ai, đừng đưa vào GitHub.

## Bước 2. Ghi lại để so (chủ game làm)

Mở game trên web bằng tài khoản của mình. Chụp màn hình số sao, một bộ bài, lịch sử trận.

## Bước 3. Đưa lên (Claude làm)

Mở một phiên Claude Code, dán câu này:

> Đã sao lưu Neon. Áp main nhánh claude/godot-may-chu-gop theo docs/dua-len-may-chu.md.

Claude sẽ gộp `main` mới nhất, chạy lại các bài kiểm ở cuối trang, đẩy một lần, rồi đợi Vercel báo `success`. Vercel báo lỗi thì bản cũ vẫn chạy, người chơi không bị gì.

Người đang đánh dở lúc đổi bản vẫn đánh tiếp được.

## Bước 4. Kiểm sau khi lên (chủ game làm, trên điện thoại)

| Làm | Đúng là |
|---|---|
| Mở web, xem tài khoản | sao, bộ bài, lịch sử giống ảnh ở bước 2 |
| Mở APK đang có sẵn, đấu máy một ván | đánh, dùng phép, bấm OK thì đòn chạy, ván đi tới hết |
| Trong APK sửa một bộ bài rồi mở web | web thấy bộ vừa sửa |
| APK: đăng xuất rồi đăng nhập lại | sao, bộ bài còn đủ |

Sai một dòng thì chụp màn hình rồi làm phần dưới.

## Quay lại khi hỏng

**Game lỗi, dữ liệu còn đủ** (đứng ván, không vào được):

1. Vào `vercel.com`, mở dự án game, chọn **Deployments**.
2. Tìm bản chạy tốt ngay trước đó, bấm dấu ba chấm, chọn **Instant Rollback**, xác nhận.
3. Mở lại game kiểm tra. Báo Claude: "Đã quay lại bản cũ trên Vercel, tìm lỗi giúp".

Không phải sửa kho: bản cũ và bản mới dùng chung kiểu dữ liệu.

Nên nhớ:
- Gói Vercel miễn phí chỉ quay về được MỘT bản liền trước. Vừa đưa lên thì đừng đẩy thêm gì vào `main` cho tới khi kiểm xong bước 4.
- Sau khi quay lại, bản đẩy lên `main` sau này có thể không tự ra cho người chơi. Lúc có bản đã sửa, vào **Deployments**, bấm ba chấm ở bản đó, chọn **Promote**.
- Không thấy nút Instant Rollback thì nhắn Claude: "Hoàn lại lần áp main vừa rồi" (dùng `git revert`, không xoá lịch sử).

**Mất dữ liệu** (mất sao, lá, tài khoản):

1. Quay lại bản cũ trên Vercel như trên.
2. KHÔNG bấm **Restore** trong Neon. Nút đó kéo cả kho về lúc sao lưu, ai chơi sau lúc đó đều mất phần mới.
3. Vào Neon tạo thêm một nhánh nữa, tên `luc-hong-...`, để giữ nguyên hiện trạng.
4. Báo Claude tên người bị mất và mất gì. Lấy lại từng người từ nhánh `sao-luu-...`, không đụng người khác.

Dữ liệu còn nằm trên máy người chơi mà chưa đồng bộ thì bản sao lưu không có. Dặn người bị mất đừng đăng xuất, đừng xoá app.

Giữ nhánh sao lưu ít nhất tới khi mọi thứ chạy ổn vài tuần.

---

## Cho phiên Claude áp main

- Đọc `.claude/skills/ap-main/SKILL.md`, `docs/gop-may-chu-v.md`. Chủ game chưa nói đã sao lưu thì chưa đẩy.
- `unset DATABASE_URL` trước mọi bài thử. Chạy: `tsc`, `round-rules`, `apk-tran-rules`, `apk-chung-rules`, `apk-tung-la-rules`, `apk-gui-bay-rules`, `apk-hoi-rules` (trên gói đã build), `apk-tai-khoan-rules`, `account-rules`, `bao-mat-rules`, `dong-bo-rules`, `dong-bo-ngau-nhien`, `npm run build` (không được có dòng "CỬA APK HỎNG").
- Không có migration mới. Lệnh build trên Vercel chạy `npm run db:migrate`: `0009`, `0010` đã theo `main` từ trước, chỉ tạo bảng.
- Sao lưu thêm một bản ngoài Neon (tuỳ chọn, chủ game tự chạy trên máy mình): `pg_dump "<địa chỉ kho>" -Fc -f sao-luu.dump`, `pg_dump` phải cùng đời hoặc mới hơn Postgres của kho. Đã thử trên Postgres 16 ở máy ảo với kho giả: đổ lại được, chạy migration tiếp không lỗi.
- Neon Restore nhánh gốc từ nhánh khác biến nhánh gốc thành nhánh con, mất phần snapshot. Tránh dùng.
