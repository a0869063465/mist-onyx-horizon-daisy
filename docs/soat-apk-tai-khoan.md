# Soát chéo: phần tài khoản của APK (23/12)

Repo Godot, nhánh `claude/godot-d2` tại `401ef2e`: `ngoai/tai_khoan.gd`, `may_chu_tai_khoan.gd`, `dang_nhap.gd`, `thu.gd`, và chỗ gọi tới
(`thu_da_doc.gd`, `bo_bai.gd`, `cai_dat.gd`, `ho_so.gd`, `sanh.gd`, `chung/may_chu.gd`). Chỉ ghi lỗi, không sửa mã Godot.

**Tất cả đọc từ mã, CHƯA chạy thử** (máy này không có Godot). Không lặp lại các lỗi đã có trong `ban-giao/D2.md`, trừ chỗ thấy nặng hơn.

## Nặng: mất hoặc ghi nhầm dữ liệu

1. **Vẫn có thể ghi đè nhầm bộ, dù web đã đọc `bo.n`.**
   - `bo_bai.gd` `_luu` ghi tệp không kèm `n`, nên lúc gửi `gui_bo` lấy `bo_n`. Mà `bo_n` đổi theo **mỗi** câu trả lời có hồ sơ (`_nhan_ho_so` → `_ghi_bo`).
   - Cách xảy ra: đang ở màn Bộ bài sửa bộ 1; câu trả lời của việc trước về tới (trang chủ lấy hồ sơ, xoá nhiều thư lần lượt). Web lúc đó đã chọn bộ 9 → `bo_n` = 9.
     Rời màn thì nội dung và tên bộ 1 được gửi với `n: 9`, đè bộ 9.
   - Sửa: `bo_bai.gd` nhớ `n` lúc mở màn và ghi vào tệp mỗi lần `_luu`; `gui_bo` chỉ tin `n` trong tệp.
2. **Hết phiên rồi đăng nhập lại thì mất bộ chưa kịp gửi và hàng thư `cho`.**
   - `het_phien` giữ `bo_bai.json` nhưng xoá `_so`, gồm `bo_cho_gui`, `bo_n`, `cho`. Sau đó `dang_nhap` gọi `thoat_may`, xoá luôn `bo_bai.json`.
     Lỗi số 1 trong mục "đã sửa" của D2 vì vậy mới sửa được một nửa.
   - Sửa: `het_phien` giữ tên tài khoản, `bo_cho_gui`, `cho`. Đăng nhập lại **cùng tên** thì gửi phần còn nợ trước rồi mới nhận hồ sơ; khác tên thì mới dọn.
3. **`gui_bo` không kiểm phiên khi nhận trả lời** (`viec` đã kiểm, `gui_bo` gọi thẳng `_gui`).
   - Rời màn Bộ bài khi mạng chậm, đăng xuất rồi vào tài khoản khác trong lúc lần gửi cũ chưa xong (tối đa 15 giây): hồ sơ người cũ ghi vào máy của người mới,
     cờ chờ gửi của người mới bị tắt; nếu trả lời là 401 thì người mới bị đẩy ra.
   - Sửa: nhớ mã phiên trước khi gửi, khác thì bỏ câu trả lời, như `viec`.
4. **Hai lần gửi bộ bài chồng nhau thì mất bản sửa sau** (D2 xếp nhẹ; theo mã thì có hai đường mất thật).
   - Lần 1 trả lời sau khi lần 2 đã bắt đầu: tắt `bo_cho_gui` và ghi bản cũ vào `bo_bai.json`. Lần 2 rớt mạng thì không còn cờ để gửi lại.
   - Hai yêu cầu đi hai kết nối, có thể tới máy chủ ngược thứ tự: bản cũ thành bản cuối.
   - Sửa: mỗi lúc chỉ một lần gửi; đổi thêm thì tăng số lần sửa, trả lời về mà số đã khác thì giữ cờ và gửi tiếp.
5. **Tệp ghi đè trực tiếp, không an toàn khi app bị tắt giữa chừng.** `_luu`, `_ghi_bo`, `bo_bai.gd` `_luu` mở thẳng tệp bằng `WRITE` (xoá trắng trước).
   Android tắt app đúng lúc đó: `tai_khoan.json` hỏng → mất phiên cùng phần chờ gửi; `bo_bai.json` hỏng → màn Bộ bài hiện bộ thử, rời màn là ghi đè.
   - Sửa: ghi ra `.tmp` rồi đổi tên; đọc hỏng thì không ghi đè.

## Nhẹ

- Đăng xuất chỉ chờ gửi bộ bài, không gửi hàng thư `cho`: thư đọc / xoá lúc mất mạng quay lại như cũ. Thêm `_gui_cho` trước khi `dang-xuat`.
- `_viec_thu`: gửi hỏng thì xếp vào `cho` của phiên **đang có**, không phải phiên lúc bấm. Đổi tài khoản đúng lúc đó thì thư cùng mã bị đọc / xoá ở tài khoản mới.
- Nhận quà mà mất câu trả lời: máy chủ đã phát quà, APK báo mất mạng. Không mất và không nhân đôi, nhưng người chơi không thấy bảng quà. Nên lấy lại hồ sơ rồi mới báo.
- Câu trả lời hồ sơ cũ về sau câu mới thì ghi đè (sao và quà lùi lại tới lần lấy sau, tối đa khoảng 20 giây). Nên đánh số lần gọi, bỏ câu cũ.
- Khách xếp bộ bài rồi mới đăng nhập: `thoat_may` xoá bộ đó, không hỏi. Cần chủ game chọn giữ hay bỏ.
- Mở trận tự gửi lại tối đa 4 lần khi mất trả lời; mỗi lần tới nơi là một trận mới, có thể tự chạm hạn `nhieu-tran` (lỗi nặng số 3 của D2).
- `dang_nhap` tin là `ho_so` luôn có: thiếu thì lỗi script sau khi đã dọn máy. Kiểm trước khi gọi `thoat_may`.

## Đã soát, không thấy lỗi

- Mã phiên: nằm trong thân yêu cầu (không ở địa chỉ), địa chỉ là HTTPS, không có lệnh in ra nhật ký, mật khẩu không lưu lại. Tệp `user://` là chữ thường, chỉ app đọc được
  (máy đã root thì đọc được). `export_presets.cfg` không bật sao lưu dữ liệu app.
- Nhận quà hai lần, bấm chồng: máy chủ chặn, chỉ được một lần.
- Đăng xuất mất câu trả lời: bấm lại thì nhận 401 và dọn máy bình thường.
- Trả lời của phiên cũ ở `viec`: đã bỏ đúng.
