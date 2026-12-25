# Gộp máy chủ APK, bản vá phiên V (24/12, nhánh `claude/godot-may-chu-gop`, CHƯA lên `main`)

Tách từ `main` f456c3e. Chỉ đổi `src/lib/apk/` và bài thử trong `scripts/`. Không đổi web, luật trận, `migrations/`, chữ trên lá.

## Nhánh nào đã gộp

| Nguồn | Kết quả |
|---|---|
| `godot-may-chu`, `-3`, `-4`, `-5`, `-7` | đã nằm trọn trong `main` (kiểm bằng git) |
| `godot-may-chu-2` (7 commit) | **bỏ, không kéo lại**: `main` đã có đủ 7 việc đó dưới commit khác (cùng tên, đi qua `may-chu-3` và `-4`), rồi sửa thêm nhiều lỗi mất dữ liệu, bảo mật. 15 file xung đột; lấy bản này là đưa lỗi cũ về |
| `V-maychu.patch` (repo Godot, `claude/godot-v` b93fac2) | đã gộp |

## Bản vá V

Viết trên mã cũ `19470aa` (trước `may-chu-4`), áp thẳng thì hỏng 3 file. Đã áp lên đúng gốc rồi gộp ba phía.

Máy chủ gửi thêm: `cho` (việc đang chờ OK), nước `["lui"]` (X rút lại), `duBao`, `ghep`, `combo`, `faces` (tên máy cho màn VS), `nut` trong `mo`;
`mo` nhận thêm `chon`, `ngay` để bấm một lệnh thay vì hai, ba.

Phần của bản vá KHÔNG lấy:
- Điều kiện glow dung hợp chép từ web cũ, và `fieldFuseDone`: web đã đổi sang `glow.ts` / `playTook`, nên đọc thẳng nguồn mới.
- Cách so nước `lam` cũ: giữ bản của `main` (chỉ nhận nước đúng khuôn, chặn lệnh làm cạn bộ nhớ).

Lỗi của bản vá, đã sửa lúc gộp:
- Gửi "bỏ qua" qua `lam` thì đòn đã chạy xong mà vẫn còn nút X, bấm là quay ngược trận.
- X không trả lại sổ tạm của luật.
- Đang chờ OK mà `mo` vẫn mở được việc khác.
- Kho cất thừa một bản trận mỗi lần xếp hàng chờ.

Lỗi có sẵn trên `main`, đã sửa: nút kỹ năng phản ứng của Chiến sĩ gặm nhắm trên APK thiếu hoặc khác web ở vài thế trận.

## Sao lưu trước khi đưa lên

Nhánh này **không có migration mới**, không đụng bảng tài khoản. Nhưng `main` đang chạy đã có migration mới mà chưa rõ đã sao lưu lần nào chưa, nên sao lưu ngay lần này.

- `0009_apk_matches.sql`, `0010_account_state.sql` chỉ tạo bảng mới. GitHub báo Vercel triển khai f456c3e thành công lúc 06:35 UTC 24/12; lệnh build chạy migration nên nhiều khả năng hai bảng đã có. CHƯA xem kho thật.
- Cách làm: trong Neon tạo một nhánh (branch) từ kho đang dùng, hoặc `pg_dump` cả kho. Bản sao có email và mật khẩu đã băm: không để vào repo.

| Mức | Bảng | Vì sao |
|---|---|---|
| Bắt buộc | `clash_accounts` | tài khoản, mật khẩu, gói dữ liệu lúc đăng xuất |
| Bắt buộc | `clash_account_state` | sao, lá, bộ bài, thư, lịch sử đang dùng. Cột `backup` chỉ giữ một bản trước, lần ghi sau là mất |
| Nên | `clash_players`, `clash_friends`, `clash_replays` | tên, bạn bè, ván xem lại |
| Không cần | `clash_sessions`, `clash_login_fails`, `clash_rooms`, `clash_queue`, `clash_invites`, `clash_watch`, `clash_apk_matches`, `clash_apk_hits` | dữ liệu tạm; mất phiên thì đăng nhập lại |

Dữ liệu còn nằm trên máy người chơi chưa từng đồng bộ thì sao lưu kho không cứu được.

## Rủi ro

- **APK bản cũ gặp máy chủ mới (25/12, ĐÃ thử, không đứng, không phải sửa máy chủ)**: từ v0.14 APK đã hiện nút OK khi `nuocDi` có `["ok"]`. Chi tiết ở mục "Soát lần hai". Bản trước v0.145 không có nút X.
- Trận APK đang dở lúc triển khai: chơi tiếp được (đã thử 144 bản cất của `main`). Quay về bản cũ cũng vậy (210 bản, 65 bản đang chờ OK), không phải sửa kho.
- X rút lại cả câu đáp đòn sau khi đã thấy kết quả của nó, giống web. Trận này chưa có thưởng nên chưa thành gian lận.
- Tên máy, bộ bài của máy chỉ gửi đủ khi trận xong. Trường `roster` vẫn lộ như ghi ở `docs/godot-may-chu.md`.
- Các điểm chờ chủ game quyết ở `docs/dong-bo-rui-ro.md`, `docs/godot-may-chu.md` còn nguyên.
- `maychu/` trong repo Godot chưa có các sửa ở trên; phiên APK cần lấy lại từ nhánh này.

## Đã kiểm (máy cloud, kho PGLite, không gọi máy chủ thật)

| Bài | Kết quả |
|---|---|
| tsc, `npm run build` | 0 lỗi; không có dòng "CỬA APK HỎNG" (`stamp-cards failed` có từ trước) |
| `round-rules` | 195/195 |
| `apk-tung-la-rules` | 204 lá, 30.193 lựa chọn, 0 lỗi (`main` đang có 4 lỗi; 1 trong 4 do bài thử chưa biết hai Cổng là lá môi trường, đã sửa bài) |
| `apk-hoi-rules` trên gói đã build | 100 trận xong, 0 lỗi; lệnh giữa 18 ms, 95% 55 ms, chậm nhất 223 ms; gói lớn nhất 26 KB nén |
| `apk-gui-bay-rules` | 24.321 lệnh hỏng, 0 lỗi |
| `apk-tran-rules`, `apk-chung-rules`, `apk-tai-khoan-rules` | đạt |
| `account-rules`, `bao-mat-rules`, `dong-bo-rules` | đạt |
| `dong-bo-ngau-nhien` | 1000/1000 ván |
| Hai trình duyệt | lần đầu hỏng vài ca, nhật ký Vite cho thấy server vừa mở tự tải lại trang giữa bài; chạy lại trên cùng server: 8/8 |
| `npm test` | hỏng 9 bài, `main` hỏng đúng 9 bài đó |

Ca thử mới ở `scripts/apk/ca-rieng.ts`: xếp hàng chờ, OK, X (kể cả sau khi cất rồi đọc lại), bỏ qua, bấm thẳng nút trong một lệnh.

CHƯA thử: Neon thật, Vercel thật, điện thoại, cài file APK thật.

## Soát lần hai (25/12, đã gộp `main` c554bcb)

Các bước đưa lên và quay lại: `docs/dua-len-may-chu.md`.

**APK cũ.** Lấy mã nguồn đúng commit của từng bản phát hành, chạy bằng Godot 4.4.1 trên máy ảo, nối vào hai máy chủ đã build (`main` cũ và nhánh này), chạm thật vào nút OK, Trả đòn, bảng hỏi.
- v0.14, 43, 75, 126, 144, 153, 175, 192, 212: 0 ván đứng. Bộ bài mặc định và bộ ngẫu nhiên đủ 148 lá (v0.14 chạy ít hơn các bản kia).
- Bài bấm hú hoạ có sẵn của APK: v0.212 7/7 ván, v0.144 và v0.126 mỗi bản 1/1, không kẹt.
- Lỗi script thấy trong nhật ký, không làm đứng ván: v0.144 `tran/san.gd:280` (viền sáng) và v0.212 `fx/dien/dien.gd:1283` (lật lá) chỉ gặp với máy chủ mới; v0.43, 75, 126 `bang.gd:142` gặp với cả hai. Phiên APK nên sửa `dien.gd:1283`: `lung` đã mất mà vẫn gọi `queue_free`.
- APK cũ giấu nút OK nếu vừa có việc chờ vừa bị hỏi Trả đòn. Tìm riêng thế này trên máy chủ: 214 ván, 153 lần có câu hỏi Trả đòn, 1.589 lần có việc chờ, không lần nào trùng nhau.

**Đổi bản giữa ván.** Cất trận ở bản này, đọc và đánh tiếp ở bản kia, đổi qua lại 439 lần (43 lần đang chờ OK) trong 79 ván: 0 lỗi, 0 đứng.

**Tài khoản.** Trình duyệt thật và APK thật (v0.126, v0.212) chung một tài khoản: 8/8 mỗi bản (sai mật khẩu, sao, bộ bài, quà, thư lúc mất mạng, lịch sử trận, đăng xuất, đăng nhập lại).

| Bài | Kết quả |
|---|---|
| tsc, build, `round-rules` | 0 lỗi; đạt; 195/195 |
| `apk-tung-la-rules` | 204 lá, 30.193 lựa chọn, 0 lỗi |
| `apk-hoi-rules` trên gói đã build | 100/100 trận, 0 lỗi; giữa 49 ms, 95% 145 ms (máy đang chạy nhiều bài cùng lúc) |
| `apk-gui-bay-rules` | 24.376 lệnh hỏng, 0 lỗi |
| `apk-tran-rules`, `apk-chung-rules`, `apk-tai-khoan-rules`, `account-rules`, `bao-mat-rules`, `dong-bo-rules` | đạt |
| `dong-bo-ngau-nhien` | 1000/1000 ván (500 ván hạt 1 tới 500, thêm 250 ván từ hạt 1001 và 250 từ 2001) |
| Hai trình duyệt | 8/8 |
| `npm test` | hỏng 9 bài, đúng 9 bài `main` (f456c3e) cũng hỏng |

Chưa đo: người bấm thật nhanh có chạm giới hạn 150 lệnh/phút không (giờ mỗi hành động thêm một lệnh OK).
