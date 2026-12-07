# YDK (Yugi Duel Kingdom, 36 lá)

Bản lưu của artifact "Yugi Duel Kingdom (36 lá)" (lưu 07/12). Đây là trang duyệt 36 lá: bấm lá để đổi trạng thái Ok / Đang test / Chỉnh sửa / Lỗi.

## Tạo lại trên tài khoản khác
1. Đăng nhập tài khoản mới, bảo Claude: "Tạo artifact tên YDK từ thư mục `docs/ydk` trong repo" (dùng publish_files, `index.html` bắt buộc).
2. Các file cần đưa lên đúng đường dẫn: `index.html`, `data.json`, `cards/*.webp` (36 ảnh).
3. Trang tự đồng bộ kết quả qua cơ sở dữ liệu của artifact (`window.claude.use("db")`, collection `review`, doc `all`). Tài khoản mới bắt đầu trống: nạp lại kết quả bằng `ket-qua-duyet.md` (dán cho Claude để nhập).

`data.json` giữ danh sách lá. Kết quả duyệt KHÔNG nằm trong file, nằm ở cơ sở dữ liệu artifact, nên đã chép riêng sang `ket-qua-duyet.md`.
