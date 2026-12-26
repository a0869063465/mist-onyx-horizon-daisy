# Sao lưu và khôi phục dữ liệu người chơi

Dữ liệu nằm ở kho Postgres (Neon) mà biến `DATABASE_URL` trên Vercel trỏ tới. Mã nguồn nằm ở GitHub, không cần sao lưu ở đây.

## Cái gì nằm ở đâu

| Bảng | Giữ gì |
|---|---|
| `clash_accounts` | tên đăng nhập, email, mật khẩu đã băm, mã người chơi, gói dữ liệu lần đăng xuất cuối |
| `clash_account_state` | sao, lá, bộ bài, thư, nhiệm vụ, lịch sử trận (cột `data`); cột `backup` là bản ngay trước lần ghi cuối |
| `clash_sessions` | phiên đăng nhập; mất thì người chơi chỉ phải đăng nhập lại |
| `clash_players`, `clash_friends`, `clash_replays` | hồ sơ, bạn bè, replay |
| `_migrations` | bảng nào đã tạo; phải đi cùng bản sao lưu |

Các bảng `clash_` còn lại là phòng đấu, hàng chờ, đếm lượt gọi: mất cũng được. Riêng `clash_notes` là góp ý người chơi gửi.
Máy người chơi còn đăng nhập cũng giữ một bản đầy đủ của chính họ.

## Sao lưu (làm trước mỗi lần áp `main` có tệp mới trong `migrations/`)

Vercel tự chạy `migrations/` lúc build, trước khi bản mới lên, nên phải sao lưu TRƯỚC khi đẩy.

Cách 1, trên trang Neon: tạo một nhánh (branch) từ kho đang chạy, đặt tên theo ngày. Nhánh đó là bản sao đứng yên.

Cách 2, tải về máy tính (cần cài `pg_dump` bản không thấp hơn bản Postgres của Neon, dùng địa chỉ KHÔNG có chữ `-pooler`):

```
pg_dump "<địa chỉ kho>" --no-owner --no-privileges -f clash-2026-12-26.sql
```

Tệp này có email và mật khẩu đã băm: không gửi cho ai, không bỏ lên GitHub. Địa chỉ kho cũng vậy.

## Cứu một người chơi

Bản `backup` chỉ lùi được MỘT lần ghi, mà máy đang chơi ghi khoảng 20 giây một lần, nên bảo người đó tắt game rồi làm ngay.
Chạy ở SQL Editor của Neon, thay `ten_dang_nhap` (viết thường).

Xem trước:

```sql xem
select rev, length(data) as dang_co, length(backup) as ban_truoc, to_timestamp(updated_at / 1000) as luc_ghi
from clash_account_state where name_key = 'ten_dang_nhap';
```

Đổi về bản trước (chạy lần nữa là đổi ngược lại):

```sql lui
update clash_account_state set data = backup, backup = data, rev = rev + 1, updated_at = extract(epoch from now())::bigint * 1000
where name_key = 'ten_dang_nhap' and backup is not null;
```

Phải tăng `rev`, không thì máy người chơi không biết kho đã đổi. Mở game lại là máy nhận bản này.
Thư đã nhận và lịch sử trận còn trên máy không lùi, vì hai thứ đó luôn gộp.

`backup` cũng hỏng thì mở bản sao lưu (nhánh Neon hoặc kho tạm nạp từ tệp), chép ô `data` của người đó sang:
`update clash_account_state set data = '<chữ của ô data>', backup = data, rev = rev + 1 where name_key = 'ten_dang_nhap';`
(dấu `'` nằm trong chữ thì gõ đôi thành `''`).

## Khôi phục cả kho (chỉ khi mất nhiều người)

1. Khôi phục trên trang Neon về giờ trước sự cố. Hoặc nạp tệp vào một kho MỚI, trống: `psql "<địa chỉ kho mới>" -v ON_ERROR_STOP=1 -f clash-2026-12-26.sql`.
2. Chạy trên kho vừa khôi phục, TRƯỚC khi cho game dùng:

```sql sau-khoi-phuc
update clash_account_state set rev = rev + 1000000;
```

3. Kho mới thì đổi `DATABASE_URL` trên Vercel rồi deploy lại.

**Mọi người lùi về giờ đó, kể cả trên máy của họ:** máy mở lên thấy kho khác thì nhận theo kho, sao và lá kiếm được sau giờ đó bị mất.
Vì vậy ít người bị thì cứu từng người.

Bước 2 là bắt buộc: không tăng số thì có lúc máy và kho trùng `rev` mà khác dữ liệu, máy không biết để nhận lại.

## Đã thử và chưa kiểm

- Đã thử trên PGlite (máy ảo): ba câu SQL ở trên cùng phần đồng bộ thật của game (`node scripts/khoi-phuc-rules.mjs`, bài đọc thẳng
  câu SQL trong tệp này); xuất cả kho ra tệp SQL rồi nạp vào kho trống, đủ bảng và đủ dữ liệu.
- CHƯA kiểm, vì mã không cho biết: gói Neon đang dùng giữ lịch sử khôi phục mấy ngày, được mấy nhánh; Neon hay Vercel có đang tự sao lưu
  không; `pg_dump`, `psql` với kho Neon thật; các nút trên trang Neon. Nên làm thử một lần cách 1 và cách 2 lúc chưa có sự cố.
- Hiện KHÔNG có việc sao lưu tự động nào trong mã.
