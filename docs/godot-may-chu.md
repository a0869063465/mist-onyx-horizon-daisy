# Máy chủ cho APK Godot (23/12)

APK chơi Vs Máy qua ba cửa mới trên máy chủ của bản web. Mới ở nhánh `claude/godot-may-chu`, CHƯA lên bản người chơi.

## Đã làm (chỉ thêm, không sửa phần web, không đổi luật)

- Cửa: `POST /api/apk/tran`, `POST /api/apk/tran/<id>/nuoc`, `GET /api/apk/tran/<id>` (`src/routes/api/apk/$.ts`, `src/lib/apk/`). Thân và dữ liệu trả về giữ như `maychu/` (`ban-giao/nen-mong.md` của repo Godot).
- Lưu trận: bảng mới `clash_apk_matches` trong kho sẵn có (`migrations/0009_apk_matches.sql`), nén; bỏ quá 1 ngày thì xoá.
- Chặn gọi dồn, tính theo địa chỉ mạng (IPv6 gộp /64, kho chỉ cất mã băm), đếm ở bảng `clash_apk_hits`:
  - mở trận 10 lần / 10 phút; đi nước và đọc trận 150 lần / phút; vượt thì 429 `qua-nhieu`.
  - mỗi địa chỉ giữ tối đa 5 trận. Đủ 5 thì chỉ thay trận của chính địa chỉ đó đã xong hoặc bỏ quá 10 phút, không có thì 429 `nhieu-tran`.
  - cả kho tối đa 300 trận. Đầy thì chỉ xoá trận đã xong, bỏ quá 2 giờ, hoặc mới mở mà bỏ quá 10 phút; không có thì trận mới bị 503 `het-cho`. Trận đang chơi không bị đẩy.
- File sinh tự động `src/routeTree.gen.ts` có thêm đường mới.

## Đã kiểm (trên máy cloud)

- tsc 0 lỗi, `round-rules` 195/195.
- Bài thử của `maychu/` (mã gốc, commit luật `28bf930`): 5 trận xong.
- `node scripts/apk-tran-rules.mjs`: mỗi nước đọc và ghi qua kho (PGLite), thử cả 429, 503 và không đẩy trận đang chơi. Lần cuối 8 trận; các lần chạy chậm nhất dưới 0,7 s, trả về lớn nhất 105 KB (nén), một trận trong kho tối đa 24 KB.
- Có lần một câu trả lời lên 3,2 MB trước khi nén; chưa tìm hiểu vì sao (có thể máy đi lặp tới trần 200 bước). Nén rồi nên vẫn dưới trần Vercel.
- Build bản thật rồi gọi ba cửa trên gói đã build: chạy.
- CHƯA thử: kho Neon thật, Vercel thật, APK trên điện thoại.

## Việc cần làm để lên mạng (chủ game duyệt)

1. Gộp `claude/godot-may-chu` vào `gop-cho-main`, rồi áp `main` như thường. Lúc deploy, bảng mới tự được tạo (`db:migrate`); không đụng bảng nào đang có.
2. Ở repo Godot, `project.godot` mục `[clash] may_chu` đổi thành `https://<địa chỉ web>/api/apk`, rồi xuất APK lại (cần quyền Internet trong bản xuất Android). Mã `tran/` không phải sửa.
3. Mở một trận trên điện thoại, đi vài nước.

Không cần khoá mới, không cần dịch vụ mới.

## Rủi ro

- Cửa vẫn không đòi đăng nhập. Người dùng nhiều địa chỉ mạng vẫn gọi dồn được: chiếm hết 300 chỗ (người mới bị 503) và tốn hạn mức Vercel, Neon **dùng chung với web**. Lệnh bị 429 vẫn tốn một lần gọi máy chủ và một lần ghi kho.
- Nhiều điện thoại dùng chung một địa chỉ (cùng wifi, hoặc mạng di động gộp địa chỉ) thì chung mức: quá 5 người cùng chơi là người thứ 6 bị 429.
- APK hiện chỉ báo `loi-429` / `loi-503`, chưa có câu cho người chơi.
- Mỗi nước tốn một lần chạy máy chủ và đọc ghi kho. Đông người chơi APK thì hạn mức tăng theo.
- Web đổi luật thì APK theo ngay (cùng mã). Trận đang dở lúc deploy có thể lỗi, mở trận mới là được.
- `duel.ts` có vài biến tạm ngoài trạng thái trận. Theo mã đã xem thì chỉ sống trong một nước, nhưng bài thử chạy trong một tiến trình nên chưa chứng minh được khi hai nước rơi vào hai máy chủ khác nhau.
- Như `maychu/`: chỉ Vs Máy; danh sách nước đi có thể dư so với web; chưa có tài khoản, lịch sử, đấu người.
- `maychu/` của repo Godot giờ là bản thứ hai của cùng phần nối (chép vào `src/lib/apk/`). Sửa một bên thì sửa cả bên kia.

## Bổ sung (nhánh `claude/godot-may-chu-2`, chưa lên `main`)

- Thêm nước `["hide", lá dự bị, ô]` (Triệu hồi Ẩn), `["swapOpen", [lá quái], [lá phép]]` (đổi bài khởi đầu; `["keep"]` vẫn đứng đầu), bảng bỏ lá dư / Úp mũ / gọi lại có đủ mọi tổ hợp (trần 1000).
- Sửa lỗi của cửa APK: lời từ chối của luật không còn bị tính là nước hợp lệ.
- Đã kiểm: tsc 0, round-rules 195/195, `apk-tran-rules` 5/5 trận, thêm 30 trận đi ngẫu nhiên. Chưa thử trên Vercel thật.
- Repo Godot phải sửa màn trận (`tran/`) thì người chơi mới bấm được hai nước mới.
