# Đồng bộ tài khoản: soát nguy cơ mất dữ liệu (23/12, nhánh `claude/godot-may-chu-4`)

Nhánh = `main` mới nhất (gồm hàng chờ, bảng hỏi) + phần tài khoản của `claude/godot-may-chu-2`. CHƯA lên `main`.

## Đã tìm ra và sửa (bản `may-chu-2` còn đủ các lỗi này)
| Đường mất dữ liệu | Cách chặn |
|---|---|
| Máy chủ lọc mất khoá tên lạ, máy tưởng đã xoá rồi xoá theo | giữ mọi khoá `clash-*` |
| Hai nơi cùng đổi sao / lá / bài thuê: một bên bị đè | cộng trừ đúng phần mỗi bên (`sync-merge.ts`) |
| Thư, hồ sơ, bộ bài bị đè | gộp theo từng thư / trận / bộ |
| Trang web ghi đè lịch sử, xoá trận đánh trên APK | máy chủ luôn gộp lịch sử và thư, không bao giờ bớt |
| Mất câu trả lời mạng rồi trừ sao hai lần | ghi nhớ mã lần gửi (`push_id`; lần hai sửa thêm, xem dưới) |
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

## Soát lần hai (23/12, độc lập, không dựa vào kết luận lần một)
Bài ngẫu nhiên mới `scripts/dong-bo-ngau-nhien.mjs` (3 máy web + APK; mất mạng, mất trả lời, gửi trùng, tới trễ, tắt trang giữa
chừng, đầy bộ nhớ) chạy trên bản lần một: chỉ 2/60 ván đạt (đo bằng bản đầu của bài thử, sổ tính
lúc đó còn vài chỗ sai nên con số chỉ để tham khảo). Bản cuối: 5.700 ván liền đạt hết.

| Lỗi tìm được | Cách sửa |
|---|---|
| Mất câu trả lời hai lần liền thì trừ / cộng sao hai lần | sổ nhớ mọi lần gửi chưa rõ kết quả (`sent`) |
| Máy khác ghi xen thì quên mã gửi của máy đầu | `push_id` nhớ theo từng máy (JSON) |
| Hai máy cùng thắng số sao bằng nhau chỉ tính một | cộng cả hai |
| Hai máy cùng tạo bộ bài trùng số, cùng xếp lại một bộ | giữ cả hai, bản kia thành bộ thêm |
| Số trận hồ sơ, nhiệm vụ, dấu đã nhận thưởng bị đè | gộp ba phía |
| Đổi lúc đang gửi bị coi là đã lên kho | so lại trước khi ghi sổ |
| Lịch sử đủ chi tiết trên máy bị bản gọt của kho đè | luôn gộp |
| Lịch sử trong kho phình tới mức hết ghi, hết đăng nhập được | gọt mỗi lần ghi, kho tối đa 2,4 triệu ký tự |
| Tài khoản chỉ mới dùng APK: bước "bộ bài Khởi đầu" xoá sạch lá | kho luôn có cờ `clash-starter-v1` |
| Tắt trang / đầy bộ nhớ giữa lúc ghi thì cộng trừ lại | nhớ trước sẽ ghi gì (`plan`), mở lại thì dọn |
| Đầy bộ nhớ phải trả lại như cũ, rồi người chơi đổi ra trùng giá trị của kho thì mất phần vừa đổi | trả lại xong thì xoá ghi chú ghi dở |
| Đăng xuất: gói của máy kéo kho về bản cũ; mất trả lời thì kẹt mãi | đã đồng bộ thì không gộp gói; lần sau tự nhận ra đã xong |
| Ván của người trước lọt sang tài khoản sau (bộ nhớ, IndexedDB) | đăng xuất xoá cả hai chỗ |
| Màn Bộ bài đang mở đè bộ vừa sửa ở nơi khác | đọc lại sau mỗi lần đồng bộ (thử trên trình duyệt: bản cũ mất, bản mới còn đủ) |
| Màn Bộ bài, Chọn bộ bài: sửa đúng lúc đồng bộ còn chờ lượt gửi thứ hai thì đè bản vừa kéo về (phiên D2 tìm ra; tái hiện được ở cả hai màn) | báo cho màn đang mở ngay khi ghi xong bản kéo về |
| APK lưu bộ bài vào bộ web đang chọn, đè nhầm bộ (phiên D2 tìm ra) | `tk/bo-bai` nhận số bộ `n`, xem `docs/godot-tai-khoan.md` |
| Tab khác vẫn dùng dữ liệu người cũ sau khi đăng xuất | tự tải lại |

Bảo mật:
| Lỗi tìm được | Cách sửa |
|---|---|
| **Mã thư `__proto__` gửi qua `/api/apk/tk/doc` làm hỏng đối tượng chung của máy chủ, ảnh hưởng mọi người chơi** | hộp thư không còn prototype |
| Gửi nhiều lần đăng nhập sai cùng lúc thì lách được khoá 5 lần | đếm trước khi so mật khẩu, bằng một lệnh SQL |
| Tên rác, mật khẩu dài hàng trăm nghìn ký tự vẫn ghi vào kho / tính băm | từ chối ngay |
| Hàm tài khoản của web không giới hạn số lần gọi | `rate-limit.ts`, chung với APK (đăng nhập 20 lần / 10 phút mỗi địa chỉ mạng) |
| Lệnh `constructor`, `__proto__` ở `/api/apk/tk` | chỉ nhận lệnh có tên |
| Thư / lịch sử hỏng làm gộp ném lỗi, kẹt đồng bộ | mọi hàm gộp chịu được dữ liệu hỏng |

Bài thử: `dong-bo-rules.mjs` (20 ca), `bao-mat-rules.mjs` (12 ca), `dong-bo-ngau-nhien.mjs [số ván] [hạt]`,
`dong-bo-trinh-duyet.cjs` (hai trình duyệt, cần server thử).

Soát chéo phần tài khoản của APK: `docs/soat-apk-tai-khoan.md`.

### Chỉ ghi lại, CHỜ chủ game quyết (chưa sửa)
- Bạn bè, xem trận, xem lại trận chỉ tin mã người chơi 8 ký tự, mà mã này công khai: ai biết mã là giả làm người đó được.
- Mật khẩu của chủ game ở `notes.ts` nằm thẳng trong mã nguồn.
- Đăng ký có thể nhận luôn mã người chơi của một máy chưa đăng ký.
- Phiên đăng nhập không có hạn.
- Ai cũng có thể cố tình nhập sai để khoá một tên trong 5 phút.
- Hai máy cùng nhận một quà lúc đang mất mạng thì được hai lần.
- Web và APK cùng sửa MỘT bộ bài khi chưa đồng bộ: bản APK gửi sau thay bản web (chưa có mốc để biết ai sửa trước). Cách chặn: APK gửi kèm `at` của bộ lúc lấy về.
- Mê cung chơi ở hai nơi cùng lúc: lấy bản của kho.
- Chữ mới "Bạn thao tác quá nhiều lần. Thử lại sau ít phút." do Claude viết, chờ duyệt.
- Giới hạn đăng nhập của APK nới từ 10 lên 20 lần / 10 phút vì nay dùng chung với web.

## Còn lại (chấp nhận được, nên biết)
- Khi gộp mà không chắc thì giữ cả hai: người có hai máy lâu không đồng bộ có thể được dư sao / lá đã tiêu, không bị mất.
- Cài đặt nhỏ (không phải sao, lá, thư, lịch sử, bộ bài) đổi ở cả hai nơi: lấy bản trên máy chủ.
- Lịch sử đẩy lên máy chủ có thể mất chi tiết diễn biến của ván cũ; bản đầy đủ chỉ còn trên máy đã đánh.
- `backup` chỉ giữ một bản.
- Chưa thử trên Neon thật và điện thoại.

## Khi đưa lên `main`
Vercel tự chạy `migrations/0010_account_state.sql` (thêm bảng mới, không sửa bảng cũ). Nên sao lưu kho trước.

## Soát lần ba (nhánh `claude/godot-may-chu-7`, đã gộp phần trận APK)
Không thấy thêm đường mất dữ liệu. Lỗi bảo mật tìm được ở cửa trận APK (đã sửa), bài thử mới và các điểm chờ quyết: `docs/godot-may-chu.md`, mục "Gộp với tài khoản chung và soát lại".
Khi lên `main` dùng nhánh `may-chu-7`, không dùng `may-chu-4`.

## Soát lần bốn (26/12, nhánh `claude/sua-loi-web`)
Đã sửa, mỗi lỗi có bài thử:
| Lỗi | Bài |
|---|---|
| Gói vài chục byte gửi vào bất kỳ cửa nào của web làm máy chủ cạn bộ nhớ (thư viện seroval 1.6.7) | `goi-la-rules.mjs` |
| Phòng đấu: gửi ván thiếu `winner` thì đi được cả khi chưa tới lượt | `phong-dau-rules.mjs` |
| Neon đóng kết nối rảnh làm sập máy chủ | `kho-ngat-rules.mjs` |
| Hai tab chung máy: ván của tài khoản trước lọt sang lịch sử tài khoản sau | `bao-mat-rules.mjs` |
| Đăng ký tới nơi mà mất câu trả lời, đăng nhập lại thì máy bị dọn, mất dữ liệu chưa lên kho | `bao-mat-rules.mjs` |
| Mất mạng lúc đăng nhập, đăng ký: bấm nút không báo gì | `dong-bo-trinh-duyet.cjs` |

Chờ chủ game (đã tái hiện trên máy ảo, thêm vào danh sách ở trên):
- Mạo danh bằng mã 8 ký tự: đổi tên và hồ sơ, xoá bạn, đẩy hết 10 replay thật của người khác. Cách chặn: máy gửi kèm phiên đăng nhập, máy chủ
  đối chiếu mã với tài khoản; không đổi bảng, nhưng trang cũ đang mở phải tải lại.
- Phòng đấu không có khoá riêng cho từng ghế: đối thủ gửi với ghế của mình là "đầu hàng" thay mình được. Cần thêm cột vào `clash_rooms`.
- Ván đấu người gửi nguyên cả ván cho hai máy: ai biết cách thì đọc được bài trên tay đối thủ, sửa được ván trong lượt của mình.
- Bảng xếp hạng tin số máy gửi lên.
- Replay, góp ý, phòng đấu, xếp hạng chưa giới hạn số lần gọi.
- Mật khẩu xem góp ý chỉ 4 số, thử bao nhiêu lần cũng được.
