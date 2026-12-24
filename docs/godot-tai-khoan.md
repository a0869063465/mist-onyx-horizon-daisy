# APK: đăng nhập, bài đang có, thư đã đọc, lịch sử trận (việc 5b, 5c)

ĐÃ LÀM (nhánh `claude/godot-may-chu-2`, chưa lên `main`). Chủ game đồng ý sửa web trên nhánh riêng.

## Đã làm thế nào
- `migrations/0010_account_state.sql`: mỗi tài khoản một dòng dữ liệu có `rev` (gọn hơn bản "mỗi khoá một hàng" ghi bên dưới).
  Ghi với `rev` cũ bị từ chối. Lần đầu lấy từ gói đăng xuất.
- Máy chủ: `src/lib/account-state.ts`; cửa APK `/api/apk/tk/{dang-nhap,ho-so,doc,nhan,nhan-het,xoa,xoa-het,bo-bai,dang-xuat}`
  (`src/lib/apk/tai-khoan.server.ts`), thân JSON có `phien`. Quà / thư / bộ bài chạy bằng chính hàm của web.
- `tk/bo-bai`, thân `{phien, bo: {n, ten, monsters, spells}}`. `n` là số bộ APK đang sửa (lấy từ `ho_so.bo_bai.decks[].n`):
  - Có `n`: ghi đúng bộ đó. **Không đổi bộ đang chọn** của tài khoản (trả về ở `ho_so.bo_bai.active`), nên bộ vừa sửa có thể không phải bộ đang chọn.
  - `n` không còn (web đã xoá bộ): thêm lại bộ đúng số đó, không đè bộ khác. Gửi lại nhiều lần không sinh thêm bộ.
  - Không có `n`, hoặc `n` không phải số nguyên dương: ghi vào bộ cùng tên; không có bộ cùng tên thì thêm bộ mới. Bộ đó thành bộ đang chọn.
  - Sai kiểu lá hoặc quá 60 lá mỗi loại: 400 `bo-bai`.
- Trận APK: `POST /tran` nhận thêm `phien`, `boBai`; hết trận thì ghi lịch sử vào tài khoản (không nhật ký, không thưởng sao / nhiệm vụ).
- Web: `src/lib/account-sync.ts` + `account-sync-tick.tsx`: lấy dữ liệu khi mở / quay lại tab, gửi phần đổi mỗi 20 giây; đăng xuất phải đồng bộ được.
- Kiểm: tsc 0, round-rules 195/195, account-rules 9/9, apk-tran-rules 5/5, `scripts/apk-tai-khoan-rules.mjs` đạt, hai trình duyệt chung tài khoản đồng bộ đúng.
- Chưa thử: Neon thật, điện thoại. Lên `main` thì Vercel tự chạy migration.
- Máy đăng nhập web sẵn từ trước: lần đồng bộ đầu giữ dữ liệu trên máy, không lấy gói đăng xuất cũ đè lên.
- Phía APK (repo Godot, nhánh `claude/godot-d`, `ngoai/`): đăng nhập, hồ sơ + lịch sử, thư + nhận quà, bộ bài, đăng xuất; đã chạy đầu cuối với máy chủ chạy thử.
- Chưa làm: APK tải lá mới từ máy chủ; thưởng sau trận APK; thư tin tức MỚI trên APK chưa có chữ tô màu.

## Hướng mới (chủ game 23/12): máy chủ giữ dữ liệu, APK và web dùng chung

Chủ game muốn APK tự nhận thư, nhận quà, lưu lịch sử, không phải qua web. Hiện chưa có người chơi nào, mất bài thì nhập mã lấy lại đủ bài,
nên không cần giữ dữ liệu cũ. Phần "Cách đề xuất" của 5b, 5c bên dưới (APK chỉ đọc) được thay bằng phần này.

### Kho trên máy chủ
Giữ đúng dạng web đang dùng (các khoá `clash-*`) nhưng mỗi khoá một hàng, để hai máy không đè cả gói của nhau:
- Bảng mới `clash_account_keys` (tài khoản, khoá, giá trị, số phiên bản, giờ sửa).
- Ghi phải kèm số phiên bản đang có; cũ thì máy chủ từ chối và trả bản mới.
- Nhận quà là một lệnh riêng của máy chủ (bảng `clash_claims`: tài khoản + mã thư, mỗi quà đúng một lần), không để máy tự cộng.
- Lịch sử trận: web và APK cùng ghi khoá lịch sử; ván APK do máy chủ tự ghi khi hết trận (không có nhật ký từng việc).

### Thứ tự làm
1. Bảng + cửa `/api/apk`: đăng nhập, đọc / ghi kho, thư, nhận quà. Chỉ thêm file trong `src/lib/apk`, `src/routes/api/apk`, `migrations/`.
2. **Sửa web** (cần chủ game cho phép): đăng nhập xong thì đọc kho, mỗi lần đổi thì ghi; bỏ việc đè gói lúc đăng xuất.
3. Nối APK (`ngoai/`); màn trận gửi mã phiên, bộ bài.
4. APK tải lá mới (chữ, hình) từ máy chủ.

### Đánh đổi
- Cần mạng để nhận quà và lưu bài.
- Luật nhận quà, mua bài chuyển lên máy chủ phải giống web: dùng chung hàm của web, không chép lại.

## Web đang lưu thế nào (theo mã, 23/12)

- Tài khoản ở máy chủ: `clash_accounts`, `clash_sessions` (`src/lib/account-core.ts`).
- Bài đang có, bộ bài, sao, thư đã đọc, lịch sử trận nằm **trên máy người chơi** (các khoá `clash-*` của trình duyệt).
- Máy chủ chỉ nhận một gói gồm các khoá đó **lúc đăng xuất** (`clash_accounts.data`, giờ cất ở `data_at`). Đăng nhập máy nào thì dọn máy rồi đổ gói đó về (`src/lib/account-store.ts`).
- Lịch sử trận: tối đa 40 ván trên máy (`clash-match-history`). Bản xem lại 10 ván gần nhất ở bảng `clash_replays`.

Hệ quả: người chơi đang đăng nhập trên web và chưa đăng xuất thì máy chủ **không có** bài mới nhất của họ; người chưa đăng xuất lần nào thì máy chủ không có gì.

## 5b. Đăng nhập cho APK

### Cách đề xuất: APK chỉ đọc
- Ba cửa mới trong `/api/apk`: `dang-nhap` (gọi đúng `loginCore`, giữ luật khoá 5 lần sai), `ho-so` (trả tên, ảnh, sao, lá đang có, lá thuê còn hạn, bộ bài, thư đã đọc, giờ cất), `dang-xuat` (chỉ xoá phiên của APK, **không** ghi gói).
- Máy chủ đọc gói và chỉ trả phần cần dùng, bằng chính các hàm đọc của web.
- Không bảng mới. Không ghi vào dữ liệu người chơi (chỉ thêm một dòng phiên đăng nhập).
- Thư đọc trên APK lưu ở điện thoại, không ghi ngược.

Được: an toàn, không thể làm mất dữ liệu. Mất: bài trên APK là bản lúc đăng xuất web gần nhất.

### Cách khác
- **APK như một máy web** (đăng xuất thì ghi cả gói lên): mua, nhận quà trên APK được giữ. Rủi ro: web và APK cùng đăng nhập thì bên đăng xuất sau đè cả gói, **mất dữ liệu bên kia**.
- **Đồng bộ liên tục**: đúng nhất, nhưng phải sửa phần web đang chạy (ngoài phạm vi được giao).

### Rủi ro của cách đề xuất
- Người chơi tưởng mất bài vì APK hiện bản cũ.
- Mật khẩu đi qua cửa mới: chỉ qua HTTPS, không ghi nhật ký, APK chỉ giữ mã phiên trong `user://` (máy đã root thì đọc được).
- Cửa đăng nhập bị dò mật khẩu: dùng lại khoá tạm theo tên và chặn gọi dồn theo địa chỉ. Người khác có thể cố tình gõ sai để khoá một tên 5 phút (web hiện cũng vậy).

## 5c. Danh sách ván đã đánh

Không làm nhật ký từng việc trong trận.

### Cách đề xuất: máy chủ lưu theo tài khoản
- Bảng mới `clash_apk_history` (file trong `migrations/`): tài khoản, mã trận, giờ bắt đầu, giờ kết thúc, thắng/thua/hoà, máy đã đánh, bộ bài hai bên lúc mở trận. Cùng tên trường với `MatchRecord` của web, bỏ `log` và `events`.
- Máy chủ tự ghi khi trận kết thúc (máy chủ đang chạy luật nên điện thoại không khai được kết quả giả). Giữ 40 ván mỗi người, như web.
- Cửa `lich-su` trả danh sách. Khách chưa đăng nhập thì không lưu.
- APK cần gửi mã phiên khi mở trận (thêm một trường, không đổi cách đi nước).

### Cách khác
- Lưu trên điện thoại (`user://`), giống hệt cách web giữ: không cần bảng, không cần đăng nhập, nhưng đổi máy hoặc xoá app là mất.

### Rủi ro
- Ván trên APK **không hiện ở lịch sử của web** và ngược lại (web đọc trên máy). Muốn chung phải sửa web.
- Ván bỏ dở không có kết quả nên không ghi.
- Tốn thêm dung lượng Neon, dùng chung với web (ước chừng vài trăm byte mỗi ván, chưa đo).

## Cần chủ game chọn
1. 5b: APK chỉ đọc (đề xuất), hay APK ghi được (chấp nhận rủi ro đè dữ liệu)?
2. 5c: lưu máy chủ theo tài khoản (đề xuất), hay lưu trên điện thoại?
