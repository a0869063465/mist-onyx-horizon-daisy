# Đồng bộ tài khoản: soát nguy cơ mất dữ liệu (23/12, nhánh `claude/godot-may-chu-4`)

Nhánh = `main` mới nhất (gồm hàng chờ, bảng hỏi) + phần tài khoản của `claude/godot-may-chu-2`. CHƯA lên `main`.

## Đã tìm ra và sửa (bản `may-chu-2` còn đủ các lỗi này)
| Đường mất dữ liệu | Cách chặn |
|---|---|
| Máy chủ lọc mất khoá tên lạ, máy tưởng đã xoá rồi xoá theo | giữ mọi khoá `clash-*` |
| Hai nơi cùng đổi sao / lá / bài thuê: một bên bị đè | cộng trừ đúng phần mỗi bên (`sync-merge.ts`) |
| Thư, hồ sơ, bộ bài bị đè | gộp theo từng thư / trận / bộ |
| Trang web ghi đè lịch sử, xoá trận đánh trên APK | máy chủ luôn gộp lịch sử và thư, không bao giờ bớt |
| Mất câu trả lời mạng rồi trừ sao hai lần | ghi nhớ mã lần gửi (`push_id`) |
| Máy đầy bộ nhớ rồi đẩy bản cũ lên | không ghi nổi thì không nhận phiên bản mới |
| Hai tab cùng đồng bộ, cộng hai lần | khoá chung giữa các tab |
| Đăng xuất dính vào lượt đồng bộ cũ | đợi một lượt mới, còn thay đổi thì không dọn máy |
| Trang cũ chưa tải lại đăng xuất; gỡ bản rồi đưa lại | gói đăng xuất được gộp vào kho |
| Sổ đồng bộ cũ còn lại sau đăng nhập khác | sổ gắn với phiên đăng nhập |
| Lịch sử quá lớn làm kẹt đồng bộ, không đăng xuất được | gọt chi tiết ván cũ khi gửi (máy giữ nguyên) |
| Máy đăng nhập sẵn bị gói đăng xuất cũ đè | máy đang chơi là bản đúng |

Thêm cột `backup`: bản ngay trước lần ghi cuối của mỗi tài khoản, để cứu tay.

## Đã thử (máy ảo, PGLite, không đụng kho thật)
`scripts/dong-bo-rules.mjs` 13 ca hai máy đều đạt; `apk-tai-khoan-rules`, `account-rules` 9/9, `apk-tran-rules`, `apk-hoi-rules`
(100 trận), `round-rules` 195/195, tsc, build đạt; hai trình duyệt chung tài khoản đồng bộ đúng.

## Còn lại (chấp nhận được, nên biết)
- Khi gộp mà không chắc thì giữ cả hai: người có hai máy lâu không đồng bộ có thể được dư sao / lá đã tiêu, không bị mất.
- Cài đặt nhỏ (không phải sao, lá, thư, lịch sử, bộ bài) đổi ở cả hai nơi: lấy bản trên máy chủ.
- Trang đang mở giữ dữ liệu trong bộ nhớ (ví dụ màn Bộ bài) có thể ghi đè bộ vừa sửa trên APK.
- Lịch sử đẩy lên máy chủ có thể mất chi tiết diễn biến của ván cũ; bản đầy đủ chỉ còn trên máy đã đánh.
- Phiên hết hạn thì đăng xuất báo "Không kết nối được máy chủ" (chữ cũ, chưa đúng nguyên nhân).
- `backup` chỉ giữ một bản.
- Chưa thử trên Neon thật và điện thoại.

## Khi đưa lên `main`
Vercel tự chạy `migrations/0010_account_state.sql` (thêm bảng mới, không sửa bảng cũ). Nên sao lưu kho trước.
