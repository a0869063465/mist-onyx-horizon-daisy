# Máy chủ cho APK Godot (23/12)

APK chơi Vs Máy qua ba cửa mới trên máy chủ của bản web. Mới ở nhánh `claude/godot-may-chu`, CHƯA lên bản người chơi.

## Đã làm (chỉ thêm, không sửa phần web, không đổi luật)

- Cửa: `POST /api/apk/tran`, `POST /api/apk/tran/<id>/nuoc`, `GET /api/apk/tran/<id>` (`src/routes/api/apk/$.ts`, `src/lib/apk/`). Thân và dữ liệu trả về giữ như `maychu/` (`ban-giao/nen-mong.md` của repo Godot).
- Lưu trận: bảng mới `clash_apk_matches` trong kho sẵn có (`migrations/0009_apk_matches.sql`), nén; bỏ quá 1 ngày thì xoá, tối đa 200 trận.
- File sinh tự động `src/routeTree.gen.ts` có thêm đường mới.

## Đã kiểm (trên máy cloud)

- tsc 0 lỗi, `round-rules` 195/195.
- Bài thử của `maychu/` (mã gốc, commit luật `28bf930`): 5 trận xong.
- `node scripts/apk-tran-rules.mjs`: 15 trận, 967 nước, mỗi nước đọc và ghi qua kho (PGLite); chậm nhất 0,64 s, trả về lớn nhất 105 KB, một trận trong kho 24 KB.
- Build bản thật rồi gọi ba cửa trên gói đã build: chạy.
- CHƯA thử: kho Neon thật, Vercel thật, APK trên điện thoại.

## Việc cần làm để lên mạng (chủ game duyệt)

1. Gộp `claude/godot-may-chu` vào `gop-cho-main`, rồi áp `main` như thường. Lúc deploy, bảng mới tự được tạo (`db:migrate`); không đụng bảng nào đang có.
2. Ở repo Godot, `project.godot` mục `[clash] may_chu` đổi thành `https://<địa chỉ web>/api/apk`, rồi xuất APK lại (cần quyền Internet trong bản xuất Android). Mã `tran/` không phải sửa.
3. Mở một trận trên điện thoại, đi vài nước.

Không cần khoá mới, không cần dịch vụ mới.

## Rủi ro

- Cửa không đòi đăng nhập: ai biết địa chỉ cũng mở trận được. Bị gọi dồn thì tốn hạn mức Vercel và Neon **dùng chung với web**, và trận cũ của người chơi thật bị đẩy ra khỏi 200 chỗ. Chưa có chặn theo số lần gọi.
- Mỗi nước tốn một lần chạy máy chủ và đọc ghi kho. Đông người chơi APK thì hạn mức tăng theo.
- Web đổi luật thì APK theo ngay (cùng mã). Trận đang dở lúc deploy có thể lỗi, mở trận mới là được.
- `duel.ts` có vài biến tạm ngoài trạng thái trận. Theo mã đã xem thì chỉ sống trong một nước, nhưng bài thử chạy trong một tiến trình nên chưa chứng minh được khi hai nước rơi vào hai máy chủ khác nhau.
- Như `maychu/`: chỉ Vs Máy; danh sách nước đi có thể dư so với web; chưa có tài khoản, lịch sử, đấu người.
- `maychu/` của repo Godot giờ là bản thứ hai của cùng phần nối (chép vào `src/lib/apk/`). Sửa một bên thì sửa cả bên kia.
